"""Validate equipment layout and timed behavior without shipping a debug API."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

expect.set_options(timeout=30000)
url = os.environ.get('PORTFOLIO_URL', 'http://localhost:4173')
out = Path(os.environ.get('SCREENSHOT_DIR', '/tmp/factory-equipment-qa'))
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=[
        '--no-sandbox', '--enable-webgl', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':1000, 'height':700}, reduced_motion='reduce')
    page.set_default_timeout(120000)  # Software WebGL shader compilation can be slow.
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def instrument(route):
        response = route.fetch()
        source = response.text().replace(
            "window.dispatchEvent(new CustomEvent('factory-ready'",
            "window.equipmentQA={stations,camera,conveyor,moving,moveCarriers,at(t){time=t;draw();}};"
            "window.dispatchEvent(new CustomEvent('factory-ready'")
        route.fulfill(response=response, body=source)

    page.route('**/scene-*.js', instrument)
    page.goto(url, wait_until='networkidle')
    page.wait_for_selector('.webgl-ready')

    # Each machine exposes its own three projected signals in the project view.
    signal_names = [
        ['GRIPPER', 'PART SENSOR', 'PLC'], ['LOCAL LLM', 'TOOL CALL', 'LABVIEW'],
        ['ROBOT L', 'LAMP', 'ROBOT R'], ['VISION', 'FIXTURE', 'PICK UNIT'],
        ['NOZZLE', 'FEEDBACK', 'FLOW'], ['RAW WATER', 'TREATMENT', 'REMOTE'],
        ['CONTROL', 'I/O', 'HMI'], ['SOURCE', 'SAMPLES', 'VIEW'],
        ['PACK', 'CURRENT', 'TEMP'], ['DISCOVER', 'CHAT', 'WORKSPACE'],
        ['PRODUCE', 'MARKET', 'PLATFORM'],
    ]

    def check_project(index):
        page.wait_for_function("""i => factoryState.mode === 'project' &&
            factoryState.active === i &&
            document.querySelector('#scene-viewport').dataset.currentStation === String(i)""", arg=index)
        page.wait_for_selector('#signals .readout')
        expect(page.locator('#signals .readout span')).to_have_text(signal_names[index])
        values = page.locator('#signals .readout b').all_text_contents()
        assert len(values) == 3 and all(values), (index, values)

    def visit(index):
        page.evaluate('(i)=>window.dispatchEvent(new CustomEvent("factory-visit",{detail:i}))', index)
        check_project(index)

    # With reduced motion each synchronous redraw uses the requested framing.
    def camera_position():
        return page.evaluate('() => { equipmentQA.at(0); return equipmentQA.camera.position.toArray(); }')

    expect(page.locator('#portfolio')).to_have_attribute('data-mode', 'factory')
    factory_eye = camera_position()
    # Check the overview before any selection can populate or reposition a station.
    # World coordinates distinguish machines with matching local offsets in different bays.
    machines = page.evaluate("""() => equipmentQA.stations.map(group => {
        const position = group.getWorldPosition(group.position.clone());
        const scale = group.getWorldScale(group.scale.clone());
        let visible = group.visible, meshes = 0;
        group.traverseAncestors(parent => { visible = visible && parent.visible; });
        group.traverseVisible(node => {
            if (node.isMesh && node.material.visible && node.geometry.attributes.position.count) meshes++;
        });
        return {
            index: group.userData.stopIndex, bay: group.parent.name,
            position: position.toArray(), scale: scale.toArray(), visible, meshes
        };
    })""")
    assert [m['index'] for m in machines] == list(range(11)), machines
    assert [m['bay'] for m in machines] == ['Bay 1']*5 + ['Bay 2']*3 + ['Bay 3']*3, machines
    assert len({tuple(m['position']) for m in machines}) == 11, machines
    for machine in machines:
        # Two plinth meshes alone would mean the equipment has not been built yet.
        assert machine['visible'] and min(machine['scale']) > 0 and machine['meshes'] > 2, machine

    # Both rows face one U-shaped conveyor. Carriers remain tangent to the
    # centreline on the return bend and travel in opposite directions on the runs.
    assert page.evaluate('''() => {
        const {stations,conveyor,moving,moveCarriers}=equipmentQA;
        const order=stations.map(m=>m.position.x);
        if(!order.slice(1,6).every((x,i)=>x>order[i]) ||
           !order.slice(6).every((x,i)=>x<order[i+5]))return false;
        if(!conveyor.getObjectByName('Tapered return rollers') ||
           !conveyor.getObjectByName('Steel conveyor rollers') || moving.children.length!==12)return false;
        const parts=moving.children;
        const initial=parts.map(o=>o.position.clone());
        moveCarriers(.5);
        const valid=parts.every((o,i)=>{
            const {x,z}=o.position;
            const r=Math.hypot(Math.max(0,x-14.48),z-1.27);
            const change=o.position.distanceTo(initial[i]);
            return Math.abs(r-3.15)<.001 && change>.43 && change<.44;
        });
        const forward=parts[0].position.x>initial[0].x;
        const back=parts[9].position.x<initial[9].x;
        moveCarriers(0);
        return valid && forward && back;
    }''')

    page.locator('#cell-map button[data-zone="0"]').click()
    expect(page.locator('#portfolio')).to_have_attribute('data-mode', 'project')
    check_project(0)
    project_eye = camera_position()
    assert factory_eye != project_eye
    # The callouts must reflect the same mechanical cycle as the gripper.
    assert page.evaluate("""() => {
        const machine=equipmentQA.stations[0], part=machine.getObjectByName('Housing');
        const arm=machine.getObjectByName('Forearm');
        const state=()=>[...document.querySelectorAll('.readout b')].map(e=>e.textContent).join('/');
        const anchor=()=>document.querySelector('#signals circle').getAttribute('cy');
        equipmentQA.at(0);
        const y=part.position.y, angle=arm.rotation.z, start=anchor();
        if(state()!=='Open/Detected/Run')return false;
        equipmentQA.at(3.8);
        if(state()!=='Closed/Clear/Run'||part.position.y<=y||angle===arm.rotation.z||anchor()===start)return false;
        equipmentQA.at(7.4);
        return state()==='Open/Detected/Run' && Math.abs(y-part.position.y)<.001;
    }""")
    page.screenshot(path=str(out/'plc-desktop.png'))
    page.locator('#factory-back').click()
    expect(page.locator('#portfolio')).to_have_attribute('data-mode', 'factory')
    page.wait_for_function("""() => factoryState.mode === 'factory' &&
        document.querySelector('#scene-viewport').dataset.currentStation === ''""")

    visit(1)
    # Lamps sit between the two robot bases; four vision robots face the fixture.
    visit(2)
    assert page.evaluate('''() => {
        const g=equipmentQA.stations[2],lamp=g.getObjectByName('automotive-headlamp');
        const left=g.getObjectByName('lamp-robot-left'),right=g.getObjectByName('lamp-robot-right');
        return left.position.x<lamp.position.x && lamp.position.x<right.position.x;
    }''')
    page.screenshot(path=str(out/'lamp.png'))
    visit(3)
    assert page.evaluate('''() => {
        const robots=equipmentQA.stations[3].children.filter(o=>o.name.startsWith('vision-robot-'));
        return robots.length===4 && robots.every(robot=>{
            const inward=robot.position.clone().setY(0).normalize().negate();
            const reach=inward.clone().set(1,0,0).applyQuaternion(robot.quaternion);
            return reach.dot(inward)>.99;
        });
    }''')
    # The overhead optical axis intersects the shared fixture from above the arms.
    assert page.evaluate('''() => {
        const g=equipmentQA.stations[3],camera=g.getObjectByName('overhead-vision-camera');
        const target=camera.position.clone().set(0,1.19,0).sub(camera.position).normalize();
        const axis=target.clone().set(0,0,1).applyQuaternion(camera.quaternion);
        g.updateWorldMatrix(true,true);
        const lens=g.getObjectByName('overhead-camera-lens');
        const point=g.worldToLocal(lens.getWorldPosition(lens.position.clone()));
        return axis.dot(target)>.999 && point.y>2.2;
    }''')
    page.screenshot(path=str(out/'vision-desktop.png'))
    page.set_viewport_size({'width':390,'height':844})
    page.screenshot(path=str(out/'vision-mobile.png'))
    visit(0)
    page.screenshot(path=str(out/'plc-mobile.png'))
    page.set_viewport_size({'width':1000,'height':700})
    # The dispensing tip remains above the workpiece throughout its sweep.
    visit(4)
    assert page.evaluate('''() => {
        const g=equipmentQA.stations[4],tip=g.getObjectByName('dispensing-stream');
        return [0,3,9].every(t=>{
            equipmentQA.at(t);g.updateWorldMatrix(true,true);
            const local=g.worldToLocal(tip.getWorldPosition(tip.position.clone()));
            return local.x>-.76 && local.x<.36 && local.z>-.17 && local.z<.57 && Math.abs(local.y-1.023)<.03;
        });
    }''')
    # Large SCADA display is in front of treatment vessels, with a separate remote terminal.
    visit(5)
    assert page.evaluate('''() => {
        const g=equipmentQA.stations[5],monitor=g.getObjectByName('scada-supervisory-monitor');
        return g.children.filter(o=>o.name==='water-treatment-vessel').every(o=>o.position.z<monitor.position.z)
            && !!g.getObjectByName('remote-control-terminal');
    }''')
    for index in [6,7,9,10]:
        visit(index)
    # A fixed time produces identical telemetry, and advancing time changes the screen.
    for index,name in [(4,'dispensing-controller'),(5,'scada-supervisory-monitor'),(8,'battery-live-monitor')]:
        visit(index)
        assert page.evaluate('''([index,name]) => {
            const panel=equipmentQA.stations[index].getObjectByName(name);
            const image=panel.children.find(o=>o.material?.map).material.map.image;
            equipmentQA.at(0);const first=image.toDataURL();
            equipmentQA.at(2);const next=image.toDataURL();
            equipmentQA.at(2);return first!==next && next===image.toDataURL();
        }''', [index,name])
    # Same phase in opposite charge/discharge halves reverses current travel and indication.
    assert page.evaluate('''() => {
        const dot=equipmentQA.stations[8].getObjectByName('charge-discharge-current');
        equipmentQA.at(1);const position=dot.position.clone(),color=dot.material.color.getHex();
        equipmentQA.at(9);return position.distanceTo(dot.position)>.2 && color!==dot.material.color.getHex();
    }''')
    # Reduced motion keeps all of these animations frozen until explicitly enabled.
    assert page.locator('#motion-toggle').get_attribute('aria-pressed')=='true'
    before=page.locator('canvas').screenshot()
    page.wait_for_timeout(300)
    assert before==page.locator('canvas').screenshot()
    assert not errors, errors
    browser.close()
    print('PASS direct factory/project navigation and framing, all 11 stations, gripper signals, overhead optics, robot layout, nozzle/workpiece alignment, remote SCADA, animated telemetry, charge/discharge reversal, reduced motion')
