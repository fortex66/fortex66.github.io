import * as THREE from '../vendor/three.module.min.js';

const {clamp,lerp,smootherstep}=THREE.MathUtils;
const templates=new WeakMap();
const base=3.58, shoulder=1.20, upper=1.82, lower=2.24, tool=.52;
const axis=new THREE.Vector3(0,1,0);
const parked=new THREE.Vector3(.85,.61,0).normalize();
const vertical=new THREE.Vector3(.16,1,0).normalize();
const lateral=new THREE.Vector3(1,.06,0).normalize();
const rear=new THREE.Vector3(.78,.10,.65).normalize();

// The car passes between two rail-mounted six-axis robots. Each rigid link
// is baked once, then all the workstations share the same meshes.
function makeLinks(kit){
  const {mesh,geom,shell,trim,aluminum,orange,cobalt,steel}=kit;
  const group=name=>Object.assign(new THREE.Group(),{name});
  const rail=group('Robot rail'),baseplate=group('Rail carriage');
  const arm=group('Shoulder'),fore=group('Elbow'),wrist=group('Tool spindle');
  const cube=geom('servo-box',()=>new THREE.BoxGeometry());
  const hub=geom('servo-disk',()=>new THREE.CylinderGeometry(1,1,1,20));
  function box(g,m,x,y,z,w,h,d){
    const p=mesh(g,cube,m,x,y,z);
    p.scale.set(w,h,d);
    return p;
  }
  function disk(g,m,x,y,z,r,h,cross=false){
    const p=mesh(g,hub,m,x,y,z);
    p.scale.set(r,h,r);
    if(cross)p.rotation.x=Math.PI/2;
  }
  function cable(g,m,r,points){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    mesh(g,new THREE.TubeGeometry(path,19,r,6),m);
  }
  function link(g,length,radius,depth,z){
    const profile=new THREE.Shape();
    profile.absarc(0,0,radius,Math.PI/2,1.5*Math.PI,false);
    profile.absarc(length,0,radius*.68,-Math.PI/2,Math.PI/2,false);
    profile.closePath();
    const casting=new THREE.ExtrudeGeometry(profile,{depth,bevelThickness:.035,
      bevelSize:.037,bevelSegments:2,curveSegments:5,steps:1});
    mesh(g,casting,shell,0,0,z-depth/2);
  }
  function joint(g,x,r,d){
    disk(g,shell,x,0,0,r,d,true);
    for(const s of [-1,1]){
      const face=d/2;
      disk(g,trim,x,0,s*face,r*.87,.081,true);
      disk(g,orange,x,0,s*(face+.044),r*.72,.015,true);
      disk(g,trim,x,0,s*(face+.059),r*.625,.018,true);
      disk(g,aluminum,x,0,s*(face+.073),r*.39,.017,true);
      for(let i=0;i<6;i++){
        const a=Math.PI*i/3;
        box(g,steel,x+r*.507*Math.cos(a),r*.507*Math.sin(a),s*(face+.074),.021,.021,.014);
      }
    }
  }

  // Recessed screw carriage with end stops and two polished guide rails.
  box(rail,trim,0,.057,.92,1.19,.113,7.42);
  box(rail,cobalt,0,.114,.92,1.11,.08,7.31);
  box(rail,trim,0,.149,.92,.56,.059,7.21);
  for(const side of [-1,1]){
    box(rail,steel,side*.371,.179,.92,.116,.068,7.21);
    box(rail,aluminum,side*.371,.22,.92,.079,.024,7.21);
    box(rail,orange,side*.529,.156,.92,.024,.009,7.16);
    for(let i=0;i<12;i++)disk(rail,trim,side*.465,.159,-2.24+i*.57,.022,.015);
    const z=.92+side*3.493;
    box(rail,trim,0,.235,z,.992,.164,.208);
    box(rail,orange,0,.321,z,.992,.027,.202);
    for(let i=-2;i<=2;i++)box(rail,trim,i*.18,.339,z,.085,.009,.209).rotation.y=-.42;
  }
  box(baseplate,trim,0,.299,0,1.054,.131,1.085);
  box(baseplate,aluminum,0,.371,0,.962,.057,1.04);
  for(const x of [-.423,.423])for(const z of [-.441,.441])disk(baseplate,trim,x,.413,z,.037,.033);
  disk(baseplate,trim,0,.443,0,.453,.102);
  disk(baseplate,shell,0,.588,0,.393,.202);
  disk(baseplate,cobalt,0,.686,0,.399,.057);
  disk(baseplate,trim,0,.738,0,.384,.064);
  disk(baseplate,shell,0,.841,0,.343,.157);
  box(baseplate,shell,0,.987,0,.514,.305,.526);

  link(arm,upper,.189,.207,-.102);
  joint(arm,0,.318,.561);
  box(arm,cobalt,.777,-.077,.057,.395,.063,.019);
  cable(arm,trim,.047,[[-.199,-.117,-.244],[-.286,.168,-.231],[.035,.362,-.209],
    [.636,.287,-.174],[1.54,.258,-.176],[upper,.152,-.214]]);
  cable(arm,cobalt,.025,[[-.238,-.079,-.296],[-.232,.235,-.293],[.166,.337,-.238],
    [.749,.244,-.214],[1.432,.209,-.217],[upper,.124,-.233]]);
  link(fore,lower,.149,.162,.082);
  joint(fore,0,.259,.465);
  joint(fore,lower,.163,.353);
  cable(fore,trim,.042,[[.071,.207,.149],[.371,.309,.108],[1.523,.218,.129],
    [2.09,.213,.106],[lower,.061,.116]]);
  for(const x of [.486,1.655]){
    box(fore,trim,x,.034,.092,.058,.384,.261);
    box(fore,steel,x,.031,.226,.035,.193,.022);
  }
  box(fore,cobalt,1.068,-.028,.211,.351,.048,.019);

  disk(wrist,shell,0,-.155,0,.133,.192);
  disk(wrist,trim,0,-.264,0,.147,.069);
  disk(wrist,steel,0,-.318,0,.104,.049);
  box(wrist,orange,0,-.379,0,.149,.092,.173);
  disk(wrist,trim,0,-.449,0,.051,.059);
  disk(wrist,steel,0,-.493,0,.034,.046);
  disk(wrist,trim,0,-tool+.009,0,.063,.018);

  // All fittings have the same enamel finish. Preserve the material tint
  // per vertex in batchStatic's input order for a single draw per link.
  const enamel=kit.standard(0xffffff,.35,.32).clone();
  enamel.vertexColors=true;
  for(const part of [rail,baseplate,arm,fore,wrist]){
    const count=part.children.reduce((n,m)=>n+m.geometry.attributes.position.count,0);
    const colors=new Float32Array(3*count);
    let i=0;
    for(const m of part.children){
      const c=m.material.color.clone().multiplyScalar(1/enamel.color.r);
      for(let n=m.geometry.attributes.position.count;n>0;n--)c.toArray(colors,3*i++);
      m.material=enamel;
      m.castShadow=part===rail;
    }
    kit.batchStatic(part);
    part.children[0].geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  }
  const status=new THREE.MeshBasicMaterial({color:0x85faff,toneMapped:false});
  disk(wrist,status,0,-.239,0,.143,.024);
  return [rail,baseplate,arm,fore,wrist];
}

