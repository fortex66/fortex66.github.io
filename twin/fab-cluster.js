import * as THREE from '../vendor/three.module.min.js';

// Spin chuck and step-and-scan carousel. Only rigid assemblies are batched,
// keeping the cassette index and the optical head independent of the chassis.
export function buildCluster(parent,kit,variant) {
  const {mesh,geom,box,rounded,tube,steel,black,shell,trim,light,wafer,batchStatic}=kit;
  const fixed=new THREE.Group(), spindle=new THREE.Group();
  parent.add(fixed,spindle);
  const tau=2*Math.PI;
  function drum(root,x,y,z,r,h,material,n=32) {
    const shape=geom('fab-drum:'+n,()=>new THREE.CylinderGeometry(1,1,1,n));
    const part=mesh(root,shape,material,x,y,z);
    part.scale.set(r,h,r);
    return part;
  }
  function band(root,x,y,z,r,width,material,n=48) {
    const shape=geom('fab-band:'+r+':'+width+':'+n,()=>new THREE.RingGeometry(r-width,r,n));
    mesh(root,shape,material,x,y,z).rotation.x=-Math.PI/2;
  }
  function silicon(x,z,r,y) {
    const shape=geom('fab-wafer',()=>new THREE.CircleGeometry(1,64));
    const slice=mesh(spindle,shape,wafer,x,y,z);
    slice.rotation.x=-Math.PI/2;
    slice.scale.setScalar(r);
    band(spindle,x,y+.002,z,r+.013,.018,steel,64);
  }

  // Recessed toe kick, white composite panels and black access seals.
  const plate=(w,d,height,y,m)=>rounded(fixed,w,d,height,m,0,y,0,.12).rotation.x=-Math.PI/2;
  plate(4.74,2.78,.19,.095,trim);
  plate(4.87,2.87,.048,.205,light);
  plate(4.92,2.94,.48,.462,shell);
  plate(4.93,2.96,.074,.734,steel);
  plate(4.83,2.88,.064,.79,trim);
  for(const x of [-1.77,-.59,.59,1.77]){
    box(fixed,1.107,.326,.021,trim,x,.467,1.475);
    box(fixed,1.078,.298,.032,shell,x,.469,1.483);
    for(let i=0;i<4;i++)box(fixed,.452,.022,.013,black,x-.196,.398+.047*i,1.505);
    box(fixed,.159,.085,.022,trim,x+.313,.509,1.506);
    box(fixed,.086,.034,.023,light,x+.313,.516,1.509);
  }

  if (variant===1) {
    // Five wafer nests surround an alignment hub. The gantry is fixed while
    // its objective moves down only after the carousel has stopped.
    const axis=-.612, orbit=.962, slots=5;
    spindle.position.set(axis,1.294,0);
    drum(fixed,axis,1.038,0,1.421,.46,shell,48);
    drum(fixed,axis,1.178,0,1.438,.068,light,48);
    drum(fixed,axis,1.263,0,1.459,.067,black,48);
    drum(spindle,0,.068,0,1.572,.146,steel,60);
    drum(spindle,0,.15,0,1.538,.083,trim,60);
    band(spindle,0,.193,0,1.514,.024,light,60);
    drum(spindle,0,.259,0,.367,.15,shell);
    drum(spindle,0,.339,0,.271,.053,steel);
    band(spindle,0,.368,0,.238,.057,light);
    for(let j=0;j<slots;j++){
      const a=tau*j/slots,x=orbit*Math.cos(a),z=orbit*Math.sin(a);
      drum(spindle,x,.23,z,.509,.086,black);
      band(spindle,x,.274,z,.501,.028,light);
      silicon(x,z,.452,.282);
      const mid=a+Math.PI/slots;
      box(spindle,.32,.017,.041,steel,1.212*Math.cos(mid),.197,1.212*Math.sin(mid)).rotation.y=-mid;
    }

    // Optical bridge, Z slide, concentric objective and coaxial illumination.
    const glass=axis+orbit;
    rounded(fixed,.885,2.197,1.379,shell,1.846,1.871,-.111,.092);
    box(fixed,.613,1.728,.105,trim,1.818,1.927,.588);
    box(fixed,.535,.086,.033,light,1.818,2.56,.654);
    for(let j=0;j<8;j++)box(fixed,.405,.038,.028,steel,1.818,1.34+j*.097,.646);
    for(let j=0;j<6;j++)box(fixed,.032,.043,.702,trim,2.29,1.236+.142*j,-.221);
    rounded(fixed,2.253,.436,.881,shell,1.161,2.937,0,.085);
    box(fixed,2.05,.075,.023,trim,1.142,2.938,.442);
    box(fixed,.719,.036,.025,light,.579,2.942,.453);
    drum(fixed,glass,2.691,0,.339,.2,trim);
    drum(fixed,glass,3.174,0,.306,.124,steel);
    band(fixed,glass,3.24,0,.221,.043,light);
    const lens=new THREE.Group();
    parent.add(lens);
    lens.position.set(glass,2.556,0);
    drum(lens,0,-.045,0,.211,.783,steel);
    drum(lens,0,-.423,0,.271,.284,black);
    drum(lens,0,-.459,0,.274,.061,light);
    drum(lens,0,-.61,0,.191,.108,steel);
    drum(lens,0,-.675,0,.148,.039,light);
    batchStatic(fixed);
    batchStatic(spindle);
    batchStatic(lens);
    return time=>{
      const step=time/2.9, phase=step%1;
      const u=Math.min(phase/.52,1);
      spindle.rotation.y=-(Math.floor(step)+u*u*(3-2*u))*tau/slots;
      lens.position.y=2.556-.237*Math.sin(Math.PI*Math.max(0,(phase-.52)/.48))**2;
    };
  }

  // Circular vacuum chamber with a recessed luminous seal and a perimeter
  // bolt circle. The spun wafer remains exposed from above.
  const z=.245;
  drum(fixed,0,1.198,z,1.315,.782,shell,56);
  drum(fixed,0,1.089,z,1.326,.059,trim,56);
  drum(fixed,0,1.411,z,1.334,.131,trim,56);
  drum(fixed,0,1.424,z,1.337,.064,light,56);
  drum(fixed,0,1.615,z,1.364,.152,steel,56);
  drum(fixed,0,1.712,z,1.216,.063,black,56);
  band(fixed,0,1.746,z,1.198,.056,light);
  for(let i=0;i<20;i++){
    const a=i*tau/20;
    drum(fixed,1.286*Math.sin(a),1.704,z+1.286*Math.cos(a),.035,.037,trim,6);
  }
  spindle.position.set(0,1.756,z);
  drum(spindle,0,.003,0,1.112,.065,steel,56);
  silicon(0,0,1.058,.039);
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    box(spindle,.118,.052,.083,trim,1.082*Math.sin(a),.043,1.082*Math.cos(a)).rotation.y=a;
  }

  // Staggered load locks with polished stepped caps and hard vacuum lines.
  for(const sign of [-1,1]){
    for(const rear of [false,true]){
      const x=sign*(rear?1.286:1.943), depth=rear?-1.08:.339;
      const cap=rear?2.715:2.044, r=rear?.477:.538;
      drum(fixed,x,1.12,depth,r*.89,.601,trim);
      drum(fixed,x,1.308,depth,r,.155,steel);
      drum(fixed,x,(cap+1.339)/2,depth,r*.946,cap-1.339,shell);
      drum(fixed,x,cap-.262,depth,r*.962,.163,trim);
      drum(fixed,x,cap-.26,depth,r*.966,.068,light);
      drum(fixed,x,cap,depth,r,.106,steel);
      drum(fixed,x,cap+.077,depth,r*.81,.083,trim);
      band(fixed,x,cap+.122,depth,r*.748,.052,light);
      drum(fixed,x,cap+.128,depth,r*.509,.062,steel);
      for(const side of [-1,1])box(fixed,.07,.247,.125,black,x+side*r,cap-.021,depth);
    }
    // Service columns, pressure gauges and paired elbow runs to the pods.
    const x=sign*2.104;
    drum(fixed,x,1.625,-.951,.204,1.651,steel);
    for(const y of [.96,2.21,2.433])drum(fixed,x,y,-.951,.237,.077,trim);
    drum(fixed,x,2.244,-.719,.133,.126,black,16).rotation.x=Math.PI/2;
    drum(fixed,x,2.244,-.649,.104,.018,light,16).rotation.x=Math.PI/2;
    tube(fixed,[[x,2.424,-.951],[x,2.822,-.951],[sign*2.028,2.989,-.97],
      [1.806*sign,3.017,-1.046],[1.464*sign,3.014,-1.08],[1.29*sign,2.854,-1.08]],.067,steel);
    tube(fixed,[[x,1.908,-.959],[x,1.908,-.453],[x,1.791,-.326],
      [x,1.597,-.287],[x,1.564,.021]],.077,steel);
    drum(fixed,sign*1.489,1.326,.274,.184,.635,steel,16).rotation.z=Math.PI/2;
  }
  batchStatic(fixed);
  batchStatic(spindle);
  return time=>{spindle.rotation.y=time*.34;};
}
