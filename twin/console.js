import * as THREE from '../vendor/three.module.min.js';

const led = new THREE.MeshBasicMaterial({color:0x61ffb8,toneMapped:false});
const cyan = new THREE.MeshBasicMaterial({color:0x57d9ff,toneMapped:false});
const gold = new THREE.MeshBasicMaterial({color:0xffb52a,toneMapped:false});

function assembly(g,name,x,y,z,tilt=0) {
  const part = new THREE.Group();
  part.name=name;
  part.position.set(x,y,z);
  part.rotation.x=tilt;
  g.add(part);
  return part;
}

function graphic(g,{geom,mesh,texture},draw,w,h,z,width,height,y=0) {
  const material=new THREE.MeshBasicMaterial({map:texture(draw,width,height),toneMapped:false});
  const plane=mesh(g,geom('instrument-face',()=>new THREE.PlaneGeometry(1,1)),material,0,y,z);
  plane.scale.set(w,h,1);
  plane.castShadow=false;
  return material.map;
}

function jack(g,{geom,mesh},mat,x,y,z,r,d) {
  const head=mesh(g,geom('console-jack',()=>new THREE.CylinderGeometry(1,1,1,10)),mat,x,y,z);
  head.rotation.x=Math.PI/2;
  head.scale.set(r,d,r);
}

function routed(g,{mesh},wire,points,width=.024) {
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  mesh(g,new THREE.TubeGeometry(curve,20,width,6),wire);
}

// Copper runs are printed on the substrate. Taller packages, legs, ports and
// terminals remain individual solids to retain their depth on the angled board.
function traces(c,w,h) {
  c.fillStyle='#047353';c.fillRect(0,0,w,h);
  c.fillStyle='#0e8862';c.fillRect(10,10,w-20,h-20);
  c.translate(w/2,h/2-30);
  for(let j=0;j<4;j++){
    for(let k=-5;k<=5;k++) {
      const x=k*13, bend=98+(5-Math.abs(k))*11;
      const via=186+(k+5)%4*12;
      c.strokeStyle=k%2?'#b0ed93':'#73d699';
      c.lineWidth=2;
      c.beginPath();c.moveTo(x,70);c.lineTo(x,bend);
      c.lineTo(x*2.14,bend+Math.abs(x)*.5);c.lineTo(x*2.14,via);c.stroke();
      c.beginPath();c.arc(x*2.14,via,4,0,Math.PI*2);
      c.fillStyle='#12382a';c.fill();c.stroke();
    }
    c.rotate(Math.PI/2);
  }
}

// Sample animated instruments at ten hertz. The cloth itself travels
// continuously using the web material's texture coordinates.
function live(g,kit,draw,w,h,z,width,height,y=0){
  const map=graphic(g,kit,(c,w,h)=>{c.save();draw(c,w,h,0);c.restore();},w,h,z,width,height,y);
  const ctx=map.image.getContext('2d');
  let frame=0;
  return t=>{
    const next=Math.floor(t*10);
    if(frame===next)return;
    frame=next;ctx.save();draw(ctx,width,height,t);ctx.restore();
    map.needsUpdate=true;
  };
}

