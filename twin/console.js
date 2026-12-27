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

function panel(c,w,h) {
  c.fillStyle='#071924';c.fillRect(0,0,w,h);
  c.fillStyle='#10374b';c.fillRect(0,0,w,72);
  c.fillStyle='#deeff7';c.font='bold 40px Arial';c.fillText('CONTROL',30,50);
  for(let i=0;i<3;i++){
    c.fillStyle=i===0?'#5df0ba':'#497084';
    c.fillRect(w-160+i*43,29,31,16);
  }
  for(let i=0;i<2;i++){
    const x=192+i*384, y=234;
    const start=.77*Math.PI, end=2.23*Math.PI;
    const tint=i?'#ffb62f':'#30e1ca';
    c.lineWidth=26;
    for(const [color,angle] of [['#264455',end],[tint,start+(end-start)*(i ? .42 : .73)]]){
      c.strokeStyle=color;c.beginPath();c.arc(x,y,105,start,angle);c.stroke();
    }
    c.fillStyle='#e9f9ff';c.textAlign='center';c.font='bold 42px monospace';
    c.fillText(i?'OUT':'IN',x,y+14);
  }
  for(let i=0;i<12;i++){
    c.fillStyle=[2,4,9].includes(i)?'#244154':'#38ce9d';
    c.fillRect(35+i*59,363,46,33);
  }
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

  // Qt operator panel with two gauges and physical softkeys.
  const display=assembly(g,'Operator panel',1.041,1.493,.248,-.239);
  rounded(display,1.686,1.42,.328,white,0,0,0,.067);
  rounded(display,1.602,1.34,.082,graphite,0,0,.163,.04);
  graphic(display,kit,panel,1.465,.904,.209,768,448,.104);
  for(let i=0;i<6;i++){
    const x=-.609+i*.241;
    box(display,.188,.128,.027,black,x,-.491,.216);
    box(display,.143,.083,.033,i===5?led:steel,x,-.49,.234);
  }
  box(g,1.224,.119,.868,graphite,1.056,.238,.254);
  box(g,.355,.661,.347,steel,1.061,.587,.19);
  for(let i=0;i<4;i++){
    const x=-.644+i*.146;
    routed(g,kit,[gold,cobalt,black,cobalt][i],[
      [x,.911,.419],[x,.659,.698],[x+.105,.317,1.073+i*.079],
      [.161+i*.059,.264,1.12+i*.065],[.535+i*.124,.408,.833],[.57+i*.124,.906,.368]
    ]);
  }
}

// Two traces share the same time axis. Sample glyphs echo the analog trace
// on the main display and a binary I/O strip below it.
function scope(c,w,h) {
  c.fillStyle='#061c30';c.fillRect(0,0,w,h);
  c.fillStyle='#103852';c.fillRect(0,0,w,95);
  c.fillStyle='#eaf9ff';c.font='bold 54px Arial';c.fillText('ForTex-Viewer',39,65);
  for(let i=0;i<3;i++){
    c.fillStyle=i===0?'#52f3cb':'#315871';
    c.fillRect(w-172+i*43,38,32,17);
  }
  c.fillStyle='#1e4562';
  for(let i=0;i<=12;i++)c.fillRect(45+78*i,134,2,294);
  for(let i=0;i<=6;i++)c.fillRect(45,134+49*i,w-89,2);
  const points=[0,.04,.25,.28,.24,.32,.83,.63,.56,.59,.34,.36,.31,.35,.74,.82,.73,.87,.89,.55,.59,.24,.34,.49,.66];
  c.beginPath();
  points.forEach((v,i)=>c.lineTo(45+i*39,398-v*275));
  c.lineWidth=10;c.lineJoin='round';
  c.strokeStyle='#4cefff';c.stroke();
  c.lineTo(981,426);c.lineTo(45,426);c.closePath();
  const glow=c.createLinearGradient(0,143,0,426);
  glow.addColorStop(0,'#00d7ff99');glow.addColorStop(1,'#00baff09');
  c.fillStyle=glow;c.fill();
  c.strokeStyle='#ffbe49';c.lineWidth=7;
  c.beginPath();c.moveTo(45,523);
  for(const x of [184,481,759]){
    c.lineTo(x,523);c.lineTo(x,469);c.lineTo(x+141,469);c.lineTo(x+141,523);
  }
  c.lineTo(981,523);c.stroke();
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
  graphic(monitor,kit,scope,2.354,1.367,.121,1024,576,.025);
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
}
