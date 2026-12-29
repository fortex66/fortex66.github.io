// Control-room benches share the production clock. Their displays sample it
// at instrument speed, while the physical indicators move between samples.
export function buildControls(id,b){
  if(id==='plc-ai')plcCabinet(b);
  if(id==='local-llm')inferenceRack(b);
  if(id==='embedded')controller(b);
  if(id==='viewer')dataViewer(b);
}

// Industrial panel PCs share the same mounting depth. The operator panels
// attach to a hollow column. The paired historian screens hang from a rail.
function display(b,x,y,w,h,paint,rail=false){
  const {box,rounded,black,trim,cyan,satin,bolt}=b;
  const bottom=y-h/2-.10;
  rounded(w+.19,h+.21,.236,rail?trim:satin,x,y,.08,.062);
  box(w+.146,h+.159,.076,black,x,y,.218);
  box(w+.05,h+.05,.041,trim,x,y,.26);
  b.liveScreen(w,h,x,y,.284,paint);
  box(.095,.018,.012,cyan,x+w*.4,bottom+.054,.261);
  for(const s of [-1,1]){
    for(const t of [-1,1])bolt(x+s*(w/2+.036),y+t*(h/2+.041),.259,.018);
    if(!rail){
      box(.075,h*.69,.09,trim,x+s*(w*.5+.079),y,.277);
      for(const d of [-1,1])box(.086,.085,.178,b.aluminum,x+s*(w*.5+.079),y+d*h*.33,.316);
      box(.054,h*.67,.062,b.black,x+s*(w*.5+.079),y,.414);
    }
  }
  if(rail)return;
  box(.34,y,.285,satin,x,y/2,-.228);
  box(.21,bottom,.035,trim,x,bottom/2,-.079);
  box(.71,.527,.155,trim,x,y,-.085);
  box(.604,.12,.52,trim,x,.06,-.222);
  b.tube([[x+.26,bottom+.18,.014],[x+.27,bottom-.12,-.006],[x+.232,.236,-.193],[x+.135,.14,-.185]],.044,b.loom);
}

// IP-rated control pendant with mounting shoes, retaining collars, a keyed
// mode switch and a protruding mushroom stop on a yellow safety bezel.
function controls(b,x,y,z){
  const {box,cyl,trim,steel,bolt}=b;
  b.rounded(1.595,.468,.31,trim,x,y,z);
  box(1.55,.418,.068,b.enamel,x,y,z+.161);
  for(const s of [-1,1]){
    box(.173,y,.182,steel,x+s*.604,y/2,z);
    box(.27,.056,.32,trim,x+s*.604,.032,z);
    for(const d of [-1,1])bolt(x+s*.723,y+.148*d,z+.2,.022);
  }
  for(const [j,m] of [b.green,b.black,b.amber,b.red].entries()){
    const u=x-.537+j*.35;
    const face=(r,d,a,f)=>cyl(r,d,a,u,y,z+f).rotation.x=Math.PI/2;
    face(j===3?.165:.119,.035,j===3?b.yellow:trim,.211);
    face(j===3?.136:.094,.039,j===3?trim:steel,.242);
    face(j===3?.114:.075,j===3?.08:.037,m,j===3?.296:.266);
    if(j===1)box(.046,.159,.056,b.white,u,y,z+.305).rotation.z=-.43;
  }
}

// A two-colour signal tower with a shielded connector and an unlit stop lens.
function beacon(b,x,y,z){
  b.cyl(.107,.055,b.trim,x,y+.027,z);
  b.cyl(.048,.119,b.stainless,x,y+.107,z);
  for(const [i,m] of [b.green,b.orange].entries()){
    b.cyl(.079,.119,m,x,y+.232+i*.139,z);
    b.cyl(.083,.022,b.trim,x,y+.162+i*.139,z);
  }
  b.cyl(.084,.044,b.trim,x,y+.45,z);
}

const mint='#57ffb3',ice='#5ee8ff',gold='#ffbf4c';
// The scan follows the pick arm across the aisle through approach, grip,
// lift and release. The third rung stays on until the part returns.
function rung(time){
  const t=time%7.4;
  return t<1.75?0:t<2.12?1:t<5.38?2:3;
}

