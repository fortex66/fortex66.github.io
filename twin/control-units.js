import * as THREE from '../vendor/three.module.min.js';

// Control-room benches share the production clock. Their displays sample it
// at instrument speed, while the physical indicators move between samples.
export function buildControls(id,b){
  if(id==='plc-ai')plcCabinet(b);
  if(id==='local-llm')inferenceRack(b);
  if(id==='embedded')controller(b);
  if(id==='viewer')dataViewer(b);
}

// Each industrial panel PC mounts to a hollow column with a paired handle.
function display(b,x,y,w,h,paint){
  const {box,rounded,black,trim,cyan,satin,bolt}=b;
  const bottom=y-h/2-.10;
  rounded(w+.19,h+.21,.236,satin,x,y,.08,.062);
  box(w+.146,h+.159,.076,black,x,y,.218);
  box(w+.05,h+.05,.041,trim,x,y,.26);
  b.liveScreen(w,h,x,y,.284,paint);
  box(.095,.018,.012,cyan,x+w*.4,bottom+.054,.261);
  for(const s of [-1,1]){
    for(const t of [-1,1])bolt(x+s*(w/2+.036),y+t*(h/2+.041),.259,.018);
    box(.075,h*.69,.09,trim,x+s*(w*.5+.079),y,.277);
    for(const d of [-1,1])box(.086,.085,.178,b.aluminum,x+s*(w*.5+.079),y+d*h*.33,.316);
    box(.054,h*.67,.062,black,x+s*(w*.5+.079),y,.414);
  }
  box(.34,y,.285,satin,x,y/2,-.228);
  box(.21,bottom,.035,trim,x,bottom/2,-.079);
  box(.71,.527,.155,trim,x,y,-.085);
  box(.604,.12,.52,trim,x,.06,-.222);
  b.tube([[x+.26,bottom+.18,.014],[x+.27,bottom-.12,-.006],[x+.232,.236,-.193],[x+.135,.14,-.185]],.044,b.loom);
}

const mint='#57ffb3',ice='#5ee8ff',gold='#ffbf4c';
// The scan follows the pick arm across the aisle through approach, grip,
// lift and release. The third rung stays on until the part returns.
function rung(time){
  const t=time%7.4;
  return t<1.75?0:t<2.12?1:t<5.38?2:3;
}

