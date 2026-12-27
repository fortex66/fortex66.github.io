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
            "window.equipmentQA={stations,camera,get plant(){return plant},at(t){time=t;draw();}};"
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
    page.wait_for_function('() => !!window.equipmentQA?.plant')
    factory_eye = page.evaluate('equipmentQA.camera.position.toArray()')
    # The hall runs before any of the career fixtures have been constructed.
    assert page.evaluate('equipmentQA.stations.filter(Boolean).length') == 0
    assert page.evaluate("""() => {
        const {cells,targets,presets}=equipmentQA.plant;
        return cells.length===12 && [-1,1].every(side=>{
            const row=cells.filter(({g})=>Math.sign(g.position.x)===side);
            return row.length===6 && new Set(row.map(({g})=>g.position.z)).size===6 &&
                row.filter(c=>c.tunnel).length===1;
        }) && cells.every(({g,car,tunnel})=>
            g.visible && car.parent===g && car.visible &&
            car.name===(tunnel?'Finished crossover':'Body in white') &&
            g.getObjectByName(tunnel?'Inspection arch':'Body shop')) &&
            presets.length===3 && presets.every((node,zone)=>
                targets.some(t=>t.node===node && t.zone===zone));
    }""")

    # Advance the physical simulation without paying for a WebGL draw at each
    # sample. Each pair of wrists and both optical carriages must traverse.
    assert page.evaluate("""() => {
        const {cells,tick}=equipmentQA.plant;
        const tools=[];
        for(const {g,tunnel} of cells){
            if(tunnel)tools.push(g.getObjectByName('Inspection scanner'));
            else {
                const pivots=g.children.filter(o=>o.isGroup && o.position.y>1 && o.children.length===3);
                if(pivots.length!==2)return false;
                for(const pivot of pivots)tools.push(pivot.children[2]);
            }
        }
        const sample=t=>{
            tick(t);
            return tools.map(o=>o.getWorldPosition(o.position.clone()));
        };
        const start=sample(0), phases=[2,4,6].map(sample), end=sample(24);
        tick(0);
        return start.every((p,i)=>phases.some(step=>p.distanceTo(step[i])>.2) &&
            p.distanceTo(end[i])<.001);
    }""")

    # The projected lidar fans lead their carts in both directions. A complete
    # 24-second cycle advances each convoy by one vehicle spacing.
    assert page.evaluate("""() => {
        const {traffic:{carriers,carts},tick}=equipmentQA.plant;
        if(carriers.length!==4 || carts.length!==7 ||
           !carriers.every(c=>c.getObjectByName('Body in white')))return false;
        const fans=carts.map(c=>c.children.find(o=>o.isMesh && o.material.transparent &&
            o.material.map && !o.material.depthWrite && o.position.z>1 && o.position.y<.1));
        if(fans.some(f=>!f))return false;
        const sample=t=>{
            tick(t);
            const world=o=>o.getWorldPosition(o.position.clone());
            return {cars:carriers.map(world),bots:carts.map(world),fans:fans.map(world)};
        };
        const first=sample(0), next=sample(2), mid=sample(10), fast=sample(12), end=sample(24);
        tick(0);
        const forward=first.cars.every((p,i)=>{
            const dz=next.cars[i].z-p.z;
            return dz>0 && dz<fast.cars[i].z-mid.cars[i].z && next.cars[i].x===p.x;
        });
        const directions=new Set();
        const scanned=first.bots.every((p,i)=>{
            const delta=next.bots[i].clone().sub(p);
            const lead=first.fans[i].clone().sub(p);
            directions.add(Math.sign(delta.z));
            return delta.x===0 && lead.z*delta.z>0 && Math.abs(lead.x)<.001 &&
                next.fans[i].clone().sub(first.fans[i]).distanceTo(delta)<.001;
        });
        return forward && scanned && directions.size===2 &&
            ['cars','bots'].every(lane=>first[lane].every(p=>end[lane].some(q=>p.distanceTo(q)<.001)));
    }""")

    page.locator('#cell-map button[data-zone="0"]').click()
    expect(page.locator('#portfolio')).to_have_attribute('data-mode', 'project')
    check_project(0)
    project_eye = camera_position()
    assert factory_eye != project_eye
    # Only the first career period is loaded. Its fixtures occupy their
    # own inspection scene, independent of the assembly cells in the hall.
    assert page.evaluate("""() => {
        const {stations}=equipmentQA;
        return stations.filter(Boolean).length===5 &&
            factoryStops.slice(0,5).every(({index,x,baseY})=>{
                const g=stations[index];
                if(!g)return false;
                const p=g.getWorldPosition(g.position.clone());
                return g.userData.stopIndex===index && Math.abs(p.y-baseY)<.001 &&
                       Math.abs(p.x-x)<.001 && Math.abs(p.z)<.001;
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

    assert page.evaluate('equipmentQA.stations.filter(Boolean).length') == 5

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
    print('PASS assembly cells, robots, optical scanners, body carriers, AMR lidar and traffic loop, lazy fixtures, direct factory/project navigation and framing, all 11 stations, gripper signals, overhead optics, robot layout, nozzle/workpiece alignment, remote SCADA, animated telemetry, charge/discharge reversal, reduced motion')
