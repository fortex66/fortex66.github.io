import * as THREE from '../vendor/three.module.min.js';

// Local illustrations keep the two web projects legible on angled displays
// without embedding photos, screenshots or a separate font.
function display(g, kit, w, h, x, y, z, tilt, yaw, draw) {
  const panel = new THREE.Group();
  panel.position.set(x,y,z);
  panel.rotation.set(tilt,yaw,0,'YXZ');
  g.add(panel);
  kit.rounded(panel,w+.1,h+.1,.108,kit.graphite,0,0,0,.038);
  kit.box(panel,w+.04,h+.04,.02,kit.black,0,0,.057);
  const size=w>2?768:384;
  const map=kit.texture(draw,size,Math.round(size*h/w));
  kit.mesh(panel,kit.geom('app:'+w+':'+h,()=>new THREE.PlaneGeometry(w,h)),
    new THREE.MeshBasicMaterial({map,toneMapped:false}),0,0,.07);
}

function disk(c,x,y,r,color) {
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fillStyle=color;
  c.fill();
}

function mapArt(c,w,h) {
  c.save();
  c.scale(w/768,h/400);
  c.fillStyle='#15293f';
  c.fillRect(0,0,768,400);
  // Topographic contours, a river and a three-stop itinerary.
  for (const [cx,cy] of [[178,108],[635,381]]) {
    for(let i=1;i<=14;i++) {
      c.beginPath();
      for(let k=0;k<=96;k++) {
        const t=k*Math.PI/48;
        const r=(13*i+7)*(.94+.17*Math.sin(3*t)+.09*Math.cos(5*t+i*.13));
        c.lineTo(cx+1.66*r*Math.cos(t),cy+r*Math.sin(t));
      }
      c.strokeStyle='#2c4c68';
      c.lineWidth=2;
      c.stroke();
    }
  }
  c.beginPath();
  c.moveTo(503,-12);
  c.bezierCurveTo(570,174,250,108,318,415);
  c.strokeStyle='#266c94';
  c.lineWidth=39;
  c.stroke();
  c.beginPath();
  c.moveTo(122,306);
  c.bezierCurveTo(300,338,216,132,369,163);
  c.bezierCurveTo(480,181,475,318,648,157);
  c.strokeStyle='#68e6ff';
  c.lineWidth=10;
  c.stroke();
  for(const [x,y] of [[122,306],[369,163],[648,157]]) {
    disk(c,x,y,20,'#fff');
    disk(c,x,y,13,'#ff665d');
  }
  c.restore();
}

function workspace(c,w,h) {
  mapArt(c,w,h);
  c.fillStyle='#101b33';
  c.fillRect(0,0,w,76);
  c.font='bold 43px Arial';
  c.fillStyle='#eef5fc';
  c.fillText('JourneyMate',24,52);
  c.font='30px Arial';
  c.fillText('Shared trip',472,50);
  for(let i=0;i<3;i++) {
    disk(c,652+i*35,39,24,'#101b33');
    disk(c,652+i*35,39,19,['#8776ed','#ff9978','#63d7ff'][i]);
  }
}

function discover(c,w,h) {
  c.fillStyle='#182740';
  c.fillRect(0,0,w,h);
  c.fillStyle='#f2f9ff';
  c.font='bold 63px Arial';
  c.fillText('Discover',27,86);
  for(let i=0;i<2;i++) {
    const y=125+i*246;
    c.fillStyle=i?'#8a78ca':'#68c5d9';
    c.fillRect(25,y,w-50,177);
    disk(c,265,y+63,37,'#ffdf9a');
    for(let j=0;j<2;j++) {
      c.beginPath();
      c.moveTo(25,y+134+j*28);
      c.lineTo(113+j*122,y+48+j*39);
      c.lineTo(358,y+135+j*18);
      c.lineTo(358,y+177);
      c.lineTo(25,y+177);
      c.fillStyle=j?'#265472':'#427c95';
      c.fill();
    }
    c.fillStyle='#adbbce';
    c.fillRect(25,y+195,214-i*49,14);
  }
}

function chat(c,w,h) {
  c.fillStyle='#14253b';
  c.fillRect(0,0,w,h);
  c.font='bold 34px Arial';
  c.fillStyle='white';
  c.fillText('Chat',18,39);
  for(let i=0;i<3;i++) {
    const y=61+i*47;
    const color=i===1?'#83dfff':'#ac9dfc';
    disk(c,i===1?w-30:29,y+15,14,color);
    c.fillStyle=color;
    c.fillRect(i===1?139:57,y,i===2?126:183,29);
  }
}

