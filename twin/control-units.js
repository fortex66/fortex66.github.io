// Control-room benches share the production clock. Their displays sample it
// at instrument speed, while the physical indicators move between samples.
export function buildControls(id,b){
  if(id==='plc-ai')plcCabinet(b);
  if(id==='local-llm')inferenceRack(b);
  if(id==='embedded')controller(b);
  if(id==='viewer')dataViewer(b);
}

function display(b,x,y,w,h,paint){
  const {box,rounded,steel,black,trim,cyan}=b;
  rounded(w+.17,h+.18,.25,trim,x,y,.22,.055);
  rounded(w+.074,h+.072,.061,black,x,y,.328,.024);
  b.liveScreen(w,h,x,y,.364,paint);
  box(.145,.032,.022,cyan,x+w*.42,y-h/2-.052,.35);
  box(.235,y-h/2,.25,steel,x,(y-h/2)/2,0);
  box(.129,y-h/2,.042,trim,x,(y-h/2)/2,.134);
  rounded(.85,.084,.59,black,x,.045,0);
}

function controls(b,x,y,z){
  const {box,cyl,trim,steel}=b;
  b.rounded(1.31,.382,.289,b.white,x,y,z);
  for(const side of [-1,1])box(.075,y,.15,steel,x+side*.505,y/2,z);
  for(const [j,m] of [b.green,b.black,b.amber,b.red].entries()){
    const u=x-.447+j*.295;
    cyl(.121,.044,j===3?b.yellow:trim,u,y,z+.152).rotation.x=Math.PI/2;
    cyl(.084,j===3?.132:.057,m,u,y,z+.184).rotation.x=Math.PI/2;
  }
}

const mint='#57ffb3',ice='#5ee8ff',gold='#ffbf4c';
// The scan follows the pick arm across the aisle through approach, grip,
// lift and release. The third rung stays on until the part returns.
function rung(time){
  const t=time%7.4;
  return t<1.75?0:t<2.12?1:t<5.38?2:3;
}

function plcCabinet(b){
  const {box,white,trim,black,steel,cobalt}=b;
  b.rounded(2.5,2.71,.95,white,-1.013,1.355,-.24);
  box(2.29,2.46,.084,trim,-1.013,1.367,.25);
  for(const y of [.5,1.14,1.97,2.4])box(2.148,.104,.099,steel,-1.02,y,.337);
  for(const x of [-2.14,.113]){
    box(.073,2.44,.306,white,x,1.36,.401);
    for(const y of [.48,2.28])box(.086,.28,.145,steel,x,y,.576);
  }
  for(let i=0;i<8;i++){
    const x=-1.997+.28*i;
    box(.24,1.13,.37,i<2?cobalt:black,x,1.742,.496);
    box(.179,.081,.033,i<2?white:b.cyan,x,2.19,.69);
    box(.198,.235,.046,b.rubber,x,1.334,.692);
    b.tube([[x,1.31,.691],[x,1.19,.856],[x-.051,.91,.781],[x,.75,.595]],.029,i%2?b.blue:b.orange);
    box(.235,.26,.24,white,x,.68,.479);
    box(.059,.207,.02,i%2?b.blue:b.orange,x,.68,.608);
    box(.22,.172,.22,steel,x,.336,.456);
  }
  b.liveScreen(2.24,.57,-1.017,1.805,.689,(c,w,h,t)=>{
    const active=rung(t);
    c.fillStyle='#0b223a';c.fillRect(0,0,w,h);
    for(let i=0;i<8;i++){
      const x=i*w/8;
      c.fillStyle='#385469';c.fillRect(x,0,3,h);
      for(let j=0;j<4;j++){
        c.fillStyle=j===active?mint:(i+j)%3?'#226b77':'#cf8f2d';
        c.fillRect(x+8,j*h/4+3,j===active?26:13,h/4-6);
      }
    }
  });
  const bank=b.moving('I/O feedback',b.glow(-1.03,2.018,.72,.99,0x44ffd3));
  b.animate(t=>{bank.position.y=-.1425*rung(t);});
  display(b,1.3,1.66,1.76,1.437,ladder);
  controls(b,1.3,.487,.457);
}

function ladder(c,w,h,t){
  const active=rung(t);
  c.fillStyle='#061a2c';c.fillRect(0,0,w,h);
  c.fillStyle='#95d8ff';c.fillRect(16,13,8,h-26);c.fillRect(w-24,13,8,h-26);
  for(let i=0;i<4;i++){
    const y=(i+.5)*(h-38)/4+19;
    const on=i===active;
    if(on){
      c.fillStyle='#11665b';c.fillRect(24,y-25,w-48,50);
    }
    c.fillStyle=c.strokeStyle=on?mint:'#6ea1bc';
    c.fillRect(24,y-4,46,8);c.fillRect(94,y-4,46,8);
    c.fillRect(164,y-4,55,8);c.fillRect(259,y-4,w-283,8);
    for(let x=70;x<=140;x+=70){
      c.fillRect(x-4,y-17,8,34);c.fillRect(x+20,y-17,8,34);
      if(on)c.fillRect(x,y-5,24,10);
    }
    c.beginPath();c.arc(239,y,17,0,Math.PI*2);c.lineWidth=7;c.stroke();
    if(on){
      c.fill();
      c.fillStyle='#f5fffc';c.fillRect(25+258*(t*.91%1),y-8,12,16);
    }
  }
}

