import * as THREE from '../vendor/three.module.min.js';

const {clamp,lerp,smootherstep}=THREE.MathUtils;
const templates=new WeakMap();
const base=3.58, shoulder=1.20, upper=1.82, lower=2.24, tool=.52;
const axis=new THREE.Vector3(0,1,0);
const parked=new THREE.Vector3(.85,.61,0).normalize();
const lateral=new THREE.Vector3(1,.06,0).normalize();
const rear=new THREE.Vector3(.78,.10,.65).normalize();
const group=name=>Object.assign(new THREE.Group(),{name});

// Castings, drive units and the dress pack are baked into each rigid link.
// The same geometry serves all the rail robots and fixed measurement arms.
function makeLinks(kit,service=false){
  const {mesh,geom,trim,aluminum,steel,black,graphite,standard}=kit;
  const paint=standard(service?0xf1d9a0:0xffbf05,.3,.33);
  const edge=standard(service?0xffeac9:0xffda38,.36,.32);
  const ochre=standard(0xd17b0c,.29,.33),rubber=standard(0x131821,.05,.64);
  const hose=service?standard(0xedb400,.36,.43):rubber;
  const rail=group('Robot rail'),carriage=group('Rail carriage');
  const arm=group('Shoulder'),fore=group('Elbow'),wrist=group('Tool spindle');
  const foot=group('Anchor plinth'),probe=group('Optical head'),clamp=group('Locating jaws');
  const cube=geom('servo-box',()=>new THREE.BoxGeometry());
  const hub=geom('servo-hub',()=>new THREE.CylinderGeometry(1,1,1,16));
  const hex=geom('servo-hex',()=>new THREE.CylinderGeometry(1,1,1,6));
  function box(g,m,x,y,z,w,h,d){
    const p=mesh(g,cube,m,x,y,z);
    p.scale.set(w,h,d);
    return p;
  }
  function disk(g,m,x,y,z,r,h,along='y'){
    const p=mesh(g,r<.045?hex:hub,m,x,y,z);
    p.scale.set(r,h,r);
    if(along==='z')p.rotation.x=Math.PI/2;
    if(along==='x')p.rotation.z=Math.PI/2;
    return p;
  }
  function cable(g,m,r,points,ribs=false){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    mesh(g,new THREE.TubeGeometry(path,18,r,6),m);
    if(!ribs)return;
    for(let i=0;i<14;i++){
      const t=(i+1)/15;
      const collar=mesh(g,hex,graphite);
      collar.position.copy(path.getPointAt(t));
      collar.quaternion.setFromUnitVectors(axis,path.getTangentAt(t));
      collar.scale.set(r*1.14,.026,r*1.14);
    }
  }
  function casting(g,points,depth,z){
    const profile=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));
    const part=new THREE.ExtrudeGeometry(profile,{depth,bevelThickness:.028,
      bevelSize:.029,bevelSegments:2,curveSegments:4,steps:1});
    mesh(g,part,paint,0,0,z-depth/2);
  }
  function joint(g,x,r,d){
    disk(g,paint,x,0,0,r,d,'z');
    for(const s of [-1,1]){
      const face=d/2;
      disk(g,ochre,x,0,s*face,r*.93,.047,'z');
      disk(g,graphite,x,0,s*(face+.031),r*.814,.038,'z');
      disk(g,black,x,0,s*(face+.082),r*.68,.082,'z');
      disk(g,trim,x,0,s*(face+.137),r*.43,.043,'z');
      disk(g,steel,x,0,s*(face+.163),r*.18,.014,'z');
      for(let i=0;i<8;i++){
        const a=Math.PI*i/4;
        disk(g,steel,x+r*.755*Math.cos(a),r*.755*Math.sin(a),s*(face+.053),.014,.014,'z');
      }
    }
  }
  function caution(g,x,y,z){
    const sign=geom('robot-warning',()=>new THREE.CylinderGeometry(1,1,1,3));
    for(const [m,r,d] of [[black,.098,0],[edge,.079,.006]]){
      const triangle=mesh(g,sign,m,x,y,z+d);
      triangle.rotation.x=-Math.PI/2;
      triangle.scale.set(r,.008,r);
    }
    box(g,black,x,y+.011,z+.013,.014,.049,.007);
    box(g,black,x,y-.026,z+.013,.014,.012,.007);
  }

  // The rail and the stationary pedestal use the same bolt pattern.
  box(rail,trim,0,.057,.92,1.19,.113,7.42);
  box(rail,graphite,0,.114,.92,1.11,.08,7.31);
  box(rail,trim,0,.149,.92,.56,.059,7.21);
  for(const side of [-1,1]){
    box(rail,steel,side*.371,.179,.92,.116,.068,7.21);
    box(rail,aluminum,side*.371,.22,.92,.079,.024,7.21);
    box(rail,paint,side*.529,.156,.92,.024,.009,7.16);
    for(let i=0;i<12;i++)disk(rail,trim,side*.465,.159,-2.24+i*.57,.022,.015);
    const z=.92+side*3.493;
    box(rail,trim,0,.235,z,.992,.164,.208);
    box(rail,paint,0,.321,z,.992,.027,.202);
    for(let i=-2;i<=2;i++)box(rail,trim,i*.18,.339,z,.085,.009,.209).rotation.y=-.42;
  }
  box(foot,trim,0,.056,0,1.322,.11,1.352);
  box(foot,steel,0,.169,0,1.171,.128,1.198);
  box(carriage,trim,0,.299,0,1.054,.131,1.085);
  box(carriage,aluminum,0,.371,0,.962,.057,1.04);
  for(const x of [-.423,.423])for(const z of [-.441,.441])disk(carriage,trim,x,.413,z,.037,.033);
  disk(carriage,trim,0,.443,0,.453,.102);
  disk(carriage,paint,0,.573,0,.416,.174);
  disk(carriage,ochre,0,.672,0,.426,.054);
  disk(carriage,trim,0,.73,0,.385,.074);
  disk(carriage,paint,0,.824,0,.39,.131);
  box(carriage,paint,0,.983,0,.542,.331,.506);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    disk(carriage,steel,.37*Math.cos(a),.679,.37*Math.sin(a),.024,.062);
  }
  box(carriage,black,0,.56,.428,.493,.226,.173);
  for(const x of [-.154,0,.154])disk(carriage,steel,x,.56,.525,.039,.038,'z');

  // Axis 2 is an offset box casting. The counterbalance and harness sit
  // behind the casting, with the gearbox cover proud of the outer face.
  casting(arm,[[-.02,.254],[.27,.283],[.442,.209],[1.454,.142],[1.642,.224],
    [upper,.215],[upper,-.232],[1.56,-.243],[.498,-.207],[.241,-.316],[0,-.323]],.314,-.096);
  joint(arm,0,.356,.616);
  box(arm,ochre,.97,.125,.08,1.112,.05,.064).rotation.z=-.064;
  box(arm,edge,.999,-.174,.071,1.14,.061,.059).rotation.z=-.037;
  box(arm,black,.817,-.02,.086,.363,.145,.025);
  for(const s of [-1,1])box(arm,steel,.817+s*.124,-.02,.104,.032,.105,.018);
  caution(arm,1.237,-.021,.09);
  disk(arm,graphite,.607,-.285,-.304,.113,.778,'x');
  disk(arm,black,.955,-.285,-.304,.132,.109,'x');
  disk(arm,steel,1.261,-.285,-.304,.056,.529,'x');
  box(arm,paint,1.521,-.241,-.267,.157,.206,.227);
  cable(arm,hose,.067,[[-.18,-.286,-.25],[-.397,.17,-.266],[.11,.425,-.19],
    [.559,.311,-.128],[1.337,.286,-.155],[1.677,.321,-.22],[upper,.12,-.296]],true);
  cable(arm,graphite,.031,[[-.24,-.302,-.312],[-.451,.187,-.344],[.134,.475,-.259],
    [.61,.353,-.248],[1.42,.36,-.256],[upper,.241,-.254]]);
  for(const x of [.58,1.449])box(arm,black,x,.263,-.156,.089,.251,.216);
  // Guarded return lead and quick disconnect on the exposed motor side.
  cable(arm,rubber,.043,[[.32,.18,.19],[.149,.412,.223],[-.093,.46,.269],
    [-.36,.366,.327],[-.457,.081,.29],[-.367,-.23,.228],[-.156,-.259,.205]]);
  box(arm,trim,.339,.17,.181,.169,.161,.183);
  disk(arm,steel,.336,.168,.284,.038,.055,'z');

  // The heavy axis-3 motor projects behind the elbow while the lighter
  // spindle narrows toward the wrist flange.
  casting(fore,[[-.414,.207],[.23,.237],[.491,.18],[.798,.174],[.935,.124],
    [1.931,.105],[2.08,.151],[lower,.141],[lower,-.135],[1.89,-.113],
    [.857,-.158],[.421,-.186],[.23,-.236],[-.414,-.218]],.267,.076);
  joint(fore,0,.294,.548);
  joint(fore,lower,.176,.36);
  disk(fore,trim,-.435,-.006,.087,.225,.276,'x');
  disk(fore,black,-.641,-.006,.087,.181,.211,'x');
  box(fore,graphite,-.524,.212,.079,.321,.118,.301);
  for(let i=0;i<5;i++)disk(fore,graphite,-.607-.024*i,-.006,.087,.191,.011,'x');
  disk(fore,black,.924,0,.067,.213,.099,'x');
  disk(fore,steel,.987,0,.067,.194,.041,'x');
  disk(fore,paint,1.33,0,.064,.155,.645,'x');
  disk(fore,graphite,1.706,0,.063,.154,.089,'x');
  for(const x of [.448,1.68]){
    box(fore,black,x,.056,.135,.087,.518,.291);
    box(fore,steel,x,.046,.286,.038,.181,.022);
  }
  box(fore,trim,.585,-.21,.127,.331,.123,.246);
  caution(fore,1.311,0,.227);
  cable(fore,hose,.076,[[-.43,.145,.265],[-.31,.416,.218],[.075,.467,.211],
    [.469,.324,.152],[1.197,.268,.137],[1.667,.324,.131],
    [2.007,.321,.109],[2.24,.169,.132]],true);
  cable(fore,graphite,.033,[[-.507,.218,.258],[-.316,.508,.294],[.296,.49,.272],
    [.624,.414,.245],[1.416,.321,.23],[2.057,.353,.173],[2.279,.182,.139]]);
  for(const x of [.448,1.68])box(fore,trim,x,.312,.161,.116,.118,.248);
  cable(fore,black,.034,[[.431,-.203,.181],[.666,-.273,.133],[1.66,-.191,.061],
    [2.081,-.246,.075],[2.195,-.101,.074]]);

  // Separate supply and signal loops leave service slack at the flange.
  cable(fore,rubber,.045,[[-.576,.239,.212],[-.45,.481,.385],[-.09,.519,.402],
    [.322,.432,.363],[.534,.253,.325],[.623,-.082,.302],[.51,-.235,.225]]);
  cable(fore,rubber,.036,[[1.68,.212,.226],[1.892,.314,.248],[2.285,.312,.221],
    [2.499,.171,.149],[2.467,-.09,.085],[2.308,-.128,.054]]);
  box(fore,black,.513,-.153,.249,.189,.095,.148);
  for(const x of [.458,.514,.57])disk(fore,steel,x,-.153,.331,.021,.057,'z');

  for(const g of [wrist,probe,clamp]){
    disk(g,paint,0,-.155,0,.154,.192);
    disk(g,trim,0,-.264,0,.164,.069);
    disk(g,steel,0,-.318,0,.123,.047);
    box(g,black,0,-.366,0,.249,.081,.209);
  }
  disk(wrist,trim,0,-.449,0,.051,.095);
  disk(wrist,steel,0,-.493,0,.034,.046);
  disk(wrist,trim,0,-tool+.009,0,.063,.018);
  for(const s of [-1,1]){
    box(wrist,steel,.089*s,-.436,0,.049,.123,.075);
    box(probe,black,.173*s,-.456,0,.175,.143,.159);
    disk(probe,steel,.173*s,-.552,0,.056,.066);
    disk(probe,trim,.173*s,-.591,0,.044,.032);
    box(clamp,steel,.136*s,-.462,0,.068,.18,.11);
    box(clamp,black,.114*s,-.584,0,.114,.092,.104);
  }
  box(probe,paint,0,-.438,0,.575,.114,.24);
  box(clamp,paint,0,-.416,0,.385,.117,.175);
  for(const part of [rail,carriage,arm,fore,wrist,foot,probe,clamp]){
    kit.batchEnamel(part,part===rail||part===foot);
  }
  const status=new THREE.MeshBasicMaterial({color:0x76dfff,toneMapped:false});
  box(probe,status,0,-.516,0,.128,.029,.074).castShadow=false;
  return {rail,carriage,arm,fore,wrist,foot,probe,clamp};
}

