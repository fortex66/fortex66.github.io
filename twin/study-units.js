// Physical counterparts to the battery monitor, itinerary planner and farm
// marketplace. Each display sits on the same datum as the production skids.
export function buildStudyUnit(id,b){
  if(id==='battery')batteryBench(b);
  if(id==='journey')itinerary(b);
  if(id==='smartfarm')growingRack(b);
}

// A reversible demonstration clock drives the instrument racks on both
// sides. Integrate the PWM waveform analytically to avoid an angle jump
// on a camera cut, a paused frame or a return visit to this station.
export function batteryCycle(t){
  const w=Math.PI/8, phase=w*t, load=Math.sin(phase);
  return {charging:Math.floor(t/8)%2===0,soc:.68-.06*Math.cos(phase),temp:28+1.8*load,
    pwm:Math.round(54+24*load),angle:10.8*t+4.8*(1-Math.cos(phase))/w};
}

// Twelve simulated Samsung ICR18650 channels, zero-based from the back
// left. Opposite cells have equal and opposite deviations so their mean
// tracks the SOC and temperature on the two pack-level displays.
export function batteryCellSample(t,index){
  const pack=batteryCycle(t);
  const angle=index*Math.PI/6;
  const soc=pack.soc+.021*Math.cos(angle*5)+.008*Math.sin(angle+t*.92);
  const temp=pack.temp+.9*Math.sin(angle*5)+.3*Math.sin(angle+t*.49);
  return {soc,temp,voltage:3.24+.93*soc+.003*Math.sin(angle+t*2.5)};
}

const chargeColor='#71efb2',dischargeColor='#69c7ff';
const scannedCell=t=>Math.floor(t*1.5)%12;

// Reconstruct the last 20 seconds from the same pack sample as the
// physical instruments. Each half-cycle is one path, with its exact
// end at the turn from charging to discharging. No render-time history
// is retained, so a paused frame or a backward scrub is deterministic.
export function chargeHistory(c,w,h,t){
  const pack=batteryCycle(t);
  const mode=pack.charging?chargeColor:dischargeColor;
  c.save();c.scale(w/320,h/170);
  c.fillStyle='#081625';c.fillRect(0,0,320,170);
  c.font='bold 28px Arial';c.fillStyle='#f5fbff';
  c.fillText(Math.round(pack.soc*100)+'%',9,29);
  c.fillStyle='#a1bdd6';c.font='bold 16px Arial';c.fillText('SOC',72,28);
  c.fillStyle=mode;c.font='bold 18px Arial';
  c.fillText(pack.charging?'CHARGE':'DISCHARGE',124,27);
  c.textAlign='right';c.fillStyle='#f5fbff';c.font='bold 21px Arial';
  c.fillText(pack.charging?'+2.4 A':'−2.4 A',309,27);
  const start=t-20,px=time=>34+(time-start)*13.64,py=soc=>46+(.74-soc)*741;
  c.font='bold 14px Arial';c.fillStyle='#acc6d7';
  for(const level of [74,68,62]){
    const y=py(level/100);
    c.fillText(level,26,y+5);
    c.fillStyle='#254158';c.fillRect(34,y,273,1.4);c.fillStyle='#acc6d7';
  }
  for(let i=0;i<=4;i++){
    const x=px(start+i*5);
    c.fillStyle='#1a3448';c.fillRect(x,44,1,92);
    if(i%2===1)continue;
    c.textAlign=i===0?'left':i===4?'right':'center';
    c.fillStyle='#acc6d7';c.fillText(i===4?'NOW':'−'+(20-i*5)+' s',x,161);
  }
  let a=start;
  while(a<t){
    const end=Math.min(t,8*(Math.floor(a/8)+1));
    const color=batteryCycle((a+end)/2).charging?chargeColor:dischargeColor;
    c.beginPath();c.moveTo(px(a),py(batteryCycle(a).soc));
    const n=Math.ceil((end-a)*5);
    for(let j=1;j<=n;j++){
      const s=a+(end-a)*j/n;
      c.lineTo(px(s),py(batteryCycle(s).soc));
    }
    c.strokeStyle=color;c.lineWidth=4.8;c.stroke();
    c.lineTo(px(end),139);c.lineTo(px(a),139);c.closePath();
    const fill=c.createLinearGradient(0,42,0,139);
    fill.addColorStop(0,color+'70');fill.addColorStop(1,color+'0b');
    c.fillStyle=fill;c.fill();
    a=end;
  }
  c.fillStyle=mode;c.beginPath();c.arc(px(t),py(pack.soc),7,0,Math.PI*2);c.fill();
  c.fillStyle='#fff';c.beginPath();c.arc(px(t),py(pack.soc),3.5,0,Math.PI*2);c.fill();
  c.restore();
}