export function buildJourney(g,kit) {
  const {box,mesh,geom,rounded,steel,black,graphite,aluminum,white,standard} = kit;
  const coral=standard(0xff5549,.17,.33), indigo=standard(0x7862dc,.3,.32);
  const light=new THREE.MeshBasicMaterial({color:0x84edff,toneMapped:false});
  // Low drafting table with a touch map inset and a cantilevered chat tablet.
  for(const x of [-1.45,1.45]) {
    box(g,.64,.397,2.33,graphite,x,.378,-.04);
    box(g,.56,.243,.084,aluminum,x,.409,1.146);
    box(g,.28,.045,.034,black,x,.438,1.195);
  }
  rounded(g,3.81,.137,2.7,white,0,.625,-.031,.035);
  box(g,3.72,.037,2.61,graphite,0,.71,-.031);
  for(const x of [-1.39,.43]) {
    box(g,.13,1.19,.165,steel,x,1.301,-.621);
    box(g,.58,.047,.53,aluminum,x,.75,-.621);
    const reach=x<0?.544:.297;
    box(g,.114,.123,reach,graphite,x,1.695,-.621+reach/2);
  }
  display(g,kit,2.67,1.396,.432,2.036,-.369,-.151,0,workspace);
  display(g,kit,.838,1.45,-1.418,1.83,-.081,-.108,.24,discover);
  const surface=geom('drafting-map',()=>new THREE.PlaneGeometry(3.5,1.187));
  const ink=new THREE.MeshBasicMaterial({map:kit.texture(mapArt,512,192),toneMapped:false});
  mesh(g,surface,ink,0,.732,.639).rotation.x=-Math.PI/2;
  box(g,1.03,.15,.61,black,.206,.797,.963);
  display(g,kit,1.015,.567,.206,.929,.925,-1.14,0,chat);

  // Actual raised location markers, visible edge-on and in the hall overview.
  const pin=geom('journey-marker',()=>{
    const outline=new THREE.Shape();
    outline.moveTo(0,0);
    outline.lineTo(.16,.244);
    outline.absarc(0,.348,.19,-.58,Math.PI+.58,false);
    outline.lineTo(0,0);
    const cut=new THREE.Path();
    cut.absarc(0,.348,.084,0,2*Math.PI,true);
    outline.holes.push(cut);
    return new THREE.ExtrudeGeometry(outline,{depth:.061,curveSegments:9,
      bevelEnabled:true,bevelSegments:2,bevelSize:.008,bevelThickness:.009});
  });
  for(const [x,z,m] of [[-1.193,.954,coral],[-.069,.459,indigo],[1.203,.511,coral]]) {
    mesh(g,pin,m,x,.742,z).rotation.y=.28;
    kit.cylinder(g,.091,.02,light,x,.743,z);
  }
  // Two small ribbed carry-ons with extended handles.
  for(const [x,h,m] of [[1.491,.551,indigo],[1.049,.407,coral]]) {
    rounded(g,.377,h,.255,m,x,.762+h/2,1.039,.043);
    for(const s of [-1,1]) {
      box(g,.031,h-.094,.029,graphite,x+.09*s,.767+h/2,1.168);
      box(g,.021,.203,.021,steel,x+.068*s,.851+h,.972);
      box(g,.063,.059,.151,black,x+.12*s,.748,1.031);
    }
    box(g,.185,.036,.047,black,x,.951+h,.972);
  }
}

function market(c,w,h) {
  c.fillStyle='#162c34';
  c.fillRect(0,0,w,h);
  c.fillStyle='#e8fff5';
  c.font='bold 65px Arial';
  c.fillText('SmartFarm',35,88);
  c.font='41px Arial';
  c.fillStyle='#91ecc7';
  c.fillText('Market',w-183,83);
  const produce=['#7aba52','#ff7762','#edac46'];
  const names=['Greens','Tomato','Carrot'];
  for(let i=0;i<3;i++) {
    const x=139+244*i;
    c.fillStyle='#e8f1e6';
    c.fillRect(x-108,134,216,h-168);
    c.save();
    c.translate(x,264);
    if(i===1) disk(c,0,0,74,produce[i]);
    if(i===2) {
      c.fillStyle=produce[i];
      c.beginPath();c.moveTo(-59,-44);c.lineTo(56,-44);c.lineTo(0,86);c.fill();
    }
    for(let j=-1;j<=1;j++) {
      c.beginPath();
      c.ellipse(j*(i?19:40),i?-64:-1,i?12:36,i?31:73,j*.61,0,Math.PI*2);
      c.fillStyle=j?'#2d834c':'#77c954';
      c.fill();
    }
    c.restore();
    c.fillStyle='#143338';
    c.font='bold 41px Arial';
    c.textAlign='center';
    c.fillText(names[i],x,h-106);
    c.fillStyle='#4cb790';
    c.fillRect(x-58,h-80,116,13);
  }
}

