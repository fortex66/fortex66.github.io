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
            "window.equipmentQA={stations,camera,bays,at(t){time=t;draw();}};"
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
    # Only the three cleanroom lines exist on entry. The career fixtures are
    # independent of the animated wafer equipment on the overview floor.
    assert page.evaluate('equipmentQA.stations.filter(Boolean).length') == 0
    lines = page.evaluate("""() => equipmentQA.bays.map(({root,machines,shuttles}) => {
        const world = node => node.getWorldPosition(node.position.clone()).toArray();
        return {
            name:root.name, visible:root.visible && machines.visible,
            z:world(root)[2], stations:machines.children.slice().sort((a,b)=>a.position.x-b.position.x)
                .map(m=>m.name.split(' ')[0]),
            shuttles:shuttles.map(world)
        };
    })""")
    assert [row['name'] for row in lines] == ['Line 1','Line 2','Line 3'], lines
    assert [row['stations'] for row in lines] == [
        ['arm','tool','arm','tool','arm'],
        ['tool','cluster','cluster','cluster','tool'],
        ['tool','arm','cluster','arm','tool'],
    ], lines
    assert len({row['z'] for row in lines}) == 3
    # Each shuttle advances along its own straight rail, at the speed of its
    # line. This half-second sample falls before the first end-of-track wrap.
    moved = page.evaluate("""() => {
        equipmentQA.at(.5);
        return equipmentQA.bays.map(line=>line.shuttles.map(node=>
            node.getWorldPosition(node.position.clone()).toArray()));
    }""")
    speeds = set()
    for row, after in zip(lines, moved):
        before = row['shuttles']
        assert row['visible'] and len(before) == len(after) == 6, row
        assert len({p[0] for p in before}) == 6 and len({tuple(p[1:]) for p in before}) == 1
        assert 0 < before[0][2]-row['z'] < 4
        delta = after[0][0]-before[0][0]
        assert delta > 0
        speeds.add(round(delta, 4))
        for a, b in zip(before, after):
            assert a[1:] == b[1:] and abs((b[0]-a[0])-delta) < 1e-5, (a,b)
    assert len(speeds) == 3

    # Check a full wafer transfer, rotating vacuum chucks, the indexed scan
    # head and stacked cassette columns on both outer lift tools.
    assert page.evaluate("""() => {
        const {bays,at}=equipmentQA;
        const cells=i=>bays[i].machines.children;
        const forks=[...cells(0),...cells(2)].filter(c=>c.name.startsWith('arm '))
            .map(c=>c.getObjectByName('Wafer fork'));
        const chucks=cells(1).filter(c=>c.name.startsWith('cluster '));
        const scanner=cells(2).find(c=>c.name.startsWith('cluster '));
        const lifts=cells(2).filter(c=>c.name.startsWith('tool '));
        const world=node=>node.getWorldPosition(node.position.clone());
        at(0);
        const start=forks.map(world);
        at(2.2);
        const lowered=scanner.children.map(c=>c.position.y);
        at(2.9);
        const allMoving=forks.every((node,i)=>world(node).distanceTo(start[i])>.1)
            && chucks.every(c=>c.children.some(o=>o.isGroup && Math.abs(o.rotation.y)>.1));
        const rises=scanner.children.some((c,i)=>c.position.y-lowered[i]>.1);
        // The wafer material survives batching. Its geometry spans all three
        // cassette columns and both tiers, unlike a single lithography stage.
        const wafer=bays[2].shuttles[0].children.find(c=>c.material?.map).material;
        const stacked=lifts.every(c=>{
            const stack=c.children.find(o=>o.material===wafer);
            if(!stack)return false;
            stack.geometry.computeBoundingBox();
            const span=stack.geometry.boundingBox.getSize(c.position.clone());
            return span.x>3 && span.y>1;
        });
        at(0);
        return allMoving && rises && stacked && forks.every((n,i)=>world(n).distanceTo(start[i])<.001);
    }""")

    page.locator('#cell-map button[data-zone="0"]').click()
    expect(page.locator('#portfolio')).to_have_attribute('data-mode', 'project')
    check_project(0)
    project_eye = camera_position()
    assert factory_eye != project_eye
    # Selecting the first line lowers its overview tools and raises only
    # the five fixtures in that chapter, leaving the transport rail in place.
    assert page.evaluate("""() => {
        const {bays,stations}=equipmentQA;
        const line=bays[0];
        return stations.filter(Boolean).length===5 &&
            !line.machines.visible && line.machines.position.y<0 &&
            line.shuttles.every(s=>s.visible && s.parent===line.root) &&
            factoryStops.slice(0,5).every(({index,x,z,baseY})=>{
                const g=stations[index];
                if(!g?.visible || g.parent!==line.root)return false;
                const p=g.getWorldPosition(g.position.clone());
                return g.userData.stopIndex===index && Math.abs(p.y-baseY)<.001 &&
                       Math.abs(p.x-x)<.001 && Math.abs(p.z-z)<.001;
            });
    }""")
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

    assert page.evaluate("""() => {
        equipmentQA.at(0);
        return equipmentQA.bays.every(({root,machines})=>
            root.visible && machines.visible && machines.position.y===0) &&
            equipmentQA.stations.every(station=>!station.visible);
    }""")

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
    assert page.evaluate('equipmentQA.stations.filter(Boolean).length') == 8
    assert page.evaluate('''() => {
        const g=equipmentQA.stations[5],monitor=g.getObjectByName('scada-supervisory-monitor');
        return g.children.filter(o=>o.name==='water-treatment-vessel').every(o=>o.position.z<monitor.position.z)
            && !!g.getObjectByName('remote-control-terminal');
    }''')
    for index in [6,7,9,10]:
        visit(index)
    assert page.evaluate('equipmentQA.stations.filter(Boolean).length') == 11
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
    print('PASS three independent fab lines, wafer handling, lazy fixtures, direct factory/project navigation and framing, all 11 stations, gripper signals, overhead optics, robot layout, nozzle/workpiece alignment, remote SCADA, animated telemetry, charge/discharge reversal, reduced motion')