// The cloth runs up and over each horizontal roller. Its edges and weave
// move with the web rather than being painted onto the tank window.
function dyeBath(g,kit){
  const {box,cylinder,rounded,standard,graphite,steel,aluminum,black,cobalt}=kit;
  const bath=assembly(g,'Textile dye bath',1.054,.18,.17);
  const liquor=standard(0x165bad,.08,.21);
  rounded(bath,1.631,1.013,1.173,steel,0,.509,0,.07);
  box(bath,1.52,.063,1.051,liquor,0,1.013,0);
  for(const side of [-1,1]){
    box(bath,1.669,.092,.101,aluminum,0,1.043,.539*side);
    box(bath,.094,.095,1.108,aluminum,.77*side,1.045,0);
    box(bath,.091,1.236,.149,graphite,.739*side,1.569,.041);
    box(bath,.137,.236,.261,cobalt,.747*side,2.083,.043);
    box(bath,.074,.836,.102,graphite,.745*side,.498,.582);
  }
  // Feed and take-up webs drop into the same bath. One enters uncoloured,
  // the other emerges blue on the take-up side.
  const fabric=[];
  for(const s of [-1,1]){
    const x=s*.356,r=.168,y=2.083;
    const roll=(x,r,length,material)=>{
      cylinder(bath,r,length,material,x,y,.043).rotation.z=Math.PI/2;
    };
    roll(x,.155,.642,aluminum);
    for(const end of [-1,1])roll(x+.308*end,.189,.043,graphite);
    roll(s*.812,.109,.103,steel);
    const map=kit.texture((c,w,h)=>{
      c.fillStyle=s<0?'#e4ded3':'#2388dc';c.fillRect(0,0,w,h);
      for(let i=0;i<w;i+=4){
        c.fillStyle='rgba(9,20,34,'+(.09+.07*Math.cos(i*.17))+')';
        c.fillRect(i,0,2,h);
      }
      for(let i=0;i<h;i+=6){c.fillStyle='#101d3918';c.fillRect(0,i,w,2);}
      for(const edge of [4,w-12]){c.fillStyle='#2034486b';c.fillRect(edge,0,8,h);}
      c.fillStyle=s<0?'#987d5f':'#b3ecff';
      for(let i=0;i<2;i++)c.fillRect(0,16+i*17,w,7);
    },192,288);
    map.wrapT=THREE.RepeatWrapping;
    fabric.push([s,map]);
    const points=[[.117,.95]];
    for(let i=0;i<=20;i++)points.push([r*Math.cos(Math.PI*i/20),y+r*Math.sin(Math.PI*i/20)]);
    points.push([-.178,.96]);
    const pos=[],indices=[],uv=[];
    let d=0;
    points.forEach(([z,h],i)=>{
      if(i){
        d+=Math.hypot(z-points[i-1][0],h-points[i-1][1]);
        const a=i*2;indices.push(a-2,a-1,a,a-1,a+1,a);
      }
      for(const e of [-1,1]){
        pos.push(x+e*.283,h,z+.043);
        uv.push(e>0?1:0,d/.916);
      }
    });
    const surface=new THREE.BufferGeometry();
    surface.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    surface.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    surface.setIndex(indices);surface.computeVertexNormals();
    const web=kit.mesh(bath,surface,new THREE.MeshStandardMaterial({map,roughness:.86,side:THREE.DoubleSide}));
    web.name=s<0?'Fabric infeed':'Dyed fabric';
    const guide=cylinder(bath,.053,.586,steel,x,1.152,.252);
    guide.rotation.z=Math.PI/2;
    for(const u of [-.266,.266])box(bath,.06,.16,.109,graphite,x+u,1.113,.258);
    routed(bath,kit,cobalt,[[.733*s,.32,-.524],[.752*s,1.459,-.441],[.735*s,1.721,-.258],[.745*s,2.083,.036]],.036);
  }

  const panel=assembly(bath,'Dye cycle controller',0,.482,.626,-.072);
  rounded(panel,1.361,.789,.193,graphite,0,0,0,.048);
  box(panel,1.285,.715,.042,black,0,0,.107);
  const update=live(panel,kit,kit.dyeScreen,1.095,.433,.137,360,144,.089);
  for(let i=0;i<6;i++){
    const x=-.474+i*.19;
    box(panel,.158,.116,.053,steel,x,-.234,.139);
    box(panel,.125,.091,.033,i===5?gold:i===4?led:graphite,x,-.234,.181);
  }
  return t=>{
    update(t);
    for(const [side,map] of fabric)map.offset.y=(-side*t*.335)%1;
  };
}