function plcCabinet(b){
  const {box,trim,black,steel,cobalt,enamel,satin,bolt,tube}=b;
  const cx=-1.023;
  // Recessed galvanized backplate inside a folded, gasketed cabinet.
  box(2.49,2.72,.142,enamel,cx,1.36,-.722);
  box(2.347,2.613,.069,satin,cx,1.36,-.627);
  for(const s of [-1,1]){
    const x=cx+1.195*s;
    box(.103,2.72,1.149,enamel,x,1.36,-.169);
    box(.039,2.597,.056,trim,x-s*.034,1.36,.406);
    box(2.392,.096,1.15,enamel,cx,1.36+1.312*s,-.169);
    box(2.305,.036,.076,trim,cx,1.36+1.252*s,.392);
    for(const y of [.39,1.346,2.319]){
      box(.071,.166,.05,steel,x+s*.039,y,.426);
      bolt(x+s*.039,y,.46);
    }
    box(.116,2.404,.534,b.graphite,cx+1.067*s,1.36,-.306);
    for(let k=0;k<21;k++)box(.098,.047,.028,satin,cx+1.067*s,.247+.112*k,-.032);
  }
  box(2.17,.053,.225,trim,cx,2.586,.25);
  box(2.02,.022,.157,b.light,cx,2.548,.249);
  // Top DIN rail with an isolator, auxiliary breakers, contactors and
  // a ribbed power supply. Route the conductors into comb-sided ducts.
  for(const y of [.469,1.415,2.235]){
    box(2.16,.241,.33,trim,cx,y,-.432);
    for(const d of [-1,1])box(2.141,.04,.055,steel,cx,y+.109*d,-.252);
  }
  function duct(y){
    box(2.021,.129,.616,satin,cx,y,-.264);
    box(2.021,.088,.055,trim,cx,y,.051);
    for(let k=0;k<25;k++)box(.044,.085,.034,steel,cx-.965+.08*k,y,.084);
  }
  duct(.83);duct(1.925);
  box(.381,.395,.506,trim,-1.833,2.247,.008);
  box(.309,.297,.038,b.yellow,-1.833,2.247,.265);
  b.cyl(.108,.065,b.rubber,-1.833,2.247,.302).rotation.x=Math.PI/2;
  box(.076,.208,.056,b.orange,-1.833,2.247,.351).rotation.z=-.53;
  for(let i=0;i<6;i++){
    const x=-1.54+.149*i;
    box(.136,.375,.467,i<3?b.white:b.graphite,x,2.257,-.024);
    box(.096,.122,.098,i<3?trim:cobalt,x,2.231,.237);
    box(.101,.036,.026,i<3?cobalt:b.white,x,2.346,.212);
    tube([[x,2.089,.087],[x,2.045,.11],[x-.021,1.958,-.015]],.018,i<3?b.loom:b.blue);
  }
  box(.625,.435,.521,b.aluminum,-.388,2.257,.003);
  for(let i=0;i<7;i++)box(.043,.252,.061,trim,-.62+.059*i,2.27,.249);
  box(.058,.041,.023,b.green,-.156,2.176,.267);

  // The wide CPU and narrower field I/O cards have individual plug-in
  // terminals. Wire numbers and diagnostics share one animated strip.
  const pitch=.25,first=cx-pitch*3.5;
  box(.483,.746,.613,cobalt,cx-.75,1.42,-.012);
  box(.434,.068,.036,b.white,cx-.75,1.727,.305);
  for(let i=0;i<8;i++){
    const x=first+pitch*i;
    if(i>1){
      box(.233,.735,.564,trim,x,1.421,.014);
      box(.198,.068,.036,i<6?satin:b.cobalt,x,1.727,.305);
    }
    box(.193,.132,.058,b.graphite,x,1.154,.302);
    box(.105,.085,.093,black,x,1.155,.361);
    box(.219,.329,.463,i<2?steel:enamel,x,.464,-.032);
    box(.191,.112,.091,trim,x,.514,.228);
    box(.112,.097,.076,i%3?cobalt:b.orange,x,.407,.212);
    bolt(x,.407,.255,.026);
    const u=x+(i<4?.052:-.052);
    const color=[b.blue,b.orange,b.loom,steel][i%4];
    tube([[x,1.153,.392],[x,1.081,.487],[u,.886,.48],[u,.638,.392],[x,.514,.262]],.023,color);
    box(.071,.099,.064,color,x,1.094,.471);
    box(.084,.083,.06,b.black,x,.516,.282);
    box(.086,.03,.122,satin,x,1.14,.43);
  }
  b.liveScreen(2,.416,cx,1.453,.299,(c,w,h,t)=>{
    const active=rung(t);
    c.fillStyle='#172939';c.fillRect(0,0,w,h);
    c.fillStyle='#1f6289';c.fillRect(3,0,74,h);
    c.fillStyle='#deedf3';c.font='bold 20px Arial';c.fillText('CPU',18,25);
    for(let i=0;i<3;i++){
      c.fillStyle=i===2?gold:mint;c.fillRect(12+20*i,39,13,10);
    }
    for(let i=2;i<8;i++){
      const x=i*w/8;
      c.fillStyle='#596873';c.fillRect(x,0,2,h);
      for(let j=0;j<4;j++){
        c.fillStyle=j===active?mint:(i+j)%3?'#1b535c':'#bf822d';
        c.fillRect(x+6,j*h/4+3,11,h/4-6);
        c.fillStyle=j===active?mint:'#8594a7';c.fillRect(x+21,j*h/4+5,12,h/4-10);
      }
    }
  });
  const bank=b.moving('I/O feedback',b.glow(cx,1.609,.349,.649,0x44ffd3));
  b.animate(t=>{bank.position.y=-.104*rung(t);});
  display(b,1.293,1.589,1.727,1.307,ladder);
  beacon(b,2.033,2.348,.05);
  tube([[.183,.32,-.262],[.473,.208,-.242],[.841,.177,-.209],[1.167,.29,-.207]],.065,b.loom);
  controls(b,1.293,.432,.573);
}