// The ladder occupies the clear half of the last station. Its live I/O
// correspond to the short-stroke pick slide immediately below the display.
function plcCabinet(b){
  const {box,trim,black,steel,cobalt,enamel,satin,bolt,tube}=b;
  const x=1.287;
  box(2.097,2.716,.165,enamel,x,1.36,-.689);
  box(1.993,2.613,.072,satin,x,1.36,-.581);
  for(const s of [-1,1]){
    const u=x+s*.998;
    box(.103,2.716,1.151,enamel,u,1.36,-.169);
    box(.039,2.597,.056,trim,u-s*.035,1.36,.406);
    box(2.028,.096,1.15,enamel,x,1.36+1.312*s,-.169);
    box(1.917,.036,.076,trim,x,1.36+1.252*s,.392);
    for(const y of [.39,1.346,2.319]){
      box(.071,.166,.05,steel,u+s*.039,y,.426);
      bolt(u+s*.039,y,.46);
    }
    box(.103,2.404,.534,b.graphite,x+.879*s,1.36,-.306);
    for(let k=0;k<21;k++)box(.087,.047,.028,satin,x+.879*s,.247+.112*k,-.032);
  }
  box(1.886,.053,.225,trim,x,2.586,.25);
  box(1.782,.026,.157,b.light,x,2.548,.249);
  for(const y of [.469,1.415,2.235]){
    box(1.758,.241,.33,trim,x,y,-.432);
    for(const d of [-1,1])box(1.747,.04,.055,steel,x,y+.109*d,-.252);
  }
  for(const y of [.83,1.925]){
    box(1.644,.129,.616,satin,x,y,-.264);
    box(1.644,.088,.055,trim,x,y,.051);
    for(let k=-10;k<=10;k++)box(.044,.085,.034,steel,x+.078*k,y,.084);
  }
  // Isolation, breakers and power supply above the CPU and field I/O.
  box(.381,.395,.506,trim,x-.627,2.247,.008);
  box(.309,.297,.038,b.yellow,x-.627,2.247,.265);
  b.cyl(.108,.065,b.rubber,x-.627,2.247,.302).rotation.x=Math.PI/2;
  box(.076,.208,.056,b.orange,x-.627,2.247,.351).rotation.z=-.53;
  for(let i=0;i<4;i++){
    const v=x-.33+.149*i;
    box(.136,.375,.467,i<2?b.white:b.graphite,v,2.257,-.024);
    box(.096,.122,.098,i<2?trim:cobalt,v,2.231,.237);
    box(.101,.036,.026,i<2?cobalt:b.white,v,2.346,.212);
    tube([[v,2.089,.087],[v,2.045,.11],[v-.021,1.958,-.015]],.018,i<2?b.loom:b.blue);
  }
  box(.575,.435,.521,b.aluminum,x+.532,2.257,.003);
  for(let i=0;i<7;i++)box(.043,.252,.061,trim,x+.322+.059*i,2.27,.249);
  box(.058,.041,.023,b.green,x+.74,2.176,.267);
  box(.52,.746,.613,cobalt,x-.54,1.42,-.012);
  box(.47,.068,.036,b.white,x-.54,1.727,.305);
  for(let i=0;i<6;i++){
    const v=x+.27*(i-2.5);
    if(i>1){
      box(.25,.735,.564,trim,v,1.421,.014);
      box(.21,.068,.036,i<5?satin:cobalt,v,1.727,.305);
    }
    box(.205,.132,.058,b.graphite,v,1.154,.302);
    box(.124,.085,.093,black,v,1.155,.361);
    box(.235,.329,.463,i<2?steel:enamel,v,.464,-.032);
    box(.201,.112,.091,trim,v,.514,.228);
    box(.112,.097,.076,i%3?cobalt:b.orange,v,.407,.212);
    bolt(v,.407,.255,.026);
    const u=v+(i<3?.052:-.052),color=[b.blue,b.orange,b.loom,steel][i%4];
    tube([[v,1.153,.392],[v,1.081,.487],[u,.886,.48],[u,.638,.392],[v,.514,.262]],.026,color);
    box(.071,.099,.064,color,v,1.094,.471);
    box(.084,.083,.06,black,v,.516,.282);
  }
  b.liveScreen(1.62,.416,x,1.453,.299,(c,w,h,t)=>{
    const active=rung(t);
    c.fillStyle='#172939';c.fillRect(0,0,w,h);
    c.fillStyle='#1f6289';c.fillRect(0,0,w/3,h);
    c.fillStyle='#deedf3';c.font='bold 30px Arial';c.fillText('CPU',17,38);
    for(let i=0;i<3;i++){
      c.fillStyle=i===2?gold:mint;c.fillRect(17+26*i,53,19,13);
    }
    for(let i=2;i<6;i++){
      const u=i*w/6;
      c.fillStyle='#596873';c.fillRect(u,0,2,h);
      for(let j=0;j<4;j++){
        c.fillStyle=j===active?mint:(i+j)%3?'#1b535c':'#bf822d';
        c.fillRect(u+6,j*h/4+3,15,h/4-6);
        c.fillStyle=j===active?mint:'#8594a7';c.fillRect(u+26,j*h/4+5,21,h/4-10);
      }
    }
  });
  const bank=b.moving('I/O feedback',b.glow(x,1.609,.349,.62,0x44ffd3));
  b.animate(t=>{bank.position.y=-.104*rung(t);});
  display(b,-1.071,1.91,2.342,1.535,ladder);
  tube([[.253,.33,-.332],[.134,.19,-.24],[-.625,.18,-.209],[-1.087,.29,-.207]],.065,b.loom);
  transferSlide(b);
}

