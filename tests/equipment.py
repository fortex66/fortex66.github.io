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
    # Three.js reports shader compile/link failures to the console even when
    # the render loop continues and the surrounding interface remains usable.
    def check_graphics(message):
        if message.type == 'error' and ('WebGL' in message.text or 'THREE.' in message.text):
            errors.append(message.text)

    page.on('console', check_graphics)

    def instrument(route):
        response = route.fetch()
        source = response.text().replace(
            'import {buildRoad,followRoad}', 'import {buildRoad,followRoad,frameRoad}').replace(
            "window.dispatchEvent(new CustomEvent('factory-ready'",
            "window.equipmentQA={THREE,frameRoad,stations,camera,vehicleContact,get road(){return road},at(t){time=t;draw();}};"
            "window.dispatchEvent(new CustomEvent('factory-ready'")
        route.fulfill(response=response, body=source)

    page.route('**/scene-*.js', instrument)
    page.goto(url.rstrip('/')+'/#road', wait_until='networkidle')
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

    expect(page.locator('#portfolio')).to_have_attribute('data-mode', 'road')
    page.wait_for_function('() => !!window.equipmentQA?.road')
    road_eye = page.evaluate('equipmentQA.camera.position.toArray()')
    assert page.evaluate('equipmentQA.stations.filter(Boolean).length') == 3

    # A single shell receives real part meshes. Sample the model directly so
    # rewind, intermediate travel and repeated visits need no extra GPU frames.
    assert page.evaluate("""() => {
        const {carrier,vehicle}=equipmentQA.road, {car}=vehicle;
        const shell=car.getObjectByName('Body in white');
        if(!shell || car.parent!==carrier || carrier.name!=='Assembly carrier' ||
           Math.abs(carrier.position.x)>.001 || Math.abs(carrier.position.z-8.1)>.001)return false;
        const fitted=()=>car.children.filter(g=>g.visible && g.userData.stage);
        if(fitted().length)return false;
        const poses=[];
        for(let i=0;i<=10;i++){
            vehicle.update(i);
            const groups=fitted();
            const stages=new Set(groups.map(g=>g.userData.stage));
            if(stages.size!==i || !groups.every(g=>Number.isInteger(g.userData.stage) &&
                g.userData.stage>=1 && g.userData.stage<=i && g.children.some(c=>c.isMesh)))return false;
            poses.push(groups.map(g=>[g.uuid,...g.position.toArray()]));
        }
        if(!['Front wheels','Rear wheels'].every(name=>fitted().filter(g=>g.name===name).length===2))return false;
        for(let i=10;i>0;i--){
            const part=fitted().find(g=>g.userData.stage===i), end=part.position.clone();
            vehicle.update(i-.15);
            if(!part.visible || part.position.distanceTo(end)<.01)return false;
            vehicle.update(i-1);
            const pose=fitted().map(g=>[g.uuid,...g.position.toArray()]);
            if(JSON.stringify(pose)!==JSON.stringify(poses[i-1]))return false;
        }
        return shell.visible && shell.parent===car && vehicle.car===car;
    }""")
    vehicle_id = page.evaluate('equipmentQA.road.vehicle.car.uuid')

    visit(0)
    project_eye = camera_position()
    assert road_eye != project_eye
    # Opening the first chapter builds its two remaining fixtures and
    # transfers the five models from the line to the inspection bench.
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
    # The same carrier travels to the final bay and back. The middle bay
    # must remain selected when switching from ROAD to its overhead view.
    def check_car(index):
        assert page.evaluate("""([index,uuid]) => {
            equipmentQA.at(0);
            const {vehicle:{car},carrier}=equipmentQA.road;
            const stages=new Set(car.children.filter(g=>g.visible && g.userData.stage)
                .map(g=>g.userData.stage));
            return factoryState.active===index && car.uuid===uuid && car.parent===carrier &&
                carrier.visible && Math.abs(carrier.position.x)<.001 &&
                Math.abs(carrier.position.z-(8.1-11*index))<.001 && stages.size===index &&
                [...stages].every(s=>s<=index);
        }""", [index,vehicle_id]), index

    for index in [10,5]:
        page.evaluate("i=>show('road',i,false)",index)
        check_car(index)
    page.locator('.mode-nav [data-mode=factory]').click()
    expect(page.locator('#portfolio')).to_have_attribute('data-mode', 'factory')
    check_car(5)
    assert page.evaluate("""() => {
        // Sample the same clock used by ROAD, with every bench already
        // prepared by OVERVIEW. Rewinding must restore each moving part.
        const {tools}=equipmentQA.road;
        const probes=['I/O feedback','Inference activity','Photometer carriage',
            'Transfer nest','Retractable dispenser','Recirculation pump','Output bank',
            'Sample input','Charge and discharge instruments','Itinerary flight','Irrigation carriage'];
        return probes.every((name,i)=>{
            const {bench,operate}=tools[i];
            const part=bench.getObjectByName(name);
            if(!part)throw Error('Missing '+name);
            const pose=t=>{
                operate(t);
                const p=i===8?part.children[0]:part;
                const values=[...p.position.toArray(),...p.quaternion.toArray(),...p.scale.toArray()];
                if(!values.every(Number.isFinite))throw Error('Invalid pose for '+name);
                return values.join('/');
            };
            const start=pose(0);
            if([.38,1.62,2.75,8.35].every(t=>pose(t)===start)||pose(0)!==start)
                throw Error('Motion or replay failed for '+name);
            return true;
        });
    }""")
    # The left-side mechanisms must stay registered to their fixtures when
    # revisiting a bay, including the two outer alignment positions.
    assert page.evaluate("""() => {
        const {tools}=equipmentQA.road;
        const vision=tools[3],dispenser=tools[4],water=tools[5];
        const clamps=vision.bench.getObjectsByProperty('name','Locating clamp');
        const nest=vision.bench.getObjectByName('Transfer nest');
        const slide=dispenser.bench.getObjectByName('Dispense slide');
        const nozzle=dispenser.bench.getObjectByName('Retractable dispenser');
        const tanks=water.bench.getObjectsByProperty('name','Vessel sight glass');
        if(clamps.length!==2 || tanks.length!==2)return false;
        const contacted=new Set();
        for(let i=0;i<=160;i++){
            const t=.05*i;
            vision.operate(t);dispenser.operate(t);water.operate(t);
            for(const [j,c] of clamps.entries()){
                if(c.position.y>=0)continue;
                if(Math.abs(nest.position.x-(j?1.13:-1.13))>.001)return false;
                contacted.add(j);
            }
            if(Math.abs(slide.position.x-nozzle.position.x)>.001)return false;
            const volume=tanks.reduce((sum,g)=>sum+g.children[0].scale.y,0);
            if(Math.abs(volume-.978)>.001)return false;
        }
        for(const tool of [vision,dispenser,water])tool.operate(0);
        return contacted.size===2;
    }""")
    assert page.evaluate("""() => {
        const {stations,road:{bays,tools,carrier,planCamera}}=equipmentQA;
        if(bays.length!==11 || tools.filter(Boolean).length!==11 ||
           stations.filter(Boolean).length!==11)return false;
        let root=carrier, fleet=[];
        while(root.parent)root=root.parent;
        root.traverse(o=>{
            if(/^(Assembly carrier|Body carrier|Parts AMR)/.test(o.name))fleet.push(o);
        });
        if(fleet.length!==1 || fleet[0]!==carrier)return false;
        const onScreen=node=>{
            const p=node.getWorldPosition(node.position.clone()).project(planCamera);
            return Math.abs(p.x)<1 && Math.abs(p.y)<1 && Math.abs(p.z)<1;
        };
        if(!onScreen(carrier) || planCamera.getWorldDirection(carrier.position.clone()).y>-.85)return false;
        return bays.every((bay,i)=>{
            if(!stations[i].visible || stations[i].parent!==bay || !onScreen(bay))return false;
            // Both sides must show the same project. Test the actual meshes
            // and signs, including the last rack beside the delivery gate.
            const {THREE,frameRoad}=equipmentQA;
            const {group,tick,bench}=tools[i], stop=factoryStops[i];
            const sign=root.getObjectByName('Sign · '+stop.title);
            if(!sign || !bench.visible || bench.userData.project!==stop.id ||
               bench.position.x>=0 || bay.position.x<=0 || !onScreen(bench))return false;
            const bounds=new THREE.Box3().setFromObject(bench,true);
            if(bounds.max.x>-2.8 || bounds.min.y<-.01 || bounds.max.y<2.3 ||
               bounds.max.y>3.65 || Math.abs(bench.position.z-bay.position.z)>4)return false;
            const camera=new THREE.PerspectiveCamera();
            for(const [w,h] of [[1440,900],[390,844],[844,390]]){
                frameRoad(camera,{position:i,travel:0,finish:i===10?1:0},w,h,h>w);
                const title=sign.getWorldPosition(new THREE.Vector3()).project(camera);
                const machine=bounds.getCenter(new THREE.Vector3()).project(camera);
                if(!(title.y>machine.y && title.y<.88 && machine.y>-.6 &&
                     title.x>-.92 && title.x<-.2 && machine.x>-.92 && machine.x<-.2))return false;
            }
            if(!group.visible || !onScreen(group))return false;
            const find=name=>group.getObjectByName(name);
            const heads=group.children.filter(o=>o.name==='Tool spindle');
            if(i===0){
                const arch=find('Inspection arch');
                if(!arch||heads.length)return false;
                tick(0,0);const z=arch.position.z;
                tick(0,2);
                if(arch.position.z===z)return false;
                tick(-8,2);
                return arch.position.y>3 && find('Side scanners').position.z===arch.position.z;
            }
            // Verify the endpoints of the actual moving tools, including
            // the mirrored fixture and the gripper on the overhead bridge.
            for(const offset of [0,1.4,0]){
                const [x,y,z]=equipmentQA.vehicleContact(i,i-offset/11);
                const contact=[x,y+.66,-z];
                tick(offset,0,contact,0,i);
                const target=group.position.clone().set(0,contact[1],group.position.z+offset-z);
                if([3,4,7].includes(i)){
                    const gripper=find('Vacuum gripper');
                    if(heads.length || !gripper || !find('Hoist carriage') ||
                        gripper.getWorldPosition(target.clone()).distanceTo(target)>.002)return false;
                }else if([5,8,9].includes(i)){
                    const name=i===5?'Door vacuum frame':'Five-spindle nutrunner';
                    if(heads.length || group.children.length!==2)return false;
                    for(const side of group.children){
                        const tip=side.getObjectByName(name).getWorldPosition(target.clone());
                        target.x=x*side.scale.x;
                        if(tip.distanceTo(target)>.002)return false;
                    }
                }else{
                    if(heads.length!==2 || !find('Shoulder') || !find('Elbow'))return false;
                    for(const head of heads){
                        const tip=head.localToWorld(target.clone().set(0,-.52,0));
                        target.x=x*Math.sign(tip.x);
                        if(tip.distanceTo(target)>.002)return false;
                    }
                }
            }
            return true;
        });
    }""")
    page.locator('.mode-nav [data-mode=road]').click()
    expect(page.locator('#portfolio')).to_have_attribute('data-mode', 'road')
    check_car(5)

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
    assert page.evaluate('equipmentQA.stations.filter(g=>g?.visible).length') == 3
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
    print('PASS motion and replay on 11 left benches, paired project signs, one vehicle, reversible assembly, optical gauge, hoists, door and wheel fixtures, robots, overhead continuity, lazy project fixtures, gripper signals, overhead optics, robot layout, nozzle/workpiece alignment, remote SCADA, animated telemetry, charge/discharge reversal, reduced motion')
