import * as THREE from '../vendor/three.module.min.js';

const {clamp,lerp,smoothstep}=THREE.MathUtils;
const pitch=11;
const bayZ=i=>5-i*pitch;
const bayX=8.82;
const carrierZ=i=>bayZ(i)+3.1;
const planCenterZ=count=>bayZ((count-1)/2)+1.55;
const assemblyX=-9.14;

// Carrier and camera sample the same damped coordinate. Integrating the
// critically damped response analytically also handles a mid-flight reversal.
export function followRoad(start,last){
  let position=start,velocity=0,travel=0,finish=start===last?1:0;
  let target=start,express=false;
  return {
    get finish(){return finish;},
    get travel(){return travel;},
    get position(){return position;},
    advance(goal,dt,instant,dragging){
      goal=clamp(goal,0,last);
      if(instant){
        target=position=goal;
        finish=goal===last?1:0;
        velocity=travel=0;express=false;
        return false;
      }
      // Give a single fitting about 0.8 s in the last 28% of a bay.
      // Keep long, explicit jumps (e.g. End) on the faster response.
      const error=position-goal;
      if(goal!==target){
        express=!dragging&&Math.abs(error)>1.25;
        target=goal;
      }
      const omega=dragging?8:express?6.35/Math.max(1,Math.sqrt(Math.abs(error))):2.85;
      const offset=(velocity+omega*error)*dt;
      const decay=Math.exp(-omega*dt);
      position=clamp(goal+(error+offset)*decay,0,last);
      velocity=(velocity-omega*offset)*decay;
      // Look farther down the lane while moving. Filter speed independently
      // so a jump over several stops never bobs once for every missed bay.
      const speed=smoothstep(Math.abs(velocity),.05,1.5);
      travel=lerp(travel,speed,1-Math.exp(-dt*8));
      // Only the inspection booth uses the three-quarter view. The bumper
      // tools release at the preceding bay, independently of the camera.
      const reveal=smoothstep(position,last-.075,last-.018);
      finish=lerp(finish,reveal,1-Math.exp(-dt*6.8));
      if(Math.abs(finish-reveal)<.001)finish=reveal;
      if(finish===reveal&&Math.abs(position-goal)<.002&&Math.abs(velocity)<.005&&travel<.001){
        position=goal;velocity=travel=0;return false;
      }
      return true;
    }
  };
}

// Travel behind the carrier for the whole route. A small turn at each
// stop gives the project under the hanging sign more room in the frame.
export function frameRoad(camera,dolly,w,h,portrait){
  const {position:progress,travel:passing,finish=0}=dolly;
  const narrow=1-smoothstep(w/h,.55,1.5);
  const z=carrierZ(progress);
  const x=lerp(-1.54+.3*passing,-4.3,finish);
  const height=lerp(4.7+1.37*narrow+.16*passing,3.7+narrow,finish);
  const behind=lerp(9.8-.27*narrow,7.85,finish);
  const yaw=lerp(.079-.023*narrow-.011*passing,.357+.03*narrow,finish);
  const tilt=lerp(.236+.06*narrow+.008*passing,.221+.11*narrow,finish);
  const focal=Math.min(w*lerp(.561+.033*narrow,.625,finish),h*1.106)*(1-.02*passing);
  camera.clearViewOffset();
  camera.aspect=w/h;
  camera.near=.16;camera.far=196;
  camera.position.set(x,height,z+behind);
  camera.rotation.set(-tilt,-yaw,0,'YXZ');
  camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(.5*h/focal));
  if(portrait)camera.setViewOffset(w,h,0,-.019*h,w,h);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return z;
}