function transferSlide(b){
  const {box,cyl,bolt,black,satin,trim,stainless,orange,rigid}=b;
  const center=-1.07,start=-1.668,stroke=1.196;
  box(2.364,.122,.943,trim,center,.061,.47);
  box(2.37,.095,.411,satin,center,1.006,.445);
  box(2.273,.063,.051,black,center,1.007,.656);
  box(2.21,.025,.038,stainless,center,1.009,.684);
  box(2.356,.052,.052,b.light,center,.958,.34);
  for(let i=0;i<13;i++){
    const x=center+.154*(i-6);
    cyl(.066,.646,stainless,x,.177,.542).rotation.x=Math.PI/2;
    bolt(x,.153,.921,.029);
  }
  box(2.32,.12,.064,trim,center,.155,.881);
  for(const d of [-1,1]){
    const x=center+d*1.103;
    box(.14,.828,.261,satin,x,.534,.403);
    box(.045,.781,.032,black,x,.534,.538);
    box(.199,.183,.478,b.cobalt,x,.985,.445);
    bolt(x,.987,.694,.037);
    box(.101,.047,.044,b.cyan,x,.139,.927);
    box(.146,.14,.232,black,x,.285,.672);
    cyl(.046,.046,b.amber,x,.303,.803).rotation.x=Math.PI/2;
  }
  const carriage=rigid('Pick carriage',
    box(.488,.166,.43,orange,start,1.004,.522),
    box(.454,.099,.302,trim,start,.885,.545),
    box(.237,.081,.039,black,start,1.009,.755),
    box(.156,.03,.016,b.white,start,1.01,.78));
  const head=rigid('Pick lift',
    cyl(.052,.29,stainless,start,.778,.543),
    box(.577,.124,.298,trim,start,.579,.543),
    box(.329,.089,.035,b.cobalt,start,.579,.704));
  const fingers=[-1,1].map(s=>rigid('Pick jaw',
    box(.074,.183,.245,b.enamel,start+s*.249,.454,.538),
    box(.053,.104,.217,black,start+s*.21,.421,.538)));
  const part=rigid('Transfer blank',
    b.rounded(.359,.224,.356,orange,start,.356,.542),
    box(.37,.052,.361,b.steel,start,.296,.542),
    box(.158,.058,.141,satin,start,.456,.542));
  const ease=v=>{const a=Math.min(1,Math.max(0,v));return a*a*(3-2*a);};
  // Sample the same grip, lift and release windows as the opposite robot.
  // Once released, the rollers return the workpiece to the input sensor.
  b.animate(t=>{
    const u=t%7.4;
    const close=ease((u-1.75)/.32)-ease((u-5.38)/.32);
    const up=1-ease((u-.65)/1.1)+ease((u-5.7)/1.1);
    const lift=ease((u-2.12)/.82)-ease((u-4.51)/.82);
    const across=stroke*(ease((u-2.94)/1.57)-ease((u-5.92)/1.425));
    carriage.position.x=across;
    part.position.set(across,.215*lift,0);
    head.position.set(across,.215*(lift+up),0);
    fingers.forEach((jaw,i)=>jaw.position.set(across+(2*i-1)*.072*(1-close),head.position.y,0));
  });
}

// PLC scan sample. The seal-in contact parallels the start pulse and the
// normally closed release interlock breaks it. Timer output permits lift.
export function ladder(c,w,h,t){
  c.save();c.scale(w/480,h/360);
  const phase=rung(t),seconds=t%7.4;
  c.fillStyle='#08192d';c.fillRect(0,0,480,360);
  c.fillStyle='#173e59';c.fillRect(0,0,480,39);
  const line=(a,b,d,e,color)=>{
    c.strokeStyle=color;c.lineWidth=4;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();
  };
  const tag=(name,x,y,color,size=17)=>{
    c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(name,x,y);
  };
  const off='#87afc8',lit='#5ef1b8';
  tag('LD   /   PICK',113,28,'#dff3ff',24);
  tag('RUN',417,28,lit,24);
  line(44,50,44,349,lit);line(459,50,459,349,off);
  function rungLine(row,y,on){
    const color=on?lit:off;
    if(row===phase){c.fillStyle='#0d493e';c.fillRect(45,y-34,412,55);}
    tag('0'+(row+1),22,y+5,color,18);
    line(44,y,459,y,color);
    return color;
  }
  function contact(x,y,name,color,nc=false){
    c.fillStyle='#08192d';c.fillRect(x-14,y-12,28,24);
    for(const u of [-14,14])line(x+u,y-14,x+u,y+14,color);
    if(nc)line(x-16,y+14,x+16,y-14,color);
    tag(name,x,y-18,color);
  }
  function coil(y,name,color){
    c.strokeStyle=color;c.lineWidth=4;
    c.fillStyle='#08192d';c.fillRect(389,y-14,27,28);
    for(const s of [0,1]){
      c.beginPath();c.arc(402,y,15,s*Math.PI-1.15,s*Math.PI+1.15);c.stroke();
    }
    if(color===lit){c.fillStyle=lit;c.fillRect(396,y-6,12,12);}
    tag(name,402,y-19,color);
  }
  let color=rungLine(0,85,phase<3);
  contact(124,85,'START',seconds<.5?lit:off);
  line(70,85,70,135,color);line(70,135,176,135,color);line(176,135,176,85,color);
  contact(124,135,'RUN',color);
  contact(249,85,'RETURN',color,true);coil(85,'RUN',color);
  color=rungLine(1,191,phase===1||phase===2);
  contact(118,191,'RUN',phase<3?lit:off);contact(215,191,'PART',color);
  c.fillStyle='#173e59';c.fillRect(304,158,126,57);c.strokeStyle=color;c.lineWidth=3;c.strokeRect(304,158,126,57);
  tag('TON   T1',367,181,color,20);tag('370 ms',367,205,ice,17);
  color=rungLine(2,263,phase===2);
  contact(118,263,'T1.Q',color);contact(215,263,'GRIP',color);coil(263,'LIFT',color);
  color=rungLine(3,327,phase===3);
  contact(118,327,'HOME',color);contact(215,327,'RUN',color,true);coil(327,'RESET',color);
  c.restore();
}