export function buildLineArms(parent,kit){
  if(!templates.has(kit))templates.set(kit,makeLinks(kit));
  const robots=[-1,1].map(side=>{
    const [rail,carriage,arm,fore,wrist]=templates.get(kit).map(p=>p.clone());
    rail.position.x=carriage.position.x=side*base;
    const pivot=new THREE.Group();
    pivot.position.y=shoulder;
    carriage.add(pivot);
    pivot.add(arm,fore);
    parent.add(rail,carriage,wrist);
    return {side,carriage,pivot,arm,fore,wrist};
  });
  const n=new THREE.Vector3();
  // The contact point is in the carrier's oriented axes, including each
  // panel's insertion displacement. Solve directly from signed track offset
  // so rewinding and jumping to a station have the same pose as arrival.
  return function tick(offset,time,contact,release=0,index=0){
    const top=index===0||index===3||index===4;
    const tail=index===2||index===7||index===10;
    const fit=smootherstep(offset,-1.85,-.06)*(1-smootherstep(offset,2.25,5.05))*(1-release);
    const pull=1-fit,guard=Math.sin(Math.PI*fit);
    n.copy(top?vertical:tail?rear:lateral).lerp(parked,pull).normalize();
    const x=lerp(2.2,contact[0],fit)+.175*guard*n.x+tool*n.x;
    const y=lerp(1.42,contact[1],fit)+(top?.51:.14)*guard+tool*n.y;
    const z=lerp(.41,offset+contact[2],1-pull*pull)+(tail?.37:0)*guard+tool*n.z;
    const slide=clamp(z-.45+.05*Math.sin(time*1.7+index),-1.91,3.75);
    const dx=base-x,dy=y-shoulder,dz=z-slide;
    const run=Math.hypot(dx,dz),distance=Math.hypot(run,dy);
    const angle=Math.atan2(dy,run)+Math.acos(clamp(
      (upper*upper+distance*distance-lower*lower)/(2*upper*distance),-1,1));
    const reach=upper*Math.cos(angle),rise=upper*Math.sin(angle);
    const elbow=Math.atan2(dy-rise,run-reach);
    for(const {side,carriage,pivot,arm,fore,wrist} of robots){
      carriage.position.z=slide;
      pivot.rotation.y=Math.atan2(-dz,-side*dx);
      arm.rotation.z=angle;
      fore.position.set(reach,rise,0);
      fore.rotation.z=elbow;
      wrist.position.set(side*x,y,z);
      n.x=side*Math.abs(n.x);
      wrist.quaternion.setFromUnitVectors(axis,n);
      wrist.rotateY(side*.38*fit*Math.sin(time*2.7));
    }
  };
}
