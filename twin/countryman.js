import * as THREE from '../vendor/three.module.min.js';

// Illustrative motions in scene units. These are neither production settings
// nor inspection limits. Both copies of the station use the same clock.
export const countrymanPeriod=13;
const partId='DEMO-01';
const seam={lamp:-.42,reference:-.04,top:.97,datum:1.32};
const travel=.308, screwPitch=.112;
const {smootherstep}=THREE.MathUtils;

export function countrymanSample(time){
  const t=time-countrymanPeriod*Math.floor(time/countrymanPeriod);
  const progress=(start,end)=>smootherstep(t,start,end);
  const clamp=progress(.15,.88)-progress(11.36,12.34);
  const approach=progress(.98,2.25)-progress(10.62,11.88);
  // Return the nest to its loading height only after releasing the clamps.
  const lift=travel*(progress(5.32,6.94)-progress(12.34,12.97));
  const marking=t>=9.1&&t<9.8;
  const marked=t>=9.8;
  const recorded=t>=10.6;
  return {
    t,id:partId,clamp,approach,lift,
    screw:lift/screwPitch*Math.PI*2,
    gap:t<1?'Pending':t<3.57?'Checking':'OK',
    flush:t<3.65?'Pending':t<5.19?'Checking':t<7.12?'Adjust':t<8.42?'Recheck':'OK',
    mes:recorded?'Recorded':marked?'Marked':marking?'Marking':t<.88?'ID linked':'Clamped',
    gapLine:t>=2.36&&t<8.56,
    flushLine:t>=3.83&&t<8.56,
    // One pass beneath the closed shield, then a return with the beam off.
    marker:progress(8.53,9.04)-progress(9.95,10.53),
    sweep:progress(9.1,9.8)-progress(9.99,10.56),
    marking,marked,
    record:recorded?{id:partId,result:'OK'}:null
  };
}

const korean={
  Pending:'대기',Checking:'측정 중',Adjust:'조정',Recheck:'재측정',
  'ID linked':'ID 연결',Clamped:'고정',Marking:'마킹 중',Marked:'마킹 완료',Recorded:'기록 완료'
};
const label=(value,lang)=>lang==='ko'?(korean[value]||value):value;
const tint=value=>value==='Adjust'?'#ffbb56':['OK','Recorded','Marked'].includes(value)?'#62ffd1':
  value==='Pending'?'#b4c4d4':'#7cddff';

function drawMonitor(c,state,lang){
  const {gap,flush,mes,id,record}=state;
  const text=(value,x,y,size,color,side='left')=>{
    c.fillStyle=color;c.font='bold '+size+'px Arial,sans-serif';
    c.textAlign=side;c.fillText(value,x,y);
  };
  c.fillStyle='#081728';c.fillRect(0,0,512,512);
  c.fillStyle='#194460';c.fillRect(0,0,512,92);
  text(id,26,66,55,'#edf9ff');
  text('MES',484,64,42,'#a7daef','right');
  for(const [i,[name,value]] of [['GAP',gap],['FLUSH',flush],['MES',mes]].entries()){
    const y=107+i*97;
    c.fillStyle='#10283a';c.fillRect(16,y,480,83);
    c.fillStyle=tint(value);c.fillRect(16,y,9,83);
    text(name,44,y+58,44,'#daeaff');
    text(label(value,lang),476,y+58,44,tint(value),'right');
  }
  // One replaceable trace row, never a log appended by a render callback.
  c.fillStyle=record?'#144b49':'#0e2437';c.fillRect(16,410,480,86);
  if(record){
    text(record.id,40,470,46,'#fff');
    text(record.result,472,470,48,tint(record.result),'right');
  }else{
    c.fillStyle='#42657d';c.fillRect(36,438,440,20);
    c.fillStyle='#72daff';c.fillRect(36,438,440*state.t/10.6,20);
  }
}

