import * as THREE from '../vendor/three.module.min.js';

const {smootherstep,lerp}=THREE.MathUtils;
const templates=new WeakMap();
const slideX=3.41;
const group=name=>Object.assign(new THREE.Group(),{name});

// The body-side fixtures run on a longitudinal axis. Each carriage has a
// vertical slide, telescopic cross-feed and interchangeable tooling plate.
// Build one side in +X and reuse the same baked geometry across the line.
function makeFitter(kit,doors){
  const {geom,mesh,shell,trim,orange,cobalt,steel,black,aluminum,batchEnamel}=kit;
  const reserve=group('Reserve wheels');
  const track=group('Linear guide'),lift=group('Servo lift'),saddle=group('Cross slide');
  const feed=group('Linear actuators'),head=group(doors?'Door vacuum frame':'Five-spindle nutrunner');
  const cube=geom('fitter-box',()=>new THREE.BoxGeometry());
  const shaft=geom('fitter-rod',()=>new THREE.CylinderGeometry(1,1,1,12));
  function bar(g,m,x,y,z,w,h,d){
    const part=mesh(g,cube,m,x,y,z);
    part.scale.set(w,h,d);
    return part;
  }
  function pin(g,m,x,y,z,r,length,shape=shaft){
    const part=mesh(g,shape,m,x,y,z);
    part.scale.set(r,length,r);
    part.rotation.z=Math.PI/2;
    return part;
  }
  function hose(g,m,path){
    const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
    mesh(g,new THREE.TubeGeometry(curve,16,.017,6,false),m);
  }

  // Guideways, end buffers and a travelling pair of ball-screw columns.
  const span=doors?.58:.29,height=doors?2.06:1.27;
  bar(track,trim,slideX,.085,1,1.24,.17,8.78);
  bar(track,cobalt,slideX,.175,1,1.15,.09,8.65);
  for(const s of [-1,1]){
    bar(track,steel,slideX+s*.39,.218,1,.115,.082,8.56);
    bar(track,orange,slideX+s*.547,.223,1,.033,.012,8.56);
    bar(track,trim,slideX,.272,1+4.27*s,1.17,.18,.15);
    bar(track,orange,slideX,.364,1+4.27*s,1.17,.022,.15);
    for(let i=-2;i<=2;i++)
      bar(track,trim,slideX+.215*i,.382,1+4.27*s,.104,.017,.151).rotation.y=-.48;
    for(let i=-4;i<=4;i++)bar(track,trim,slideX+s*.223,.226,1+i*.947,.061,.022,.061);
    bar(lift,trim,slideX+s*.39,.294,0,.194,.074,2*span+.32);
    bar(lift,cobalt,slideX,.408,s*span,.54,.186,.257);
    bar(lift,shell,slideX,.427+height/2,s*span,.291,height,.178);
    bar(lift,trim,slideX-.163,.427+height/2,s*span,.065,height,.124);
    bar(lift,steel,slideX-.204,.427+height/2,s*span,.034,height,.074);
    bar(lift,trim,slideX,.452+height,s*span,.361,.092,.24);
    bar(saddle,cobalt,slideX-.214,0,s*span,.173,.357,.257);
  }
  bar(lift,steel,slideX,.368,0,1.05,.114,2*span+.4);
  bar(lift,cobalt,slideX,.51+height,0,.262,.133,2*span+.23);
  bar(lift,orange,slideX,.51+height,span+.122,.25,.122,.02);
  for(const s of [-1,1]){
    bar(lift,trim,slideX+s*.102,.43+height,span+.103,.045,.034,.036);
    bar(lift,steel,slideX+s*.102,.436,span+.135,.05,.053,.042);
  }
  bar(saddle,shell,slideX-.302,0,0,.208,.364,2*span+.2);
  bar(saddle,trim,slideX+.109,0,0,.79,.27,span*1.23);
  bar(saddle,orange,slideX+.39,0,0,.166,.301,span*1.32);
  for(const s of [-1,1]){
    const z=span*.72*s;
    pin(saddle,trim,slideX-.483,0,z,.106,.21);
    pin(saddle,aluminum,slideX-.595,0,z,.09,.035);
    // Unit length rods, anchored at the tooling plate and scaled in X.
    pin(feed,steel,.5,0,z,.053,1);
  }
  const back=doors?.34:.46;
  bar(head,cobalt,back-.042,0,0,.084,.278,span*1.74);
  if(doors){
    // Two independent sets of vacuum cups per side, on opposite sides
    // of the B-pillar. The datum is .30 m behind the vehicle centre.
    for(const s of [-1,1]){
      bar(head,aluminum,.223,.142*s,-.186,.086,.071,1.91);
      bar(head,trim,.254,0,.28*s,.06,.413,.092);
      const z=s*.53-.18;
      hose(head,cobalt,[[.324,.068,0],[.385,.325,z*.56],[.256,.281,z],[.203,.15,z]]);
      for(const dz of [-.254,.254]){
        bar(head,orange,.192,0,z+dz,.087,.44,.071);
        for(const y of [-.142,.142]){
          pin(head,steel,.123,y,z+dz,.027,.146);
          pin(head,cobalt,.067,y,z+dz,.047,.042);
          pin(head,black,.023,y,z+dz,.078,.057);
        }
      }
    }
    // Cable return above the gripper and the two outboard safety channels.
    hose(lift,trim,[[3.57,1.27,-.52],[3.7,2.32,-.67],[3.5,2.84,-.38],
      [3.37,2.77,.31],[3.43,2.48,.54]]);
    for(const z of [-2.96,4.83]){
      bar(track,trim,2.61,1.05,z,.125,2.06,.147);
      bar(track,orange,2.61,1.31,z,.145,1.66,.153);
      bar(track,black,2.533,1.31,z,.022,1.57,.101);
      bar(track,steel,2.61,.081,z,.38,.161,.388);
    }
  }else{
    // Match the exact pitch circle of the five wheel fasteners. The
    // three rollers support the tread while the sockets meet the hub.
    pin(head,steel,.256,0,0,.137,.194);
    pin(head,trim,.168,0,0,.149,.029);
    pin(head,orange,.301,0,0,.148,.042);
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5,y=.049*Math.cos(a),z=-.049*Math.sin(a);
      pin(head,steel,.095,y,z,.013,.148);
      pin(head,trim,.024,y,z,.018,.048);
    }
    for(const a of [0,2*Math.PI/3,-2*Math.PI/3]){
      const y=Math.cos(a),z=Math.sin(a);
      bar(head,shell,.221,.25*y,.25*z,.107,.347,.085).rotation.x=a;
      bar(head,orange,.181,.404*y,.404*z,.142,.088,.127).rotation.x=a;
      pin(head,trim,-.02,.404*y,.404*z,.019,.30);
      pin(head,steel,-.044,.404*y,.404*z,.021,.086);
    }
    hose(head,trim,[[.205,.076,0],[.25,.329,0],[.343,.346,.014],[.42,.099,.057]]);

    // Two-level sequencing rack. Upright pre-mounted wheels wait on
    // low rollers, with the rim faces toward the centre of the lane.
    const tire=geom('queue-tire',()=>new THREE.LatheGeometry([
      [.228,-.123],[.324,-.124],[.372,-.093],[.385,-.043],[.385,.043],
      [.372,.093],[.324,.124],[.228,.123]
    ].map(p=>new THREE.Vector2(...p)),24));
    const x=4.55;
    for(const [rack,y] of [[track,.694],[reserve,1.626]]){
      const base=rack===track?0:1.17;
      for(const z of [-3.07,-.49,2.09]){
        for(const s of [-1,1]){
          bar(rack,steel,x+s*.293,(base+y+.476)/2,z,.075,y+.476-base,.082);
          if(rack===track)bar(rack,trim,x+s*.293,.071,z,.149,.14,.156);
        }
        bar(rack,cobalt,x,y+.476,z,.69,.071,.085);
      }
      for(const s of [-1,1]){
        bar(rack,cobalt,x+s*.25,y-.41,-.49,.097,.161,5.23);
        bar(rack,orange,x+s*.25,y-.314,-.49,.068,.034,5.23);
      }
      for(let i=0;i<6;i++){
        const z=-2.64+.86*i;
        for(const dz of [-.143,.143])pin(rack,steel,x,y-.399,z+dz,.054,.443);
        pin(rack,black,x,y,z,1,1,tire);
        pin(rack,steel,x,y,z,.236,.258);
        pin(rack,trim,x-.13,y,z,.218,.014);
        for(let j=0;j<5;j++){
          const a=j*2*Math.PI/5;
          bar(rack,aluminum,x-.143,y+.112*Math.cos(a),z+.112*Math.sin(a),
            .02,.221,.046).rotation.x=a;
        }
        pin(rack,steel,x-.163,y,z,.048,.041);
      }
    }
  }
  for(const part of [track,lift,saddle,feed,head])batchEnamel(part,part===track);
  if(!doors)batchEnamel(reserve,true);
  return {parts:[track,lift,saddle,feed,head],reserve};
}