// Anonymous sample floor plan. The highlighted path runs in the aisles
// between machines. A validated tool call records the sampled location in LabVIEW.
const floorRoute=[[47,190],[47,362],[319,362],[319,190],[590,190],[590,31],[319,31],[319,190],[47,190]];
export function shiftSample(t){
  const step=(t*.6+1.51)%8,i=Math.floor(step),u=step-i;
  const [x,y]=floorRoute[i],[x1,y1]=floorRoute[i+1];
  return {x:x+(x1-x)*u,y:y+(y1-y)*u,zone:['A','C','C','B','B','B','A','A'][i],
    segment:i,task:i<3?'Inspect':i<6?'Walkdown':'Return'};
}
export function floorPlan(c,w,h,t){
  const full=w/h>1.4;
  c.save();c.scale(w/(full?1024:672),h/580);
  const marker=shiftSample(t),x0=18,y0=77;
  const text=(label,x,y,color='#dcebf4',size=26)=>{
    c.fillStyle=color;c.font='bold '+size+'px Arial';c.fillText(label,x,y);
  };
  c.fillStyle='#061523';c.fillRect(0,0,1024,580);
  c.fillStyle='#15374e';c.fillRect(0,0,1024,63);
  text('LabVIEW',20,44,ice,38);text('SITE MAP',232,43,'#daebfa',32);
  text('● LIVE',514,43,mint,28);
  c.save();c.translate(x0,y0);
  c.fillStyle='#132f43';c.fillRect(0,0,636,394);
  c.strokeStyle='#28516a';c.lineWidth=2;
  for(let x=0;x<636;x+=23)c.strokeRect(x,0,1,394);
  for(let y=0;y<394;y+=23)c.strokeRect(0,y,636,1);
  for(const [i,label] of ['A','B','C','D'].entries()){
    const x=i%2?363:87,y=i<2?61:225;
    c.fillStyle='#244965';c.fillRect(x,y,187,107);
    c.fillStyle='#8daec1';c.fillRect(x,y,5,107);
    text(label,x+16,y+65,'#e7f5ff',39);
    for(let n=0;n<3;n++){
      const px=x+59+39*n;
      c.fillStyle='#0a2033';c.fillRect(px,y+14,34,79);
      c.fillStyle='#547d96';c.fillRect(px+6,y+26,22,38);
      c.fillStyle=(i===1&&n===2)?gold:mint;c.fillRect(px+7,y+73,20,9);
    }
  }
  c.lineJoin='round';c.lineCap='round';
  c.strokeStyle='#62bfea';c.lineWidth=6;c.setLineDash([11,12]);c.beginPath();
  for(const p of floorRoute)c.lineTo(...p);
  c.stroke();c.setLineDash([]);
  c.strokeStyle=gold;c.lineWidth=10;c.beginPath();
  for(let i=0;i<=marker.segment;i++)c.lineTo(...floorRoute[i]);
  c.lineTo(marker.x,marker.y);c.stroke();
  c.fillStyle='#ffb84966';c.beginPath();c.arc(marker.x,marker.y,24+4*Math.sin(t*5),0,2*Math.PI);c.fill();
  c.fillStyle='#ffffff';c.beginPath();c.arc(marker.x,marker.y,15,0,2*Math.PI);c.fill();
  c.fillStyle='#d07d1b';c.beginPath();c.arc(marker.x,marker.y,9,0,2*Math.PI);c.fill();
  c.restore();
  c.fillStyle='#133752';c.fillRect(18,490,636,72);
  text('Operator',37,538,'#edfaff',34);text('Zone '+marker.zone,274,538,gold,34);
  text(marker.task,461,538,mint,34);
  if(full){
    c.fillStyle='#112d43';c.fillRect(674,78,332,484);
    text('Local LLM',697,128,'#f6faff',36);
    text('“Trace the route',697,191,ice,30);text('from Zone A.”',697,229,ice,30);
    text('↓',700,272,gold,38);
    text('Validated call',697,311,'#e5f0fc',32);
    text('A → C → B → A',697,356,gold,28);
    text('LabVIEW MCP',697,432,'#c8e6f9',29);
    c.fillStyle='#0c4a47';c.fillRect(694,466,292,70);
    text('✓  Applied',718,513,mint,35);
  }
  c.restore();
}

