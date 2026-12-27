import * as THREE from '../vendor/three.module.min.js';

const accents=['#58dcf8','#ffb44e','#b8a0ff'];
const lit=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
function plane(group,kit,width,length,y,material) {
  const floor=kit.mesh(group,kit.geom('floor:'+width+':'+length,()=>new THREE.PlaneGeometry(width,length)),material,0,y,0);
  floor.rotation.x=-Math.PI/2;
  floor.castShadow=false;
  return floor;
}

export function buildStudio(scene,kit) {
  const grid=kit.texture((c,w,h)=>{
    c.fillStyle='#111d2a';c.fillRect(0,0,w,h);
    c.fillStyle='#1b3040';
    c.fillRect(0,0,1,h);c.fillRect(0,0,w,1);
    c.fillStyle='#36505f';c.fillRect(0,0,3,3);
    for(let i=0;i<4;i++){
      c.fillRect(0,i*128,2,2);
      c.fillRect(i*128,0,2,2);
    }
  },512,512);
  grid.wrapS=grid.wrapT=THREE.RepeatWrapping;
  grid.repeat.set(48,48);
  plane(scene,kit,192,192,-.85,new THREE.MeshBasicMaterial({map:grid}));
}

function deckMap(kit,index){
  return kit.texture((c,w,h)=>{
    const light=c.createRadialGradient(312,105,12,w*.43,h*.36,635);
    light.addColorStop(0,'#7894a5');light.addColorStop(.5,'#466074');light.addColorStop(1,'#253948');
    c.fillStyle=light;c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=128)for(let y=0;y<h;y+=128){
      c.strokeStyle='#08192382';c.strokeRect(x,y,128,128);
      c.strokeStyle='#dffcff22';c.strokeRect(x+1,y+1,126,126);
      c.fillStyle='#0c1c2a';c.fillRect(x+6,y+6,3,3);
    }
    const img=c.getImageData(0,0,w,h);
    let seed=102;
    for(let p=0;p<img.data.length;p+=4){
      seed=Math.imul(1664525,seed)+1013904223|0;
      for(let i=0;i<3;i++)img.data[p+i]+=seed/0x20000000;
    }
    c.putImageData(img,0,0);
    c.lineWidth=4;c.strokeStyle=accents[index];c.strokeRect(16,16,w-32,h-32);
    c.strokeStyle='#bcd0dc8e';c.lineWidth=2;c.setLineDash([14,8]);c.strokeRect(30,30,w-60,h-60);
    c.fillStyle='#15263477';c.shadowBlur=25;c.shadowColor='#020d17';
    c.fillRect(118,118,w-236,h-246);
    c.shadowBlur=0;
    c.fillStyle='#e8f4ffdb';c.font='bold 76px Arial';c.fillText('ABC'[index],w-112,h-50);
    c.fillStyle=accents[index];
    for(let x=55;x<198;x+=16){
      c.beginPath();c.moveTo(x,h-81);c.lineTo(x+10,h-81);c.lineTo(x+22,h-49);c.lineTo(x+12,h-49);c.fill();
    }
    for(let y=52;y<h-115;y+=10){
      c.fillStyle='#142331';c.fillRect(48,y,26,7);c.fillRect(w-74,y,26,7);
    }
  },1024,768);
}

export function buildDeck(root,kit,index,batch){
  const {box,rounded,steel,graphite,black,standard}=kit;
  const g=new THREE.Group();root.add(g);
  const accent=lit(accents[index]);
  const body=standard(0x344e64,.44,.32);
  rounded(g,9.14,.32,6.92,black,0,-.65,0,.12);
  rounded(g,9.36,.10,7.04,accent,0,-.46,0,.04);
  rounded(g,9.52,.37,7.23,body,0,-.237,0,.1);
  rounded(g,9.54,.065,7.26,steel,0,-.061,0,.026);
  plane(g,kit,9.46,7.15,-.002,new THREE.MeshBasicMaterial({map:deckMap(kit,index)}));
  for(const side of [-1,1]){
    for(const x of [-4.22,4.22]){
      box(g,.63,.32,.045,graphite,x,-.25,side*3.62);
      box(g,.29,.062,.05,accent,x,-.225,side*3.626);
    }
    for(let j=0;j<12;j++){
      box(g,.15,.17,.034,black,-3.55+.25*j,-.22,side*3.61);
      box(g,.033,.17,.15,black,side*4.759,-.22,-2.87+.25*j);
    }
    box(g,2.55,.021,.035,steel,1.99,-.22,side*3.61);
    box(g,.04,.06,1.45,accent,side*4.755,-.22,1.89);
  }
  const ambient=kit.texture((c,w,h)=>{
    const ramp=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    ramp.addColorStop(0,'#000f');ramp.addColorStop(.52,'#000b');ramp.addColorStop(.63,accents[index]+'1f');ramp.addColorStop(1,'#0000');
    c.fillStyle=ramp;c.fillRect(0,0,w,h);
  },128,128);
  plane(g,kit,17,13,-.834,new THREE.MeshBasicMaterial({map:ambient,transparent:true,depthWrite:false}));
  batch(g);
  return g;
}

// The first cell is a working miniature. It uses the same gripper and PLC
// hardware as the first project's inspection view.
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
