import * as THREE from '../vendor/three.module.min.js';

// Printed floor markings and the enamel on each machine use the same color key.
const accents=['#5bdfff','#ffae4c','#b5a3ff'];
const flat=(color)=>new THREE.MeshBasicMaterial({color,toneMapped:false});
const palettes=new WeakMap();

function palette(kit){
  if(!palettes.has(kit)){
    const paint=accents.map(hex=>kit.standard(hex,.24,.35));
    const light=accents.map(hex=>flat(hex));
    palettes.set(kit,{paint,light,strip:flat(0xe1f6ff)});
  }
  return palettes.get(kit);
}
function finishFloor(ctx,w,h){
  // A seeded stipple gives a fine epoxy grain without a network texture.
  const img=ctx.getImageData(0,0,w,h);
  let seed=137;
  for(let i=0;i<img.data.length;i+=4){
    seed=Math.imul(1664525,seed)+1013904223|0;
    const v=seed/0x20000000;
    for(let k=0;k<3;k++)img.data[i+k]+=v;
  }
  ctx.putImageData(img,0,0);
}

function floorTile(kit){
  const map=kit.texture((c,w,h)=>{
    c.fillStyle='#182631';
    c.fillRect(0,0,w,h);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const x=i*w/2,y=j*h/2;
      c.fillStyle='#0a171f';
      c.fillRect(x,y,w/2,h/2);
      c.fillStyle='#364550';
      c.fillRect(x+1,y+1,w/2-1,h/2-1);
      const ramp=c.createLinearGradient(x,y,x+w/2,y+h/2);
      ramp.addColorStop(0,'#203240');
      ramp.addColorStop(1,'#1c2c37');
      c.fillStyle=ramp;
      c.fillRect(x+2,y+2,w/2-2,h/2-2);
    }
    finishFloor(c,w,h);
  },512,512);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(32,32);
  return map;
}

function laneMap(kit,index){
  const color=accents[index];
  return kit.texture((c,w,h)=>{
    // One screen-printed six-metre bay. The front edge is the operator aisle.
    const dusk=c.createLinearGradient(0,0,0,h);
    dusk.addColorStop(0,'#15212d');dusk.addColorStop(.3,'#324754');
    dusk.addColorStop(.57,'#42596a');dusk.addColorStop(.85,'#1a2a36');
    dusk.addColorStop(1,'#223341');
    c.fillStyle=dusk;c.fillRect(0,0,w,h);
    for(let i=0;i<h;i+=256)for(let j=0;j<w;j+=256){
      c.strokeStyle='#0007';c.lineWidth=1.5;c.strokeRect(j,i,256,256);
      c.strokeStyle='#fff2';c.lineWidth=1;c.strokeRect(j+1,i+1,254,254);
    }
    for(const y of [80,597]){
      c.fillStyle=color;c.fillRect(0,y,512,5);
      c.fillStyle='#bddbea';c.fillRect(0,y+9,512,1);
    }
    // Drain / access grate, aisle edge and recessed ground lights.
    c.fillStyle='#0e1922';c.fillRect(0,795,512,24);
    for(let x=1;x<512;x+=4){c.fillStyle='#556977';c.fillRect(x,798,1,18);}
    c.fillStyle='#dbb268';c.fillRect(0,839,w,4);
    c.fillStyle='#fff9';c.fillRect(0,855,28,2);
    c.fillStyle=color+'99';c.fillRect(28,870,9,49);
    c.fillStyle='#cfdfebbe';c.font='bold 60px Arial';
    c.fillText(['A','B','C'][index],51,917);
    for(let i=0;i<3;i++){
      const x=435-i*21;
      c.fillStyle='#e1ecf28c';c.beginPath();
      c.moveTo(x,877);c.lineTo(x-13,895);c.lineTo(x,913);c.lineTo(x+10,913);
      c.lineTo(x-3,895);c.lineTo(x+10,877);c.fill();
    }
    c.shadowColor='#02080e';c.shadowBlur=21;c.fillStyle='#020911bc';
    c.fillRect(59,161,399,164);
    c.fillRect(76,348,360,239);
    c.fillRect(0,639,512,151);
    c.shadowBlur=0;
    c.fillStyle='#03080f9e';
    c.fillRect(80,353,352,226);
    for(const x of [34,457]){
      c.fillStyle=color+'bb';c.fillRect(x,353,5,227);
      c.fillRect(x,353,x>100?-22:22,5);c.fillRect(x,575,x>100?-22:22,5);
    }
    finishFloor(c,w,h);
  },512,1024);
}