export function cellVoltages(c,w,h,t){
  c.save();c.scale(w/320,h/170);
  c.fillStyle='#081625';c.fillRect(0,0,320,170);
  c.fillStyle='#f5fbff';c.font='bold 21px Arial';c.fillText('Cell voltage (V)',8,25);
  c.fillStyle=chargeColor;c.font='bold 16px Arial';c.fillText('12 LIVE',249,24);
  c.beginPath();c.arc(237,18,4,0,Math.PI*2);c.fill();
  const active=scannedCell(t);
  for(let i=0;i<12;i++){
    const x=5+78*(i%4),y=35+45*Math.floor(i/4);
    const {voltage}=batteryCellSample(t,i);
    const accent=i===active?'#ffca72':dischargeColor;
    c.fillStyle=i===active?'#59432e':'#163247';c.fillRect(x,y,74,40);
    c.font='bold 15px Arial';c.fillStyle=accent;
    c.fillText(String(i+1).padStart(2,'0'),x+4,y+22);
    c.font='bold 21px Arial';c.fillStyle='#f3fbff';
    c.fillText(voltage.toFixed(2),x+26,y+24);
    c.fillStyle='#31536a';c.fillRect(x+4,y+30,66,5);
    c.fillStyle=accent;c.fillRect(x+4,y+30,66*(voltage-3.76)/.22,5);
  }
  c.restore();
}