function inferenceRack(b){
  const {box,black,trim,steel,satin,bolt,tube}=b;
  display(b,-.63,1.655,3.15,1.919,floorPlan);
  // Combine the server and the instrument bridge in a single half-width
  // cabinet so the map and the validated LLM response share one wide panel.
  const x=1.701;
  box(1.202,2.667,1.308,trim,x,1.334,-.191);
  box(1.132,2.503,.042,black,x,1.337,.464);
  for(const s of [-1,1]){
    box(.072,2.616,.159,satin,x+s*.59,1.332,.507);
    box(.068,2.426,.061,steel,x+s*.539,1.33,.609);
    for(let j=0;j<7;j++)bolt(x+.536*s,.32+j*.331,.645,.021);
  }
  box(1.24,.118,1.459,satin,x,2.684,-.135);
  box(1.24,.111,1.459,black,x,.056,-.135);
  for(let j=0;j<8;j++){
    const v=x-.406+j*.112;
    box(.086,.078,.025,trim,v,2.481,.61);
    box(.086,.075,.029,black,v,2.32,.615);
    if(j%2===0){
      const cable=j<4?b.blue:b.orange;
      box(.073,.088,.102,cable,v,2.32,.679);
      tube([[v,2.32,.703],[v,2.35,.861],[v+.049,2.53,.835],[v+.112,2.482,.61]],.022,cable);
    }
  }
  box(.985,.344,.131,b.enamel,x,2.4,.537);
  for(let i=0;i<6;i++){
    const y=.317+i*.34;
    box(.986,.3,.147,i<3?b.graphite:b.enamel,x,y,.539);
    box(.071,.191,.04,black,x+.411,y,.632);
    box(.039,.082,.022,i<3?b.green:b.cyan,x+.411,y+.021,.666);
    box(.843,.239,.031,black,x-.068,y,.623);
    for(let j=0;j<3;j++){
      const v=x-.403+.152*j;
      box(.122,.194,.041,satin,v,y,.665);
      box(.071,.128,.037,trim,v,y,.694);
      box(.049,.025,.014,(i+j)%4?satin:b.green,v,y+.067,.722);
    }
    for(let j=0;j<5;j++)box(.36,.022,.028,satin,x+.141,y-.081+.041*j,.651);
  }
  const lamp=b.glow(x+.411,.338,.692,.43,0x67e4ff);
  const highlight=b.moving('Inference activity',lamp);
  // The tabletop model follows exactly the same route as the screen,
  // including the position of the operator in the aisles between the cells.
  const tx=u=>-.63+(u-318)*.00454,tz=v=>.484+(v-197)*.00247;
  for(const x of [-1.906,.672])box(.171,.063,.856,black,x,.033,.469);
  box(3.007,.129,1.059,b.trim,-.63,.105,.469);
  box(2.953,.045,1.03,b.cobalt,-.63,.185,.469);
  for(const y of [31,190,362])box(2.47,.012,.035,b.cyan,-.63,.213,tz(y));
  for(const u of [47,319,590])box(.028,.012,.822,b.cyan,tx(u),.213,.483);
  for(const u of [180,456])for(const v of [114,278]){
    box(.877,.041,.297,satin,tx(u),.228,tz(v));
    for(const d of [-1,0,1]){
      const px=tx(u)+d*.258;
      box(.217,d?.122:.181,.21,b.enamel,px,d?.311:.34,tz(v));
      box(.142,.041,.021,d?b.cobalt:b.green,px,.312,tz(v)+.115);
    }
  }
  const cursor=b.moving('Operator position',b.cyl(.059,.141,b.amber,0,.297,0),
    b.sphere(.079,b.amber,0,.431,0),b.glow(0,.4,0,.45,0xffb645));
  b.animate(t=>{
    const pulse=t*.38%1,marker=shiftSample(t);
    highlight.position.y=.34*Math.floor(pulse*6);
    lamp.material.opacity=.27+.65*Math.sin(6*Math.PI*pulse)**2;
    cursor.position.set(tx(marker.x),0,tz(marker.y));
  });
}

// Bend a woven strip over the roller. Only the texture offset changes at
// runtime, so the fabric can share the cabinet's static geometry batches.
function fabric(b,x,dyed){
  const r=.26,y=2.241,z=.34,bottom=.561;
  const length=2*(y-bottom)+Math.PI*r, width=.773;
  const web=b.screen(width,length,x,0,0,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,w,0);
    for(const [u,v] of [[0,.65],[.04,.93],[.17,.81],[.46,1],[.77,.83],[.91,1],[1,.6]]){
      g.addColorStop(u,'rgb('+ (dyed?[28,125,244]:[255,246,223]).map(a=>Math.round(a*v)).join(',') +')');
    }
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#041e3120';
    for(let i=1;i<w;i+=3)c.fillRect(i,0,1,h);
    for(let j=2;j<h;j+=5)c.fillRect(0,j,w,1);
    for(let j=0;j<4;j++){
      const v=(j+.53)*h/4;
      c.fillStyle=dyed?'#9fddff':'#887653';c.fillRect(0,v,w,6);
      c.fillRect(0,v+10,w,2);
    }
    for(const u of [6,w-9])c.fillRect(u,0,3,h);
  },160);
  const g=new THREE.PlaneGeometry(width,length,1,18),{position,uv}=g.attributes;
  for(let j=0;j<=18;j++){
    const angle=Math.PI*Math.max(0,Math.min(16,j-1))/16;
    const v=j===0?0:j===18?1:(y-bottom+r*angle)/length;
    for(let k=0;k<2;k++){
      const i=j*2+k;
      position.setXYZ(i,(k-.5)*width,j===0||j===18?bottom:y+r*Math.sin(angle),z-r*Math.cos(angle));
      uv.setXY(i,k,1-v);
    }
  }
  web.geometry=g;web.scale.setScalar(1);
  const map=web.material.map;
  map.wrapT=THREE.RepeatWrapping;
  b.animate(t=>{map.offset.y=(dyed?-1:1)*t*.093%1;});
}