// Activity travels through the inference servers, then the validation rack.
// One full traversal matches the request path on the LabVIEW monitor.
function inferenceRack(b){
  const {box,black,trim,steel}=b;
  for(const x of [-1.65,-.34]){
    b.rounded(1.265,2.68,1.12,trim,x,1.34,-.14);
    for(const s of [-1,1])box(.059,2.53,.133,steel,x+s*.579,1.34,.576);
    for(let i=0;i<7;i++){
      const y=.32+i*.331;
      box(1.086,.285,.175,black,x,y,.501);
      for(let j=0;j<5;j++){
        box(.112,.179,.082,steel,x-.413+.14*j,y,.622);
        box(.066,.115,.019,trim,x-.413+.14*j,y,.67);
      }
      box(.214,.048,.054,i%3?b.cyan:b.green,x+.341,y,.61);
    }
    for(let i=-4;i<=4;i++)box(.073,.078,.046,black,x+.102*i,2.524,.43);
    const lamp=b.glow(x+.341,.32,.678,.75,x< -1?0x77dfff:0x66ffae);
    const highlight=b.moving('Inference activity',lamp);
    b.animate(t=>{
      const pulse=(t*.18+(x< -1?0:.5))%1;
      highlight.position.y=.331*Math.floor(pulse*7);
      lamp.material.opacity=.27+.65*Math.sin(7*Math.PI*pulse)**2;
    });
  }
  display(b,1.34,1.56,1.754,1.74,(c,w,h,t)=>{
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
  const {box,trim,black,steel}=b;
  b.rounded(2.47,2.55,.288,b.white,-1,1.29,-.15);
  box(2.24,2.32,.133,b.leaf,-1,1.29,.065);
  // The PCB carries printed copper traces under the raised IC and headers.
  b.liveScreen(2.225,2.304,-1,1.29,.135,(c,w,h,t)=>{
    const cycle=t*.47%1;
    c.fillStyle='#047255';c.fillRect(0,0,w,h);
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
  box(.61,.56,.031,trim,-1,1.34,.321);
  b.cyl(.044,.021,steel,-1.35,1.67,.309).rotation.x=Math.PI/2;
  for(let i=0;i<11;i++){
    const d=(i-5)*.082;
    for(const s of [-1,1]){
      box(.178,.038,.065,steel,-1+s*.551,1.34+d,.183);
      box(.038,.168,.065,steel,-1+d,1.34+s*.52,.183);
    }
    box(.16,.219,.231,i%2?b.blue:b.cobalt,-1+2.27*d,2.224,.26);
    box(.14,.19,.153,b.white,-1+2.27*d,.409,.23);
  }
  for(const x of [-1.868,-.132])for(let k=0;k<4;k++)box(.246,.224,.159,trim,x,.798+k*.318,.23);
  for(let i=0;i<3;i++){
    const x=-.44+i*.184;
    b.tube([[x,.41,.304],[x,.18,.588+i*.105],[.369,.17,.54+i*.106],[.76+i*.124,.68,.22]],.033,i===0?b.orange:b.cobalt);
  }
  const io=b.moving('Output bank',b.glow(-1,2.224,.416,.674,0x55efcc));
  b.animate(t=>{io.position.x=(level(t)-.5)*1.87;});
  display(b,1.26,1.5,1.766,1.46,gauge);
  controls(b,1.26,.452,.51);
}

function level(t){
  return .5+.408*Math.sin(t*1.86)+.086*Math.sin(t*4.22);
}

function gauge(c,w,h,t){
  const start=.8*Math.PI,span=1.4*Math.PI;
  const angle=start+level(t)*span;
  c.fillStyle='#071a2b';c.fillRect(0,0,w,h);
  c.lineWidth=25;
  for(let n=0;n<2;n++){
    c.beginPath();c.arc(w/2,139,99,start,n?angle:start+span);
    c.strokeStyle=n?ice:'#294765';c.stroke();
  }
  c.lineWidth=11;c.strokeStyle='#fff';c.beginPath();
  c.moveTo(w/2,139);c.lineTo(w/2+83*Math.cos(angle),139+83*Math.sin(angle));c.stroke();
  for(let i=0;i<10;i++){
    c.fillStyle=.1*i<level(t)?i>7?gold:mint:'#294765';
    c.fillRect(22+28*i,h-49,23,25);
  }
}

function dataViewer(b){
  display(b,-.97,1.731,2.468,1.7,trend);
  display(b,1.32,1.731,1.686,1.7,(c,w,h,t)=>{
    c.fillStyle='#07172e';c.fillRect(0,0,w,h);
    for(let i=0;i<3;i++){
      const n=signal(t,i);
      c.fillStyle='#284460';c.fillRect(24,21+i*69,w-48,42);
      c.fillStyle=channels[i];c.fillRect(24,21+i*69,(w-48)*n,42);
    }
    for(let i=0;i<12;i++){
      c.fillStyle=signal(t,i%3)>Math.floor(i/3)*.24?mint:'#294765';
      c.fillRect(23+(i%6)*47,239+Math.floor(i/6)*35,37,24);
    }
  });
  b.rounded(3.789,.441,.73,b.white,0,.249,.322);
  for(let i=0;i<12;i++){
    const x=i*.292-1.605;
    b.box(.218,.224,.067,b.trim,x,.236,.701);
    b.box(.12,.062,.019,i%4?b.green:b.amber,x,.295,.748);
    b.box(.132,.061,.021,b.black,x,.198,.748);
  }
  const sample=b.moving('Sample input',b.glow(-1.605,.295,.789,.587,0x60ffdf));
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
  c.lineWidth=8;c.lineJoin='round';
  for(let i=0;i<3;i++){
    const y=10+i*(h-20)/3;
    c.beginPath();c.strokeStyle=channels[i];
    for(let x=4;x<=w-8;x+=4)c.lineTo(x,y+54*(1-signal(t+(x-w+8)/48,i)));
    c.stroke();
  }
}