function ladder(c,w,h,t){
  const active=rung(t);
  c.fillStyle='#061a2c';c.fillRect(0,0,w,h);
  c.fillStyle='#174055';c.fillRect(0,0,w,36);
  c.fillStyle='#e5f7ff';c.font='bold 21px Arial';c.fillText('PLC',17,26);
  c.fillStyle=mint;c.fillText('RUN',244,26);
  c.fillStyle='#95d8ff';c.fillRect(16,41,5,h-47);c.fillRect(w-21,41,5,h-47);
  for(let i=0;i<4;i++){
    const y=(i+.5)*(h-46)/4+41;
    const on=i===active;
    if(on){
      c.fillStyle='#11665b';c.fillRect(21,y-22,w-42,44);
    }
    c.fillStyle=c.strokeStyle=on?mint:'#6ea1bc';
    c.fillRect(21,y-2,49,4);c.fillRect(94,y-2,46,4);
    c.fillRect(164,y-2,59,4);c.fillRect(255,y-2,w-276,4);
    for(let x=70;x<=140;x+=70){
      c.fillRect(x-3,y-14,6,28);c.fillRect(x+21,y-14,6,28);
      if(on)c.fillRect(x,y-3,24,6);
    }
    c.beginPath();c.arc(239,y,15,0,Math.PI*2);c.lineWidth=5;c.stroke();
    if(on){
      c.fill();
      c.fillStyle='#f5fffc';c.fillRect(25+258*(t*.91%1),y-8,12,16);
    }
  }
}