function batteryBench(b){
  const {box,cyl,tube,bolt,rounded,black,trim,steel,blue,green,orange,graphite,aluminum,
    enamel,stainless,satin,loom}=b;
  const xc=-.89,zc=.113;
  // Match the twelve monitored cells across the aisle. The two banks
  // sit in an insulated cassette clamped onto a finned cooling plate.
  box(2.8,.134,1.56,graphite,xc,.067,zc);
  box(2.76,.122,1.54,aluminum,xc,.195,zc);
  for(let i=0;i<3;i++)box(2.57,.017,.02,trim,xc,.158+i*.031,.884);
  box(2.69,.094,1.38,black,xc,.28,zc);
  for(const x of [-2.188,.408]){
    box(.09,1.088,1.294,steel,x,.871,zc);
    for(const z of [-.51,.73]){
      box(.132,1.188,.121,satin,x,.846,z);
      bolt(x,1.448,z,.047,'y');
    }
  }
  for(const z of [-.305,.532]){
    box(2.53,.104,.477,trim,xc,1.218,z);
    for(let col=0;col<6;col++){
      const x=xc+(col-2.5)*.409;
      cyl(.186,.894,blue,x,.741,z);
      cyl(.187,.059,aluminum,x,1.128,z);
      cyl(.163,.038,stainless,x,1.285,z);
      cyl(.097,.046,orange,x,1.324,z);
      bolt(x,1.394,z,.045,'y');
    }
    box(2.186,.042,.126,orange,xc,1.356,z);
  }
  for(const y of [.403,1.034]){
    box(2.59,.092,.05,satin,xc,y,.751);
    for(const x of [-2.174,.394])bolt(x,y,.807,.038);
  }
  // Individual cell taps terminate at a soldered monitoring board.
  // Raised packages sit above the traces and the two switching stages.
  const bx=-.473,by=.717;
  box(1.464,.542,.061,b.leaf,bx,by,.803);
  for(const s of [-1,1]){
    for(const d of [-1,1])bolt(bx+.678*s,by+.213*d,.851,.025);
    for(let i=-3;i<=3;i++){
      const x=bx+.043*i,y=by+.038*i;
      box(.024,.084,.022,stainless,x,by+s*.162,.852);
      box(.011,.048,.008,orange,x,by+s*.206,.839);
      box(.091,.021,.02,stainless,bx+s*.185,y,.852);
      box(.073,.011,.008,orange,bx+s*.266,y,.839);
    }
    // Toroidal choke, filter capacitor and dual bank of switching FETs.
    const fx=bx+.427*s;
    b.ring(.106,.035,orange,fx,by+.077,.902);
    cyl(.075,.116,trim,fx+.154*s,by+.071,.887).rotation.x=Math.PI/2;
    cyl(.065,.012,steel,fx+.154*s,by+.071,.949).rotation.x=Math.PI/2;
    for(let j=0;j<3;j++){
      const x=fx+(j-1)*.117;
      box(.093,.151,.026,stainless,x,by-.127,.857);
      box(.097,.103,.071,graphite,x,by-.108,.893);
    }
    box(.083,.028,.02,green,fx,by-.227,.851);
  }
  box(.332,.294,.097,black,bx,by,.892);
  box(.188,.071,.01,trim,bx,by,.944);
  bolt(bx-.117,by+.098,.943,.016);
  for(let j=0;j<6;j++){
    const x=xc+(j-2.5)*.409;
    box(.169,.056,.112,graphite,x,1.169,.801);
    box(.103,.039,.038,orange,x,1.172,.865);
  }
  // Seven pitched blades spin inside the bolted, stationary fan shroud.
  const fx=-1.739;
  rounded(.859,.86,.15,black,fx,.76,.858);
  b.ring(.371,.034,aluminum,fx,.76,.939);
  const blades=[];
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7;
    const vane=box(.13,.247,.028,i?steel:b.cobalt,-.213*Math.sin(a),.213*Math.cos(a),0);
    vane.rotation.set(0,.335,a+.249,'ZXY');
    blades.push(vane);
  }
  for(const s of [-1,1])for(const d of [-1,1])bolt(fx+s*.349,.76+d*.35,.949,.038);
  const fan=b.rigid('PWM cooling fan',...blades);
  fan.position.set(fx,.76,.974);
  cyl(.129,.103,trim,fx,.76,.966).rotation.x=Math.PI/2;
  cyl(.073,.033,satin,fx,.76,1.021).rotation.x=Math.PI/2;
  tube([[.121,.531,.847],[.239,.477,.914],[.33,.424,.93],
    [.472,.33,.861],[.478,.311,.15],[.478,.4,-.51],[.074,.576,-.74]],.043,loom);

  // A full-width instrument bridge keeps the two displays in the same
  // sight line above the pack. The scan lamp identifies the channel
  // highlighted on the voltage matrix, including the rear cell bank.
  for(const x of [-1.85,1.811]){
    box(.113,2.23,.143,satin,x,1.115,-.819);
    box(.26,.082,.371,trim,x,.041,-.819);
    box(.131,.288,.532,steel,x,2.08,-.582);
  }
  rounded(4.638,1.24,.221,graphite,0,2.164,-.238,.066);
  box(4.595,1.207,.04,black,0,2.164,-.118);
  const chart=b.liveScreen(2.24,1.139,-1.139,2.164,-.093,chargeHistory);
  const matrix=b.liveScreen(2.24,1.139,1.139,2.164,-.093,cellVoltages);
  chart.name='BMS charge history';
  matrix.name='BMS cell voltages';
  box(.018,1.151,.015,trim,0,2.164,-.094);
  const probe=b.ring(.143,.029,b.amber,0,1.396,0);
  probe.rotation.x=Math.PI/2;
  probe.name='BMS cell scan';

  // Bidirectional load below the matrix. The encoder sits next to
  // temperature and PWM readouts, with a physical SOC strip below.
  const rx=1.548;
  rounded(1.401,1.431,1.362,enamel,rx,.746,-.145,.059);
  box(1.316,1.38,.079,graphite,rx,.737,.531);
  for(const x of [.95,2.145]){
    box(.065,1.33,.058,satin,x,.737,.579);
    for(let i=0;i<5;i++)bolt(x,.16+.289*i,.617,.021);
  }
  box(1.128,.408,.092,satin,rx,1.223,.609);
  box(.773,.33,.046,black,1.409,1.223,.67);
  b.liveScreen(.718,.286,1.409,1.223,.697,(c,w,h,t)=>{
    const {charging,temp,pwm}=batteryCycle(t);
    c.fillStyle='#081725';c.fillRect(0,0,w,h);
    c.fillStyle='#f0f8ff';c.font='bold 47px Arial';
    c.fillText('TEMP',9,52);c.fillText('PWM',9,112);
    c.fillStyle=charging?chargeColor:dischargeColor;
    c.fillText(temp.toFixed(1)+'°C',159,52);c.fillText(pwm+'%',159,112);
  });
  cyl(.122,.062,graphite,1.955,1.223,.677).rotation.x=Math.PI/2;
  cyl(.082,.108,stainless,1.955,1.223,.723).rotation.x=Math.PI/2;
  box(.018,.061,.009,black,1.955,1.264,.778);
  for(let i=0;i<4;i++)box(.916,.026,.033,steel,rx,.167+.04*i,.577);
  box(.991,.143,.059,black,rx,.457,.611);
  const level=box(1,.08,.022,green,0,.457,.651);
  for(let i=1;i<10;i++)box(.018,.089,.019,black,1.09+.092*i,.457,.679);
  // Locking HV connectors, orange supply and return leads, and crimp lugs.
  for(const [x,z] of [[1.287,.532],[1.794,-.305]]){
    cyl(.18,.153,black,x,.833,.643).rotation.x=Math.PI/2;
    cyl(.143,.11,orange,x,.833,.734).rotation.x=Math.PI/2;
    cyl(.105,.067,loom,x,.833,.812).rotation.x=Math.PI/2;
    box(.232,.075,.149,stainless,.25,1.373,z);
    cyl(.082,.128,graphite,.27,1.427,z).rotation.z=Math.PI/2;
    bolt(.155,1.421,z,.039,'y');
  }
  const lead=tube([[1.287,.833,.836],[1.234,.807,.942],[.74,.768,.881],[.588,1.399,.688],
    [.404,1.472,.562],[.24,1.42,.532]],.061,orange);
  const returnLead=tube([[1.794,.833,.836],[1.74,.294,.931],[.712,.259,.784],[.595,.725,-.191],
    [.561,1.444,-.302],[.24,1.42,-.305]],.061,orange);
  const paths=[lead,returnLead].map(mesh=>mesh.geometry.parameters.path);
  const current=Array.from({length:6},()=>b.sphere(.079,b.light,0,0,0));
  const tracer=b.glow(0,0,0,.487,0x62ffdb);
  b.moving('Charge and discharge instruments',level,probe,...current);
  b.animate(t=>{
    const {charging,angle,soc}=batteryCycle(t);
    fan.rotation.z=-angle;
    level.material=charging?green:b.cyan;
    level.scale.x=.92*soc;
    level.position.x=1.09+level.scale.x/2;
    const active=scannedCell(t);
    probe.position.set(xc+(active%6-2.5)*.409,1.396,active<6?-.305:.532);
    tracer.material.color.copy(level.material.color);
    current.forEach((dot,i)=>{
      const output=i<3;
      const u=(t*.46+i/3+.11)%1;
      const f=charging===output?u:1-u;
      if(f<.5)paths[output?0:1].getPointAt(2*f,dot.position);
      else dot.position.set(.24-4.298*(f-.5),1.423,output?.532:-.305);
      dot.material=level.material;
      dot.scale.setScalar(Math.min(1,f*18,(1-f)*18));
    });
    tracer.position.copy(current[0].position);
    tracer.material.opacity=.85*current[0].scale.x;
  });
}

