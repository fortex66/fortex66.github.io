// The equipment model's mounting datum is +.18, with the service aisle at +Z.
// All elements use the existing materials and one shared unit cube for batching.
import * as THREE from '../vendor/three.module.min.js';

export function buildFixture(parent,kit,id){
  if(id==='plc-ai')return; // Its integral conveyor already carries the robot.
  const {mesh,geom,steel,graphite,aluminum,black}=kit;
  const cube=geom('fixture-section',()=>new THREE.BoxGeometry(1,1,1));
  function beam(x,y,z,w,h,d,material=graphite){
    mesh(parent,cube,material,x,y,z).scale.set(w,h,d);
  }

  // Adjustable feet below a welded frame, including the recessed toe rail.
  function frame(x,width,rear,front,top=.18){
    const depth=front-rear,z=(rear+front)/2;
    for(const side of [-1,1]){
      const leg=x+side*(width/2-.12);
      for(const p of [rear+.12,front-.12]){
        beam(leg,-.616,p,.20,.068,.20,black);
        beam(leg,(top-.632)/2,p,.114,top+.532,.114,steel);
      }
      beam(leg,-.407,z,.086,.097,depth-.17);
      beam(leg,top-.084,z,.115,.137,depth-.05);
    }
    for(const p of [rear+.12,front-.12])beam(x,top-.1,p,width-.21,.103,.102);
    beam(x,top-.031,z,width,.062,depth,steel);
  }

  // Recessed, louvred drive bay, with each access door separately outlined.
  function cabinet(x,width,rear,front,doors=2){
    const z=(rear+front)/2, depth=front-rear;
    beam(x,-.582,z,width-.16,.136,depth-.17,black);
    beam(x,-.195,z,width-.05,.64,depth-.07);
    beam(x,.15,z,width,.06,depth,steel);
    const pitch=(width-.115)/doors;
    for(let i=0;i<doors;i++){
      const cx=x+(i-(doors-1)*.5)*pitch;
      beam(cx,-.192,front-.023,pitch-.023,.565,.04,aluminum);
      beam(cx+pitch*.32,-.11,front+.012,.046,.153,.032,black);
      if(i===0)for(let j=0;j<4;j++)beam(cx,-.39+j*.031,front,pitch*.55,.013,.012);
    }
  }

  // A short slotted transfer nose meets the near edge of the main roller bed.
  function feed(x,width,start){
    const end=1.51,z=(start+end)/2,length=end-start;
    beam(x,.077,z,width,.083,length);
    for(const side of [-1,1]){
      beam(x+side*(width/2-.085),.14,z,.117,.045,length,aluminum);
      beam(x+side*(width/2-.09),-.026,z,.065,.16,length,steel);
    }
    for(let i=0;i<4;i++)beam(x,.131,start+length*(i+.5)/4,width-.27,.036,length*.16,steel);
  }
  function posts(x,spacing,z,top){
    for(const side of [-1,1]){
      beam(x+side*spacing,(top+.18)/2,z,.097,top-.18,.13,steel);
    }
  }

  switch(id){
    case 'countryman':
      cabinet(0,4.78,-1.07,1.07,4);
      break;
    case 'g90':
      // Robot pedestals straddle an independent lamp inspection bed.
      for(const side of [-1,1]){
        cabinet(1.64*side,1.13,-1.29,.44,1);
        beam(1.62*side,.2,-.18,.96,.04,.98,steel);
      }
      frame(0,2.125,-.61,.76);
      beam(0,.27,.15,1.91,.18,.914);
      feed(0,1.36,.76);
      break;
    case 'vision':
      cabinet(0,1.43,-1.65,1.475);
      beam(0,.23,0,1.32,.1,1.09,steel);
      for(const side of [-1,1]){
        frame(side*1.475,1.51,-1.63,1.23);
        beam(side*1.55,.252,.93,.67,.146,.434);
        beam(side*1.65,.2,0,.87,.04,.88,steel);
        beam(0,.2,side*1.2,.76,.04,.61,steel);
        feed(side*1.55,.74,1.23);
      }
      break;
    case 'process':
      frame(-1.52,1.23,-1.51,.78);
      beam(-1.25,.2,.1,.95,.04,.94,steel);
      cabinet(.55,2.88,-1.54,.83,3);
      beam(-.2,.228,.2,1.39,.096,1.01);
      beam(.05,.22,-1.12,1.36,.08,.66);
      feed(-.2,1.33,.83);
      break;
    case 'water':
      // The tanks sit on a separate open skid behind the SCADA worktop.
      frame(0,4.07,-2.455,-.91,.05);
      frame(.18,3.84,.11,1.5);
      cabinet(1.696,.77,-.86,.105,1);
      beam(1.696,.23,-.4,.62,.10,.56);
      posts(-.18,1.19,1.025,.77);
      break;
    case 'local-llm':
      frame(0,3.93,-1.016,.942);
      posts(0,1.54,.44,.584);
      beam(0,.035,1.165,2.56,.09,.448);
      feed(0,.94,1.39);
      break;
    case 'embedded':
      cabinet(-.859,2.19,-.693,.71,2);
      frame(1.097,1.69,-.5,.85);
      // A shallow raceway carries the visible controller cables.
      beam(-.1,.112,1.08,1.54,.11,.785,steel);
      beam(-.1,.157,1.47,1.54,.074,.041);
      break;
    case 'viewer':
      cabinet(-1.28,1.21,-1.075,.3,1);
      frame(.7,2.73,-.878,1.275);
      feed(.7,1.32,1.275);
      break;
    case 'battery':
      cabinet(-.944,2.24,-1.12,1.19);
      beam(-.944,.24,.28,2.13,.12,1.63);
      frame(1.083,1.789,-1.116,1.419);
      for(const z of [-.46,.54])posts(1.05,.51,z,.63);
      beam(1.06,.205,1,1.252,.05,.59,steel);
      feed(-.944,1.69,1.19);
      break;
    case 'journey':
      // The desktop and drawers already exist. Continue just the drawer legs.
      for(const x of [-1.45,1.45]){
        frame(x,.644,-1.218,1.134);
        beam(x,-.25,.978,.377,.494,.042,aluminum);
      }
      beam(0,-.274,-1.11,2.48,.132,.1);
      beam(0,.088,1.305,2.932,.101,.39,steel);
      beam(0,.147,1.482,2.26,.038,.036);
      break;
    case 'smartfarm':
      cabinet(-.96,2.015,-1.32,-.356);
      frame(.998,1.88,-1.32,-.129);
      for(const x of [-1.67,1.67])frame(x,.378,.174,1.5);
      beam(0,-.139,1.11,3.24,.135,.127);
      beam(0,-.33,.5,3.24,.096,.096,steel);
      break;
  }
}
