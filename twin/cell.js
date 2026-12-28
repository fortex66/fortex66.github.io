// The line shares the same portal, cable tray and safety mesh at every station.
// Coordinates are local to the cell: the aisle is along X, the operator at +Z.
import * as THREE from '../vendor/three.module.min.js';

const palettes = new WeakMap();
const paint = color => new THREE.MeshBasicMaterial({color, toneMapped:false});
function palette({standard, texture, steel}) {
  if (palettes.has(steel)) return palettes.get(steel);
  // One tile for the wire safety mesh, with the holes cut out in the depth pass.
  const meshMap = texture(c => {
    c.fillStyle = '#0b131d';
    for (let i = 0; i < 256; i += 32) {
      c.fillRect(i,0,4,256);
      c.fillRect(0,i,256,3);
    }
  },256,256);
  meshMap.wrapS = meshMap.wrapT = THREE.RepeatWrapping;
  const colors = {
    fence: new THREE.MeshBasicMaterial({map:meshMap, alphaTest:.4, side:THREE.DoubleSide, toneMapped:false}),
    navy: standard(0x16334a,.46,.38),
    safety: standard(0xfdb51b,.2,.36),
    blue: standard(0x084fb1,.47,.28),
    enamel: standard(0xb9c3ce,.38,.42),
    chrome: standard(0xd7e3ee,.82,.21),
    warm: paint(0xfff9e9),
    amber: paint(0xffa308),
    orange: paint(0xef7009),
    green: paint(0x36ff80)
  };
  palettes.set(steel,colors);
  return colors;
}

export function buildCell(parent, kit, index) {
  const {box,cylinder,mesh,geom,black,steel,graphite,texture} = kit;
  const colors = palette(kit);
  const {navy,chrome,warm,orange,amber,blue} = colors;
  const frame = new THREE.Group();
  frame.name = 'gantry';
  parent.add(frame);

  const front = .001;
  const span = 2.13;
  for (const sign of [-1,1]) {
    const x = sign*span;
    box(frame,.36,3.36,.48,navy,x,1.69,-.25);
    box(frame,.45,.075,.55,graphite,x,.04,-.25);
    box(frame,.38,.025,.49,black,x,3.37,-.25);
    box(frame,.36,.34,.5,navy,x,3.55,-.25);
    if (!index) {
      // Reveal seams and rolled edges on the painted box section.
      box(frame,.009,3.24,.008,graphite,x-sign*.174,1.7,-.009);
      box(frame,.455,.01,.56,steel,x,.08,-.25);
      for (const dx of [-.144,.144]) {
        for (const y of [3.418,3.68]) stud(frame,kit,x+dx,y,front,.018);
      }
    }
  }

  box(frame,3.89,.334,.49,navy,0,3.549,-.248);
  box(frame,3.89,.035,.47,black,0,3.367,-.246);
  box(frame,4.6,.013,.5,steel,0,3.722,-.25);
  const id = texture(c => {
    c.font='bold 108px Arial, sans-serif';
    c.fillStyle='#e7eff8';
    c.textAlign='center';
    c.fillText(String(index+1).padStart(2,'0'),64,105,118);
  },128,128);
  const badge = mesh(frame,geom('cell-id',()=>new THREE.PlaneGeometry(.296,.34)),
    new THREE.MeshBasicMaterial({map:id,alphaTest:.48,toneMapped:false}),span,3.15,-.008);
  badge.castShadow=false;
  for(const x of [-.68,.37]){
    box(frame,.93,.08,.32,graphite,x,3.315,-.205);
    box(frame,.85,.025,.27,warm,x,3.27,-.187);
    box(frame,.85,.018,.018,warm,x,3.288,-.042);
  }

  // Wire bundle behind a gutter with inspection slots.
  box(frame,4.03,.14,.19,black,-.207,3.807,-.238);
  box(frame,4.1,.022,.27,steel,-.2,3.912,-.207);
  if (!index) {
    for (const [y,r,m] of [[3.768,.022,blue],[3.823,.032,black],[3.877,.019,graphite]]) {
      cylinder(frame,r,4,m,-.2,y,-.098).rotation.z=Math.PI/2;
    }
    for (let i=0;i<10;i++) {
      const x=-2.17+i*.437;
      box(frame,.067,.195,.035,chrome,x,3.824,-.054);
      for(const y of [3.765,3.88]) box(frame,.022,.034,.007,graphite,x,y,-.035);
    }
  }
  cylinder(frame,.093,.105,black,span,3.78,-.25);
  cylinder(frame,.111,.22,orange,span,3.931,-.25);
  cylinder(frame,.112,.155,amber,span,3.93,-.25);
  cylinder(frame,.113,.052,warm,span,3.93,-.25);
  for(const y of [3.84,4.03]) cylinder(frame,.117,.037,graphite,span,y,-.25);

  // Rear panels and narrow side returns leave the line of sight to the cell clear.
  guard(frame,kit,colors,0,-1.78,4.48,2.18,0);
  box(frame,.082,2.18,.082,colors.safety,0,1.09,-1.78);
  for(const sign of [-1,1]) guard(frame,kit,colors,sign*2.24,-1.11,1.34,2.18,Math.PI/2);
  if (index!==0) return {plc:null};
  guard(frame,kit,colors,-2.50,1.397,1.46,1.57,0);
  buildConveyor(parent,kit,colors);
  const plc=controlPanel(parent,kit,colors);
  return {plc};
}

