import * as THREE from '../vendor/three.module.min.js';

const halfPi=Math.PI/2;
const clampStep=t=>THREE.MathUtils.smootherstep(t,0,1);

// Extruded ceramic shell with a broad shoulder and a narrower rounded wrist.
// Each arm uses the same castings in its own rotating coordinate frames.
function casting(length,heel,tip,depth) {
  const outline=new THREE.Shape();
  outline.moveTo(0,-heel);
  outline.absarc(0,0,heel,-halfPi,halfPi,true);
  outline.bezierCurveTo(length*.38,heel,length*.59,tip,length,tip);
  outline.absarc(length,0,tip,halfPi,-halfPi,true);
  outline.bezierCurveTo(length*.59,-tip,length*.38,-heel,0,-heel);
  const body=new THREE.ExtrudeGeometry(outline,{
    depth:depth-.12,steps:1,curveSegments:7,
    bevelSize:.06,bevelThickness:.06,bevelSegments:3
  });
  return body.translate(0,0,-depth/2+.06);
}

export function buildWaferArm(parent,kit,index) {
  const {mesh,geom,box,steel,shell,trim,light,wafer,batchStatic}=kit;
  const side=index%2 ? -1 : 1;
  const first=1.65,second=1.57,shoulderY=1.075;
  const assembly=(node,name,x=0,y=0,z=0)=>{
    const part=new THREE.Group();
    part.name=name;
    part.position.set(x,y,z);
    node.add(part);
    return part;
  };
  const pedestal=assembly(parent,'Wafer handler',-1.02*side,0,-.684);
  const turret=assembly(pedestal,'Rotary base');
  const shoulder=assembly(turret,'Shoulder',0,shoulderY);
  const elbow=assembly(turret,'Elbow');
  const wrist=assembly(turret,'Wafer fork');
  const drum=(part,paint,r,h,x,y,z,face=false)=>{
    const unit=geom('wafer-drum',()=>new THREE.CylinderGeometry(1,1,1,28));
    const solid=mesh(part,unit,paint,x,y,z);
    solid.scale.set(r,h,r);
    if(face)solid.rotation.x=halfPi;
    return solid;
  };

  // Pedestal and turntable. The fixed footing, the yaw stage and each
  // revolute link get independent material batches.
  box(pedestal,1.391,.116,1.29,trim,0,.058,0);
  drum(pedestal,steel,.669,.089,0,.148,0);
  drum(pedestal,trim,.625,.129,0,.256,0);
  drum(pedestal,light,.631,.037,0,.303,0);
  drum(pedestal,shell,.596,.134,0,.39,0);
  for(const x of [-.584,.584]) for(const z of [-.519,.519]){
    box(pedestal,.087,.051,.087,steel,x,.131,z);
  }
  batchStatic(pedestal);

  function hub(part,x,y,r) {
    drum(part,shell,r,.716,x,y,0,true);
    drum(part,trim,r*.93,.099,x,y,.368,true);
    drum(part,light,r*.818,.025,x,y,.418,true);
    drum(part,trim,r*.727,.054,x,y,.443,true);
    drum(part,steel,r*.397,.012,x,y,.474,true);
    drum(part,trim,r*.324,.014,x,y,.484,true);
    drum(part,trim,r*.875,.069,x,y,-.36,true);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      box(part,.031,.031,.018,steel,x+r*.558*Math.sin(a),y+r*.558*Math.cos(a),.473).rotation.z=-a;
    }
  }
  drum(turret,trim,.543,.055,0,.477,0);
  const seat=geom('wafer-seat',()=>new THREE.CylinderGeometry(.376,.505,.474,28));
  mesh(turret,seat,shell,0,.731,0);
  hub(turret,0,shoulderY,.398);
  batchStatic(turret);

  mesh(shoulder,geom('wafer-upper',()=>casting(first,.304,.223,.459)),shell,0,0,-.117);
  mesh(elbow,geom('wafer-lower',()=>casting(second,.264,.163,.394)),shell,0,0,.103);
  hub(elbow,0,0,.359);
  drum(elbow,shell,.259,.496,second,0,.072,true);
  drum(elbow,trim,.206,.077,second,0,.325,true);
  drum(elbow,steel,.133,.039,second,0,.373,true);
  drum(elbow,trim,.094,.053,second,0,.401,true);
  box(elbow,.724,.116,.028,trim,.76,0,.301);
  box(elbow,.487,.043,.022,light,.71,0,.321);

  // A black service loop leaves each motor, hugs its moving link, then
  // returns to the next rotary joint. Both ends rotate with that link.
  function harness(link,key,points,r) {
    const tube=geom(key,()=>new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),26,r,8,false));
    mesh(link,tube,trim);
  }
  harness(shoulder,'wafer-hose-a-'+side,[
    [0,0,-.241],[.19,.301*side,-.359],[.52,.396*side,-.382],
    [1.219,.351*side,-.37],[1.492,.265*side,-.291],[first,0,-.221]
  ],.064);
  harness(elbow,'wafer-hose-b-'+side,[
    [0,0,-.295],[.034,.39*side,-.287],[.279,.486*side,-.114],
    [.737,.381*side,.054],[1.224,.343*side,.137],[1.472,.231*side,.143],[second,0,.143]
  ],.06);
  box(elbow,.112,.199,.168,trim,.719,.292*side,.052);
  batchStatic(shoulder);
  batchStatic(elbow);

  // Vacuum fork: two flat ceramic fingers under a thin, polished wafer.
  for(const [paint,r,y,h] of [[shell,.186,-.209,.191],[trim,.194,-.326,.102],
    [light,.188,-.388,.026],[steel,.158,-.432,.063]]) {
    drum(wrist,paint,r,h,0,y,0);
  }
  box(wrist,.383,.136,.543,trim,.089*side,-.505,0);
  for(const z of [-.187,.187]){
    box(wrist,1.045,.057,.123,steel,.646*side,-.555,z);
    box(wrist,.301,.021,.066,light,.272*side,-.523,z);
  }
  const center=.786*side;
  drum(wrist,trim,.503,.029,center,-.508,0);
  drum(wrist,steel,.501,.014,center,-.487,0);
  const disc=mesh(wrist,geom('arm-wafer',()=>new THREE.CircleGeometry(.499,48)),
    wafer,center,-.477,0);
  disc.rotation.x=-halfPi;
  batchStatic(wrist);

  // A two-link inverse kinematic solution keeps the wafer horizontal. Raise
  // before swinging, approach the transfer line, dwell, and retreat.
  function update(seconds) {
    const t=(seconds+index*3.235)%9;
    const travel=clampStep((t-.85)/2.21)-clampStep((t-5.24)/2.37);
    const pickup=clampStep(t/.85)-clampStep((t-7.71)/1.19);
    const place=clampStep((t-3.04)/.86)-clampStep((t-4.42)/.84);
    const reach=2.154+.239*travel-.159*Math.sin(travel*Math.PI);
    const height=1.839+.356*pickup-.589*place;
    turret.rotation.y=-side*(.103+1.18*travel);
    const dy=height-shoulderY;
    const d=Math.hypot(reach,dy);
    const angle=Math.atan2(dy,reach)+Math.acos((first*first+d*d-second*second)/(2*first*d));
    const x=side*first*Math.cos(angle),y=shoulderY+first*Math.sin(angle);
    shoulder.rotation.z=side>0?angle:Math.PI-angle;
    elbow.position.set(x,y,0);
    elbow.rotation.z=Math.atan2(height-y,side*reach-x);
    wrist.position.set(side*reach,height,0);
  }
  update(0);
  return update;
}
