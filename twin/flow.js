import * as THREE from '../vendor/three.module.min.js';

const start=-18.4, corner=14.48, center=1.27, radius=3.15;
const run=corner-start, bend=Math.PI*radius, length=2*run+bend;
const sides=[-1,1];

// Arc length is shared by the rail sections, rollers and carriers. The local
// +X axis always follows the line; positive Z points inside the hairpin.
function place(node,s,y=0) {
  const a=THREE.MathUtils.clamp((s-run)/radius,0,Math.PI);
  const x=s<run ? start+s : s>run+bend ? start+length-s : corner+radius*Math.sin(a);
  node.position.set(x,y,center-radius*Math.cos(a));
  node.rotation.y=-a;
}

export function buildFlow(parent,kit,moving) {
  const {box,mesh,geom,standard,aluminum,steel,graphite,black,cobalt}=kit;
  const zinc=standard(0x8da1ad,.61,.32);
  const safety=standard(0xffb516,.21,.35);
  const blue=standard(0x1264b5,.34,.37);
  const led=new THREE.MeshBasicMaterial({color:0x70f9bc,toneMapped:false});
  const frame=(s)=>{
    const local=new THREE.Group();
    place(local,s);
    parent.add(local);
    return local;
  };

  // Follow the same cross-section all the way through the turn. Short bevels
  // on the arc keep the rim highlights distinct from the vertical faces.
  function profile(offset,w,h,y,material) {
    const r=radius-offset, outer=r+w/2, inner=r-w/2;
    const top=y+h/2, bottom=y-h/2, e=Math.min(w,h)*.08;
    const path=[[outer-e,bottom],[outer,bottom+e],[outer,top-e],[outer-e,top],
      [inner+e,top],[inner,top-e],[inner,bottom+e],[inner+e,bottom],[outer-e,bottom]];
    const curve=new THREE.LatheGeometry(path.map(p=>new THREE.Vector2(...p)),52,0,Math.PI);
    mesh(parent,curve,material,corner,0,center);
    for(const side of sides)box(parent,run,h,w,material,(start+corner)/2,y,center+side*r);
  }
  profile(0,1.21,.104,.645,black);
  for (const side of sides) {
    profile(side*.617,.124,.226,.713,graphite);
    profile(side*.673,.033,.126,.731,zinc);
    profile(side*.619,.134,.026,.833,aluminum);
    profile(side*.587,.052,.047,.962,steel);
  }

  // On the turn each roller widens towards the outer rail. Keep its vertical
  // radius constant so the load stays tangent at y=.87 along the whole route.
  const stock=standard(0xa2b5c7,.62,.48);
  function rollers(n,step,curved) {
    const roller=new THREE.CylinderGeometry(.069,.069,1.13,12,1,true);
    roller.rotateX(Math.PI/2);
    if(curved){
      const p=roller.attributes.position;
      for(let i=0;i<p.count;i++) p.setX(i,p.getX(i)*(1-p.getZ(i)/radius));
      roller.computeVertexNormals();
    }
    const set=new THREE.InstancedMesh(roller,stock,curved ? n : n*2);
    const locator=new THREE.Object3D();
    for(let i=0;i<set.count;i++){
      const s=curved ? run+(i+.5)*step : i<n ? (i+.5)*step : length-(i-n+.5)*step;
      place(locator,s,.801);
      locator.updateMatrix();
      set.setMatrixAt(i,locator.matrix);
    }
    set.name=curved?'Tapered return rollers':'Steel conveyor rollers';
    parent.add(set);
  }
  rollers(217,run/217,false);
  rollers(65,bend/65,true);

  // Zinc wear strips, rail clamps, levelling feet and diagonal knee braces.
  for(let i=0;i<=34;i++){
    const mount=frame(.31+i*(length-.62)/34);
    box(mount,.082,.076,1.171,graphite,0,.279,0);
    for(const side of sides){
      const z=.608*side;
      box(mount,.123,.613,.117,graphite,0,.316,z);
      box(mount,.223,.048,.21,black,0,.024,z);
      box(mount,.178,.031,.169,steel,0,.064,z);
      box(mount,.146,.194,.051,aluminum,0,.707,side*.689);
      box(mount,.07,.153,.075,graphite,0,.888,side*.612);
      if (i>0 && i<34) {
        box(mount,.062,.457,.064,zinc,.176,.489,z).rotation.z=-.92;
      }
    }
  }

  // Local drive packs on the aisle side with guards over the chain and
  // a photoelectric receiver on the opposite side of the alignment rail.
  const spindle=geom('conveyor-motor',()=>new THREE.CylinderGeometry(1,1,1,12));
  const drives=(s,side)=>{
    const group=frame(s);
    const z=.835*side;
    box(group,.748,.184,.068,safety,0,.72,.714*side);
    box(group,.277,.314,.274,graphite,.204,.532,z);
    box(group,.139,.316,.186,safety,.303,.544,z);
    for(const [x,r,w,paint] of [[-.165,.14,.48,blue],[-.38,.151,.082,cobalt],[.027,.156,.061,aluminum]]){
      const drum=mesh(group,spindle,paint,x,.494,z);
      drum.scale.set(r,w,r);
      drum.rotation.z=Math.PI/2;
    }
    for(let j=0;j<8;j++){
      const angle=Math.PI*j/4;
      box(group,.348,.06,.036,blue,-.157,.49+.144*Math.cos(angle),z+.144*Math.sin(angle)).rotation.x=angle;
    }
    for(const sign of sides) {
      box(group,.114,.234,.121,graphite,.536,.937,.617*sign);
      box(group,.164,.126,.125,black,.536,1.055,.614*sign);
      box(group,.091,.027,.072,led,.536,1.123,.614*sign);
    }
  };
  for(const x of [-14.5,-9.25,-4,1.25,6.5,11.75])drives(x-start,1);
  for(const x of [11.1,5.6,.1,-5.4,-10.9])drives(length-(x-start),-1);
  drives(run+bend/2,-1);

  // Covered infeed and outfeed: a pallet crosses the loop boundary only
  // after it has disappeared under the hood, avoiding a visible teleport.
  for(const sign of sides) {
    const z=center+sign*radius;
    const x=start+.666;
    box(parent,1.414,.091,1.484,graphite,x,1.595,z);
    box(parent,1.409,.039,1.406,zinc,x,1.66,z);
    for(const dz of sides)box(parent,1.429,.909,.071,graphite,x,1.115,z+dz*.716);
    box(parent,.062,.916,1.487,graphite,start-.027,1.115,z);
    for(const dz of sides)box(parent,.072,.701,.073,safety,x+.712,1.225,z+dz*.691);
    box(parent,.072,.086,1.45,safety,x+.712,1.582,z);
    for(let i=0;i<6;i++)box(parent,.062,.019,.734,black,x-.399+i*.142,1.687,z);
  }

  // Clone the fully batched carrier only once per load. Individual units
  // remain separate for motion and frustum culling in the inspection view.
  const template=new THREE.Group();
  for(const z of [-.33,.33])box(template,1.076,.052,.102,graphite,0,.026,z);
  box(template,1.104,.081,.916,blue,0,.093,0);
  box(template,.946,.04,.764,graphite,0,.147,0);
  for(const x of [-.399,.399]) for(const z of [-.284,.284]) {
    const pin=mesh(template,spindle,graphite,x,.181,z);
    pin.scale.set(.037,.098,.037);
  }
  const flange=[[.13,.166],[.273,.166],[.273,.227],[.236,.239],[.221,.377],
    [.233,.397],[.233,.443],[.209,.461],[.145,.461],[.13,.45],[.13,.166]];
  mesh(template,new THREE.LatheGeometry(flange.map(p=>new THREE.Vector2(...p)),20),aluminum);
  for(const side of sides) {
    box(template,.617,.088,.113,aluminum,0,.214,side*.191);
    box(template,.079,.178,.159,aluminum,side*.217,.277,0);
  }
  kit.batchStatic(template);
  // The cached shadow atlas contains fixed structures only.
  template.traverse(o=>{o.castShadow=false;});
  const loads=Array.from({length:12},(_,index)=>{
    const node=template.clone();
    node.name='Work carrier '+(index+1);
    moving.add(node);
    return node;
  });
  const margin=.594, travel=length-2*margin;
  function update(seconds) {
    loads.forEach((load,i)=>{
      const s=margin+((i+.44)*travel/loads.length+seconds*.874)%travel;
      place(load,s,.871);
    });
  }
  update(0);
  return update;
}

