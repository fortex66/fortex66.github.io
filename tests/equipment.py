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
            'import {buildRoad,followRoad}', 'import {buildRoad,followRoad,frameRoad,frameBench}').replace(
            "window.dispatchEvent(new CustomEvent('factory-ready'",
            "const indexOf=id=>stops.findIndex(stop=>stop.id===id);"
            "window.equipmentQA={THREE,frameRoad,frameBench,stations,camera,vehicleContact,get road(){return road},"
            "station:id=>stations[indexOf(id)],tool:id=>road.tools[indexOf(id)],"
            "values:()=>[...document.querySelectorAll('#signals .readout b')].map(e=>e.textContent),"
            "at(t){time=t;draw();}};"
            "window.dispatchEvent(new CustomEvent('factory-ready'")
        route.fulfill(response=response, body=source)

    page.route('**/scene-*.js', instrument)
    page.goto(url.rstrip('/')+'/#road', wait_until='networkidle')
    page.wait_for_selector('.webgl-ready')

    # Each machine exposes its own three projected signals in the project view.
    signal_names = {
        'smartfarm': ['GROWER', 'MARKET', 'BUYER'],
        'journey': ['DISCOVER', 'COMMUNITY', 'TRAVEL GROUP'],
        'battery': ['BMS', 'FAN PWM', 'REMOTE'],
        'viewer': ['LS PLC', 'TEMPERATURE', 'SETPOINT'],
        'embedded': ['BOARD', 'FIRMWARE', 'DYE BATH'],
        'water': ['INLET', 'PUMP', 'REMOTE'],
        'process': ['NOZZLE', 'FEEDBACK', 'FLOW'],
        'vision': ['ALIGN', 'X OFFSET', 'FOCUS'],
        'g90': ['ROBOT L', 'LAMP', 'ROBOT R'],
        'local-llm': ['LABVIEW', 'ROUTE', 'LOCAL LLM'],
        'plc-ai': ['GRIPPER', 'PART SENSOR', 'PLC'],
    }
    projects = page.evaluate('factoryStops.map(stop=>stop.id)')
    assert projects == list(signal_names), projects

    def visit(project):
        index = projects.index(project)
        page.evaluate('(i)=>window.dispatchEvent(new CustomEvent("factory-visit",{detail:i}))', index)
        page.wait_for_function("""i => factoryState.mode === 'project' &&
            factoryState.active === i &&
            document.querySelector('#scene-viewport').dataset.currentStation === String(i)""", arg=index)
        page.wait_for_selector('#signals .readout')
        expect(page.locator('#signals .readout span')).to_have_text(signal_names[project])
        values = page.evaluate('equipmentQA.values()')
        assert len(values) == 3 and all(values), (project, values)

    def check_screen(name):
        # A fixed time produces identical telemetry. Rewinding must be deterministic too.
        assert page.evaluate("""name => {
            const panel=equipmentQA.stations[factoryState.active].getObjectByName(name);
            const image=(panel.material?.map ?? panel.children.find(o=>o.material?.map).material.map).image;
            const sample=t=>{equipmentQA.at(t);return image.toDataURL()};
            const first=sample(0),next=sample(2);
            return first!==next && next===sample(2) && first===sample(0);
        }""", name), name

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
                g.userData.stage>=1 && g.userData.stage<=i && g.getObjectByProperty('isMesh',true)))return false;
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

    # A close look at a ROAD bench uses the same equipment and carrier.
    zoom = page.locator('#equipment-zoom')
    expect(zoom).to_have_accessible_name('Zoom in on SmartFarm equipment')
    fixture = page.evaluate("equipmentQA.tool('smartfarm').bench.uuid")
    zoom.click()
    expect(zoom).to_have_attribute('aria-pressed', 'true')
    assert camera_position() != road_eye
    assert page.evaluate("equipmentQA.tool('smartfarm').bench.uuid") == fixture
    assert page.evaluate('equipmentQA.road.vehicle.car.uuid') == vehicle_id
    assert page.evaluate('factoryState.active') == 0
    page.keyboard.press('Escape')
    expect(zoom).to_have_attribute('aria-pressed', 'false')
    assert camera_position() == road_eye
    expect(page.locator('#station-open')).to_be_visible()

    visit('smartfarm')
    project_eye = camera_position()
    assert road_eye != project_eye
    # The university chapter reuses all three initially visible fixtures.
    # Opening the final chapter builds just its five additional machines.
    assert page.evaluate('equipmentQA.stations.filter(Boolean).length') == 3
    visit('plc-ai')
    assert page.evaluate("""() => {
        const {stations}=equipmentQA;
        return stations.filter(Boolean).length===8 &&
            factoryStops.filter(stop=>stop.era==='sl').every(({index,x,baseY})=>{
                const g=stations[index];
                if(!g)return false;
                const p=g.getWorldPosition(g.position.clone());
                return g.userData.stopIndex===index && Math.abs(p.y-baseY)<.001 &&
                       Math.abs(p.x-x)<.001 && Math.abs(p.z)<.001;
            });
    }""")
    check_screen('PLC ladder monitor')
    # The callouts must reflect the same mechanical cycle as the gripper.
    assert page.evaluate("""() => {
        const machine=equipmentQA.station('plc-ai'), part=machine.getObjectByName('Housing');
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
        const probes={
            smartfarm:'Irrigation carriage',journey:'Itinerary flight',battery:'Charge and discharge instruments',
            viewer:'Sample input',embedded:'Output bank',water:'Recirculation pump',
            process:'Retractable dispenser',vision:'Transfer nest',g90:'Photometer carriage',
            'local-llm':'Inference activity','plc-ai':'I/O feedback'
        };
        return tools.every(({bench,operate})=>{
            const name=probes[bench.userData.project];
            const part=bench.getObjectByName(name);
            if(!part)throw Error('Missing '+name);
            const pose=t=>{
                operate(t);
                const p=bench.userData.project==='battery'?part.children[0]:part;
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
        const {tool}=equipmentQA;
        const vision=tool('vision'),dispenser=tool('process'),water=tool('water');
        const clamps=vision.bench.getObjectsByProperty('name','Locating clamp');
        const nest=vision.bench.getObjectByName('Transfer nest');
        const slide=dispenser.bench.getObjectByName('Dispense slide');
        const nozzle=dispenser.bench.getObjectByName('Retractable dispenser');
        const bead=dispenser.bench.getObjectByName('Metered bead').children[0].geometry;
        const poses=['North','South','East','West'].map(direction=>{
            const frame=vision.bench.getObjectByName('Alignment robot '+direction);
            return {arm:frame.getObjectByName('Tool forearm'),samples:new Set()};
        });
        const lens=vision.bench.getObjectByName('Optical module');
        const tanks=water.bench.getObjectsByProperty('name','Vessel sight glass');
        if(clamps.length!==2 || tanks.length!==3)return false;
        const contacted=new Set();
        const depth=[];
        let last=0;
        for(let i=0;i<=160;i++){
            const t=.05*i;
            vision.operate(t);dispenser.operate(t);water.operate(t);
            for(const {arm,samples} of poses)samples.add(arm.quaternion.toArray().join('/'));
            if(i===8 && Math.abs(lens.position.x)>.002)throw Error('Lens off the optical axis at lock');
            if(i===35 && lens.position.y<.7)throw Error('No lens pickup');
            for(const [j,c] of clamps.entries()){
                if(c.position.y>=0)continue;
                if(Math.abs(nest.position.x-(j?1.13:-1.13))>.001)return false;
                contacted.add(j);
            }
            if(Math.abs(slide.position.x-nozzle.position.x)>.001)return false;
            const count=bead.drawRange.count;
            if(count>last && count<bead.index.count){
                const end=bead.parameters.path.getPointAt(count/bead.index.count);
                const tip=nozzle.position.clone().add(new equipmentQA.THREE.Vector3(0,.6175,.647));
                if(end.distanceTo(tip)>.06)throw Error('Dispense path detached from tip');
                depth.push(tip.z);
            }
            last=count;
            // The first two tanks transfer fluid between them.
            const volume=tanks.slice(0,2).reduce((sum,g)=>sum+g.children[0].scale.y,0);
            if(Math.abs(volume-.978)>.001)return false;
        }
        for(const tool of [vision,dispenser,water])tool.operate(0);
        return contacted.size===2 && poses.every(p=>p.samples.size>5) &&
            Math.max(...depth)-Math.min(...depth)>.32;
    }""")
    # The compact instruments replay the same physical cycle and cell scan
    # on a revisit. Sample their canvas textures before the overview closes.
    assert page.evaluate("""() => {
        const {tool}=equipmentQA;
        for(const [id,names] of [
            ['battery',['BMS charge history','BMS cell voltages']],
            ['embedded',['Dye recipe profile','Dye keypad readout']],
            ['water',['Treatment overview','Remote pump feedback']],
            ['vision',['Vision fiducials','Alignment residuals']]
        ]){
            const {bench,operate}=tool(id);
            const screens=names.map(s=>bench.getObjectByName(s).material.map.image);
            const sample=t=>{operate(t);return screens.map(s=>s.toDataURL())};
            const a=sample(0),b=sample(2),c=sample(0);
            if(a.some((data,i)=>data===b[i] || data!==c[i]))throw Error('Screen replay '+id);
        }
        const battery=tool('battery'),probe=battery.bench.getObjectByName('BMS cell scan');
        const positions=new Set();
        for(let i=0;i<12;i++){
            battery.operate((i+.5)/1.5);
            positions.add(probe.position.toArray().join('/'));
        }
        battery.operate(0);
        const dye=tool('embedded'),key=dye.bench.getObjectByName('Recipe increment key');
        dye.operate(14.5);
        const pressed=key.position.z;
        dye.operate(0);
        return positions.size===12 && pressed<key.position.z;
    }""")
    # The overview has loaded all ten feeders. Check continuity on both
    # sides of the handoff in world space, even with skipped animation frames.
    assert page.evaluate("""() => {
        const {road:{vehicle,carrier,tools}}=equipmentQA;
        const saved=carrier.position.z;
        const set=p=>{
            carrier.position.z=8.1-11*p;
            vehicle.update(p);
        };
        for(let i=1;i<=10;i++){
            set(i-1);
            const nest=vehicle.feeds[i].nest;
            const parts=nest.children.slice();
            if(parts.length!==[0,2,4,1,1,2,2,1,2,2,2][i])throw Error('Missing load '+i);
            const position=p=>p.getWorldPosition(p.position.clone());
            const rest=parts.map(position);
            set(i-.280001);
            if(parts.some(p=>p.parent!==nest||!p.visible||!tools[i].supply.visible))return false;
            const ready=parts.map(position);
            set(i-.279999);
            if(parts.some((p,j)=>p.parent!==vehicle.car||!p.visible||
                position(p).distanceTo(ready[j])>.0003))throw Error('Handoff jump '+i);
            set(i);
            if(nest.children.length||parts.some(p=>p.parent!==vehicle.car))return false;
            set(i-1);
            if(parts.some((p,j)=>p.parent!==nest||position(p).distanceTo(rest[j])>1e-6))return false;
        }
        set((8.1-saved)/11);
        return true;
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
                equipmentQA.frameBench(camera,bench,w,h,1);
                const focused=bench.localToWorld(new THREE.Vector3(0,1.3,0)).project(camera);
                const board=sign.getWorldPosition(new THREE.Vector3()).project(camera);
                if(Math.abs(focused.x)>.05 || Math.abs(focused.y)>.3 || board.y<=focused.y ||
                   Math.abs(board.x)>.25 || board.y>.81)throw Error('Equipment framing '+stop.id);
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

    visit('local-llm')
    check_screen('Live site layout')
    assert page.evaluate('''() => {
        const {station,at,values}=equipmentQA;
        const marker=station('local-llm').getObjectByName('Sample route position');
        at(0);const p=marker.position.clone(),start=values();
        at(4);const end=values();
        return p.distanceTo(marker.position)>.2 && start.every((item,i)=>item!==end[i]);
    }''')
    # Lamps sit between the two robot bases; four vision robots face the fixture.
    visit('g90')
    assert page.evaluate('''() => {
        const g=equipmentQA.station('g90'),lamp=g.getObjectByName('automotive-headlamp');
        const left=g.getObjectByName('lamp-robot-left'),right=g.getObjectByName('lamp-robot-right');
        const beams=lamp.getObjectsByProperty('name','headlamp-beam');
        if(!(left.position.x<lamp.position.x && lamp.position.x<right.position.x) ||
           !g.getObjectByName('beam-pattern') || beams.length!==6)return false;
        const {bench,operate}=equipmentQA.tool('g90'),meter=bench.getObjectByName('Photometer carriage');
        const field=t=>{
            operate(t);equipmentQA.at(t);
            const brightest=beams.reduce((a,b)=>a.material.opacity>b.material.opacity?a:b);
            return [meter.position.x,brightest.position.x];
        };
        const start=field(0),end=field(1.5);
        return end[0]-start[0]>1 && end[1]-start[1]>.8 &&
               JSON.stringify(start)===JSON.stringify(field(0));
    }''')
    page.screenshot(path=str(out/'lamp.png'))
    visit('vision')
    assert page.evaluate('''() => {
        const robots=equipmentQA.station('vision').children.filter(o=>o.name.startsWith('vision-robot-'));
        return robots.length===4 && robots.every(robot=>{
            const inward=robot.position.clone().setY(0).normalize().negate();
            const reach=inward.clone().set(1,0,0).applyQuaternion(robot.quaternion);
            return reach.dot(inward)>.99;
        });
    }''')
    # The overhead optical axis intersects the shared fixture from above the arms.
    assert page.evaluate('''() => {
        const g=equipmentQA.station('vision'),camera=g.getObjectByName('overhead-vision-camera');
        const target=camera.position.clone().set(0,1.19,0).sub(camera.position).normalize();
        const axis=target.clone().set(0,0,1).applyQuaternion(camera.quaternion);
        g.updateWorldMatrix(true,true);
        const lens=g.getObjectByName('overhead-camera-lens');
        const point=g.worldToLocal(lens.getWorldPosition(lens.position.clone()));
        return axis.dot(target)>.999 && point.y>2.2;
    }''')
    check_screen('alignment-microscope')
    check_screen('alignment-feedback')
    assert page.evaluate('''() => {
        const {station,at,values}=equipmentQA;
        const g=station('vision');
        const jaws=g.getObjectsByProperty('name','Chuck gripper');
        const chuck=g.getObjectByName('alignment-lens-chuck');
        const pose=t=>{
            at(t);
            return [chuck,...jaws].map(o=>o.getWorldPosition(o.position.clone()));
        };
        const a=pose(3.54);
        if(jaws.length!==2||values()[0]!=='Shot 1/4')return false;
        const b=pose(3.59),c=pose(4.35);
        return values()[0]==='Shot 2/4' && a.every((point,i)=>
            point.distanceTo(b[i])<1e-6 && point.distanceTo(c[i])>.01);
    }''')
    assert page.evaluate('''() => {
        const {station,tool,at,values}=equipmentQA;
        const chuck=station('vision').getObjectByName('alignment-lens-chuck');
        const {bench,operate}=tool('vision'),nest=bench.getObjectByName('Transfer nest');
        const pose=t=>{
            at(t);operate(t);
            const [phase,dx,focus]=values();
            return {phase,offset:parseFloat(dx),focus:parseInt(focus),x:chuck.position.x,slide:nest.position.x};
        };
        const start=pose(0),locked=pose(.4),exchange=pose(1.5);
        return start.phase==='Align' && locked.phase==='Lock' && exchange.phase==='Load' &&
            locked.offset<start.offset && locked.focus>start.focus && locked.x<start.x &&
            locked.slide===0 && Math.abs(exchange.slide)>1;
    }''')
    page.screenshot(path=str(out/'vision-desktop.png'))
    page.set_viewport_size({'width':390,'height':844})
    page.screenshot(path=str(out/'vision-mobile.png'))
    visit('plc-ai')
    page.screenshot(path=str(out/'plc-mobile.png'))
    page.set_viewport_size({'width':1000,'height':700})
    # The dispensing tip remains above the workpiece throughout its sweep.
    visit('process')
    check_screen('dispensing-controller')
    assert page.evaluate('''() => {
        const g=equipmentQA.station('process'),tip=g.getObjectByName('dispensing-stream');
        const nozzle=g.getObjectByName('dispensing-nozzle');
        return [0,3,9].every(t=>{
            equipmentQA.at(t);g.updateWorldMatrix(true,true);
            const local=g.worldToLocal(tip.getWorldPosition(tip.position.clone()));
            const values=equipmentQA.values();
            return local.x>-.76 && local.x<.36 && local.z>-.17 && local.z<.57 &&
                Math.abs(local.y-1.035)<.03 && tip.visible===(Number(values[2])>0) &&
                (tip.visible?nozzle.position.y<1.7:nozzle.position.y>1.8);
        });
    }''')
    # Large SCADA display is in front of treatment vessels, with a separate remote terminal.
    visit('water')
    assert page.evaluate('equipmentQA.stations.filter(g=>g?.visible).length') == 3
    assert page.evaluate('''() => {
        const g=equipmentQA.station('water'),monitor=g.getObjectByName('scada-supervisory-monitor');
        const tanks=g.children.filter(o=>o.name==='water-treatment-vessel');
        return tanks.length===3 && tanks.every(o=>o.position.z<monitor.position.z)
            && !!g.getObjectByName('remote-control-terminal');
    }''')
    check_screen('scada-supervisory-monitor')
    check_screen('remote-control-terminal')
    assert page.evaluate('''() => {
        const {station,tool,at,values}=equipmentQA;
        const gauges=station('water').getObjectsByProperty('name','tank-level-indicator');
        const {bench,operate}=tool('water');
        const glasses=bench.getObjectsByProperty('name','Vessel sight glass');
        const pumps=bench.getObjectsByProperty('name','Recirculation pump');
        return pumps.length===2 && gauges.length===3 && [0,1,3,10].every((t,i)=>{
            at(t);operate(t);
            const [inlet,pump,command]=values();
            const angles=pumps.map(o=>o.rotation.z);
            operate(t+.1);
            for(const [j,rotor] of pumps.entries()){
                const expected=pump==='P-0'+(j+1)?-.51:0;
                if(Math.abs(rotor.rotation.z-angles[j]-expected)>1e-6)
                    throw Error('Pump motion disagrees with PLC at '+t);
            }
            operate(t);
            return inlet===Math.round(gauges[0].scale.y*100)+'%' &&
                pump===['P-02','P-01','P-01','P-02'][i] &&
                command===['Write','ACK','Online','ACK'][i] &&
                glasses.every((g,j)=>Math.abs(g.children[0].scale.y-gauges[j].scale.y)<.001);
        });
    }''')
    visit('viewer')
    check_screen('Trend monitor')
    visit('embedded')
    check_screen('Dye cycle controller')
    check_screen('Dye recipe profile')
    assert page.evaluate("""() => [0,5,9,14.5].map(t=>{
        equipmentQA.at(t);return equipmentQA.values()[1];
    })""") == ['Heat','Hold','Cool','Edit']
    visit('journey')
    assert page.evaluate('equipmentQA.stations.filter(Boolean).length') == 11
    visit('battery')
    check_screen('battery-live-monitor')
    # Charge direction changes while both fan models track the same PWM cycle.
    assert page.evaluate('''() => {
        const {station,tool,at,values}=equipmentQA;
        const dot=station('battery').getObjectByName('charge-discharge-current');
        const fan=station('battery').getObjectByName('bms-pwm-impeller');
        const {bench,operate}=tool('battery'),blower=bench.getObjectByName('PWM cooling fan');
        const sample=t=>{
            at(t);operate(t);
            if(Math.abs(fan.rotation.z-blower.rotation.z)>.001)throw Error('Fan desynchronised');
            return values();
        };
        const charge=sample(1),position=dot.position.clone(),color=dot.material.color.getHex();
        const discharge=sample(9);
        return position.distanceTo(dot.position)>.2 && color!==dot.material.color.getHex() &&
            charge[2]==='Charge' && discharge[2]==='Discharge' && charge[1]!==discharge[1];
    }''')
    # Reduced motion keeps all of these animations frozen until explicitly enabled.
    assert page.locator('#motion-toggle').get_attribute('aria-pressed')=='true'
    before=page.locator('canvas').screenshot()
    page.wait_for_timeout(300)
    assert before==page.locator('canvas').screenshot()
    assert not errors, errors
    browser.close()
    print('PASS motion and replay on 11 left benches, paired project signs, one vehicle, reversible assembly, optical gauge, hoists, door and wheel fixtures, robots, overhead continuity, lazy project fixtures, gripper signals, overhead optics, robot layout, nozzle/workpiece alignment, remote SCADA, animated telemetry, charge/discharge reversal, reduced motion')