function dyeBath(b){
  const {box,cyl,steel,trim,satin,black,stainless,bolt}=b;
  const mid=-1.121;
  for(const x of [-2.216,mid,-.026]){
    box(.103,2.488,.19,satin,x,1.244,-.297);
    box(.046,2.389,.068,trim,x,1.239,-.188);
    box(.129,.321,.798,trim,x,2.238,.071);
    box(.144,.164,.222,steel,x,2.242,.463);
    bolt(x,2.242,.584,.049);
  }
  box(2.318,.133,1.101,trim,mid,.071,.323);
  box(2.298,.521,1.063,satin,mid,.358,.315);
  box(2.214,.076,.843,b.cobalt,mid,.63,.329);
  b.screen(2.105,.84,mid,.669,.329,(c,w,h)=>{
    c.fillStyle='#075bcd';c.fillRect(0,0,w,h);
    c.strokeStyle='#4ecaff';c.lineWidth=2;
    for(const u of [.242,.76])for(let i=0;i<4;i++){
      c.beginPath();c.ellipse(u*w,h*.55,76+14*i,29+11*i,0,0,2*Math.PI);c.stroke();
    }
  }).rotation.x=-Math.PI/2;
  for(const s of [-1,1]){
    box(2.333,.102,.098,stainless,mid,.641,.329+s*.495);
    box(.139,.112,1.079,steel,mid+s*1.103,.641,.329);
    const x=mid+.548*s;
    for(const d of [-1,1]){
      cyl(.282,.071,trim,x+.417*d,2.241,.34).rotation.z=Math.PI/2;
      cyl(.197,.128,stainless,x+.482*d,2.241,.34).rotation.z=Math.PI/2;
      box(.065,.168,.057,b.orange,x+.473*d,2.418,.292);
    }
    fabric(b,x,s===1);
  }
  box(2.224,.098,.372,trim,mid,2.627,-.163);
  box(2.085,.04,.176,b.light,mid,2.565,-.129);
  // An inspection window exposes the bath without hiding the roller drive.
  box(1.827,.361,.043,trim,mid,.358,.856);
  box(1.705,.254,.037,b.cobalt,mid,.36,.882);
  box(1.684,.032,.025,b.cyan,mid,.454,.91);
  for(const s of [-1,1])for(const d of [-1,1])bolt(mid+.943*s,.362+d*.145,.883,.027);
}