function guard(group,kit,colors,x,z,width,height,yaw) {
  const {mesh,geom,box,graphite}=kit;
  const g=new THREE.Group();
  g.position.set(x,0,z);
  g.rotation.y=yaw;
  group.add(g);
  const infill=geom('safety-'+width,()=>{
    const panel=new THREE.PlaneGeometry(width,height-.16);
    const uv=panel.getAttribute('uv');
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*width/.76,uv.getY(i)*(height-.16)/.76);
    return panel;
  });
  mesh(g,infill,colors.fence,0,height/2+.025,0).castShadow=false;
  for(const y of [.11,height-.045]) box(g,width,.052,.05,graphite,0,y,0);
  // Side returns share the corner posts of the rear panel.
  for(const sign of yaw ? [-1] : [-1,1]){
    box(g,.082,height,.082,colors.safety,sign*width/2,height/2,0);
    box(g,.135,.046,.135,graphite,sign*width/2,.023,0);
  }
}

// Low-poly socket heads for the numerous small metal fasteners.
function stud(group,{mesh,geom,steel},x,y,z,r=.016) {
  const bolt=mesh(group,geom('head-'+r,()=>new THREE.CylinderGeometry(r*.9,r,r*.74,8)),steel,x,y,z);
  bolt.rotation.x=Math.PI/2;
  bolt.castShadow=false;
}

function buildConveyor(group,kit,{blue,chrome,navy,amber}) {
  const {box,rounded,cylinder,black,graphite,steel,aluminum}=kit;
  const cx=-.525;
  box(group,.84,.945,.84,navy,.98,.4725,-.46);
  box(group,.94,.055,.94,graphite,.98,.9725,-.46);
  box(group,.97,.075,.97,black,.98,.04,-.46);
  // Side extrusions, inset slots and adjustable guide bars.
  for(const z of [.035,1.265]) {
    box(group,5.55,.192,.091,aluminum,cx,.958,z);
    box(group,5.55,.027,.094,graphite,cx,.891,z);
    box(group,5.55,.021,.095,chrome,cx,1.049,z);
    box(group,5.55,.047,.034,steel,cx,1.133,z);
    for(const x of [-3.1,-1.45,.35,2.06]){
      box(group,.127,.852,.131,graphite,x,.43,z);
      box(group,.027,.8,.136,aluminum,x-.034,.43,z);
      box(group,.215,.06,.20,steel,x,.07,z);
      box(group,.175,.043,.166,black,x,.023,z);
      box(group,.142,.22,.121,steel,x,.963,z);
      box(group,.062,.146,.048,graphite,x,1.09,z);
      if(z>1)for(const y of [.895,1.022])stud(group,kit,x,y,z+.061,.021);
    }
  }
  for(const x of [-3.1,-1.45,.35,2.06]) box(group,.094,.089,1.17,graphite,x,.46,.65);
  box(group,5.54,.027,1.19,black,cx,.915,.65);
  // A dark axle line between polished steel rollers.
  for(let i=0;i<37;i++){
    const x=-3.225+i*.15;
    cylinder(group,.069,1.112,kit.standard(0xa2b5c7,.62,.48),x,1.003,.65).rotation.x=Math.PI/2;
  }
  for (const x of [-1.2,.26]) {
    box(group,.084,.138,.093,graphite,x,1.08,1.31);
    box(group,.042,.061,.01,black,x,1.08,1.36);
    box(group,.018,.019,.012,amber,x,1.086,1.367);
  }
  // Carrier. The robot grabs the housing between four datum pins.
  for(const z of [.298,1.002]) box(group,.97,.06,.057,black,-.38,1.102,z);
  rounded(group,1.02,.098,.88,blue,-.38,1.171,.65,.027);
  for(const x of [-.78,.02]) for(const z of [.31,.99]){
    cylinder(group,.064,.018,graphite,x,1.23,z);
    cylinder(group,.046,.079,steel,x,1.271,z);
    cylinder(group,.028,.004,black,x,1.312,z);
  }
}