function mounts(parent,kit,side,head,service=false){
  if(!templates.has(kit))templates.set(kit,makeLinks(kit));
  const primary=templates.get(kit);
  const parts=service?(primary.service??=makeLinks(kit,true)):primary;
  const carriage=parts.carriage.clone(),arm=parts.arm.clone(),fore=parts.fore.clone();
  const wrist=parts[head].clone(),pivot=new THREE.Group();
  pivot.position.y=shoulder;
  pivot.scale.z=-side;
  carriage.add(pivot);
  pivot.add(arm,fore);
  parent.add(carriage,wrist);
  return {side,carriage,pivot,arm,fore,wrist};
}

// Solve the planar two-link arm after rotating its base into the work plane.
function pose(robot,x,y,z,n,twist){
  const {carriage,pivot,arm,fore,wrist}=robot;
  const dx=x-carriage.position.x,dy=y-shoulder,dz=z-carriage.position.z;
  const run=Math.hypot(dx,dz),distance=Math.hypot(run,dy);
  const angle=Math.atan2(dy,run)+Math.acos(clamp(
    (upper*upper+distance*distance-lower*lower)/(2*upper*distance),-1,1));
  const reach=upper*Math.cos(angle),rise=upper*Math.sin(angle);
  pivot.rotation.y=Math.atan2(-dz,dx);
  arm.rotation.z=angle;
  fore.position.set(reach,rise,0);
  fore.rotation.z=Math.atan2(dy-rise,run-reach);
  wrist.position.set(x,y,z);
  wrist.quaternion.setFromUnitVectors(axis,n);
  wrist.rotateY(twist);
}