// The flight path is a relief set just in front of the map glass. A second
// portrait display and its dock show the shared trip discussion.
function itinerary(b){
  const {box,rounded,cyl,ring,tube,screen,trim,graphite,black,steel,white,cyan,
    satin,enamel,aluminum,blue,amber}=b;
  const xc=-.645;
  for(const x of [-1.442,.652]){
    rounded(.397,.076,.611,satin,x,.046,-.589);
    box(.14,1.576,.146,graphite,x,.788,-.631);
    box(.081,1.411,.029,steel,x,.723,-.551);
    box(.313,.292,.248,aluminum,x,1.353,-.51);
  }
  tube([[-.732,1.227,-.448],[-.781,.634,-.569],[-.58,.167,-.613],[.19,.087,-.655],
    [1.53,.104,-.542],[1.637,.516,-.114]],.033,b.loom);
  rounded(3.398,1.833,.204,satin,xc,1.867,-.309,.087);
  rounded(3.377,1.829,.126,black,xc,1.867,-.219,.087);
  screen(3.273,1.739,xc,1.867,-.149,(c,w,h)=>{
    c.scale(w/760,h/402);
    c.fillStyle='#0a2843';c.fillRect(0,0,760,402);
    // Festival map with neighbourhood blocks, a riverwalk and an event stage.
    c.save();c.rotate(-.325);
    for(let y=0;y<680;y+=39)for(let x=-170;x<730;x+=64){
      c.fillStyle=Math.sin(x-y)>.57?'#2b765f':'#235269';
      c.fillRect(x,y,55,30);
    }
    c.restore();
    c.beginPath();c.moveTo(456,-4);c.bezierCurveTo(600,233,206,218,334,419);
    c.strokeStyle='#1e84ac';c.lineWidth=33;c.stroke();
    c.fillStyle='#101a35';c.fillRect(0,0,760,79);
    c.fillStyle='#f3f8ff';c.font='bold 47px Arial';c.fillText('Local festivals',26,58);
    c.fillStyle='#ffc17a';c.font='bold 36px Arial';c.fillText('Lantern walk',510,54);
    for(const [x,y,r,tint] of [[615,135,44,'#ffc467'],[686,148,60,'#ff786d'],[736,106,25,'#59e4f8']]){
      c.save();c.translate(x,y);
      for(let k=0;k<13;k++){
        c.rotate(Math.PI*2/13);c.fillStyle=tint;
        c.fillRect(-3,r*.21,6,r*(k%2?.4:.77));
      }
      c.restore();
    }
    c.fillStyle='#071927';c.fillRect(0,332,760,70);
    c.fillStyle='#e4f6ff';c.font='bold 40px Arial';c.fillText('JourneyMate',26,381);
    c.fillStyle='#79dafa';c.font='bold 36px Arial';c.fillText('Community',354,380);
    for(let i=0;i<4;i++){
      c.beginPath();c.arc(595+i*41,367,18,0,Math.PI*2);
      c.fillStyle=['#ffad6e','#fc7c84','#e1d2ff','#70e7ed'][i];c.fill();
    }
  },768);
  const route=tube([[-1.888,1.61,-.082],[-1.504,1.739,-.082],[-1.15,1.97,-.082],
    [-.738,1.582,-.082],[-.23,1.629,-.082],[.111,1.568,-.082],[.61,1.885,-.082]],.031,cyan);
  const pins=[];
  for(const [x,y,color] of [[-1.888,1.61,amber],[.61,1.885,b.red]]){
    pins.push(b.glow(x,y,.052,.81,x<0?0xffb132:0xff493e));
    ring(.142,.048,color,x,y,-.051);
    cyl(.094,.052,b.light,x,y,-.046).rotation.x=Math.PI/2;
  }
  // A portrait trip feed in a charging dock. An arriving companion adds
  // their avatar and the newest message slides into the thread.
  const phone=1.739;
  rounded(1.072,.124,.885,graphite,phone,.075,.087,.058);
  box(.218,1.287,.208,steel,phone,.758,-.154);
  cyl(.148,.422,trim,phone,1.29,-.153).rotation.z=Math.PI/2;
  rounded(1.184,2.365,.178,aluminum,phone,1.474,.111,.075);
  rounded(1.144,2.31,.083,black,phone,1.474,.196,.073);
  box(.037,.317,.084,enamel,2.335,2.104,.112);
  b.liveScreen(1.037,2.018,phone,1.473,.241,(c,w,h,t)=>{
    const step=Math.floor(t/3)%3,count=2+step;
    c.fillStyle='#12243c';c.fillRect(0,0,w,h);
    c.fillStyle='#88ffd3';c.font='bold 36px Arial';c.fillText('LIVE',24,56);
    c.fillStyle='#ecf9ff';c.font='bold 57px Arial';c.fillText('Join a trip',23,132);
    c.font='bold 91px Arial';c.fillText(count+' / 4',58,231);
    for(let i=0;i<4;i++){
      c.save();c.translate(54+i*71,298);
      const r=i===count-1?Math.min(1,t%3*3+.63):1;
      c.scale(r,r);
      c.beginPath();c.arc(0,0,31,0,Math.PI*2);
      c.fillStyle=i<count?['#ef8158','#876bec','#27ab8c','#439af2'][i]:'#314960';c.fill();
      if(i<count){
        c.fillStyle='#fff';c.beginPath();c.arc(0,-8,11,0,Math.PI*2);c.fill();
        c.beginPath();c.ellipse(0,13,18,10,0,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    c.fillStyle=count===4?'#ffce83':'#57ddbd';c.fillRect(21,361,w-42,70);
    c.fillStyle='#0e2730';c.font='bold 42px Arial';c.fillText(count===4?'Group full':'Join now',58,411);
    c.fillStyle='#b3cadd';c.font='bold 37px Arial';c.fillText('Trip chat',25,497);
    const y=519+32*Math.max(0,1-t%3*3);
    c.fillStyle='#284265';c.fillRect(20,y,280,66);
    c.fillStyle='#fff';c.font='bold 32px Arial';c.fillText(['Meet at 7?','At the pier!','See you!'][step],37,y+45);
  });
  box(.216,.026,.021,steel,phone,2.552,.241);
  box(.687,.091,.07,trim,phone,.39,.241);
  box(.374,.023,.041,cyan,phone,.394,.278);
  // A waterfront diorama below the route. The skyline and the pier
  // are fixed, while the illuminated observation wheel turns on its axle.
  rounded(3.417,.119,1.127,graphite,xc,.072,.317);
  box(3.33,.032,.979,b.cobalt,xc,.154,.33);
  box(3.102,.028,.037,cyan,xc,.078,.884);
  const wx=-1.752;
  for(const sign of [-1,1]){
    const a=box(.062,.524,.079,enamel,wx+sign*.127,.384,.233);
    a.rotation.z=sign*.521;
  }
  const wheel=[];
  for(const z of [-.035,.035])wheel.push(ring(.354,.021,white,0,0,z));
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const spoke=box(.018,.352,.018,aluminum,.173*Math.sin(a),.173*Math.cos(a),0);
    spoke.rotation.z=-a;
    wheel.push(spoke,b.sphere(.062,i%2?b.orange:blue,.354*Math.sin(a),.354*Math.cos(a),.054));
  }
  const ride=b.rigid('Festival wheel',...wheel);
  ride.position.set(wx,.601,.326);
  cyl(.079,.263,amber,wx,.601,.339).rotation.x=Math.PI/2;
  const lantern=b.glow(wx,.601,.504,.651,0xffad53);
  b.animate(t=>{
    ride.rotation.z=-.59*t;
    lantern.material.opacity=.45+.15*Math.cos(5*t);
  });
  for(let i=0;i<10;i++){
    const x=-1.199+i*.224,n=2+(i*3%5);
    box(.199,.104*n, i%2?.292:.205,i%3?b.cobalt:trim,x,.171+.052*n,.09);
    for(let k=0;k<n;k++)box(.107,.038,.015,k%2?amber:b.light,x,.222+k*.104,i%2?.238:.194);
  }
  // Twin pylons and a suspension cable span the river crossing.
  const cable=[[-1.297,.246,.587],[-.847,.638,.587],[-.21,.369,.587],[.437,.638,.587],[.941,.246,.587]];
  tube(cable,.018,amber);
  for(const x of [-.847,.437]){
    box(.079,.548,.114,enamel,x,.434,.569);
    box(.107,.061,.135,b.red,x,.698,.569);
    box(.162,.104,.251,steel,x,.218,.57);
  }
  box(2.178,.073,.16,steel,-.204,.249,.607);
  box(2.157,.029,.014,amber,-.204,.241,.692);
  for(let j=-3;j<=3;j++){
    const h=.085+.016*j*j;
    box(.02,h,.022,white,-.208+.149*j,.288+h/2,.584);
  }

  // Keep the animated model airplane, now on the same map as its marker.
  const fuselage=b.sphere(.109,white,0,0,0);fuselage.scale.set(4.64,.87,.92);
  const fin=box(.167,.182,.045,blue,-.382,.105,0);fin.rotation.z=.404;
  const windows=b.sphere(.058,trim,.373,.029,0);windows.scale.set(1.21,.709,1.153);
  const jet=b.rigid('Itinerary flight',fuselage,fin,windows,
    box(.129,.028,.435,white,-.375,.012,0),
    ...[-1,1].flatMap(s=>{
      const wing=box(.181,.036,.459,white,-.024,.006,.241*s);
      wing.rotation.y=-s*.402;
      const engine=cyl(.068,.212,blue,.068,-.063,.232*s);
      engine.rotation.z=Math.PI/2;
      const tip=box(.112,.092,.024,blue,-.101,.043,.442*s);
      return [wing,engine,tip,box(.421,.022,.013,blue,.06,.018,s*.092)];
    }));
  const marker=b.sphere(.073,amber,0,0,0);
  b.moving('Itinerary marker',marker);
  const track=route.geometry.parameters.path;
  b.animate(t=>{
    const leg=(t+.94)%6.8/3.4,outbound=leg<1;
    const f=.5-.5*Math.cos(leg*Math.PI);
    track.getPointAt(f,marker.position);
    marker.position.z+=.036;
    const altitude=4*f*(1-f),rise=.275,bow=.185;
    jet.position.set(-1.888+2.498*f,1.897+rise*f+bow*altitude,.285);
    jet.rotation.set(.632,outbound?0:Math.PI,(outbound?1:-1)*Math.atan((rise+4*bow*(1-2*f))/2.498),'YXZ');
    jet.scale.setScalar(.666*Math.min(1,altitude*3.2));
    pins[0].material.opacity=.976*(1-f)**4;
    pins[1].material.opacity=.976*f**4;
  });
}

// The order, the grower's action and the opposite buyer terminal all
// use the same nine-second cycle. Draw at panel resolution, 12 fps.
function growerPanel(c,w,h,t){
  const step=Math.floor(t/3)%3,progress=t%3/3;
  c.save();c.scale(w/320,h/420);
  c.fillStyle='#0b252c';c.fillRect(0,0,320,420);
  c.fillStyle='#edfff8';c.font='bold 39px Arial';c.fillText('Farm shop',18,51);
  c.fillStyle='#62f4ba';c.beginPath();c.arc(287,37,9,0,Math.PI*2);c.fill();
  // Produce illustration and status bars for the three growing beds.
  c.fillStyle='#194341';c.fillRect(15,74,290,171);
  c.fillStyle='#ecfff4';c.font='bold 31px Arial';c.fillText('Greens',152,117);
  for(let j=0;j<3;j++){
    const y=139+j*30;
    c.fillStyle='#39605f';c.fillRect(155,y,126,16);
    c.fillStyle='#85edb3';c.fillRect(155,y,113-14*j+8*Math.sin(t*2.8-j),16);
  }
  c.save();c.translate(85,194);c.rotate(Math.sin(t*1.9)*.042);
  for(const [angle,color] of [[0,'#a8ee59'],[-.73,'#67cc66'],[.67,'#85df4c']]){
    c.save();c.rotate(angle);
    c.fillStyle=color;
    c.beginPath();c.ellipse(0,-40,23,angle?32:49,0,0,2*Math.PI);c.fill();
    c.fillStyle='#dbffd3';c.fillRect(-2,-62,4,64);
    c.restore();
  }
  c.fillStyle='#d6e5e2';c.fillRect(-42,-5,84,12);
  c.fillStyle='#7da9ad';c.fillRect(-34,7,68,22);
  c.restore();
  c.fillStyle='#c2e4df';c.font='bold 26px Arial';
  c.fillText(['Grower','Buyer','Grower'][step],17,287);
  c.fillStyle='#f2ffff';c.font='bold 29px Arial';
  c.fillText(['List greens','New order','Pack order'][step],135,287);
  for(let i=0;i<3;i++){
    const x=16+i*99;
    c.fillStyle='#315660';c.fillRect(x,307,90,9);
    c.fillStyle='#7bffc0';c.fillRect(x,307,(i<step?1:i===step?progress:0)*90,9);
  }
  c.fillStyle=step===1?'#ffcc7d':'#7cf4ba';c.fillRect(15,338,290,65);
  c.fillStyle='#09252a';c.font='bold 36px Arial';c.textAlign='center';
  c.fillText(['Sell produce','Confirm sale','Confirmed'][step],160,383);
  c.restore();
}

function growingRack(b){
  const {box,rounded,cyl,tube,bolt,sphere,trim,enamel,steel,blue,light,plant,aluminum,
    graphite,stainless,cyan}=b;
  const left=-2.178,right=.716,center=(left+right)/2,span=right-left;
  // Two staggered channels per level share a shaded return wall, LED
  // strips and a rail-mounted sprayer. Leave the front open for harvest.
  for(const x of [left,right])for(const z of [-.764,.741]){
    box(.135,2.76,.125,aluminum,x,1.38,z);
    box(.036,2.7,.023,graphite,x,1.381,z+.057);
    box(.228,.14,.227,trim,x,.07,z);
    box(.163,.067,.153,trim,x,2.745,z);
  }
  box(span,2.635,.071,trim,center,1.4,-.829);
  for(let i=0;i<3;i++){
    const y=.123+.859*i;
    for(const x of [left,right]){
      box(.126,.14,1.564,steel,x,y+.017,0);
      box(.189,.213,.038,trim,x,y+.072,.796);
      bolt(x,y+.085,.829,.037);
      box(.166,.095,1.493,aluminum,x,y+.812,0);
    }
    for(const s of [-1,1]){
      const z=s*.332,bed=y+(s<0?.06:0);
      box(span-.092,.105,.604,enamel,center,bed,z);
      box(span-.121,.066,.065,steel,center,bed-.041,z+.293);
      box(span-.174,.033,.54,trim,center,bed+.055,z);
      // Mature leaves overhang the cup. Offset the raised row by half
      // a pitch so the crowns read as one continuous canopy.
      const count=s<0?4:5;
      for(let j=0;j<count;j++){
        const x=center+(j-(count-1)/2)*.539;
        cyl(.171,.079,graphite,x,bed+.094,z);
        cyl(.181,.032,enamel,x,bed+.143,z);
        const seed=10*i+j+(s>0?5:0);
        plant(x,bed+.16,z,seed,(s<0?1.14:1.26)+.102*Math.sin(seed*4.1));
      }
      box(span,.113,.328,graphite,center,y+.809,s*.43);
      box(span-.073,.048,.286,light,center,y+.728,s*.43);
      box(span-.09,.037,.037,s>0?light:cyan,center,y+.755,s*.43+.164);
      box(.048,.51,.04,b.green,center+s*1.335,y+.426,-.692);
      // Supply and drain risers with a separate branch for each bed.
      const port=bed+.224;
      tube([[1.21,port,s*.382],[.95,port,s*.382],[.892,bed+.04,z],[.652,bed+.009,z]],
        .044,s>0?blue:stainless);
      cyl(.082,.09,aluminum,.836,bed+.078,z).rotation.z=Math.PI/2;
    }
    const wash=b.glow(center,y+.62,.637,.7,0xb3ffbb);
    wash.scale.set(3.225,.711,1);wash.material.opacity=.45;
  }
  // The crop management touchscreen sits above the pump station with
  // a recessed pressure gauge, reservoir level and a flow control valve.
  rounded(1.448,.625,1.487,enamel,1.599,.344,0,.061);
  box(1.47,.061,1.505,graphite,1.599,.669,0);
  rounded(1.332,.512,.061,trim,1.599,.354,.76);
  for(const s of [-1,1]){
    cyl(.067,2.428,s>0?blue:stainless,1.21,1.36,s*.382);
    cyl(.128,.123,trim,1.21,.742,s*.382);
    cyl(.09,.081,aluminum,1.21,2.581,s*.382);
  }
  for(let i=0;i<5;i++)box(.101,.061,.024,i<4?cyan:steel,1.074,.202+.074*i,.803);
  cyl(.223,.134,stainless,1.456,.356,.834).rotation.x=Math.PI/2;
  cyl(.176,.045,enamel,1.456,.356,.891).rotation.x=Math.PI/2;
  for(let j=-4;j<=4;j++){
    const angle=j*.51;
    box(.015,.037,.018,graphite,1.456-.139*Math.sin(angle),.356+.139*Math.cos(angle),.919).rotation.z=angle;
  }
  box(.024,.166,.016,graphite,1.494,.397,.929).rotation.z=-.73;
  bolt(1.456,.356,.938,.033);
  cyl(.093,.143,steel,1.979,.352,.846).rotation.x=Math.PI/2;
  b.ring(.174,.031,b.orange,1.979,.352,.932);
  for(const a of [0,Math.PI/2])box(.318,.038,.035,b.orange,1.979,.352,.928).rotation.z=a;
  tube([[1.21,2.492,.382],[1.152,2.632,.448],[.877,2.643,.66],[right,2.603,.842]],.038,blue);
  box(.151,1.576,.251,stainless,1.873,1.458,.003);
  box(.362,.276,.549,trim,1.873,1.838,.295);
  rounded(1.493,1.981,.185,b.satin,1.595,1.78,.617,.064);
  rounded(1.452,1.942,.046,b.black,1.595,1.78,.72,.045);
  b.liveScreen(1.37,1.8,1.595,1.798,.747,growerPanel);
  box(.221,.022,.017,b.green,1.595,.844,.75);

  // Servo-driven spray mast with stainless guide, locking collars,
  // individual solenoids and a pulse of mist at each atomiser.
  const mast=[box(.103,2.414,.092,graphite,0,1.384,.873),
    cyl(.031,2.346,stainless,-.055,1.394,.926)];
  const drops=[],mist=[];
  for(const y of [.193,2.602]){
    box(span+.08,.066,.075,stainless,center,y,.841);
    box(span+.06,.031,.021,trim,center,y,.885);
    box(.188,.196,.196,graphite,left,y,.884);
    box(.128,.137,.214,blue,left,y,.901);
    mast.push(box(.334,.152,.126,enamel,0,y,.929),
      box(.177,.082,.052,b.cobalt,0,y,1.001));
    for(const s of [-1,1])mast.push(bolt(.132*s,y,1.003,.024));
  }
  mast.push(box(.042,2.142,.031,b.yellow,.021,1.394,.924));
  for(let row=0;row<3;row++){
    const y=.735+.859*row;
    mast.push(box(.399,.095,.11,enamel,.132,y,.881),
      box(.12,.136,.111,graphite,.274,y,.865),
      cyl(.072,.083,stainless,.274,y-.079,.854),
      cyl(.048,.038,blue,.274,y-.126,.854));
    mist.push(b.glow(0,y-.304,.672,.658,0x7ceaff));
    drops.push({y,row,drop:sphere(.046,cyan,0,0,0)});
  }
  const sprayer=b.rigid('Irrigation carriage',...mast);
  b.moving('Nutrient spray',...drops.map(d=>d.drop));
  b.animate(t=>{
    const x=center-.229+1.081*Math.sin(t*1.437);
    sprayer.position.x=x;
    mist.forEach((glow,i)=>{
      glow.position.x=x+.274;
      glow.material.opacity=.552+.208*Math.sin(8*t-i);
    });
    for(const {y,row,drop} of drops){
      const u=(3.15*t+.29*row+.21)%1,s=Math.sin(10*t+row);
      drop.position.set(x+.274+s*.135*u,y-.147-.287*u*u,.851-.412*u);
      drop.rotation.set(-.92,-s*.248,0);
      drop.scale.set(.82,2.413,.82).multiplyScalar(Math.sin(Math.PI*u));
    }
  });
}