// Activity travels through the inference servers, then the validation rack.
// One full traversal matches the request path on the LabVIEW monitor.
function inferenceRack(b){
  const {box,black,trim,steel,satin,bolt,tube}=b;
  // The deep compute rack and shallower instrumentation rack terminate in
  // the same top patch bay. Upright ears support the hot-swap trays.
  for(const [n,x] of [-1.668,-.362].entries()){
    const z=n?.29:.465;
    const depth=z+.878;
    box(1.212,2.664,depth,trim,x,1.344,z-depth/2);
    box(1.129,2.503,.042,black,x,1.337,z);
    for(const s of [-1,1]){
      box(.072,2.616,.159,satin,x+s*.59,1.332,z+.042);
      box(.068,2.426,.061,steel,x+s*.539,1.33,z+.144);
      box(.069,2.61,.112,b.graphite,x+s*.59,1.334,-.845);
      for(let j=0;j<7;j++)bolt(x+.536*s,.32+j*.331,z+.178,.021);
    }
    box(1.24,.118,depth+.118,satin,x,2.684,z-.5*depth+.06);
    box(1.24,.111,depth+.12,black,x,.056,z-.5*depth+.06);
    box(.992,.091,.115,b.graphite,x,2.53,z+.082);
    for(let j=-4;j<=4;j++)box(.076,.058,.036,black,x+.105*j,2.524,z+.157);
    for(let i=0;i<7;i++){
      const y=.32+i*.331;
      const network=i===6;
      box(.986,.294,.112,network?satin:n?b.enamel:b.graphite,x,y,z+.074);
      box(.071,.191,.04,black,x+.411,y,z+.144);
      box(.039,.082,.022,n?b.green:b.cyan,x+.411,y+.021,z+.172);
      if(network){
        for(let j=0;j<8;j++){
          const v=x-.406+j*.105;
          box(.081,.074,.018,black,v,y+.048,z+.133);
          box(.081,.074,.018,black,v,y-.058,z+.133);
          if(j%2===0){
            const m=n?b.orange:b.blue;
            box(.063,.053,.073,m,v,y+.05,z+.173);
            tube([[v,y+.05,z+.191],[v,y+.069,z+.3],[v+.04,y+.214,z+.267],
              [v+.092,y+.222,z+.168]],.019,m);
          }
        }
      }else if(!n){
        // Recessed perforated intake, latch handles and drive caddies.
        box(.843,.239,.031,black,x-.068,y,z+.134);
        for(let j=0;j<3;j++){
          const v=x-.403+.152*j;
          box(.122,.194,.041,satin,v,y,z+.158);
          box(.071,.128,.037,trim,v,y,z+.184);
          box(.049,.021,.014,(i+j)%4?satin:b.green,v,y+.067,z+.21);
        }
        for(let j=0;j<6;j++)box(.36,.013,.031,satin,x+.141,y-.087+.035*j,z+.163);
      }else{
        // Rack instruments have turned sockets instead of drive bays.
        box(.421,.171,.027,black,x-.202,y,z+.136);
        for(let k=0;k<5;k++)box(.044,.022+.019*((i+k)%5),.022,k%4?b.cobalt:b.cyan,
          x-.343+.067*k,y,z+.159);
        for(const d of [.103,.261]){
          b.cyl(.067,.086,steel,x+d,y,z+.162).rotation.x=Math.PI/2;
          b.cyl(.042,.05,black,x+d,y,z+.201).rotation.x=Math.PI/2;
        }
        if(i%2){
          const cable=i===5?b.orange:b.cobalt;
          b.cyl(.044,.122,cable,x+.103,y,z+.265).rotation.x=Math.PI/2;
          b.cyl(.044,.122,cable,x+.261,y-.331,z+.265).rotation.x=Math.PI/2;
          tube([[x+.103,y,z+.316],[x+.103,y-.05,z+.491],
            [x+.189,y-.363,z+.505],[x+.261,y-.331,z+.316]],.025,cable);
        }
      }
    }
    const lamp=b.glow(x+.411,.341,z+.202,.528,n?0x66ffae:0x77dfff);
    const highlight=b.moving('Inference activity',lamp);
    b.animate(t=>{
      const pulse=(t*.18+(n?.5:0))%1;
      highlight.position.y=.331*Math.floor(pulse*7);
      lamp.material.opacity=.27+.65*Math.sin(7*Math.PI*pulse)**2;
    });
  }
  // Retractable keyboard tray on a pair of mounting cheeks.
  const x=1.333;
  for(const s of [-1,1])box(.101,.411,.724,satin,x+s*.635,.213,.29);
  box(1.694,.094,1.03,trim,x,.394,.389);
  box(1.4,.048,.488,black,x,.467,.529);
  for(let j=0;j<4;j++)for(let i=0;i<14;i++)
    box(.079,.034,.084,(j+i)%5?satin:steel,x+(i-6.5)*.096,.505,.36+j*.11);
  display(b,x,1.59,1.756,1.751,(c,w,h,t)=>{
    const p=t*.18%1;
    c.fillStyle='#09162c';c.fillRect(0,0,w,h);
    c.fillStyle='#ebfaff';c.font='bold 97px Arial';c.fillText('LLM',56,96);
    for(let i=0;i<16;i++){
      const a=15+112*Math.sin(i*.42+8*t*.18)**2*(.69+.31*Math.cos(i*1.32-t*5));
      c.fillStyle=i<16*p?mint:i%3?ice:'#ac95ff';
      c.fillRect(12+18.8*i,191-a/2,13,a);
    }
    c.fillStyle='#244667';c.fillRect(15,h-41,w-30,17);
    c.fillStyle=p>.78?mint:ice;c.fillRect(15,h-41,(w-30)*p,17);
  });
}