export function buildLineArms(parent,kit){
  const robots=[-1,1].map(side=>{
    const robot=mounts(parent,kit,side,'wrist');
    const rail=templates.get(kit).rail.clone();
    rail.position.x=robot.carriage.position.x=side*base;
    parent.add(rail);
    return robot;
  });
  const n=new THREE.Vector3();
  // The contact point is in the carrier's oriented axes, including each
  // panel's insertion displacement. Solve directly from signed track offset
  // so rewinding and jumping to a station have the same pose as arrival.
  return function tick(offset,time,contact,release=0,index=0){
    const tail=index===2||index===10;
    const fit=smootherstep(offset,-1.85,-.06)*(1-smootherstep(offset,2.25,5.05))*(1-release);
    const pull=1-fit,guard=Math.sin(Math.PI*fit);
    n.copy(tail?rear:lateral).lerp(parked,pull).normalize();
    const x=lerp(2.2,contact[0],fit)+.175*guard*n.x+tool*n.x;
    const y=lerp(1.42,contact[1],fit)+.14*guard+tool*n.y;
    const z=lerp(.41,offset+contact[2],1-pull*pull)+(tail?.37:0)*guard+tool*n.z;
    const slide=clamp(z-.45+.05*Math.sin(time*1.7+index),-1.91,3.75);
    for(const robot of robots){
      const {side}=robot;
      robot.carriage.position.z=slide;
      n.x=side*Math.abs(n.x);
      pose(robot,side*x,y,z,n,side*.38*fit*Math.sin(time*2.7));
    }
  };
}