// The two terminal readers straddle the line. A part can travel through the
// heads without intersecting a post or crossing the operator's walkway.
export function buildReaders(parent,kit){
  const {box,mesh,geom,graphite,black,standard,steel,aluminum}=kit;
  const yellow=standard(0xf3a924,.26,.36);
  const light=new THREE.MeshBasicMaterial({color:0xbdefff,toneMapped:false});
  const green=new THREE.MeshBasicMaterial({color:0x62f7bb,toneMapped:false});
  const unit=geom('reader-beacon',()=>new THREE.CylinderGeometry(1,1,1,14));
  function cylinder(g,r,h,color,x,y,z){
    mesh(g,unit,color,x,y,z).scale.set(r,h,r);
  }
  for(const [x,z] of [[-15.18,4.42],[15.07,-1.82]]){
    const portal=new THREE.Group();
    portal.position.set(x,0,z);
    portal.rotation.y=x<0?0:-.188;
    parent.add(portal);
    for(const side of sides){
      const leg=side*1.07;
      box(portal,.43,.09,.38,graphite,0,.05,leg);
      box(portal,.186,2.64,.163,steel,0,1.36,leg);
      box(portal,.044,2.62,.177,graphite,0,1.36,leg);
      box(portal,.247,.84,.201,yellow,0,.524,leg);
      for(const h of [.19,.31,.795])box(portal,.259,.049,.216,black,0,h,leg);
      box(portal,.34,.24,.29,graphite,0,2.535,leg);
      box(portal,.32,.062,.295,green,0,2.56,leg);
      box(portal,.266,.092,.49,aluminum,0,2.41,side*.587);
      box(portal,.22,.036,.47,light,0,2.36,side*.587);
    }
    box(portal,.35,.195,2.54,graphite,0,2.64,0);
    box(portal,.36,.04,2.51,aluminum,0,2.75,0);
    box(portal,.367,.059,2.42,yellow,0,2.657,0);
    box(portal,.44,.255,.44,black,0,2.454,0);
    cylinder(portal,.151,.175,steel,0,2.248,0);
    cylinder(portal,.166,.038,light,0,2.153,0);
    cylinder(portal,.115,.023,graphite,0,2.124,0);
    cylinder(portal,.059,.205,black,0,2.85,.96);
    cylinder(portal,.079,.161,green,0,3.03,.96);
    cylinder(portal,.083,.038,black,0,3.13,.96);
  }
  // Partition the three adjacent robot processes with safety screens.
  const pattern=kit.texture((ctx,w,h)=>{
    ctx.fillStyle='#112639';
    for(let i=0;i<w;i+=16){
      ctx.fillRect(i,0,2,h);ctx.fillRect(0,i,w,2);
    }
  },256,256);
  const screen=new THREE.MeshBasicMaterial({map:pattern,alphaTest:.38,side:THREE.DoubleSide});
  for(const x of [-6.63,-1.375,3.875,9.125]){
    for(const z of [-6.28,-2.95]){
      box(parent,.186,.09,.22,black,x,.046,z);
      box(parent,.077,2.54,.081,yellow,x,1.27,z);
      box(parent,.09,.15,.098,black,x,2.493,z);
    }
    for(const y of [.23,2.47])box(parent,.076,.078,3.31,graphite,x,y,-4.615);
    const panel=mesh(parent,geom('robot-screen',()=>new THREE.PlaneGeometry(3.31,2.21)),screen,x,1.35,-4.615);
    panel.rotation.y=Math.PI/2;panel.castShadow=false;
    box(parent,.15,1.52,.14,steel,x,3.225,-6.28);
    box(parent,.28,.33,.27,graphite,x,3.89,-6.28);
    cylinder(parent,.089,.32,black,x,4.202,-6.28);
    cylinder(parent,.095,.137,green,x,4.387,-6.28);
    cylinder(parent,.095,.156,yellow,x,4.536,-6.28);
    cylinder(parent,.097,.042,graphite,x,4.64,-6.28);
  }
  box(parent,15.96,.187,.21,steel,1.25,3.88,-6.28);
  box(parent,15.83,.082,.23,graphite,1.25,3.88,-6.28);
}