export function buildEmbedded(g,kit) {
  const {box,rounded,standard,black,graphite,white,steel,aluminum,cobalt}=kit;
  const green=standard(0x13a374,.18,.44);
  const board=assembly(g,'Embedded controller',-.863,1.48,-.035,-.282);
  // Cutaway enclosure with a top-mounted heat sink.
  rounded(board,2.008,2.097,.424,graphite,0,0,-.239,.065);
  box(board,1.965,2.017,.084,aluminum,0,0,-.035);
  box(board,1.846,1.895,.065,green,0,0,.024);
  graphic(board,kit,traces,1.841,1.89,.058,512,512);
  for(let i=0;i<13;i++)box(board,.064,.112,.331,steel,-.807+i*.134,1.066,-.25);
  for(const x of [-.842,.842]) {
    for(const y of [-.872,.872]){
      jack(board,kit,steel,x,y,.086,.045,.069);
      jack(board,kit,black,x,y,.123,.019,.007);
    }
    box(g,.142,.468,.493,graphite,x-.863,.412,.114);
    box(g,.296,.072,.793,steel,x-.863,.214,.112);
  }

  // Microcontroller, gull-wing leads, flash memory and decoupling capacitors.
  const cpu=assembly(board,'Control processor',.142,.108,.064);
  box(cpu,.593,.591,.111,black);
  box(cpu,.542,.54,.024,graphite,0,0,.065);
  jack(cpu,kit,white,-.198,.206,.079,.022,.009);
  for(let i=0;i<9;i++)for(const side of [-1,1]){
    const offset=(i-4)*.057;
    box(cpu,.026,.133,.029,steel,offset,side*.33,.024);
    box(cpu,.133,.026,.029,steel,side*.33,offset,.024);
  }
  for(const y of [.405,.133,-.139]){
    box(board,.321,.19,.068,black,-.531,y,.101);
    for(let i=0;i<5;i++)box(board,.035,.234,.028,aluminum,-.651+i*.06,y,.081);
  }
  for(let i=0;i<5;i++){
    const x=-.148+i*.181;
    jack(board,kit,graphite,x,.713,.14,.076,.18);
    jack(board,kit,steel,x,.713,.231,.065,.012);
  }
  for(let i=0;i<4;i++)box(board,.071,.074,.053,i===2?gold:led,.729,.396-i*.158,.086);
  // Pluggable terminal strip at the bottom of the board.
  box(board,1.502,.303,.148,black,0,-.594,.125);
  for(let i=0;i<10;i++){
    const x=-.657+i*.146;
    box(board,.132,.264,.134,i<4?cobalt:green,x,-.596,.213);
    jack(board,kit,steel,x,-.536,.283,.041,.02);
    box(board,.056,.013,.007,black,x,-.536,.296).rotation.z=.5;
    box(board,.084,.061,.018,black,x,-.669,.281);
  }

  const update=dyeBath(g,kit);
  for(let i=0;i<4;i++){
    const x=-.644+i*.146;
    routed(g,kit,[gold,cobalt,black,cobalt][i],[
      [x,.911,.419],[x,.659,.698],[x+.105,.317,1.073+i*.079],
      [.161+i*.059,.264,1.12+i*.065],[.535+i*.124,.408,.833],[.57+i*.124,.408,.776]
    ]);
  }
  return update;
}

// The same setpoint that is written to the PLC is drawn as a step on the
// temperature history. The measured value follows it with thermal lag.
function scope(sample){
  return (c,w,h,t)=>{
    const {pv,sv,command,phase}=sample(t);
    c.scale(w/1024,h/576);
    c.fillStyle='#071e33';c.fillRect(0,0,1024,576);
    c.fillStyle='#123d56';c.fillRect(0,0,1024,88);
    c.fillStyle='#ecfbff';c.font='bold 51px Arial';c.fillText('ForTex-Viewer',32,62);
    c.fillStyle='#66efc6';c.font='bold 34px Arial';c.fillText('●  PLC  /  Modbus TCP',603,57);
    c.fillStyle='#152f46';c.fillRect(698,109,303,446);
    c.fillStyle='#b2c9df';c.font='bold 31px Arial';c.fillText('REMOTE',728,159);
    c.fillStyle='#53d8ff';c.fillText('PV  °C',732,222);
    c.fillStyle='#ffc34f';c.fillText('SV  °C',732,301);
    c.font='bold 49px monospace';c.fillText(sv.toFixed(1),850,305);
    c.fillStyle='#53d8ff';c.fillText(pv.toFixed(1),850,229);
    c.fillStyle=command==='ON'?'#106354':'#435165';c.fillRect(724,339,251,79);
    c.fillStyle='#eaffff';c.font='bold 39px Arial';c.fillText('HEAT  '+command,748,392);
    c.fillStyle='#79eab9';c.font='bold 32px Arial';c.fillText('PLC  /  '+phase,731,490);
    c.fillStyle='#2d4b62';
    for(let i=0;i<9;i++)c.fillRect(94+i*71,141,2,334);
    for(let i=0;i<=6;i++){
      const y=139+i*56;
      c.fillStyle='#2d4b62';c.fillRect(94,y,576,2);
      c.fillStyle='#95b7cb';c.fillText(String(100-10*i),20,y+10);
    }
    c.lineWidth=9;c.lineJoin='round';
    for(const key of ['sv','pv']){
      c.strokeStyle=key==='pv'?'#52dafd':'#ffbd49';
      c.beginPath();
      for(let x=0;x<=576;x+=3){
        const sampleAt=sample(t+(x-576)/22);
        c.lineTo(94+x,139+(100-sampleAt[key])*5.6);
      }
      c.stroke();
    }
    c.fillStyle='#eef8ff';c.beginPath();c.arc(670,139+(100-pv)*5.6,10,0,2*Math.PI);c.fill();
    c.fillStyle='#c0d9ee';c.fillText('History  /  10 s log',95,539);
    c.fillStyle='#69f1c0';c.fillText('LIVE',560,539);
  };
}