// A single ridged, curved blade. Small changes in azimuth and height turn
// copies into overlapping rosettes without loading any foliage textures.
function leafGeometry() {
  const leaf=new THREE.PlaneGeometry(1,1,2,5);
  const pos=leaf.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const t=Math.floor(i/3)/5;
    const side=i%3-1;
    const width=Math.sin(t*Math.PI)*.123+.003;
    pos.setXYZ(i,side*width,.34*Math.sin(1.92*t)-Math.abs(side)*width*.45,.29*t*t);
  }
  leaf.computeVertexNormals();
  return leaf;
}

export function planting(g,{mesh,geom,standard}) {
  const leaves=[0x389351,0x76c852,0xb1db57].map(color=>{
    const paint=standard(color,.05,.58);
    paint.side=THREE.DoubleSide;
    return paint;
  });
  const blade=geom('farm-leaf',leafGeometry);
  return (x,y,z,seed,size=1)=>{
    for(let j=0;j<12;j++) {
      const v=mesh(g,blade,leaves[(j+seed)%3],x,y,z);
      const turn=j*2.4+seed;
      const scale=size*(.9+.131*Math.sin(turn*1.94));
      v.rotation.y=turn;
      v.scale.set(scale,scale*(j<7?.84:1.16),j<7?scale*1.04:scale*.53);
    }
  };
}

export function buildFarm(g,kit) {
  const {box,mesh,geom,standard,white,steel,graphite,black,aluminum}=kit;
  const forest=standard(0x126150,.38,.36);
  const lit=new THREE.MeshBasicMaterial({color:0xe3ffed,toneMapped:false});
  const plant=planting(g,kit);
  const pot=geom('farm-cup',()=>new THREE.CylinderGeometry(.145,.109,.15,12));
  let seed=0;
  function tray(x,y,z,n) {
    const w=n*.516;
    box(g,w,.165,.455,white,x,y,z);
    box(g,w-.019,.064,.376,forest,x,y+.079,z);
    box(g,w-.073,.04,.017,aluminum,x,y-.036,z+.228);
    for(let i=0;i<n;i++) {
      const cx=x+(i-(n-1)/2)*.516;
      mesh(g,pot,graphite,cx,y+.137,z);
      plant(cx,y+.194,z,seed++);
    }
  }

  // Three illuminated growing shelves and white nutrient channels.
  for(const x of [-1.806,-.157]) {
    box(g,.113,2.731,.15,steel,x,1.546,-.982);
    box(g,.202,.084,.614,graphite,x,.223,-.878);
    box(g,.038,2.585,.026,forest,x,1.563,-.897);
  }
  for(let j=0;j<3;j++) {
    const y=.423+j*.824;
    tray(-.982,y,-.637,3);
    for(const x of [-1.78,-.18]) {
      box(g,.083,.076,.706,graphite,x,y-.038,-.748);
      box(g,.077,.066,.59,steel,x,y+.71,-.765);
    }
    box(g,1.747,.074,.255,forest,-.98,y+.733,-.616);
    box(g,1.594,.038,.208,lit,-.98,y+.679,-.585);
  }
  box(g,.209,1.999,.228,graphite,.918,1.181,-.936);
  box(g,1.129,.117,.63,aluminum,.918,.237,-.899);
  box(g,.46,.305,.235,steel,.918,2.033,-.802);
  display(g,kit,2.01,1.357,.979,2.105,-.691,-.14,0,market);

  // Two stepped planting rails with a recirculation manifold and terminal.
  for(const x of [-1.67,1.67]) {
    box(g,.147,.519,.164,steel,x,.441,.519);
    box(g,.147,.318,.164,steel,x,.34,1.109);
    box(g,.269,.082,1.188,graphite,x,.222,.801);
    kit.tube(g,[[x,.728,.476],[x+.15*Math.sign(x),.706,.636],
      [x+.168*Math.sign(x),.501,.98],[x,.461,1.108]],.047,forest);
  }
  tray(0,.73,.486,7);
  tray(0,.459,1.106,7);
  box(g,.414,.642,.428,forest,.906,.507,-.401);
  box(g,.281,.14,.031,black,.906,.667,-.178);
  box(g,.198,.049,.012,lit,.906,.675,-.158);
}
