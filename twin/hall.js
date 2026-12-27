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