// A complete metrology rig, mounted on the ROAD worktop or the project
// inspection cabinet. A movable group carries each rigid set of metal parts.
export function buildCountryman(station,kit,datum=0){
  const {standard,mesh,geom,texture,steel,graphite,black,trim,aluminum,cobalt,orange,shell,light}=kit;
  const chrome=standard(0xbad4de,.86,.18),gold=standard(0xe7a53a,.57,.32);
  const navy=standard(0x254764,.53,.32),rubber=standard(0x16202b,.15,.69);
  const lit=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const blue=lit(0x64e4ff),amber=lit(0xffb832),green=lit(0x65ffbf);
  const pane=(color,opacity)=>new THREE.MeshBasicMaterial({
    color,opacity,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false
  });
  const group=(parent,name,x=0,y=0,z=0)=>{
    const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  };
  const machine=group(station,'Lamp inspection station',0,datum);
  const batches=[];
  function rigid(parent){
    const parts=group(parent,'Structure');
    batches.push(parts);return parts;
  }
  const frame=rigid(machine);
  const cube=geom('metrology-box',()=>new THREE.BoxGeometry());
  const plane=geom('metrology-panel',()=>new THREE.PlaneGeometry());
  function box(g,w,h,d,m,x,y,z){
    const b=mesh(g,cube,m,x,y,z);b.scale.set(w,h,d);return b;
  }
  function shaft(g,r,h,m,x,y,z,axis='y',n=16){
    const part=mesh(g,geom('metrology-'+n,()=>new THREE.CylinderGeometry(1,1,1,n)),m,x,y,z);
    part.scale.set(r,h,r);
    if(axis==='z')part.rotation.x=Math.PI/2;
    if(axis==='x')part.rotation.z=Math.PI/2;
    return part;
  }
  function bolt(g,x,y,z,r=.023,axis='z'){
    return shaft(g,r,r*.73,chrome,x,y,z,axis,6);
  }
  function film(g,w,h,m,x,y,z){
    const part=mesh(g,plane,m,x,y,z);part.scale.set(w,h,1);part.castShadow=false;return part;
  }
  const lights=group(machine,'Work lights');
  const tintGuard=pane(0x88dcff,.105);
  const clear=group(machine,'Polycarbonate guards');
  // Front and rear stiffeners, linear guide and two light curtain uprights.
  const center=-.758;
  box(frame,3.131,.115,2.06,graphite,center,.058,-.006);
  box(frame,3.062,.049,2.014,steel,center,.138,-.006);
  for(const x of [-2.232,.716]){
    for(const z of [-.837,.91]){
      box(frame,.136,2.343,.132,aluminum,x,1.323,z);
      box(frame,.044,2.196,.025,trim,x,1.326,z+.062);
      box(frame,.181,.124,.188,navy,x,.222,z);
      box(frame,.196,.168,.186,navy,x,2.362,z);
      for(const y of [.226,2.357])bolt(frame,x,y,z+.099,.034);
    }
    box(frame,.13,.135,1.84,graphite,x,2.438,.037);
    box(frame,.067,.153,.032,orange,x,.684,.981);
    film(clear,1.616,2.018,tintGuard,x,1.366,.043).rotation.y=Math.PI/2;
    for(const y of [.311,2.395])box(frame,.078,.073,1.73,navy,x,y,.034);
  }
  film(clear,2.785,2.047,tintGuard,center,1.355,-.824);
  film(clear,2.806,.443,tintGuard,center,.429,.962);
  box(frame,2.85,.031,.047,chrome,center,.666,.966);
  for(const x of [-2.115,.594]){
    box(frame,.067,.459,.052,trim,x,.44,.976);
    for(const y of [.307,.566])bolt(frame,x,y,1.008);
  }
  for(const z of [-.821,.921]){
    box(frame,3.115,.131,.152,graphite,center,2.451,z);
    box(frame,2.967,.046,.019,steel,center,2.456,z+.083);
    box(lights,2.704,.037,.083,light,center,2.371,z);
  }
  box(frame,2.983,.234,.341,shell,center,2.273,-.102);
  for(const x of [-2.195,.657]){
    box(frame,.178,.292,.817,graphite,x,2.286,-.417);
    box(frame,.124,.224,.057,cobalt,x,2.287,.016);
    bolt(frame,x,2.293,.053,.034);
  }
  box(frame,1.72,.239,.129,trim,-.253,2.256,.096);
  for(const y of [2.189,2.328])box(frame,1.644,.034,.054,chrome,-.253,y,.174);
  for(let i=0;i<10;i++)bolt(frame,-1.009+.164*i,2.26,.166,.016);

  // Fixed reference surface and its grounded datum riser.
  const referenceWidth=.604,refX=seam.reference+referenceWidth/2;
  box(frame,.541,.151,1.225,trim,refX,.236,.208);
  for(const z of [-.241,.639])box(frame,.396,.84,.148,steel,refX,.716,z);
  box(frame,.53,.153,1.224,navy,refX,1.121,.208);
  box(frame,referenceWidth,.136,1.318,chrome,refX,seam.datum-.068,.21);
  box(frame,.485,.032,.023,shell,refX,1.256,.878);
  for(const x of [.092,.433])bolt(frame,x,1.121,.827);
  box(frame,.408,.108,.039,black,refX,.855,.725);
  for(let i=0;i<4;i++)box(frame,.052,.105,.013,orange,refX-.144+i*.097,.855,.749).rotation.z=-.39;

  // Twin lift posts and the exposed screw turning in a fixed nut. The
  // lamp, seats and clamps translate together through the entire stroke.
  const nest=group(machine,'Lamp nest');
  const carrier=rigid(nest);
  for(const x of [-1.957,-.586]){
    for(const z of [-.329,.51]){
      shaft(frame,.094,.122,navy,x,.224,z);
      shaft(frame,.077,.067,chrome,x,.307,z);
      shaft(carrier,.051,.453,steel,x,.243,z);
    }
  }
  const screw=group(machine,'Adjustment screw',-1.228,0,.74);
  const spindle=rigid(screw);
  shaft(frame,.179,.098,graphite,-1.228,.212,.74);
  shaft(frame,.133,.077,gold,-1.228,.294,.74,'y',8);
  shaft(spindle,.068,.438,chrome,0,.234,0);
  shaft(spindle,.094,.033,steel,0,.447,0);
  shaft(spindle,.14,.071,navy,0,.398,0,'y',12);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    shaft(spindle,.028,.075,i===0?orange:steel,.119*Math.sin(a),.398,.119*Math.cos(a));
  }
  const thread=[];
  for(let i=0;i<=48;i++){
    const a=i*Math.PI/6;
    thread.push(new THREE.Vector3(.069*Math.cos(a),.01+screwPitch*i/12,.069*Math.sin(a)));
  }
  mesh(spindle,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(thread),72,.013,5),gold);
  box(carrier,1.716,.095,1.468,graphite,-1.255,.507,.15);
  box(carrier,1.671,.05,1.407,steel,-1.255,.574,.15);
  for(const x of [-1.899,-.622]){
    box(carrier,.155,.018,.733,cobalt,x,.608,.393);
    box(carrier,.162,.011,.717,rubber,x,.6225,.394);
  }
  // The jaws bear on the rear face. Their guide rails are fixed to the nest.
  const clamps=group(nest,'Fixture clamps');
  const jaws=rigid(clamps);
  for(const x of [-1.786,-.668]){
    box(carrier,.247,.121,.454,navy,x,.659,-.295);
    box(carrier,.144,.059,.447,steel,x,.748,-.295);
    box(jaws,.196,.16,.171,orange,x,.858,-.13);
    box(jaws,.146,.131,.047,rubber,x,.851,-.0235);
    bolt(jaws,x,.939,-.121,.028,'y');
    box(carrier,.147,.128,.054,graphite,x,.663,.808);
    bolt(carrier,x,.681,.839,.031);
  }

  // Generic sealed lamp. The squared inboard edge is the gap target.
  // The tapered outboard trim and projector wells are illustrative.
  const lens=group(nest,'Lamp housing');
  const body=rigid(lens);
  const outline=new THREE.Shape();
  outline.moveTo(-2.077,.917);outline.lineTo(-1.963,.672);
  outline.quadraticCurveTo(-1.93,.628,-1.81,.628);
  outline.lineTo(-.523,.628);outline.quadraticCurveTo(seam.lamp,.632,seam.lamp,.71);
  outline.lineTo(seam.lamp,seam.top-.025);outline.lineTo(-2.006,seam.top-.025);
  outline.quadraticCurveTo(-2.087,.945,-2.077,.917);
  const insert=geom('lamp-cover',()=>new THREE.ExtrudeGeometry(outline,{
    depth:.781,bevelEnabled:false,curveSegments:4
  }));
  mesh(body,insert,black,0,0,0);
  for(const [j,x] of [-1.748,-1.415,-1.08].entries()){
    const r=.135-j*.004;
    shaft(body,r,.059,chrome,x,.797,.795,'z',28);
    shaft(body,r*.822,.047,graphite,x,.797,.843,'z',28);
    shaft(body,r*.607,.036,navy,x,.797,.877,'z',28);
    shaft(body,r*.36,.013,aluminum,x,.797,.897,'z');
  }
  for(let j=0;j<5;j++)box(body,.043,.176,.061,steel,-.837+j*.073,.794,.813).rotation.z=-.21;
  box(body,1.622,.028,.781,aluminum,-1.231,seam.top-.014,.392);
  box(body,.059,.242,.026,chrome,-.463,.832,.797);
  const accent=group(lens,'Optical light guide');
  box(accent,1.485,.037,.041,blue,-1.219,.947,.831);
  box(accent,.203,.037,.041,blue,-1.99,.865,.831).rotation.z=1.114;
  film(lens,1.49,.294,pane(0x71bcff,.164),-1.228,.787,.925);
  const tagX=-1.507,tagZ=.466;
  box(body,.806,.022,.397,trim,tagX,.981,tagZ);
  const imprint=texture((c,w,h)=>{
    c.fillStyle='#b4d8df';c.fillRect(0,0,w,h);
    c.fillStyle='#071726';c.font='bold 68px monospace';c.textAlign='center';c.textBaseline='middle';
    c.fillText(partId,w/2,h/2);
  },336,135);
  const tag=film(lens,.773,.356,new THREE.MeshBasicMaterial({map:imprint,toneMapped:false}),tagX,.994,tagZ);
  tag.rotation.x=-Math.PI/2;tag.name='Part marking';

  // The travelling bridge indexes along X, then its cross slide follows
  // the seam in Z and settles before either dimension is displayed.
  const carriage=group(machine,'Measurement carriage');
  const saddle=rigid(carriage);
  box(saddle,.613,.29,.087,graphite,0,2.259,.226);
  box(saddle,.523,.19,.285,cobalt,0,2.205,.347);
  box(saddle,.353,.129,.673,aluminum,0,2.148,.311);
  for(const s of [-1,1])box(saddle,.06,.056,.648,trim,.125*s,2.067,.31);
  const head=group(carriage,'Measuring head');
  const probes=rigid(head);
  box(probes,.308,.125,.254,graphite,0,2.013,0);
  box(probes,.161,.317,.124,steel,0,1.876,0);
  box(probes,.62,.212,.311,shell,0,1.768,0);
  box(probes,.57,.148,.058,navy,0,1.768,.166);
  for(let i=-1;i<=1;i++)box(probes,.017,.077,.021,black,.046*i,1.765,.203);
  for(const x of [-.277,.277])bolt(probes,x,1.768,.204,.014);
  const sensorX=.19;
  function sensor(name,x,color){
    shaft(probes,.098,.111,trim,x,1.615,0);
    shaft(probes,.081,.073,chrome,x,1.546,0);
    shaft(probes,.061,.046,black,x,1.491,0);
    box(probes,.149,.081,.027,black,x,1.762,.201);
    const face=box(head,.11,.047,.016,color,x,1.762,.22);
    face.name=name;face.castShadow=false;
    return face;
  }
  const gap=sensor('Gap sensor',-sensorX,blue);
  const flush=sensor('Flush sensor',sensorX,amber);
  const rays=group(machine,'Measurement rays');
  const gapRay=shaft(rays,.011,1,blue,seam.lamp,0,.49);
  const flushRay=shaft(rays,.011,1,amber,seam.reference,0,.49);

  // True perpendicular witness lines, in the same local space as the
  // part edges. The vertical span shrinks as the levelling screw turns.
  const gapDimension=group(machine,'Gap dimension');
  const flushDimension=group(machine,'Flush dimension');
  const middle=(seam.lamp+seam.reference)/2;
  const across=seam.reference-seam.lamp;
  const height=1.597,front=1.012;
  const witness=box(gapDimension,.012,1,.012,blue,seam.lamp,0,front);
  box(gapDimension,.012,height-seam.datum+.036,.012,blue,seam.reference,
    (height+seam.datum)/2+.018,front);
  box(gapDimension,across,.027,.024,blue,middle,height,front).name='Gap span';
  const arrow=geom('witness-arrow',()=>new THREE.ConeGeometry(.047,.095,12));
  for(const s of [-1,1]){
    mesh(gapDimension,arrow,blue,middle+s*(across/2-.047),height,front).rotation.z=-s*Math.PI/2;
  }
  const vertical=box(flushDimension,.025,1,.025,amber,middle,0,front);
  vertical.name='Flush span';
  const low=box(flushDimension,across/2+.04,.016,.015,amber,middle-across*.25-.018,0,front);
  box(flushDimension,across/2+.04,.016,.015,amber,middle+across*.25+.018,seam.datum,front);
  const tipA=mesh(flushDimension,arrow,amber,middle,0,front);
  const tipB=mesh(flushDimension,arrow,amber,middle,0,front);
  tipA.rotation.z=Math.PI;
  function extent(piece,lo,hi){
    piece.scale.y=hi-lo;
    piece.position.y=(hi+lo)*.5;
  }

  // Shielded marking station with a short vertical stroke and a single
  // optical sweep. The beam ends at the metal plaque on the raised part.
  const visor=group(machine,'Marking shield');
  box(frame,1.064,.113,.893,trim,tagX,2.117,.367);
  box(frame,.849,.158,.23,shell,tagX,2.249,.12);
  for(const s of [-1,1]){
    box(frame,.044,.718,.054,navy,tagX+s*.524,1.727,.773);
    box(frame,.062,.048,.746,navy,tagX+s*.518,1.353,.404);
    film(visor,.747,.684,pane(0xffaf45,.17),tagX+s*.513,1.707,.403).rotation.y=Math.PI/2;
  }
  film(visor,1.009,.684,pane(0xff9a28,.177),tagX,1.707,.786);
  box(frame,1.087,.04,.055,orange,tagX,1.353,.784);
  box(frame,.517,.074,.019,black,tagX,2.114,.822);
  for(let i=-2;i<=2;i++)box(frame,.048,.067,.017,orange,tagX+i*.094,2.114,.838).rotation.z=-.44;
  kit.tube(frame,[[tagX-.168,2.23,.091],[tagX-.262,2.495,-.105],
    [tagX-.495,2.44,-.377],[-2.18,2.309,-.541]],.034,rubber);
  // A fixed sleeve retains the spindle even at maximum marking travel.
  shaft(frame,.109,.152,graphite,tagX,2.025,tagZ);
  shaft(frame,.117,.021,aluminum,tagX,1.962,tagZ);
  const marker=group(machine,'Marking head');
  const emitter=rigid(marker);
  shaft(emitter,.078,.355,chrome,tagX,1.98,tagZ);
  box(emitter,.457,.231,.335,navy,tagX,1.819,tagZ);
  box(emitter,.395,.077,.035,steel,tagX,1.812,tagZ+.173);
  shaft(emitter,.129,.117,graphite,tagX,1.668,tagZ);
  shaft(emitter,.087,.064,chrome,tagX,1.594,tagZ);
  const beam=shaft(machine,.018,1,lit(0xff6450),tagX,0,tagZ);
  beam.name='Marking beam';beam.castShadow=false;
  const spot=shaft(machine,.046,.011,light,tagX,0,tagZ);
  spot.castShadow=false;
  const direction=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);

  // The result is visible beside the fixture at both viewing distances.
  const screenX=1.592;
  box(frame,.56,.126,.653,trim,screenX,.063,.023);
  box(frame,.216,1.828,.209,steel,screenX,.974,.081);
  box(frame,.124,1.205,.174,graphite,screenX,.689,.129);
  box(frame,.684,.474,.204,trim,screenX,1.613,.282);
  kit.rounded(frame,1.534,1.553,.174,aluminum,screenX,1.657,.443,.064);
  box(frame,1.491,1.503,.106,black,screenX,1.657,.541);
  for(const s of [-1,1]){
    for(const d of [-1,1])bolt(frame,screenX+s*.718,1.657+d*.719,.6,.019);
    box(frame,.096,.416,.112,steel,screenX+s*.488,.227,.492);
    box(frame,.152,.054,.307,graphite,screenX+s*.488,.03,.472);
  }
  box(frame,1.396,.381,.252,navy,screenX,.487,.531);
  box(frame,1.356,.334,.038,shell,screenX,.487,.666);
  const button=[green,black,amber,lit(0xff4b40)];
  for(const [i,color] of button.entries()){
    const x=screenX-.463+i*.307;
    shaft(frame,i===3?.131:.103,.051,i===3?gold:trim,x,.481,.704,'z');
    shaft(lights,i===3?.096:.067,.093,color,x,.481,.764,'z');
  }
  kit.tube(frame,[[screenX+.158,1.029,.301],[1.858,.774,.211],[1.799,.356,.183],[1.693,.147,.025]],.039,rubber);
  const map=texture(()=>{},512,512);
  const monitor=film(machine,1.375,1.375,new THREE.MeshBasicMaterial({map,toneMapped:false}),screenX,1.657,.602);
  monitor.name='Countryman MES';
  const mes=box(machine,.134,.035,.021,blue,screenX+.528,.935,.602);
  mes.name='MES indicator';mes.castShadow=false;
  const lampX=.68;
  shaft(frame,.114,.085,graphite,lampX,2.539,.924);
  shaft(frame,.071,.221,trim,lampX,2.673,.924);
  for(const y of [2.574,2.691,2.808])shaft(frame,.092,.022,black,lampX,y,.924);
  const ready=shaft(machine,.085,.103,green,lampX,2.632,.924);
  const busy=shaft(machine,.085,.103,amber,lampX,2.75,.924);
  for(const parts of batches)kit.batchEnamel(parts,parts===frame);
  for(const parts of [lights,rays,accent,clear,visor,gapDimension,flushDimension,head,marker]){
    parts.traverse(part=>{part.castShadow=false;});
  }
  kit.batchStatic(lights);
  kit.batchStatic(accent);
  station.userData.metrology={gap,flush,mes,label,tint};
  let lastDisplay;
  function operate(time){
    const sample=countrymanSample(time);
    station.userData.countryman=sample;
    const {lift,clamp,approach,t}=sample;
    const top=seam.top+lift;
    nest.position.y=screw.position.y=lift;
    screw.rotation.y=-sample.screw;
    clamps.position.z=-.209*(1-clamp);
    carriage.position.x=.304+(middle-.304)*approach;
    head.position.z=.124+.366*progressAlongSeam(t);
    extent(gapRay,top,1.468);extent(flushRay,seam.datum,1.468);
    gapDimension.visible=sample.gapLine;
    flushDimension.visible=sample.flushLine;
    rays.visible=sample.gapLine;
    extent(witness,top,height+.036);
    extent(vertical,top,seam.datum);
    low.position.y=top;
    const ratio=Math.min(1,(seam.datum-top)/.193);
    tipA.scale.setScalar(ratio);tipB.scale.setScalar(ratio);
    tipA.position.y=top+.047*ratio;
    tipB.position.y=seam.datum-.047*ratio;
    marker.position.y=-.171*sample.marker;
    beam.visible=spot.visible=sample.marking;
    if(beam.visible){
      direction.set((sample.sweep-.5)*.699,.994+lift-(1.562+marker.position.y),0);
      spot.position.set(tagX+direction.x,.994+lift,tagZ);
      beam.position.set(tagX,1.562+marker.position.y,tagZ).addScaledVector(direction,.5);
      beam.scale.y=direction.length();
      beam.quaternion.setFromUnitVectors(up,direction.normalize());
    }
    tag.visible=sample.marked;
    ready.material=sample.record?green:trim;
    busy.material=sample.record?trim:amber;
    mes.material=sample.record?green:blue;
    const lang=window.factoryState?.lang||'ko';
    const key=[lang,sample.gap,sample.flush,sample.mes,Math.floor(t*12)].join('/');
    if(lastDisplay!==key){
      drawMonitor(map.image.getContext('2d'),sample,lang);
      map.needsUpdate=true;
      lastDisplay=key;
    }
  }
  operate(0);
  return operate;
}

function progressAlongSeam(t){
  return smootherstep(t,1.38,2.33)-smootherstep(t,10.62,11.32);
}