function controller(b){
  const {box,trim,black,steel,bolt,satin}=b;
  // The board bolts to a pair of upright aluminium profile rails. The
  // angled stays and rear cross members support it above the wiring tray.
  for(const s of [-1,1]){
    const x=-1+1.183*s;
    box(.179,.117,1.323,trim,x,.06,-.314);
    box(.156,2.712,.231,steel,x,1.357,-.047);
    box(.051,2.594,.036,trim,x,1.375,.066);
    box(.156,.062,.225,black,x,2.738,-.047);
    b.strut([[x,.096,-.868],[x,1.771,-.137]],.058,satin);
    for(const d of [-1,1]){
      const y=1.35+1.218*d;
      box(.253,.174,.151,trim,x,y,.095);
      bolt(x,y,.173,.046);
    }
  }
  for(const y of [.132,2.57])box(2.26,.146,.218,satin,-1,y,-.055);
  box(2.193,2.278,.115,trim,-1,1.329,-.062);
  box(2.24,2.32,.133,b.leaf,-1,1.29,.065);
  // The PCB carries printed copper traces under the raised IC and headers.
  b.liveScreen(2.225,2.304,-1,1.29,.135,(c,w,h,t)=>{
    const cycle=t*.47%1;
    c.fillStyle='#075348';c.fillRect(0,0,w,h);
    c.fillStyle='#1f7365';
    for(let j=0;j<9;j++){
      c.fillRect(24,75+j*22,76,4);
      c.fillRect(w-100,75+j*22,76,4);
    }
    for(let i=-5;i<=5;i++){
      const pin=w/2+i*11.7,port=w/2+i*26.5;
      for(let s=-1;s<2;s+=2){
        const y=h*.48+72*s;
        c.strokeStyle='#83c987';c.lineWidth=3;c.beginPath();
        c.moveTo(pin,y);c.lineTo(port,y+s*38);c.lineTo(port,y+s*55);c.stroke();
        const k=cycle*2;
        if(s===1?k<1:k>=1){
          const u=s===1?1-k:k-1;
          c.fillStyle=s===1?gold:mint;
          c.fillRect(pin+(port-pin)*Math.min(1,u*55/38)-4,y+55*s*u-7,8,14);
        }
      }
    }
  });
  b.rounded(.95,.9,.148,black,-1,1.34,.236);
  box(.621,.569,.031,trim,-1,1.34,.321);
  for(let i=-4;i<=4;i++)box(.036,.538,.116,satin,-1+.068*i,1.34,.391);
  b.cyl(.044,.021,steel,-1.35,1.67,.309).rotation.x=Math.PI/2;
  box(2.104,.277,.067,b.cobalt,-1,2.222,.175);
  box(2.104,.237,.068,trim,-1,.409,.175);
  for(let i=0;i<11;i++){
    const d=(i-5)*.082;
    for(const s of [-1,1]){
      box(.178,.038,.065,steel,-1+s*.551,1.34+d,.183);
      box(.038,.168,.065,steel,-1+d,1.34+s*.52,.183);
    }
    const x=-1+2.27*d;
    box(.16,.216,.231,i<5?b.cobalt:b.blue,x,2.224,.26);
    bolt(x,2.252,.383,.041);
    box(.108,.04,.033,trim,x,2.175,.369);
    box(.14,.19,.153,b.enamel,x,.409,.23);
    box(.103,.085,.039,black,x,.409,.317);
  }
  for(const x of [-1.873,-.127]){
    for(let k=0;k<3;k++){
      const y=.894+k*.294;
      box(.278,.226,.124,black,x,y,.201);
      for(let i=0;i<3;i++){
        for(const s of [-1,1])box(.077,.035,.055,steel,x+s*.17,y+.081*(i-1),.163);
      }
    }
    for(const s of [-1,1]){
      b.cyl(.095,.212,trim,x+s*.12,1.819,.234).rotation.x=Math.PI/2;
      b.cyl(.078,.024,b.aluminum,x+s*.12,1.819,.347).rotation.x=Math.PI/2;
      box(.101,.014,.011,trim,x+s*.12,1.819,.362);
      bolt(x+s*.121,.647,.15,.041);
    }
  }
  const x=1.261;
  box(.59,.148,.168,b.graphite,x,.671,.081);
  for(let i=0;i<3;i++){
    const pin=-1+(i+3)*.082*2.27;
    const end=x+(i-1)*.18;
    box(.095,.081,.116,trim,pin,.409,.372);
    box(.118,.107,.076,black,end,.671,.176);
    b.tube([[pin,.41,.42],[pin,.193,.587+i*.089],[.361,.167,.608+i*.09],
      [.726,.585,.437],[end,.606,.286],[end,.671,.208]],.029,[b.orange,trim,b.blue][i]);
  }
  const io=b.moving('Output bank',b.glow(-1,2.224,.416,.674,0x55efcc));
  b.animate(t=>{io.position.x=(level(t)-.5)*1.87;});
  display(b,x,1.672,1.766,1.46,gauge);
  controls(b,x,.413,.615);
}

