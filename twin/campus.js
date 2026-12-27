import * as THREE from '../vendor/three.module.min.js';

const accents=['#6eddf4','#ffba67','#bea7fc'];
const lit=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
function horizontal(parent,kit,width,depth,y,material){
  const geom=kit.geom('plane:'+width+':'+depth,()=>new THREE.PlaneGeometry(width,depth));
  const plate=kit.mesh(parent,geom,material,0,y,0);
  plate.rotation.x=-Math.PI/2;
  plate.castShadow=false;
  return plate;
}

// The concrete, safety markings and pools of light share one atlas. Draw in
// world coordinates so floor joints line up with the columns and machinery.
function concrete(c,w,h){
  c.scale(w/37.6,h/17);
  c.translate(18.8,8.5);
  c.fillStyle='#455969';
  c.fillRect(-18.8,-8.5,37.6,17);
  function pool(x,z,r,inside,outside){
    const fill=c.createRadialGradient(x,z,0,x,z,r);
    fill.addColorStop(0,inside);fill.addColorStop(1,outside);
    c.fillStyle=fill;c.fillRect(x-r,z-r,r*2,r*2);
  }
  c.fillStyle='#203549';
  c.fillRect(-18.8,5.56,37.6,2.94);
  c.fillStyle='#25394c';
  c.fillRect(-18.8,-8.5,37.6,1.62);
  for(let x=-18.8;x<18.8;x+=2.35)for(let z=-8.5;z<8.5;z+=2.125){
    c.lineWidth=.026;c.strokeStyle='#131f2f6a';c.strokeRect(x,z,2.35,2.125);
    c.lineWidth=.014;c.strokeStyle='#c9e3f337';c.strokeRect(x+.023,z+.021,2.35,2.125);
  }
  for(const {x,z,size} of window.factoryStops){
    pool(x,z-1.35,4.4,'#c3e9ff9c','#c5e0ff00');
    pool(x,z,2.91*size,'#021222d8','#04141c00');
  }
  // Mark the common logistics aisle, turning clearance and service walkway.
  c.strokeStyle='#f5b047'; c.lineWidth=.09;
  c.fillStyle='#f4ae45';
  for(const z of [5.56,8.25])c.fillRect(-18.8,z,37.6,.074);
  for(const r of [2.15,4.15]){
    c.beginPath();c.moveTo(-18.8,1.27-r);c.lineTo(14.48,1.27-r);
    c.arc(14.48,1.27,r,-Math.PI/2,Math.PI/2);
    c.lineTo(-18.8,1.27+r);c.stroke();
  }
  c.fillStyle='#d8e7efa6';
  for(let j=0;j<7;j++)c.fillRect(2.15,5.77+j*.338,1.4,.215);
  c.strokeStyle='#b8cada9f';c.lineWidth=.095;
  for(const x of [-12.7,-1,6,11]){
    for(let j=0;j<2;j++){
      c.beginPath();c.moveTo(x+j*.38,6.54);c.lineTo(x+j*.38+.39,6.93);c.lineTo(x+j*.38,7.32);c.stroke();
    }
  }
  c.fillStyle='#adc5d4bb';
  c.font='bold .66px Arial';
  c.fillText('OUT',-15.66,7.19);
  c.fillText('LINE 01',7.36,7.19);
  for(const [x,l] of [[-18.68,27.69],[9.23,5.16]]){
    c.fillStyle=accents[x<0?0:1];c.fillRect(x,-.74,l,.101);
  }
  c.fillStyle=accents[1];c.fillRect(2.98,5.13,11.34,.102);
  c.fillStyle=accents[2];c.fillRect(-18.68,5.13,21.37,.102);
  // Deterministic aggregate and subtle wear avoid a flat mirror-like floor.
  const data=c.getImageData(0,0,w,h);
  let seed=449;
  for(let i=0;i<data.data.length;i+=4){
    seed=Math.imul(1664525,seed)+1013904223|0;
    const noise=seed/268435456;
    for(let j=i;j<i+3;j++)data.data[j]+=noise;
  }
  c.putImageData(data,0,0);
}

export function buildFloor(scene,kit){
  const {texture,box,steel,graphite,standard,cylinder,black}=kit;
  const grid=texture((c,w,h)=>{
    c.fillStyle='#0e1824';c.fillRect(0,0,w,h);
    c.strokeStyle='#263c5059';c.lineWidth=2;c.strokeRect(0,0,w,h);
    c.fillStyle='#4c6571';c.fillRect(0,0,3,3);
  },256,256);
  grid.wrapS=grid.wrapT=THREE.RepeatWrapping;grid.repeat.set(64,64);
  horizontal(scene,kit,240,240,-.8,new THREE.MeshBasicMaterial({map:grid}));
  const base=new THREE.Group();scene.add(base);
  box(base,37.36,.62,16.8,black,0,-.48,0);
  box(base,37.51,.18,16.94,steel,0,-.2,0);
  box(base,37.6,.11,17,graphite,0,-.061,0);
  horizontal(base,kit,37.6,17,0,new THREE.MeshBasicMaterial({map:texture(concrete,2048,928)}));
  const yellow=standard(0xffb619,.31,.49);
  const light=lit('#cae2ef');
  for(let i=-7;i<=7;i++){
    const x=i*2.52;
    box(base,.22,.52,.12,graphite,x,-.42,8.41);
    box(base,1.67,.053,.025,light,x,-.18,8.5);
  }
  for(const [x,z] of [[-18.21,3.3],[-18.21,-.61],[-18.21,5.77],[1.67,5.83],[4.02,5.83],[13.8,5.84],[18.1,5.83],[13.93,.43],[13.93,2.35]]){
    box(base,.36,.075,.35,black,x,.042,z);
    cylinder(base,.105,.94,yellow,x,.532,z);
    for(const y of [.75,.48])cylinder(base,.11,.101,black,x,y,z);
  }
  return base;
}

export function highlightFloor(scene,kit,parts,index){
  const paint=new THREE.MeshBasicMaterial({color:accents[index],transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false,opacity:0});
  for(const [l,r,b,f] of parts){
    const strip=horizontal(scene,kit,r-l,f-b,.008,paint);
    strip.position.set((l+r)/2,.008,(b+f)/2);
  }
  return paint;
}