// Move through the same hall rather than swapping in a second model. The
// shallow angle exposes the front instruments and the depth of the fixture.
export function frameBench(camera,bench,w,h,amount){
  const u=smoothstep(amount,0,1);
  const yaw=bench.rotation.y-.26, distance=6.2;
  const pos=bench.position;
  camera.position.x=lerp(camera.position.x,pos.x+distance*Math.sin(yaw),u);
  camera.position.z=lerp(camera.position.z,pos.z+distance*Math.cos(yaw),u);
  camera.position.y=lerp(camera.position.y,4.16,u);
  camera.rotation.x=lerp(camera.rotation.x,-.224,u);
  camera.rotation.y=lerp(camera.rotation.y,yaw,u);
  const focal=Math.min(w*.935,h*.853);
  camera.fov=lerp(camera.fov,THREE.MathUtils.radToDeg(2*Math.atan(.5*h/focal)),u);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function fitOut(hall,kit,stops){
  const {box,mesh,geom,standard,texture,steel,shell,trim,black,light,orange}=kit;
  const navy=standard(0x14345c,.43,.36);
  const zinc=standard(0x75889b,.48,.43);
  const rail=standard(0x12589b,.3,.32);
  const pale=standard(0xb7c6d2,.25,.44);
  const gold=standard(0xffb900,.14,.43);
  const fixed=new THREE.Group();hall.add(fixed);
  const green=new THREE.MeshBasicMaterial({color:0x65ffd3,toneMapped:false});
  const tab=geom('bay-number',()=>new THREE.PlaneGeometry(.75,.52));
  const shadow=new THREE.MeshBasicMaterial({
    map:texture((c,w,h)=>{
      c.fillStyle='#00061312';
      for(let i=0;i<30;i++){
        c.beginPath();c.roundRect(i,i,w-2*i,h-2*i,22);c.fill();
      }
    },128,128),transparent:true,depthWrite:false
  });
  const floor=geom('bay-floor',()=>new THREE.PlaneGeometry());
  const bays=[];
  // Fixed services stay in place while nearby machines are prepared.
  for(let i=0;i<stops.length;i++){
    const bay=new THREE.Group();
    bay.position.set(bayX,0,bayZ(i));
    bay.rotation.y=-Math.PI/2;
    fixed.add(bay);
    const part=(...args)=>box(bay,...args);
    for(const x of [-4.57,4.57]){
      part(.15,4.3,.17,zinc,x,2.15,-2.8);
      part(.29,.14,.32,black,x,.072,-2.8);
      part(.113,2,.113,gold,x,1,-2);
    }
    for(const y of [.4,1.74,3.05,4.24])part(9.07,.11,.123,trim,0,y,-2.89);
    for(let j=-2;j<=2;j++){
      part(1.77,3.88,.107,zinc,j*1.81,2.06,-3);
      part(1.73,1.02,.106,navy,j*1.81,3.51,-2.935);
      part(1.32,.064,.154,light,j*1.81,3.91,-2.874);
    }
    // The two rows share the same wall panels.
    const panels=bay.clone();
    panels.position.set(assemblyX-1.25,0,bayZ(i));
    panels.rotation.y=Math.PI/2;
    fixed.add(panels);
    // Rear service cabinets, power trunking and floor markings behind the
    // left benches keep their footprints readable in the roof cutaway.
    for(const s of [-1,1]){
      const x=s*3.45;
      box(panels,1.21,2.31,.92,trim,x,1.16,-1.29);
      box(panels,1.11,2.06,.045,zinc,x,1.19,-.81);
      box(panels,.068,.49,.086,black,x+.428,1.22,-.75);
      for(let k=0;k<4;k++)box(panels,.69,.048,.06,trim,x,1.7+.085*k,-.761);
      for(const d of [-1,1]){
        box(panels,1.38,.008,.081,gold,s*3.64,.024,.93+d*3.76);
        box(panels,.081,.008,1.42,gold,s*4.29,.024,.93+d*3.09);
      }
    }
    box(panels,5.76,.33,.59,trim,0,.216,-1.41);
    box(panels,5.76,.065,.46,rail,0,.41,-1.42);
    const ownPortal=stops[i].id==='plc-ai';
    const cabinets=ownPortal?[]:stops[i]?.id==='water'?[-4.27]:[-4.27,4.27];
    for(const x of cabinets){
      part(.81,.145,.89,trim,x,.083,-.12);
      part(.798,2.32,.854,pale,x,1.3,-.12);
      part(.757,2.257,.071,shell,x,1.305,.34);
      part(.64,.525,.085,trim,x,1.86,.399);
      part(.49,.03,.021,green,x,1.93,.449);
      part(.33,.02,.021,zinc,x-.08,1.84,.449);
      part(.096,.12,.08,orange,x+.17,1.4,.407);
      for(let k=0;k<6;k++)part(.39,.029,.014,trim,x,.4+.058*k,.38);
      part(.07,.59,.07,black,x,2.74,-.23);
      part(.132,.183,.132,green,x,2.97,-.23);
      part(.132,.125,.132,orange,x,3.127,-.23);
    }
    const shade=mesh(bay,floor,shadow,0,.016,0);
    shade.scale.set(11.3,6.4,1);shade.rotation.x=-Math.PI/2;
    const opposite=shade.clone();
    opposite.position.set(assemblyX,.016,bayZ(i));
    opposite.scale.set(8.75,9.76,1);
    fixed.add(opposite);
    if(!ownPortal){
      const span=3.79;
      for(const x of [-span,span]){
        part(.154,4.34,.21,navy,x,2.17,-.32);
        part(.072,3.36,.035,steel,x,2.179,-.203);
        part(.25,.28,.36,trim,x,.15,-.32);
        part(.22,.22,.46,zinc,x,4.23,-.13);
      }
      part(7.87,.34,.49,navy,0,4.34,-.19);
      part(7.79,.037,.52,rail,0,4.497,-.18);
      part(7.32,.052,.15,light,0,4.132,-.08);
      part(.92,.63,.077,trim,3.32,4.309,.098);
      if(i<stops.length){
        const map=texture((c,w,h)=>{
          c.fillStyle='#0a1b31';c.fillRect(0,0,w,h);
          c.fillStyle='#ecf8ff';c.font='500 132px Arial';
          c.textAlign='center';c.fillText(String(i+1).padStart(2,'0'),w/2,144);
        },256,180);
        mesh(bay,tab,new THREE.MeshBasicMaterial({map,toneMapped:false}),3.32,4.309,.14);
      }
    }
    if(i<stops.length){
      const socket=new THREE.Group();
      socket.position.copy(bay.position);
      socket.rotation.y=bay.rotation.y;
      hall.add(socket);bays.push(socket);
    }
  }
  fixed.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  kit.batchStatic(fixed);
  return bays;
}

// The plan is a second camera on the same line. One bay pitch maps to
// one accessible button along the long edge in either orientation.
export function framePlan(camera,rect,w,h,portrait,count){
  const scale=(portrait?rect.height:rect.width)/(count*pitch);
  const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  camera.left=-x/scale;camera.right=(w-x)/scale;
  camera.top=y/scale;camera.bottom=(y-h)/scale;
  const z=planCenterZ(count);
  camera.position.set(42,132,z);
  camera.up.set(0,portrait?0:1,portrait?1:0);
  camera.lookAt(0,0,z);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

function planFloor(kit,count){
  const {box,batchStatic,graphite,trim,steel,light}=kit;
  const floor=new THREE.Group();
  const length=count*pitch,mid=planCenterZ(count);
  const yellow=new THREE.MeshBasicMaterial({color:0xffb838});
  const lane=new THREE.MeshBasicMaterial({color:0x45617c});
  const pad=new THREE.MeshBasicMaterial({color:0x24364a});
  box(floor,27.7,.28,length,trim,0,-.16,mid);
  box(floor,10.35,.035,length,lane,0,-.018,mid);
  for(const x of [-5.15,5.15]){
    box(floor,.119,.02,length,yellow,x,.01,mid);
    box(floor,.119,.02,length,steel,x*.334,.01,mid);
  }
  for(let i=0;i<count;i++){
    const z=bayZ(i)+1.55;
    for(const s of [-1,1]){
      box(floor,8.14,.028,10.78,pad,s*9.45,-.008,z);
      box(floor,.21,.028,10.78,graphite,s*13.65,.008,z);
      box(floor,.073,.04,3.42,light,s*13.63,.02,z);
    }
    for(let k=-3;k<=3;k++)box(floor,.075,.02,.68,light,0,.011,z+1.54*k);
  }
  batchStatic(floor);
  return floor;
}

export function buildRoad(renderer,kit,builders,stops){
  const {buildWorks,buildCarrier,buildVehicle,vehicleContact,buildAisle,buildSupply,buildLineArms,buildGantry,buildFitter}=builders;
  const count=stops.length,apron=count-6;
  const hall=new THREE.Scene();
  const background=new THREE.Color(0x40516a);
  const fog=new THREE.FogExp2(0x40516a,.009);
  hall.add(new THREE.HemisphereLight(0xd8ebff,0x4b5e76,1.67));
  const sun=new THREE.DirectionalLight(0xffffff,2.35);
  sun.position.set(-4,9,7);hall.add(sun);
  const building=new THREE.Group();hall.add(building);
  const door=buildWorks(building,kit,apron);
  const yard=new THREE.Group();
  hall.add(yard);
  const horizon=new THREE.Color(0xa8c0d6);
  const outdoorFog=new THREE.FogExp2(horizon,.0031);
  function prepareYard(){
    if(yard.children.length)return;
    builders.buildExterior(yard,kit,door.z);
    builders.buildSky(yard);
  }
  const indicate=builders.buildLineServices(building,kit,stops,carrierZ);
  const vehicle=buildVehicle(kit);
  const carrier=buildCarrier(hall,kit,vehicle.car);
  const {reflect,stamp}=buildAisle(renderer,hall,kit,carrier,apron,building);
  const line=new THREE.Group();hall.add(line);
  const bays=fitOut(line,kit,stops);
  const prepareBench=buildSupply(line,kit,builders);
  // Tooling follows the physical assembly sequence, independent of the
  // project models displayed along the right side of the hall.
  const machines=[
    buildGantry,buildLineArms,buildLineArms,buildGantry,buildGantry,
    buildFitter,buildLineArms,buildGantry,buildFitter,buildFitter,buildLineArms
  ];
  const tools=[];
  function prepareTools(i){
    const group=new THREE.Group(),auxiliary=new THREE.Group(),supply=new THREE.Group();
    group.position.z=auxiliary.position.z=supply.position.z=carrierZ(i);
    line.add(group,auxiliary,supply);
    // Inspection has its own pair of wrist cameras but no further fitting,
    // contact point or feeder. Its two project benches are still interactive.
    const final=i===count-1;
    if(!final)vehicle.prepareFeed(i,supply,pitch);
    tools[i]={group,supply,...prepareBench(stops[i],bayZ(i)),auxiliary,
      tick:final?null:machines[i](group,kit,i),
      inspect:builders.buildAuxiliaryArms(auxiliary,kit,i,final)};
    stamp(group);stamp(auxiliary);stamp(tools[i].bench);
  }
  function place(i,station){
    const socket=bays[i];
    if(station.parent===socket)return;
    socket.add(station);
    // The PLC and SCADA skids have integral floor stands. The other
    // models share the same feet below their fixture origin.
    const {id}=stops[i],plc=id==='plc-ai',water=id==='water',lamp=id==='countryman';
    const size=plc||lamp?1.08:water?1.07:1.14;
    station.scale.setScalar(size);
    station.position.set(plc ? -.25 : 0, plc||water ? .01 : .65*size, plc ? .34 : .63);
    station.rotation.y=plc ? .34 : lamp ? .42 : .12;
  }
  const planCamera=new THREE.OrthographicCamera(-1,1,1,-1,.5,260);
  // The orbit aims at the hall before the map is measured for its final
  // dissolve. This also covers a first visit directly to the exit booth.
  planCamera.position.z=planCenterZ(count);
  let floor,lastMirror=-1;
  function draw(camera,w,h,portrait,dolly,time,optics,quality,moving,{overview:plan,shot,mapRect,delivered,focus,zoom,finalInspection}){
    const progress=dolly.position;
    building.visible=!plan;
    // Once the shutter has shut, the entire production line is occluded.
    line.visible=!shot||shot.distance<28.1||shot.gate>0;
    yard.visible=!!shot;
    if(shot){
      prepareYard();
      const outside=smoothstep(shot.t,0,3.8);
      outdoorFog.color.copy(fog.color).lerp(horizon,outside);
      outdoorFog.density=lerp(fog.density,.0031,outside);
    }
    door(shot?.gate||0);
    if(!plan)indicate(progress);
    hall.background=plan?null:background;
    hall.fog=plan?null:shot?outdoorFog:fog;
    carrier.visible=!(plan&&delivered);
    carrier.position.z=carrierZ(progress);
    for(let i=0;i<count;i++){
      const visible=!!plan||(i>=progress-1.02&&i<=progress+3.5);
      if(visible&&!tools[i])prepareTools(i);
      if(!tools[i])continue;
      const {group,auxiliary,supply,bench}=tools[i];
      group.visible=auxiliary.visible=supply.visible=bench.visible=visible;
    }
    vehicle.update(progress);
    carrier.userData.dispatch(shot?.lower||0,shot?.distance||0);
    vehicle.roll(shot?.distance||0);
    hall.userData.gaugeZ=undefined;
    for(let i=0;i<count;i++){
      if(!tools[i]?.group.visible)continue;
      const {group,tick,inspect}=tools[i];
      // Use the same clock on both sides. Skip work on distant benches.
      if(!plan&&line.visible&&Math.abs(progress-i)<1.4)tools[i].operate(time);
      const offset=carrier.position.z-group.position.z;
      inspect(offset,time,shot?.lower||0,i===count-1?finalInspection:null);
      if(!tick)continue;
      const [x,y,z]=vehicleContact(i,progress);
      const feed=vehicle.feeds[i];
      const gaugeZ=tick(feed?.travel??offset,time,[x,vehicle.car.position.y+y+(feed?.lift||0),-z],
        feed?.release||0,i);
      if(i===0)hall.userData.gaugeZ=gaugeZ;
    }
    if(plan){
      if(!floor){floor=planFloor(kit,count);hall.add(floor);}
      floor.visible=true;
      framePlan(planCamera,mapRect,w,h,portrait,count);
      renderer.render(hall,planCamera);
      return;
    }
    if(floor)floor.visible=false;
    const z=frameRoad(camera,dolly,w,h,portrait);
    if(zoom)frameBench(camera,tools[focus].bench,w,h,zoom);
    if(shot){
      if(mapRect)framePlan(planCamera,mapRect,w,h,portrait,count);
      builders.frameDeparture(camera,shot,w,h,portrait,z,planCamera);
    }
    const key=Math.round(progress);
    hall.userData.shadowZ=bayZ(key);
    if(shot?shot.distance<15&&Math.abs(lastMirror-(progress+shot.t))>.28:
        !moving||Math.abs(lastMirror-progress)>.29){
      reflect(camera);lastMirror=progress+(shot?.t||0);
    }
    const wide=shot?smoothstep(shot.t,3.3,7.4):0;
    const inspection=smoothstep(zoom||0,0,1);
    optics(hall,-2-key,lerp(14-5*dolly.finish+wide*200,6.2,inspection),.98*(1-wide),quality,inspection);
  }
  return {place,draw,carrier,vehicle,bays,tools,planCamera};
}