// Fixed pedestals flank the leading and trailing edges of the body. The
// two longitudinal stations leave the full stroke of each transfer slide
// clear. On the glass line they instead reach laterally below the hoist.
export function buildAuxiliaryArms(parent,kit,index){
  const crew=[];
  function add(side,x,z,size,height,head='probe'){
    const mount=group('Inspection robot');
    mount.position.set(side*x,0,z);
    mount.scale.setScalar(size);
    parent.add(mount);
    const service=(index===0&&z<0&&side>0)||index===3||index===6||(index===8&&side<0);
    const arm=mounts(mount,kit,side,head,service);
    mount.add(templates.get(kit).foot.clone());
    const phase=index*1.61+side*1.13+z*.61;
    crew.push({arm,side,x,z,size,height,phase});
  }
  function pair(x,z,size,height,head){
    add(-1,x,z,size,height,head);
    add(1,x,z,size,height+.136,head);
  }
  if(index===0){
    pair(3.02,4.18,.834,1.56);
    pair(2.92,-4.24,.78,1.46);
  }else if(index===3||index===4){
    pair(3.11,2.07,.788,1.9,'clamp');
    if(index===4)pair(2.93,-3.76,.752,1.62);
  }else if(index===7){
    pair(3.06,-3.88,.756,1.38);
    add(-1,3.12,2.88,.864,1.75,'clamp');
  }else if(index<10){
    pair(2.94,-4.41,.748,index>7?1.05:1.55,index===1||index===6?'clamp':'probe');
  }
  const n=new THREE.Vector3();
  return function tick(offset,time){
    const active=smootherstep(offset,-2.4,-.03)*(1-smootherstep(offset,.03,2.6));
    // Fold below the sightline as the camera passes the previous bay.
    const stow=smootherstep(-offset,2.45,6.75);
    for(const {arm,side,x,z,size,height,phase} of crew){
      const end=Math.sign(z);
      const wave=Math.sin(time*1.2+phase);
      const hover=Math.cos(time*.92+phase);
      const s=active*(.945+.055*hover);
      // An off-axis camera sweeps the corner of the panel rather than
      // passing through the moving carrier. Retraction precedes transfer.
      const reach=lerp(.81+.21*stow,x-1.812+.076*wave,s);
      const y=lerp(lerp(1.29,height+.26*wave,s),.433,stow);
      const depth=lerp(.751+(z<0?.99*stow:0),Math.abs(z)>3?Math.abs(z)-2.854:.446,s);
      n.set(side,.405+.194*hover,end*.61).normalize();
      pose(arm,-side*reach/size,y/size,-end*depth/size,n,side*(.34*hover+.25));
    }
  };
}
