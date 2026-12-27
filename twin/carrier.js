import * as THREE from '../vendor/three.module.min.js';

// A single carrier travels along the centre of the assembly line.
export function buildCarrier(root,kit,car){
  const {mesh,geom,box,rounded,cylinder,texture,batchStatic,steel,black,trim,orange,graphite,light,standard}=kit;
  const flat=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const chrome=standard(0xc6d3e3,.82,.21);
  const lime=flat(0x82ffb3),diode=flat(0xffc16b),cyan=flat(0x6beaff);
  const unit=geom('traffic-quad',()=>new THREE.PlaneGeometry());
  const halo=texture((c,w,h)=>{
    const gradient=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    gradient.addColorStop(0,'white');gradient.addColorStop(.25,'#e0fbff88');gradient.addColorStop(.6,'#a8cdff24');gradient.addColorStop(1,'#8bc9ff00');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
  },64,64);
  const glow=new THREE.SpriteMaterial({map:halo,color:0xa3e1ff,transparent:true,blending:THREE.AdditiveBlending,opacity:.69,depthWrite:false});
  const shadow=texture((c,w,h)=>{
    for(let i=0;i<24;i++){
      const k=i*1.25;
      c.beginPath();c.roundRect(k,k,w-k*2,h-k*2,22);c.fillStyle='#00041012';c.fill();
    }
  },128,128);
  const shade=new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false});
  function contact(g,w,d,x=0,z=0,y=.014){
    const plane=mesh(g,unit,shade,x,y,z);plane.rotation.x=-Math.PI/2;
    plane.scale.set(w,d,1);plane.castShadow=false;
  }
  function chassis(w,d){
    const g=new THREE.Group();
    for(const s of [-1,1])for(const e of [-1,1]){
      const tire=cylinder(g,.118,.105,black,s*(w*.5-.14),.122,e*(d*.5-.24));tire.rotation.z=Math.PI/2;
      cylinder(g,.069,.114,steel,tire.position.x,.122,tire.position.z).rotation.z=Math.PI/2;
    }
    rounded(g,w-.065,.18,d-.092,trim,0,.211,0,.08);
    rounded(g,w,.174,d,orange,0,.284,0,.084);
    rounded(g,w+.016,.077,d+.025,black,0,.207,0,.055);
    rounded(g,w-.018,.087,d-.02,graphite,0,.405,0,.035);
    rounded(g,w-.104,.041,d-.087,graphite,0,.461,0,.016);
    for(const s of [-1,1]){
      const x=s*(w/2-.218);
      box(g,.276,.116,.062,black,x,.292,d/2);
      box(g,.18,.062,.021,light,x,.29,d/2+.036);
      const beam=new THREE.Sprite(glow);beam.position.set(x,.29,d/2+.055);beam.scale.set(.66,.44,1);g.add(beam);
      for(const e of [-1,1]){
        const z=e*(d/2-.337);
        box(g,.044,.132,.245,trim,w/2*s,.299,z);
        box(g,.016,.052,.123,e>0?lime:diode,(w/2+.03)*s,.313,z);
        box(g,.06,.04,.17,steel,s*w/2,.36,z+.31);
      }
    }
    box(g,.191,.153,.067,black,0,.307,d/2);
    box(g,.119,.032,.02,cyan,0,.31,d/2+.039);
    return g;
  }
  const pod=chassis(2.31,4.92);
  for(const x of [-.56,.56])for(const z of [-.97,.97]){
    box(pod,.186,.195,.263,trim,x,.554,z);
    box(pod,.229,.052,.259,chrome,x,.635,z);
  }
  car.position.y=.66;
  car.rotation.y=Math.PI;
  pod.name='Assembly carrier';
  root.add(pod);
  contact(pod,3.35,6.28);
  contact(pod,2.77,5.8,0,0,.016);
  contact(pod,2.42,5.13,0,0,.489);
  contact(pod,1.7,4.32,0,0,.493);
  for(const s of [-1,1]){
    box(pod,.181,.032,3.9,graphite,s*.56,.504,0);
    box(pod,.055,.043,3.825,steel,s*.55,.519,0);
  }
  for(const x of [-.94,.94]){
    box(pod,.185,.076,.018,cyan,x,.294,2.512);
    box(pod,.154,.045,.018,light,x,.294,2.522);
    const bloom=new THREE.Sprite(glow);
    bloom.position.set(x,.294,2.549);
    bloom.scale.set(.59,.38,1);
    pod.add(bloom);
  }
  cylinder(pod,.092,.166,black,0,.334,2.472);
  cylinder(pod,.094,.031,cyan,0,.315,2.472);
  const reflected=new THREE.MeshBasicMaterial({map:halo,transparent:true,
    blending:THREE.AdditiveBlending,color:0x3acbff,opacity:.61,depthWrite:false});
  for(const x of [-.94,.94]){
    const patch=mesh(pod,unit,reflected,x,.025,2.79);
    patch.rotation.x=-Math.PI/2;
    patch.scale.set(.53,1.73,1);patch.castShadow=false;
  }
  batchStatic(pod);
  pod.traverse(node=>{node.castShadow=false;});
  car.traverse(node=>{node.castShadow=false;});
  pod.add(car);
  return pod;
}