function controlPanel(group,kit,{enamel,chrome,green,blue}) {
  const {mesh,geom,box,rounded,cylinder,ring,tube,steel,graphite,black,aluminum}=kit;
  // An actual recess, raised bezel and exposed DIN-rail rack, so it stays
  // readable at oblique angles without additional transparent draw passes.
  const cabinet=new THREE.Group();
  cabinet.position.set(2.842,0,-.18);
  group.add(cabinet);
  rounded(cabinet,1.032,2.974,.525,enamel,0,1.585,-.098,.028);
  box(cabinet,.981,2.91,.178,black,0,1.57,.235);
  box(cabinet,.762,1.32,.043,graphite,0,2.165,.294);
  for(const sign of [-1,1]){
    const x=sign*.447;
    box(cabinet,.138,2.846,.167,enamel,x,1.58,.296);
    box(cabinet,.024,1.331,.024,steel,x-sign*.071,2.166,.376);
    for(const y of [.182,2.973])stud(cabinet,kit,x,y,.38,.016);
    for(const z of [-.29,.295])box(cabinet,.126,.11,.102,steel,x,.056,z);
    ring(cabinet,.051,.014,steel,x-sign*.057,3.134,.016);
    cylinder(cabinet,.037,.036,chrome,x-sign*.057,3.079,.016);
  }
  box(cabinet,.764,1.365,.149,enamel,0,.842,.305);
  box(cabinet,.764,.218,.149,enamel,0,2.894,.305);
  for(const y of [.117,3.042])box(cabinet,1.04,.068,.745,enamel,0,y,.006);
  for(const y of [1.522,2.79])box(cabinet,.766,.024,.024,aluminum,0,y,.378);
  for(const y of [1.749,2.042,2.541]){
    box(cabinet,.744,.106,.037,steel,0,y,.333);
    box(cabinet,.744,.063,.039,graphite,0,y,.334);
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.108;
    box(cabinet,.104,.352,.062,black,x,2.352,.347);
    box(cabinet,.092,.299,.022,graphite,x,2.358,.378);
    box(cabinet,.077,.158,.005,steel,x,2.321,.391);
    box(cabinet,.066,.011,.002,black,x,2.367,.395);
    box(cabinet,.055,.018,.006,green,x,2.431,.393);
    box(cabinet,.076,.115,.043,black,x,1.828,.352);
    for(const dx of [-.025,.025]){
      box(cabinet,.015,.08,.017,aluminum,x+dx,1.829,.379);
      box(cabinet,.011,.16,.018,blue,x+dx,1.63,.339);
      const wire=box(cabinet,.013,.122,.018,blue,x+dx-.009,2.131,.341);
      wire.rotation.z=-.16;
    }
  }
  const plc=new THREE.Object3D();
  plc.name='plc-io';
  plc.position.set(-.054,2.431,.399);
  cabinet.add(plc);
  box(cabinet,.329,.313,.023,steel,-.23,.51,.385);
  for(let i=0;i<11;i++)box(cabinet,.284,.014,.019,black,-.23,.391+i*.024,.393);
  rounded(cabinet,.05,.288,.054,black,-.443,1.632,.403,.011);
  for(const y of [.57,1.51,2.61])box(cabinet,.026,.112,.066,steel,.52,y,.274);

  const hmi=new THREE.Group();
  hmi.position.set(2.083,1.82,.346);
  hmi.rotation.set(-.23,-.145,0);
  group.add(hmi);
  box(group,.195,.23,.329,graphite,2.13,1.81,.156);
  rounded(hmi,.783,.846,.139,graphite,0,0,0,.039);
  rounded(hmi,.717,.672,.024,black,0,.052,.069,.019);
  const ladder=kit.texture(c=>{
    c.fillStyle='#0e1b28';
    c.fillRect(0,0,384,336);
    c.strokeStyle='#dceaf3';
    c.lineWidth=4;
    for(const x of [30,354]){
      c.beginPath();c.moveTo(x,26);c.lineTo(x,310);c.stroke();
    }
    for(const y of [64,168,272]){
      c.strokeStyle=y===168?'#79ffdf':'#78f1ff';
      c.beginPath();
      c.moveTo(30,y);c.lineTo(101,y);
      c.moveTo(119,y);c.lineTo(286,y);
      c.moveTo(326,y);c.lineTo(354,y);
      for(const x of [101,119]){c.moveTo(x,y-19);c.lineTo(x,y+19);}
      c.moveTo(326,y);c.arc(306,y,20,0,Math.PI*2);
      c.stroke();
    }
  },384,336);
  mesh(hmi,geom('ladder-display',()=>new THREE.PlaneGeometry(.655,.607)),
    new THREE.MeshBasicMaterial({map:ladder,toneMapped:false}),0,.054,.084).castShadow=false;
  for(let i=0;i<7;i++){
    const x=-.284+i*.088+(i===6?.052:0);
    box(hmi,.077,.077,.013,black,x,-.345,.076);
    box(hmi,.062,.062,.017,i===6?green:aluminum,x,-.345,.09);
  }
  tube(group,[[2.21,1.48,.30],[2.24,1.206,.066],[2.248,.455,.044],[2.25,.197,.018],[2.36,.112,-.047]],.019,black);
  return plc;
}