function controller(b){
  const {box,cyl,trim,black,steel,bolt,satin}=b;
  dyeBath(b);
  const x=1.245;
  box(2.063,2.614,.248,satin,x,1.317,-.131);
  box(1.98,2.516,.129,trim,x,1.317,.049);
  // PCB copper, raised packages and top-entry pluggable terminals.
  box(1.904,1.412,.076,b.leaf,x,1.817,.132);
  b.liveScreen(1.872,1.386,x,1.816,.173,(c,w,h,t)=>{
    c.fillStyle='#04604c';c.fillRect(0,0,w,h);
    const progress=t*.47%1;
    for(let i=-5;i<=5;i++)for(const s of [-1,1]){
      const pin=w/2+i*10,port=w/2+i*26,y=h/2+42*s;
      c.strokeStyle='#8dcc8a';c.lineWidth=3;c.beginPath();
      c.moveTo(pin,y);c.lineTo(port,y+s*34);c.lineTo(port,y+s*55);c.stroke();
      const v=s===1?1-progress:progress;
      c.fillStyle=s===1?gold:mint;
      c.fillRect(pin+(port-pin)*Math.min(1,v*55/34)-4,y+55*s*v-7,8,12);
    }
  });
  b.rounded(.671,.62,.147,black,x,1.824,.261);
  box(.456,.438,.041,trim,x,1.824,.347);
  for(let i=-3;i<=3;i++)box(.035,.412,.073,satin,x+.056*i,1.824,.394);
  for(let i=-5;i<=5;i++){
    const u=x+.161*i;
    box(.153,.213,.154,i<0?b.cobalt:b.blue,u,2.369,.265);
    bolt(u,2.39,.347,.035);
    box(.099,.042,.024,trim,u,2.315,.347);
    box(.138,.172,.115,b.enamel,u,1.245,.231);
    box(.094,.067,.042,black,u,1.245,.301);
    for(const s of [-1,1]){
      box(.138,.027,.04,steel,x+s*.389,1.824+i*.055,.217);
      box(.026,.126,.04,steel,x+i*.054,1.824+s*.359,.217);
    }
  }
  for(const sign of [-1,1]){
    const u=x+sign*.693;
    for(let k=0;k<2;k++){
      const y=1.544+k*.233;
      box(.248,.155,.106,black,u,y,.228);
      for(const s of [-1,1])for(let i=-1;i<=1;i++)box(.065,.028,.047,steel,u+s*.151,y+.05*i,.204);
    }
    for(const s of [-1,1]){
      cyl(.081,.188,trim,u+s*.107,2.065,.274).rotation.x=Math.PI/2;
      cyl(.071,.01,steel,u+s*.107,2.065,.377).rotation.x=Math.PI/2;
    }
  }
  // A numeric readout and sealed physical keys run the dyeing firmware.
  b.rounded(1.924,1.038,.39,b.enamel,x,.556,.236,.05);
  box(1.373,.568,.058,black,x-.197,.715,.461);
  b.liveScreen(1.289,.51,x-.197,.715,.496,dyeScreen);
  for(let i=0;i<5;i++){
    const u=x-.76+i*.256;
    box(.234,.226,.079,trim,u,.255,.479);
    box(.163,.161,.08,i<3?satin:i===3?b.green:b.red,u,.255,.546);
    if(i<3)box(.097,.025,.016,b.white,u,.255,.593);
  }
  for(const [r,d,m] of [[.178,.115,satin],[.157,.191,black],[.119,.263,b.graphite]])
    cyl(r,d,m,x+.7,.639,.47).rotation.x=Math.PI/2;
  box(.042,.089,.027,b.white,x+.73,.689,.614).rotation.z=-.476;
  for(let i=0;i<3;i++){
    const u=x+(i-5)*.161;
    b.tube([[u,1.245,.316],[u,1.182,.529+i*.059],[.227,.966,.599+i*.062],
      [.117,.538,.615+i*.069],[.046,.391,.721+i*.053]],.023,[b.orange,trim,b.blue][i]);
  }
  const io=b.moving('Output bank',b.glow(x,2.371,.394,.641,0x55efcc));
  b.animate(t=>{io.position.x=(thermalCycle(t).pv-68)*.037;});
}

function dataViewer(b){
  const {box,satin,bolt,trim,black,cyl,tube}=b;
  display(b,-.731,1.699,2.967,1.87,remoteTrend);
  // A desktop client faces the physical PID controller and the PLC below.
  // The two measurements and the setpoint follow the same acquisition clock.
  box(2.757,.111,1.013,trim,-.74,.247,.478);
  for(const x of [-1.929,.417]){
    box(.114,.223,.747,satin,x,.119,.396);
    bolt(x,.209,.776,.03);
  }
  box(2.016,.092,.735,black,-.988,.351,.501);
  for(let j=0;j<5;j++)for(let i=0;i<14;i++){
    if(j===4&&i>=3&&i<=9)continue;
    box(.113,.053,.102,i===13?b.blue:j===0?b.steel:satin,-1.879+.137*i,.423,.241+j*.129);
  }
  box(.931,.053,.102,satin,-1.059,.423,.757);
  b.rounded(.329,.119,.521,b.graphite,.347,.364,.506);
  box(.049,.025,.139,b.cyan,.347,.424,.375);
  tube([[.347,.367,.279],[.367,.35,.073],[.19,.293,-.172],[-.719,.292,-.266]],.018,b.loom);
  const x=1.613;
  box(1.404,2.622,.881,b.enamel,x,1.315,-.185);
  box(1.311,2.509,.056,satin,x,1.318,.273);
  b.rounded(1.198,1.222,.283,black,x,1.868,.439);
  box(1.082,.826,.052,trim,x,1.997,.591);
  b.liveScreen(1.011,.762,x,1.998,.623,(c,w,h,t)=>{
    const {pv,sv,command}=thermalCycle(t);
    c.fillStyle='#090f16';c.fillRect(0,0,w,h);
    c.fillStyle='#defaff';c.font='bold 33px Arial';c.fillText('E5CC',14,38);
    c.fillStyle=command==='ON'?mint:'#8696a8';c.fillText('OUT',235,38);
    for(let k=0;k<2;k++){
      const y=129+96*k;
      c.fillStyle=k?'#ff8839':'#fffbec';
      c.font='bold 32px Arial';c.fillText(k?'SV':'PV',15,y-18);
      c.font='bold 88px monospace';c.fillText((k?sv:pv).toFixed(1),82,y);
    }
  });
  for(let i=0;i<4;i++){
    const v=x+(i-1.5)*.257;
    box(.205,.148,.062,trim,v,1.416,.602);
    box(.176,.109,.051,i?b.steel:b.blue,v,1.416,.655);
    box(.082,.024,.01,b.white,v,1.416,.684).rotation.z=i>=2?(i===2?-.72:.72):0;
  }
  // PLC and physical patch leads. The sample indicator follows a write,
  // acknowledgement and cyclic polling across the input channels.
  box(1.225,.725,.157,black,x,.748,.38);
  for(let i=0;i<5;i++){
    const v=x+(i-2)*.231;
    box(.217,.653,.19,i?trim:b.cobalt,v,.745,.528);
    box(.184,.091,.035,satin,v,.979,.639);
    box(.104,.042,.026,i===0?b.cyan:b.green,v,.876,.638);
    box(.14,.137,.045,black,v,.606,.649);
    const wire=[b.orange,b.loom,b.blue,b.orange,b.loom][i];
    box(.107,.101,.061,wire,v,.607,.696);
    tube([[v,.606,.711],[v,.409,.845],[v+.068,.176,.708],[v,.148,.375]],.028,wire);
    bolt(v,.981,.663,.023);
  }
  tube([[.943,.162,.247],[.784,.166,.06],[.65,.297,-.211],[-.665,.32,-.217]],.048,b.cobalt);
  const sample=b.moving('Sample input',b.glow(x-.462,.876,.671,.503,0x60ffdf));
  b.animate(t=>{sample.position.x=.231*Math.floor(5*((t*.56)%1));});
}

