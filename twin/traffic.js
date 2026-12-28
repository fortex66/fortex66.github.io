import * as THREE from '../vendor/three.module.min.js';

// All vehicle distances are measured along the shared +Z aisle. The transport
// sequence repeats as one 24-second shift of equally spaced body carriers.
export function buildTraffic(root,kit,body,extra=0){
  const {mesh,geom,box,rounded,cylinder,texture,batchStatic,steel,shell,black,trim,orange,graphite,light,standard}=kit;
  const flat=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const blue=standard(0x1253a6,.36,.33),chrome=standard(0xc6d3e3,.82,.21);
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
  const crate=new THREE.Group();
  box(crate,.685,.448,.49,blue);
  for(const side of [-1,1]){
    box(crate,.188,.055,.024,trim,0,.122,.248*side);
    for(let i=-3;i<=3;i++)box(crate,.016,.374,.516,blue,i*.095,-.014,0);
    for(let i=-2;i<=2;i++)box(crate,.71,.39,.018,blue,0,-.01,i*.105);
  }
  for(const y of [.221,-.186,.155])box(crate,.741,.033,.547,blue,0,y,0);
  box(crate,.613,.007,.418,standard(0x0b2959,.25,.54),0,.235,0);
  box(crate,.117,.066,.012,shell,-.192,.061,.26);
  batchStatic(crate);

  // The same lift deck, bumper sensors and drive wheels serve both AMR sizes.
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
    batchStatic(g);
    return g;
  }
  const pod=chassis(2.31,4.92);
  for(const x of [-.829,.829])for(const z of [-1.34,1.34]){
    box(pod,.186,.195,.263,trim,x,.554,z);
    box(pod,.229,.052,.259,chrome,x,.635,z);
  }
  const car=body.clone();car.position.y=.66;
  if(extra)car.rotation.y=Math.PI;
  pod.add(car);
  contact(pod,3.35,6.28);
  contact(pod,2.77,5.8,0,0,.016);
  contact(pod,2.42,5.13,0,0,.489);
  contact(pod,1.7,4.32,0,0,.493);
  for(const s of [-1,1]){
    box(pod,.181,.032,3.9,graphite,s*.762,.504,0);
    box(pod,.055,.043,3.825,steel,s*.752,.519,0);
  }
  const truck=chassis(1.21,1.58);
  for(const z of [-.325,.325]){
    const bin=crate.clone();bin.position.set(0,.754,z);truck.add(bin);
  }
  for(const x of [-.483,.483]){
    box(truck,.039,.075,1.24,chrome,x,.546,0);
    for(const z of [-.605,.605])box(truck,.042,.518,.042,chrome,x,.756,z);
    box(truck,.045,.048,1.24,chrome,x,1.019,0);
  }
  contact(truck,1.73,2.23);
  contact(truck,1.5,1.97,0,0,.017);
  contact(truck,1.05,1.56,0,0,.488);

  // Floor-projected lidar fan. Depth testing keeps the sector below real loads.
  const scanMap=texture((c,w,h)=>{
    const sweep=c.createLinearGradient(0,0,0,h);
    sweep.addColorStop(0,'#2acaffab');sweep.addColorStop(1,'#55ceff00');
    c.beginPath();c.moveTo(w/2,0);c.lineTo(w,h*.86);c.quadraticCurveTo(w*.5,h*1.13,0,h*.86);c.closePath();c.clip();
    c.fillStyle=sweep;c.fillRect(0,0,w,h);
    c.strokeStyle='#71dbff77';c.lineWidth=2;
    for(let i=0;i<=6;i++){c.beginPath();c.moveTo(w/2,0);c.lineTo((-1+1.2*i/6)*w+w*.9,h);c.stroke();}
    for(let i=1;i<=4;i++){c.beginPath();c.ellipse(w/2,0,w*.24*i,h*.242*i,0,0,Math.PI);c.stroke();}
  },256,256);
  const scanMat=new THREE.MeshBasicMaterial({map:scanMap,transparent:true,blending:THREE.AdditiveBlending,opacity:.68,depthWrite:false});
  const fan=mesh(truck,unit,scanMat,0,.049,1.81);
  fan.scale.set(2.35,2,1);fan.rotation.x=-Math.PI/2;
  const carriers=[],carts=[];
  function convoy(source,count,x,list){
    for(let i=0;i<count;i++){
      const vehicle=source.clone();
      vehicle.position.x=x;root.add(vehicle);list.push(vehicle);
      vehicle.name=(source===pod?'Body carrier ':'Parts AMR ')+i;
      vehicle.traverse(o=>{o.castShadow=false;});
    }
  }
  if(extra){
    // The transport platform follows the visitor. Only the side lane loops.
    convoy(pod,1,1.23,carriers);
    const lead=carriers[0];
    for(const x of [-.94,.94]){
      box(lead,.185,.076,.018,cyan,x,.294,2.512);
      box(lead,.154,.045,.018,light,x,.294,2.522);
      const bloom=new THREE.Sprite(glow);
      bloom.position.set(x,.294,2.549);
      bloom.scale.set(.59,.38,1);
      lead.add(bloom);
    }
    cylinder(lead,.092,.166,black,0,.334,2.472);
    cylinder(lead,.094,.031,cyan,0,.315,2.472);
    const reflected=new THREE.MeshBasicMaterial({map:halo,transparent:true,
      blending:THREE.AdditiveBlending,color:0x3acbff,opacity:.61,depthWrite:false});
    for(const x of [-.94,.94]){
      const patch=mesh(lead,unit,reflected,x,.025,2.79);
      patch.rotation.x=-Math.PI/2;
      patch.scale.set(.53,1.73,1);patch.castShadow=false;
    }
    const length=66+11*extra;
    convoy(truck,Math.floor(length/18),-2.53,carts);
    return {lead,carts,tick(time,z){
      lead.position.z=z;
      carts.forEach((cart,i)=>{
        cart.position.z=14-(i*length/carts.length+time*.97+14)%length;
        cart.rotation.y=Math.PI;
        const distance=z-cart.position.z;
        cart.visible=distance>-10 && distance<78;
      });
    }};
  }
  convoy(pod,4,1.23,carriers);
  convoy(truck,4,-2.5,carts);
  convoy(truck,3,4.36,carts);
  const loop=(z,len=72)=>18-((18-z)%len+len)%len;
  function tick(time){
    // Decelerate for inspection at the foreground stop. A second shuttle
    // approaches the same point as the first clears the end of the aisle.
    const a=time/24;
    const distance=18*(a-.86*Math.sin(2*Math.PI*a)/(2*Math.PI));
    carriers.forEach((g,i)=>g.position.z=loop(2.86+distance-i*18));
    carts.forEach((g,i)=>{
      const inbound=i<4;
      g.rotation.y=inbound?0:Math.PI;
      g.position.z=loop(inbound?2.87+18*a-i*18:-6-24*a-(i-4)*24);
    });
  }
  tick(0);

  // Fixed returnable packaging racks at the edge of each production cell.
  const rack=new THREE.Group();
  for(const x of [-.8,.8])for(const z of [-.345,.345])box(rack,.054,1.56,.055,steel,x,.8,z);
  for(let i=0;i<=2;i++){
    const y=.127+i*.503;
    box(rack,1.694,.043,.751,chrome,0,y,0);
    for(const x of [-.39,.39]){
      const bin=crate.clone();bin.position.set(x,y+.247,0);rack.add(bin);
    }
  }
  contact(rack,2.5,1.25);batchStatic(rack);
  for(const x of [5.83,-5.83]){
    for(const z of [9.07,-1.84,-12.84,-23.84,-34.84]){
      const g=rack.clone();g.rotation.y=Math.PI/2;g.position.set(x,0,z);root.add(g);
    }
  }
  return {carriers,carts,tick};
}