function level(t){
  return .5+.408*Math.sin(t*1.86)+.086*Math.sin(t*4.22);
}

function gauge(c,w,h,t){
  const start=.8*Math.PI,span=1.4*Math.PI;
  const angle=start+level(t)*span;
  c.fillStyle='#071a2b';c.fillRect(0,0,w,h);
  for(let i=0;i<=20;i++){
    const a=start+span*i/20;
    c.save();c.translate(w/2,139);c.rotate(a);
    c.fillStyle=i%5?'#84a6be':'#d9edff';c.fillRect(113,-2,i%5?7:15,4);
    c.restore();
  }
  c.lineWidth=18;
  for(let n=0;n<2;n++){
    c.beginPath();c.arc(w/2,139,99,start,n?angle:start+span);
    c.strokeStyle=n?ice:'#294765';c.stroke();
  }
  c.lineWidth=11;c.strokeStyle='#fff';c.beginPath();
  c.moveTo(w/2,139);c.lineTo(w/2+83*Math.cos(angle),139+83*Math.sin(angle));c.stroke();
  c.beginPath();c.arc(w/2,139,11,0,Math.PI*2);c.fillStyle='#e9f8ff';c.fill();
  c.fillStyle='#92dfff';c.textAlign='center';c.font='bold 24px monospace';
  c.fillText(Math.round(100*level(t))+'%',w/2,188);
  for(let i=0;i<10;i++){
    c.fillStyle=.1*i<level(t)?i>7?gold:mint:'#294765';
    c.fillRect(22+28*i,h-49,23,25);
  }
}

