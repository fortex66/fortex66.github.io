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
  c.scale(w/32.4,h/14.4);
  c.translate(16.2,7.2);
  c.fillStyle='#445464';
  c.fillRect(-16.2,-7.2,32.4,14.4);
  function pool(x,z,r,inside,outside){
    const fill=c.createRadialGradient(x,z,0,x,z,r);
    fill.addColorStop(0,inside);fill.addColorStop(1,outside);
    c.fillStyle=fill;c.fillRect(x-r,z-r,r*2,r*2);
  }
  for(const x of [-10.4,0,10.4]){
    pool(x,-.65,7,'#cce7ff9f','#b8d6f000');
    pool(x,-.65,4,'#04121fdc','#04121f00');
    for(const side of [-1,1])pool(x+side*2.3,-5.9,2.3,'#d3ebffad','#b2d4ec00');
  }
  const edge=c.createLinearGradient(0,-6.9,0,-4.98);
  edge.addColorStop(0,'#090e1bde');edge.addColorStop(1,'#11192800');
  c.fillStyle=edge;c.fillRect(-16.2,-7.2,32.4,2.25);
  c.fillStyle='#0e273880';c.fillRect(-16.2,3.85,32.4,3.4);
  for(let x=-15.6;x<16.2;x+=2.6)for(let z=-7.2;z<7.2;z+=2.4){
    c.lineWidth=.024;c.strokeStyle='#19283760';c.strokeRect(x,z,2.6,2.4);
    c.lineWidth=.012;c.strokeStyle='#d0f3ff45';c.strokeRect(x+.023,z+.021,2.55,2.352);
  }
  c.fillStyle='#f4ae45';
  for(const z of [3.76,6.94])c.fillRect(-16.2,z,32.4,.064);
  for(const x of [-15.6,-5.2,5.2,15.6]){
    c.fillRect(x-.024,-6.3,.048,10);
    c.fillStyle='#b9cacc70';
    for(let z=-6;z<3;z+=.53)c.fillRect(x-.27,z,.54,.09);
    c.fillStyle='#f4ae45';
  }
  for(const [i,x] of [-10.4,0,10.4].entries()){
    const color=accents[i];
    c.strokeStyle=color;c.lineWidth=.07;
    for(const side of [-1,1])for(const dir of [-1,1]){
      const xx=x+side*4.62,zz=-.65+dir*3.93;
      c.beginPath();c.moveTo(xx-side*1.12,zz);c.lineTo(xx,zz);c.lineTo(xx,zz-dir*.8);c.stroke();
    }
    c.fillStyle='#dae5edcf';
    c.font='bold 1.12px Arial';c.textAlign='center';
    c.fillText('0'+(i+1),x,6.08);
    c.fillStyle=color;c.fillRect(x-.69,6.28,1.38,.079);
    for(const dir of [-1,1]){
      if((i===0&&dir<0)||(i===2&&dir>0))continue;
      c.strokeStyle='#cbdde6ad';c.lineWidth=.071;
      for(let k=0;k<2;k++){
        const xx=x+2.3*dir+k*.29;
        c.beginPath();c.moveTo(xx-.15,5.26);c.lineTo(xx+.15,5.56);c.lineTo(xx-.15,5.86);c.stroke();
      }
    }
  }
  for(let j=0;j<7;j++){
    c.fillStyle='#becadbba';
    c.fillRect(4.47,4.14+j*.368,1.46,.21);
  }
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
  box(base,32.18,.62,14.22,black,0,-.48,0);
  box(base,32.34,.18,14.32,steel,0,-.2,0);
  box(base,32.42,.11,14.42,graphite,0,-.061,0);
  horizontal(base,kit,32.4,14.4,0,new THREE.MeshBasicMaterial({map:texture(concrete,2048,912)}));
  const yellow=standard(0xffb619,.31,.49);
  const light=lit('#cae2ef');
  for(let i=-6;i<=6;i++){
    const x=i*2.6;
    box(base,.22,.52,.12,graphite,x,-.42,7.106);
    box(base,1.67,.053,.025,light,x+(i===6?-.83:.83),-.18,7.17);
  }
  for(const x of [-15.6,-5.2,5.2,15.6]){
    for(const z of [3.25,-4.51]){
      box(base,.36,.075,.35,black,x,.042,z);
      cylinder(base,.105,.94,yellow,x,.532,z);
      for(const y of [.75,.48])cylinder(base,.11,.101,black,x,y,z);
    }
    for(let i=0;i<5;i++)box(base,.083,.049,.49,steel,x,.028,-3.15+i*1.16);
  }
  return base;
}

export function highlightFloor(scene,kit,x,index){
  const paint=new THREE.MeshBasicMaterial({color:accents[index],transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false,opacity:0});
  const strip=horizontal(scene,kit,9.9,10.66,.008,paint);
  strip.position.set(x,.008,.52);
  return paint;
}

export function automationFixtures(g,kit){
  const {box,steel,graphite,black,white,standard,cylinder}=kit;
  const warning=standard(0xf5ab21,.28,.38),blue=standard(0x236996,.46,.3);
  const ice=lit(0xa4f2ff);
  for(const x of [-3.68,-1.33,.92,3.4]){
    box(g,.113,2.63,.125,steel,x,1.315,-2.66);
    box(g,.22,.085,.26,black,x,.042,-2.66);
  }
  for(const y of [.2,2.59])box(g,7.28,.13,.14,graphite,-.12,y,-2.66);
  for(const y of [2.78,2.98,3.12])cylinder(g,.068,7.24,y===2.98?blue:steel,-.12,y,-2.66).rotation.z=Math.PI/2;
  for(const x of [-3.62,-1.33,.92,3.42])box(g,.093,.68,.19,graphite,x,2.86,-2.67);
  for(let i=0;i<3;i++){
    const x=-3.7+.71*i;
    box(g,.69,2.08,.86,white,x,1.08,-2.1);
    box(g,.63,1.86,.08,graphite,x,1.13,-1.64);
    box(g,.49,.32,.04,blue,x,1.75,-1.59);
    for(let k=0;k<5;k++)box(g,.44,.036,.04,steel,x,.43+.116*k,-1.59);
    box(g,.27,.047,.05,ice,x,1.28,-1.6);
  }
  for(const side of [-1,1]){
    for(const x of [-3.8,-1.48,1.5,3.8]){
      box(g,.086,.8,.095,warning,x,.4,side*2.59);
      box(g,.17,.07,.16,black,x,.038,side*2.59);
      box(g,.089,.088,.097,graphite,x,.62,side*2.59);
    }
    for(const y of [.41,.78])box(g,7.68,.058,.065,warning,0,y,side*2.59);
  }
  for(let i=0;i<3;i++){
    box(g,.96,.18,.58,graphite,-3.58,.12+i*.2,.36);
    box(g,.9,.025,.55,blue,-3.58,.22+i*.2,.36);
  }
}