export function buildViewer(g,kit) {
  const {box,rounded,white,steel,aluminum,graphite,black,cobalt}=kit;
  const tower=assembly(g,'PLC rack',-1.28,.178,-.392);
  box(tower,1.073,.131,1.112,graphite,0,.066,0);
  rounded(tower,1.022,2.095,1.016,white,0,1.162,-.064,.036);
  box(tower,.907,1.93,.065,graphite,0,1.138,.453);
  for(let i=0;i<7;i++)box(tower,.71,.009,.037,graphite,0,2.211,-.324+i*.084);
  for(let i=0;i<5;i++){
    const x=-.333+i*.167;
    box(tower,.15,1.08,.116,black,x,1.343,.517);
    box(tower,.122,.662,.064,steel,x,1.421,.567);
    box(tower,.085,.044,.02,led,x,1.688,.604);
    box(tower,.11,.16,.018,graphite,x,1.314,.604);
    box(tower,.119,.125,.032,cobalt,x,.978,.588);
    routed(tower,kit,cobalt,[[x,.978,.6],[x,.864,.681],[x-.079,.586,.676],[x-.084,.401,.503]],.018);
  }
  box(tower,.826,.132,.076,aluminum,0,.394,.516);
  for(const y of [.62,1.962])box(tower,.866,.062,.066,steel,0,y,.507);
  routed(g,kit,black,[[-.83,.5,.073],[-.581,.298,.36],[.165,.257,.301],[.611,.446,-.267],[.61,1.64,-.424]],.052);

  const monitor=assembly(g,'Trend monitor',.656,1.989,-.211,-.197);
  rounded(monitor,2.505,1.613,.197,graphite,0,0,0,.062);
  rounded(monitor,2.473,1.564,.074,black,0,0,.082,.03);
  const refresh=live(monitor,kit,scope(kit.thermalCycle),2.354,1.367,.121,832,468,.025);
  box(monitor,.174,.023,.021,cyan,1.044,-.724,.117);
  box(g,1.338,.097,.69,graphite,.709,.227,-.363);
  box(g,.341,1.477,.236,steel,.704,.969,-.376);
  box(g,.274,1.442,.244,graphite,.704,.97,-.375);

  // Suspended keyboard shelf, a slightly raked keybed and optical mouse.
  for(const x of [-.277,1.679]){
    box(g,.093,.56,.113,steel,x,.458,.81);
    box(g,.128,.047,.699,graphite,x,.202,.815);
  }
  rounded(g,2.473,.105,.919,aluminum,.711,.773,.827,.035);
  const keyboard=assembly(g,'Keyboard',.422,.897,.824,.105);
  box(keyboard,1.695,.074,.631,black,0,0,0);
  for(let j=0;j<5;j++){
    for(let i=0;i<14;i++){
      if(j===4&&i>3&&i<10)continue;
      box(keyboard,.101,.037,.097,i===13?cobalt:graphite,-.755+i*.116,.052,-.238+j*.118);
    }
  }
  box(keyboard,.673,.037,.097,graphite,0,.052,.234);
  rounded(g,.235,.124,.392,graphite,1.594,.889,.863,.048);
  box(g,.031,.043,.082,cyan,1.594,.954,.791);
  // A panel-mounted temperature controller beside the PLC rack.
  rounded(tower,.751,.765,.249,graphite,0,1.435,.714);
  box(tower,.718,.73,.042,black,0,1.435,.853);
  const e5=live(tower,kit,(c,w,h,t)=>{
    const {pv,sv}=kit.thermalCycle(t);
    c.fillStyle='#0b1219';c.fillRect(0,0,w,h);
    c.font='bold 83px monospace';c.fillStyle='#fff8ee';c.fillText(pv.toFixed(1),10,89);
    c.fillStyle='#ff932c';c.fillText(sv.toFixed(1),10,181);
  },.64,.485,.882,228,185,1.491);
  for(let j=0;j<4;j++)box(tower,.114,.075,.03,j===0?led:steel,-.224+j*.15,1.155,.889);
  return t=>{refresh(t);e5(t);};
}