export function buildFitter(parent,kit,index){
  const doors=index===5;
  if(!templates.has(kit))templates.set(kit,new Map());
  const fixtures=templates.get(kit);
  if(!fixtures.has(doors))fixtures.set(doors,makeFitter(kit,doors));
  const rig=group(doors?'Door marriage':'Wheel fitting');
  const {parts,reserve}=fixtures.get(doors);
  rig.add(...parts.map(part=>part.clone()));
  const mirror=rig.clone();
  mirror.scale.x=-1;
  parent.add(rig,mirror);
  const travel=[rig,mirror].map(side=>side.children.slice(1));
  // Keep the view of the project bench clear over the right-hand rack.
  if(!doors)mirror.add(reserve.clone());
  return function tick(offset,time,contact,release=0){
    // Match conveyor speed before picking up the parts. After installation,
    // retract outboard first, then return the carriage to the loading point.
    const follow=smootherstep(offset,-1.95,-.6)*(1-smootherstep(offset,3.1,7.2));
    const engaged=smootherstep(offset,-1.31,-.02)*(1-release);
    const x=lerp(2.31,contact[0],engaged);
    const y=lerp(doors?1.38:.956,contact[1],engaged);
    const z=contact[2]+lerp(0,Math.min(3.12,offset),follow);
    const tip=x+(doors?.34:.46);
    for(const [column,slide,rods,tool] of travel){
      column.position.z=z;
      slide.position.set(0,y,z);
      rods.position.set(tip,y,z);
      rods.scale.x=slideX-.46-tip;
      tool.position.set(x,y,z);
    }
  };
}