function dataViewer(b){
  const {box,satin,bolt,trim,black}=b;
  // One suspended dual-screen arm with a central post, VESA plates and
  // short signal looms descending into the acquisition enclosure.
  box(.773,.093,.671,trim,0,.047,-.422);
  b.cyl(.137,2.247,satin,0,1.217,-.414);
  for(const h of [1.34,1.975,2.33])b.cyl(.165,.091,black,0,h,-.414);
  for(const y of [1.482,1.854])box(3.18,.115,.136,satin,0,y,-.298);
  for(const x of [-.978,1.345]){
    box(.581,.663,.243,trim,x,1.677,-.133);
    b.tube([[x,1.49,-.097],[x,.746,-.149],[x*.796,.423,-.278],[x*.654,.226,-.084]],.049,b.loom);
  }
  display(b,-.994,1.731,2.468,1.7,trend,true);
  display(b,1.347,1.731,1.686,1.7,(c,w,h,t)=>{
    c.fillStyle='#07172e';c.fillRect(0,0,w,h);
    c.font='bold 22px monospace';
    for(let i=0;i<3;i++){
      const n=signal(t,i);
      const y=31+i*69;
      c.fillStyle='#284460';c.fillRect(24,y+7,w-48,25);
      c.fillStyle=channels[i];c.fillRect(24,y+7,(w-48)*n,25);
      c.fillText('CH '+(i+1),24,y);
      c.fillStyle='#e2f1ff';c.fillText(Math.round(n*100)+'%',w-66,y);
    }
    c.fillStyle='#294765';c.fillRect(24,216,w-48,2);
    for(let i=0;i<12;i++){
      c.fillStyle=signal(t,i%3)>Math.floor(i/3)*.24?mint:'#294765';
      c.fillRect(23+(i%6)*47,239+Math.floor(i/6)*35,37,24);
    }
  },true);
  b.rounded(3.917,.582,.813,b.enamel,0,.342,.229);
  box(3.763,.487,.06,satin,0,.343,.647);
  for(const s of [-1,1]){
    box(.157,.096,.759,black,s*1.732,.052,.237);
    box(.234,.547,.083,trim,s*1.923,.336,.647);
    for(const d of [-1,1]){
      box(.104,.068,.189,satin,s*1.923,.343+d*.194,.749);
      bolt(s*1.78,.343+d*.162,.681,.032);
    }
    box(.082,.444,.065,black,s*1.923,.343,.853);
  }
  // Network inputs in three banks. The patch leads correspond to the
  // channels recorded on the scope and metered on the second display.
  for(let i=0;i<12;i++){
    const x=i*.292-1.605;
    box(.238,.343,.067,trim,x,.334,.701);
    box(.118,.049,.019,i%4?b.green:b.amber,x,.448,.741);
    box(.163,.134,.048,b.steel,x,.291,.742);
    box(.114,.084,.025,black,x,.291,.767);
    if(i%4===0){
      const m=[b.blue,b.orange,b.leaf][i/4];
      for(const p of [x,x+.584])box(.111,.091,.127,m,p,.291,.828);
      b.tube([[x,.291,.873],[x+.093,.17,1.018],[x+.32,.103,1.016],
        [x+.513,.164,.998],[x+.584,.291,.873]],.026,m);
    }
  }
  const sample=b.moving('Sample input',b.glow(-1.605,.448,.789,.587,0x60ffdf));
  b.animate(t=>{sample.position.x=.292*Math.floor(12*signal(t,0));});
}

// Both displays sample the same three inputs. The right edge of each trace
// is the present reading and matches the bar on the smaller monitor.
const channels=[ice,gold,mint];
function signal(t,i){
  return .5+.32*Math.sin(t*3+i*2)+.145*Math.sin(t*6.81-i);
}
function trend(c,w,h,t){
  c.fillStyle='#06192d';c.fillRect(0,0,w,h);
  c.fillStyle='#1a405d';
  for(let x=0;x<w;x+=32)c.fillRect(x,0,2,h);
  for(let y=0;y<h;y+=28)c.fillRect(0,y,w,2);
  c.lineWidth=5;c.lineJoin='round';c.lineCap='round';
  for(let i=0;i<3;i++){
    const y=10+i*(h-20)/3;
    c.beginPath();c.strokeStyle=channels[i];
    for(let x=4;x<=w-8;x+=4)c.lineTo(x,y+54*(1-signal(t+(x-w+8)/48,i)));
    c.stroke();
    c.fillStyle=channels[i];
    c.beginPath();c.arc(w-8,y+54*(1-signal(t,i)),6,0,Math.PI*2);c.fill();
  }
}
