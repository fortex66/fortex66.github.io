import * as THREE from '../vendor/three.module.min.js';

const lamp = color => new THREE.MeshBasicMaterial({color, toneMapped:false});
const ready = lamp(0x5bf4aa);
const signal = lamp(0xffb12b);
const scan = lamp(0xb9f3ff);
const fan = new THREE.MeshBasicMaterial({
  color:0x63cfff, transparent:true, opacity:.085, blending:THREE.AdditiveBlending,
  depthWrite:false, side:THREE.DoubleSide, toneMapped:false, forceSinglePass:true
});

// A line-scan head sits off-centre on each bend. Keep the centre of the
// conveyor clear up to y=2.55 and put the service skid behind the belt.
export function transferBay(group, kit, index) {
  const {mesh,geom,box,steel,aluminum,graphite,black,white,standard} = kit;
  const navy = standard(0x16334a,.46,.35);
  const yellow = standard(0xf9b521,.23,.4);
  const x = index ? .56 : -.56;
  const drum = (radius,length,mat,px,y,z) => mesh(group,
    geom(`transfer-${radius}-${length}`, () => new THREE.CylinderGeometry(radius,radius,length,20)),
    mat,px,y,z);

  // Aluminium T-slot uprights, tie plates and coloured bumper guards.
  for (const z of [-1.16,1.16]) {
    box(group,.48,.095,.336,graphite,x,.04,z);
    box(group,.36,.025,.296,steel,x,.10,z);
    box(group,.196,2.865,.159,aluminum,x,1.54,z);
    for (const dx of [-.039,.039]) box(group,.016,2.81,.164,graphite,x+dx,1.54,z);
    box(group,.22,.82,.19,yellow,x,.522,z);
    for (const y of [.198,.31,.817]) box(group,.223,.04,.193,black,x,y,z);
    box(group,.306,.285,.19,navy,x,2.946,z);
    box(group,.223,.273,.181,black,x,1.355,z);
    box(group,.228,.039,.186,ready,x,1.415,z);
    for (const dx of [-.177,.177]) drum(.021,.029,black,x+dx,.103,z);
  }
  box(group,.29,.17,2.301,navy,x,3,0);
  box(group,.335,.036,2.558,aluminum,x,3.103,0);
  for (const dx of [-.143,.143]) {
    box(group,.018,.029,2.114,steel,x+dx,3.037,0);
    box(group,.018,.036,2.114,black,x+dx,2.95,0);
  }
  // Two grazing lights flank a downward-facing machine vision lens.
  for (const z of [-.58,.58]) {
    box(group,.242,.092,.571,black,x,2.878,z);
    box(group,.215,.028,.522,scan,x,2.824,z);
  }
  box(group,.354,.086,.42,graphite,x,2.89,0);
  box(group,.275,.161,.266,index ? navy : yellow,x,2.769,0);
  box(group,.148,.028,.01,ready,x,2.788,.134);
  drum(.107,.091,black,x,2.649,0);
  drum(.115,.025,steel,x,2.605,0);
  drum(.097,.035,black,x,2.576,0);
  drum(.076,.013,scan,x,2.5565,0);
  drum(.051,.126,graphite,x,3.184,-1.16);
  drum(.069,.098,index ? ready : signal,x,3.283,-1.16);
  drum(.07,.025,black,x,3.344,-1.16);

  // A single, faint optical fan ends at a diagonal inspection line.
  const sheet = geom('transfer-fan', () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      0,2.551,0, -.325,1.049,-.803, .325,1.049,.803
    ],3));
    return g;
  });
  const light = mesh(group,sheet,fan,x,0,0);
  light.castShadow = light.receiveShadow = false;
  box(group,.018,.008,1.728,scan,x,1.048,0).rotation.y=.385;

  // Steel cable duct runs from the rear column to the local service skid.
  box(group,.24,.122,1.89,graphite,x,.062,-2.21);
  box(group,.259,.027,1.89,steel,x,.135,-2.21);
  box(group,3.296,.116,1.83,black,0,.052,-3.953);
  box(group,3.392,.105,1.896,graphite,0,.15,-3.953);
  box(group,3.275,.027,1.832,steel,0,.21,-3.953);
  box(group,3.308,.031,.018,yellow,0,.15,-3.001);

  const dir = index ? -1 : 1;
  function enclosure(cx,h) {
    const z = -4.031;
    box(group,.903,h,.879,navy,cx,.224+h/2,z);
    box(group,.864,h-.082,.067,white,cx,.224+h/2,z+.463);
    box(group,.923,.045,.955,aluminum,cx,.228+h,z+.025);
    box(group,.04,.312,.055,graphite,cx-.353,h*.52+.2,z+.519);
    box(group,.552,.353,.053,graphite,cx,h-.218,z+.519);
    box(group,.447,.198,.012,black,cx,h-.179,z+.547);
    box(group,.309,.019,.014,scan,cx-.028,h-.164,z+.558);
    for (let i=0;i<4;i++) {
      box(group,.039,.023,.016,i ? aluminum : ready,cx-.184+i*.068,h-.338,z+.553);
      box(group,.47,.024,.015,navy,cx,.399+i*.053,z+.5);
    }
  }
  enclosure(.996*dir,2.223);
  if (index) {
    enclosure(.064,1.928);
    // The second handoff terminates at a compact drive rack.
    box(group,.903,1.387,.808,navy,1.012,.922,-3.991);
    for (const cx of [.744,1.012,1.28]) {
      box(group,.236,1.196,.515,graphite,cx,.932,-3.721);
      for (let i=0;i<6;i++) box(group,.186,.047,.027,black,cx,.484+i*.094,-3.459);
      box(group,.18,.104,.027,steel,cx,1.249,-3.459);
      box(group,.095,.028,.029,ready,cx,1.384,-3.459);
    }
  } else {
    // Twin pump motors and a common discharge header by the water plant.
    for (const cx of [-1.134,-.197]) {
      box(group,.753,.102,.929,navy,cx,.279,-3.912);
      drum(.311,.787,white,cx,.724,-3.968);
      for (const y of [.386,.993,1.102]) drum(.329,.058,steel,cx,y,-3.968);
      drum(.251,.433,navy,cx,1.327,-3.968);
      for (let i=0;i<12;i++) {
        const angle=i*Math.PI/6;
        box(group,.039,.366,.07,graphite,cx+.251*Math.sin(angle),1.327,
          -3.968+.251*Math.cos(angle)).rotation.y=angle;
      }
      drum(.275,.072,steel,cx,1.561,-3.968);
      drum(.075,.39,steel,cx,.68,-3.503).rotation.x=Math.PI/2;
      drum(.129,.045,navy,cx,.68,-3.561).rotation.x=Math.PI/2;
      drum(.104,.23,navy,cx,.68,-3.32).rotation.z=Math.PI/2;
      drum(.032,.16,steel,cx,.832,-3.32);
      box(group,.26,.036,.059,yellow,cx,.917,-3.32);
    }
    drum(.078,1.749,steel,-.627,.68,-3.32).rotation.z=Math.PI/2;
    for (const cx of [-1.506,.252]) drum(.111,.046,graphite,cx,.68,-3.32).rotation.z=Math.PI/2;
  }

}