function remoteTrend(c,w,h,t){
  const {sv,pv,phase,command}=thermalCycle(t);
  c.save();c.scale(w/480,h/300);
  const tag=(str,x,y,color,sz=22)=>{
    c.fillStyle=color;c.font='bold '+sz+'px Arial';c.fillText(str,x,y);
  };
  c.fillStyle='#06192d';c.fillRect(0,0,480,300);
  c.fillStyle='#19405d';c.fillRect(0,0,480,46);
  tag('REMOTE',13,32,'#ffffff',26);tag('PLC  /  Modbus TCP',243,31,mint,22);
  tag('PV  '+pv.toFixed(1)+' °C',15,83,ice,29);tag('SET  '+sv+' °C',245,83,gold,29);
  c.fillStyle='#1c425e';
  for(let x=16;x<=464;x+=37)c.fillRect(x,100,2,133);
  for(let y=102;y<236;y+=33)c.fillRect(16,y,444,2);
  c.lineWidth=6;c.lineJoin='round';c.lineCap='round';
  for(const id of ['sv','pv']){
    c.beginPath();c.strokeStyle=id==='pv'?ice:gold;
    for(let x=16;x<=460;x+=2){
      const value=thermalCycle(t+(x-460)/16)[id];
      c.lineTo(x,223-(value-48)*2.8);
    }
    c.stroke();c.fillStyle=c.strokeStyle;
    c.beginPath();c.arc(460,223-(thermalCycle(t)[id]-48)*2.8,7,0,2*Math.PI);c.fill();
  }
  c.fillStyle=command==='ON'?'#146953':'#38485b';c.fillRect(14,249,159,40);
  tag('HEAT  '+command,27,278,'#edffff',24);
  tag(phase,200,278,mint,23);tag('10 s log',369,278,'#bdddf8',22);
  c.restore();
}

// Compressed, illustrative heat / hold / cool cycle. The historical graph,
// controller face and remote feedback all read this same sample function.
export function thermalCycle(t){
  const cycle=((t+4)%20+20)%20;
  const on=cycle<10, age=cycle%10;
  const u=Math.min(1,age/8),progress=u*(2-u);
  const pv=on?48+40*progress:88-40*progress;
  return {pv,sv:on?88:48,command:on?'ON':'OFF',phase:age<.48?'Write':age<1.05?'ACK':'Read'};
}

export function dyeScreen(c,w,h,t){
  const {pv,sv,command}=thermalCycle(t);
  c.save();c.scale(w/360,h/144);
  c.fillStyle='#09131b';c.fillRect(0,0,360,144);
  c.fillStyle='#dce9e7';c.font='bold 23px monospace';
  c.fillText('DYE  /  '+(command==='ON'?'HEAT':'COOL'),14,28);
  c.fillStyle=mint;c.fillText('RUN',295,28);
  c.font='bold 60px monospace';c.fillStyle='#ff9356';c.fillText(pv.toFixed(1)+'°',10,97);
  c.font='bold 39px monospace';c.fillStyle=mint;c.fillText('SV '+sv,219,92);
  for(let i=0;i<18;i++){
    c.fillStyle=i<pv*.18?ice:'#1a3b53';c.fillRect(15+i*18.3,114,14,16);
  }
  c.restore();
}
