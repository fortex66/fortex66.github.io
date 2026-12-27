import * as THREE from '../vendor/three.module.min.js';

const {clamp,lerp,smoothstep}=THREE.MathUtils;
const pitch=11;
const bayZ=i=>5-i*pitch;
const bayX=8.82;
const assemblyX=-9.14;
const assemblyZ=i=>bayZ(i)-.84;
const apron=9; // Extend the six-bay hall past the last stop to keep a long sight line.

// Carrier and camera sample the same damped coordinate. Integrating the
// critically damped response analytically also handles a mid-flight reversal.
export function followRoad(start,last){
  let position=start,velocity=0,travel=0;
  return {
    get travel(){return travel;},
    get position(){return position;},
    advance(goal,dt,instant,dragging){
      goal=clamp(goal,0,last);
      if(instant){position=goal;velocity=travel=0;return false;}
      const error=position-goal;
      const omega=dragging?22:6.35/Math.max(1,Math.sqrt(Math.abs(error)));
      const offset=(velocity+omega*error)*dt;
      const decay=Math.exp(-omega*dt);
      position=clamp(goal+(error+offset)*decay,0,last);
      velocity=(velocity-omega*offset)*decay;
      // Look farther down the lane while moving. Filter speed independently
      // so a jump over several stops never bobs once for every missed bay.
      const speed=smoothstep(Math.abs(velocity),.05,2.45);
      travel=lerp(travel,speed,1-Math.exp(-dt*8));
      if(Math.abs(position-goal)<.00015&&Math.abs(velocity)<.002&&travel<.001){
        position=goal;velocity=travel=0;return false;
      }
      return true;
    }
  };
}

// Travel behind the carrier for the whole route. A small turn at each
// stop favours the project on the right without losing the opposite line.
export function frameRoad(camera,dolly,w,h,portrait){
  const {position:progress,travel:passing}=dolly;
  const narrow=1-smoothstep(w/h,.55,1.5);
  const z=bayZ(progress)+3.1;
  const x=-1.78+.37*passing;
  const height=4.72+narrow*1.43+.19*passing;
  const behind=10.2-narrow*.3;
  const yaw=.148-.045*passing;
  const tilt=.221+.063*narrow+.008*passing;
  const focal=Math.min(w*(.568+.05*narrow),h*1.12)*(1-.024*passing);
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
  for(let i=0;i<6+apron;i++){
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
    // Keep the back panels in place even beyond the live assembly cells.
    const panels=bay.clone();
    panels.position.set(assemblyX-1.25,0,assemblyZ(i));
    panels.rotation.y=Math.PI/2;
    fixed.add(panels);
    const cabinets=i===0?[]:stops[i]?.id==='water'?[-4.27]:[-4.27,4.27];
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
    opposite.position.set(assemblyX,.016,assemblyZ(i));
    opposite.scale.set(8.75,9.76,1);
    fixed.add(opposite);
    if(i!==0){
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

// Reuse the assembly and inspection fixtures from the overview on the
// left. Only the nearest few bays need live robots, even on a long road.
function assemblyLine(hall,kit,buildAssembly,body){
  const cells=Array.from({length:4},(_,i)=>{
    const cell=new THREE.Group();
    cell.rotation.y=Math.PI;
    hall.add(cell);
    const car=body.clone();
    car.rotation.y=-Math.PI/2;
    const tick=buildAssembly(cell,kit,car,Number(i===2));
    return {cell,tick};
  });
  return (progress,time)=>{
    // Recycle the bay behind the camera only after it has left the frame.
    const first=Math.round(progress)-1;
    for(let i=first;i<first+cells.length;i++){
      const {cell,tick}=cells[(i+cells.length)%cells.length];
      cell.visible=i>=0;
      if(cell.visible){
        cell.position.set(assemblyX,0,assemblyZ(i));
        tick(time+i*1.37);
      }
    }
  };
}

export function buildRoad(renderer,kit,builders,stops){
  const {buildWorks,buildTraffic,buildBody,buildAisle,buildAssembly}=builders;
  const hall=new THREE.Scene();
  hall.background=new THREE.Color(0x40516a);
  hall.fog=new THREE.FogExp2(0x40516a,.009);
  hall.add(new THREE.HemisphereLight(0xd8ebff,0x4b5e76,1.67));
  const sun=new THREE.DirectionalLight(0xffffff,2.35);
  sun.position.set(-4,9,7);hall.add(sun);
  buildWorks(hall,kit,apron);
  const vehicles=new THREE.Group();hall.add(vehicles);
  const body=buildBody(kit);
  const traffic=buildTraffic(vehicles,kit,body,apron);
  const assemble=assemblyLine(hall,kit,buildAssembly,body);
  const reflect=buildAisle(renderer,hall,kit,vehicles,apron);
  const bays=fitOut(hall,kit,stops);
  function place(i,station){
    const socket=bays[i];
    if(station.parent===socket)return;
    socket.add(station);
    // The PLC and SCADA skids have integral floor stands. The other
    // models share the same feet below their fixture origin.
    const plc=stops[i].id==='plc-ai',water=stops[i].id==='water';
    const size=plc?1.08:water?1.07:1.14;
    station.scale.setScalar(size);
    station.position.set(plc ? -.25 : 0, plc||water ? .01 : .65*size, plc ? .34 : .63);
    station.rotation.y=plc ? .34 : .12;
  }
  let lastMirror=-1;
  function draw(camera,w,h,portrait,dolly,time,optics,quality,moving){
    const progress=dolly.position;
    const z=frameRoad(camera,dolly,w,h,portrait);
    traffic.tick(time,z);
    assemble(progress,time);
    const key=Math.round(progress);
    hall.userData.shadowZ=bayZ(key);
    if(!moving||Math.abs(lastMirror-progress)>.29){
      reflect(camera);lastMirror=progress;
    }
    optics(hall,-2-key,14,.98,quality);
  }
  return {place,draw,traffic,bays};
}