export function buildHall(scene,kit,zones,midpoint,batchStatic){
  const {box,steel,graphite,black,standard,mesh,geom}=kit;
  const {light,strip}=palette(kit);
  const hall=new THREE.Group();scene.add(hall);
  const floor=mesh(scene,new THREE.PlaneGeometry(211.2,211.2),
    new THREE.MeshBasicMaterial({map:floorTile(kit)}),0,-.014,0);
  floor.rotation.x=-Math.PI/2;floor.castShadow=false;
  const line=new THREE.Group();scene.add(line);
  const enamel=standard(0x324455,.42,.38);
  zones.forEach((zone,k)=>{
    const map=laneMap(kit,k);
    const bay=new THREE.MeshBasicMaterial({map});
    for(const spec of zone.specs){
      const panel=mesh(line,geom('bay',()=>new THREE.PlaneGeometry(6.6,13.2)),bay,spec.point.x,-.005,zone.z+2.55);
      panel.rotation.set(-Math.PI/2,0,Math.PI);
      panel.castShadow=false;
    }
    const width=(zone.end-zone.start)+6.6,cx=zone.start-midpoint+width/2-3.3;
    for(const side of [-1,1]){
      const x=cx+side*(width/2-.06);
      for(const z of [-1.6,1.5,4.4,7.1]){
        box(line,.18,.115,1.84,graphite,x,.061,zone.z+z);
        box(line,.12,.012,1.48,light[k],x,.122,zone.z+z);
      }
    }
  });
  // Drive housings and short guide posts keep the belt connected to the floor.
  const caution=standard(0xf7ad28,.32,.44);
  for(const [i,spec] of zones.flatMap(zone=>zone.specs).entries()){
    const k=i<5?0:i<8?1:2;
    const {x,z}=spec.point;
    for(const side of [-1,1]){
      const px=x+2.64*side;
      box(line,.135,1.31,.115,enamel,px,.656,z-1.035);
      box(line,.167,.52,.145,caution,px,.44,z-1.035);
      for(const y of [.37,.51])box(line,.17,.051,.15,black,px,y,z-1.035);
      box(line,.17,.24,.145,graphite,px,1.215,z-1.035);
      box(line,.155,.04,.146,light[k],px,1.228,z-1.035);
      box(line,.28,.06,.28,steel,px,.036,z-1.035);
      box(line,.14,.41,.12,steel,px,.968,z+.96);
    }
    box(line,4.92,.23,.042,graphite,x,.788,z-.92);
    box(line,4.96,.022,.038,steel,x,.86,z-.945);
    for(let j=0;j<6;j++)box(line,.455,.022,.028,light[k],x-2+j*.81,.74,z-.953);
    if(i===0 || i===10){
      const end=x+(i===0?-3.08:3.08);
      box(line,.26,.6,2.06,enamel,end,.77,z);
      box(line,.24,.048,1.97,caution,end,1.076,z);
      for(let j=0;j<8;j++)box(line,.267,.051,.11,black,end,1.076,z-.86+j*.242);
      for(const dz of [-.78,.78]){
        box(line,.24,.7,.22,graphite,end,.36,z+dz);
        box(line,.39,.088,.31,steel,end,.045,z+dz);
      }
    }
  }
  batchStatic(line);

  // Repeat the structural bays along the full route, so close and distant
  // objects have different parallax as the visitor travels past them.
  const wall=standard(0x142634,.44,.5),glass=flat(0x91b9d6);
  const edge=standard(0xc28a2a,.22,.4);
  const air=standard(0x4593ae,.51,.41);
  box(hall,176,14,.3,wall,0,7,16);
  for(let i=-10;i<=11;i++){
    const x=i*6.6;
    box(hall,.42,14,.56,enamel,x,7,11.5);
    box(hall,.65,.88,.83,black,x,.44,11.5);
    for(const y of [1.4,2.9,5.2,7.7,10.8]){
      box(hall,.47,.12,.63,graphite,x,y,11.5);
    }
    for(let j=0;j<5;j++){
      box(hall,1.16,3.46,.13,glass,x+.7+1.3*j,4.31,15.75);
    }
    box(hall,3.7,.08,.34,strip,x+3.1,5.92,11.45);
    // Plinths, louvres, work lights and a gantry walkway at the back.
    box(hall,6.6,.24,2.25,graphite,x+3.3,3.72,11.6);
    for(const y of [4.31,4.75])box(hall,6.6,.04,.04,edge,x+3.3,y,10.5);
    for(let j=0;j<4;j++)box(hall,.04,.94,.04,edge,x+j*1.65,4.28,10.5);
    box(hall,3.2,.07,.45,strip,x+3.3,3.55,10.8);
    box(hall,5.1,.22,1.5,black,x+3.2,.11,11.5);
    for(let j=0;j<4;j++){
      const px=x+1.44+j*1.18;
      box(hall,1.15,2.5,1.34,enamel,px,1.47,11.5);
      for(let f=0;f<4;f++)box(hall,.76,.045,.04,graphite,px,.55+f*.095,10.827);
      box(hall,.048,.3,.04,steel,px+.425,1.32,10.819);
      box(hall,.65,.38,.03,black,px,2.02,10.813);
      box(hall,.48,.22,.04,air,px,2.02,10.796);
      box(hall,.07,.034,.04,strip,px-.16,2.04,10.774);
    }
  }
  for(const y of [2.56,3.7,4.85,6,8.2,9.1])box(hall,160,.08,.14,graphite,0,y,15.6);
  for(const y of [3.45,3.64,3.82])box(hall,160,.13,.13,steel,0,y,11.5);
  for(const y of [5.75,8.28,11.8])box(hall,160,.24,.65,graphite,0,y,11.6);
  batchStatic(hall);
  return hall;
}

export function dressCell(g,kit,i){
  const {box,steel,graphite,black}=kit;
  const {paint,light,strip}=palette(kit);
  const k=i<5?0:i<8?1:2;
  box(g,4.5,.055,.012,paint[k],0,3.69,.006);
  for(const x of [-2.13,2.13]){
    box(g,.058,2.81,.045,steel,x-.12,1.73,.008);
    box(g,.024,2.68,.046,graphite,x-.12,1.75,.011);
    box(g,.108,.7,.034,paint[k],x+.08,.56,.009);
    box(g,.045,1.9,.038,strip,x-.14,1.97,.039);
  }
  // The infeed edge of the cell, facing the moving pallet.
  box(g,4.48,.175,.25,black,0,.115,1.74);
  box(g,4.25,.036,.012,light[k],0,.13,1.873);
  for(const x of [-2.18,2.18]){
    box(g,.107,.62,.116,graphite,x,.31,1.785);
    box(g,.095,.074,.117,strip,x,.56,1.785);
  }
}
