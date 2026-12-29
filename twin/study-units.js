// Physical counterparts to the battery monitor, itinerary planner and farm
// marketplace. Each display sits on the same datum as the production skids.
export function buildStudyUnit(id,b){
  if(id==='battery')batteryBench(b);
  if(id==='journey')itinerary(b);
  if(id==='smartfarm')growingRack(b);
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
  // Cell-tap instrumentation, isolated shunts and its strain-relieved loom.
  box(2.24,.347,.058,b.leaf,xc,.71,.799);
  for(let i=0;i<6;i++){
    const x=xc+(i-2.5)*.355;
    box(.248,.152,.056,graphite,x,.711,.842);
    box(.163,.058,.058,enamel,x,.839,.847);
    box(.05,.03,.012,green,x-.073,.586,.837);
    for(const s of [-1,1])box(.039,.116,.034,aluminum,x+s*.134,.711,.838);
  }
  tube([[-2.003,.711,.833],[-2.149,.686,.905],[-2.186,.407,.919],
    [-2.277,.27,.861],[-2.313,.2,.15],[-2.29,.4,-.51],[-2.12,.576,-.74]],.046,loom);

  // Bezel, cable race and live charger measurements. The opposite
  // monitoring screen uses this same eight-second bidirectional cycle.
  for(const x of [-1.85,.074]){
    box(.113,2.23,.143,satin,x,1.115,-.84);
    box(.26,.082,.371,trim,x,.041,-.84);
  }
  rounded(2.97,1.292,.237,graphite,xc,2.178,-.656,.066);
  box(2.873,1.172,.04,black,xc,2.181,-.521);
  box(1.711,.619,.026,steel,-1.393,2.241,-.489);
  box(.085,.239,.03,steel,-.511,2.241,-.489);
  box(1.59,.516,.024,trim,-1.393,2.241,-.47);
  const level=box(1,.433,.022,green,0,2.241,-.448);
  for(let i=1;i<8;i++)box(.034,.464,.016,trim,-2.153+.19*i,2.241,-.423);
  const edge=b.glow(0,2.241,-.407,.578,0x66ffdd);
  const soc=t=>.68-.06*Math.cos(t*Math.PI/8);
  b.liveScreen(.855,.78,.026,2.217,-.494,(c,w,h,t)=>{
    c.fillStyle='#091523';c.fillRect(0,0,w,h);
    c.fillStyle=t%16<8?'#65ffbb':'#73eaff';
    c.font='bold 136px Arial';c.fillText(Math.round(soc(t)*100)+'%',7,144);
    c.fillStyle='#ccdfef';c.font='78px monospace';c.fillText(t%16<8?'+2.4 A':'−2.4 A',10,244);
  });
  for(let i=0;i<12;i++)box(.114,.05,.032,i%3?b.cyan:b.green,-2.08+.132*i,1.772,-.489);
  // Three rack instruments each have their own encoder, pilot and vents.
  const rx=1.548;
  rounded(1.401,2.597,1.362,enamel,rx,1.299,-.145,.059);
  box(1.316,2.481,.079,graphite,rx,1.299,.531);
  for(const x of [.95,2.145]){
    box(.065,2.41,.058,satin,x,1.303,.579);
    for(let i=0;i<8;i++)bolt(x,.262+.294*i,.617,.021);
  }
  const meters=[];
  for(const y of [1.32,1.772,2.224]){
    box(1.128,.408,.092,satin,rx,y,.609);
    box(.643,.276,.046,black,1.375,y,.67);
    meters.push(box(1,.107,.028,green,1.36,y+.03,.701));
    for(let i=0;i<6;i++)box(.068,.039,.02,i?steel:b.green,1.163+.086*i,y-.081,.695);
    cyl(.138,.062,graphite,1.902,y,.677).rotation.x=Math.PI/2;
    cyl(.094,.108,stainless,1.902,y,.723).rotation.x=Math.PI/2;
    box(.018,.068,.009,black,1.902,y+.049,.778);
  }
  for(let i=0;i<9;i++)box(.916,.026,.033,steel,rx,.167+.04*i,.577);
  // Locking HV connectors, orange supply and return leads, and crimp lugs.
  for(const [x,z] of [[1.287,.532],[1.794,-.305]]){
    cyl(.18,.153,black,x,.833,.643).rotation.x=Math.PI/2;
    cyl(.143,.11,orange,x,.833,.734).rotation.x=Math.PI/2;
    cyl(.105,.067,loom,x,.833,.812).rotation.x=Math.PI/2;
    box(.232,.075,.149,stainless,.25,1.373,z);
    cyl(.082,.128,graphite,.27,1.427,z).rotation.z=Math.PI/2;
    bolt(.155,1.421,z,.039,'y');
  }
  const lead=tube([[1.287,.833,.836],[1.234,.807,.963],[.74,.768,.881],[.588,1.399,.688],
    [.404,1.472,.562],[.24,1.42,.532]],.061,orange);
  tube([[1.794,.833,.836],[1.711,.557,.96],[.712,.465,.784],[.595,.725,-.191],
    [.561,1.444,-.302],[.24,1.42,-.305]],.061,orange);
  const path=lead.geometry.parameters.path;
  const current=[0,1,2].map(()=>b.sphere(.083,b.light,0,0,0));
  const tracer=b.glow(0,0,0,.487,0x62ffdb);
  b.moving('Charge and discharge instruments',level,...meters,...current);
  b.animate(t=>{
    const charging=t%16<8;
    level.material=charging?green:b.cyan;
    level.scale.x=1.52*soc(t);
    level.position.x=-2.153+level.scale.x/2;
    edge.position.x=-2.153+level.scale.x;
    edge.material.opacity=.35+.22*Math.sin(t*4);
    meters.forEach((bar,i)=>{
      bar.material=level.material;
      bar.scale.x=.35+.204*Math.sin(t*3.8-i*1.72);
      bar.position.x=1.106+bar.scale.x/2;
    });
    current.forEach((dot,i)=>{
      const u=(t*.5+i/3)%1;
      const f=charging?u:1-u;
      if(f<.5)path.getPointAt(2*f,dot.position);
      else dot.position.set(.24-4.298*(f-.5),1.423,.532);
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
  const {box,rounded,cyl,ring,tube,bolt,screen,trim,graphite,black,steel,white,cyan,
    satin,enamel,aluminum,blue,amber}=b;
  const xc=-.519;
  for(const x of [-1.442,.652]){
    rounded(.397,.091,.611,satin,x,.046,-.589);
    box(.14,1.376,.146,graphite,x,.688,-.631);
    box(.081,1.222,.029,steel,x,.653,-.551);
    box(.313,.292,.248,aluminum,x,1.253,-.51);
  }
  tube([[-.732,1.227,-.448],[-.781,.634,-.569],[-.58,.167,-.613],[.19,.087,-.655],
    [1.53,.104,-.542],[1.637,.516,-.114]],.033,b.loom);
  rounded(3.696,2.185,.204,satin,xc,1.73,-.309,.087);
  rounded(3.661,2.153,.126,black,xc,1.73,-.219,.09);
  screen(3.495,1.938,xc,1.73,-.149,(c,w,h)=>{
    c.scale(w/760,h/420);
    c.fillStyle='#0a2843';c.fillRect(0,0,760,420);
    // Folded coastline, neighbourhoods and thin local roads.
    c.beginPath();c.moveTo(0,0);c.lineTo(760,0);c.lineTo(760,111);
    c.bezierCurveTo(634,58,611,210,551,231);
    c.bezierCurveTo(501,249,444,177,418,239);
    c.bezierCurveTo(386,298,302,259,229,329);
    c.lineTo(182,420);c.lineTo(0,420);c.closePath();
    c.fillStyle='#265769';c.fill();
    c.save();c.clip();c.rotate(-.33);
    for(let y=0;y<680;y+=39)for(let x=-170;x<730;x+=64){
      c.fillStyle=Math.sin(x-y)>.57?'#3d877a':'#36677c';
      c.fillRect(x,y,55,30);
    }
    c.restore();
    c.strokeStyle='#6fa1b3';c.lineWidth=6;
    c.beginPath();c.moveTo(31,0);c.bezierCurveTo(175,167,129,286,400,393);c.stroke();
    c.beginPath();c.moveTo(306,0);c.bezierCurveTo(375,142,589,89,760,247);c.stroke();
    c.fillStyle='#071927';c.fillRect(0,342,760,78);
    c.fillStyle='#e4f6ff';c.font='bold 43px Arial';c.fillText('JourneyMate',26,395);
    for(let i=0;i<4;i++){
      c.beginPath();c.arc(561+i*48,380,16,0,Math.PI*2);
      c.fillStyle=['#ffad6e','#fc7c84','#e1d2ff','#70e7ed'][i];c.fill();
    }
  },768);
  const route=tube([[-1.832,1.52,-.082],[-1.473,1.579,-.082],[-1.15,1.89,-.082],
    [-.738,1.449,-.082],[-.23,1.538,-.082],[.141,1.406,-.082],[.776,1.827,-.082]],.031,cyan);
  const pins=[];
  for(const [x,y,color] of [[-1.832,1.52,amber],[.776,1.827,b.red]]){
    pins.push(b.glow(x,y,.052,.799,x<0?0xffb132:0xff493e));
    ring(.142,.048,color,x,y,-.051);
    cyl(.094,.052,b.light,x,y,-.046).rotation.x=Math.PI/2;
  }
  // Portrait companion with pivoting cradle, speaker and tempered edge.
  rounded(.824,.148,.796,graphite,1.879,.074,.063,.058);
  box(.218,1.287,.208,steel,1.868,.758,-.154);
  cyl(.148,.422,trim,1.868,1.29,-.153).rotation.z=Math.PI/2;
  rounded(.897,1.842,.172,aluminum,1.868,1.372,.026,.075);
  rounded(.861,1.801,.067,black,1.868,1.372,.106,.065);
  screen(.747,1.504,1.868,1.364,.143,(c,w,h)=>{
    c.fillStyle='#102332';c.fillRect(0,0,w,h);
    c.fillStyle='#def1fa';c.font='bold 33px Arial';c.fillText('Chat',15,47);
    for(let j=0;j<5;j++){
      const x=j%2?58:14,y=81+71*j;
      c.fillStyle=j%2?'#286da8':'#3c5662';c.fillRect(x,y,151,53);
      c.fillStyle='#a4dbe9';c.fillRect(x+11,y+13,117,9);c.fillRect(x+11,y+31,72,8);
    }
  },224);
  box(.216,.026,.021,steel,1.874,2.186,.145);
  box(.687,.091,.07,trim,1.868,.505,.149);
  box(.374,.023,.041,cyan,1.868,.509,.187);
  // Low-profile input deck, trackpad and illuminated reader.
  rounded(2.88,.111,.772,graphite,-.523,.056,.542);
  for(let row=0;row<4;row++){
    for(let k=0;k<12;k++)box(.128,.04,.111,satin,-1.807+.147*k,.125,.311+.147*row);
  }
  rounded(.681,.037,.503,satin,.455,.119,.568);
  for(const x of [-1.879,.826])bolt(x,.119,.855,.022,'y');
  rounded(.578,.303,.558,white,-2.062,.153,-.25);
  box(.491,.117,.026,black,-2.062,.189,.037);
  box(.391,.033,.028,cyan,-2.062,.176,.043);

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
    const altitude=4*f*(1-f),rise=.307,bow=.203;
    jet.position.set(-1.832+2.608*f,1.927+rise*f+bow*altitude,.285);
    jet.rotation.set(.632,outbound?0:Math.PI,(outbound?1:-1)*Math.atan((rise+4*bow*(1-2*f))/2.608),'YXZ');
    jet.scale.setScalar(Math.min(1,altitude*3.2));
    pins[0].material.opacity=.976*(1-f)**4;
    pins[1].material.opacity=.976*f**4;
  });
}

function growingRack(b){
  const {box,rounded,cyl,tube,bolt,sphere,trim,enamel,steel,blue,light,plant,aluminum,
    graphite,stainless,cyan}=b;
  const left=-2.178,right=1.378,center=(left+right)/2;
  // Anodised posts, T-slots, base shoes and a diagonal rear brace.
  for(const x of [left,right])for(const z of [-.764,.741]){
    box(.135,2.76,.125,aluminum,x,1.38,z);
    box(.036,2.7,.023,graphite,x,1.381,z+.057);
    box(.228,.14,.227,trim,x,.07,z);
    box(.163,.067,.153,trim,x,2.745,z);
  }
  for(const s of [-1,1])box(4.33,.059,.055,steel,center,1.399,-.809+s*.028).rotation.z=.636*s;
  // End service panel with a recirculation reservoir and a pressure gauge.
  rounded(.768,.648,1.473,enamel,1.864,.325,0);
  box(.802,.063,1.503,graphite,1.864,.618,0);
  box(.641,.413,.033,trim,1.864,.325,.747);
  for(let i=0;i<6;i++)box(.337,.02,.023,steel,1.951,.178+i*.06,.77);
  box(.092,.3,.023,cyan,1.633,.336,.772);
  for(const z of [-.495,.485]){
    cyl(.074,1.959,z>0?blue:stainless,1.788,1.603,z);
    cyl(.125,.121,trim,1.788,.694,z);
    cyl(.11,.052,aluminum,1.788,2.575,z);
  }
  cyl(.083,1.326,stainless,2.104,1.31,.143);
  for(const y of [.797,1.499])cyl(.139,.108,graphite,2.104,y,.143);
  cyl(.215,.164,trim,2.104,1.898,.18).rotation.x=Math.PI/2;
  cyl(.184,.04,enamel,2.104,1.898,.275).rotation.x=Math.PI/2;
  for(let i=-4;i<=4;i++){
    const angle=i*.52;
    const tick=box(.012,.033,.018,graphite,2.104-.149*Math.sin(angle),1.898+.149*Math.cos(angle),.301);
    tick.rotation.z=angle;
  }
  box(.026,.245,.021,graphite,2.104,1.943,.308).rotation.z=.727;
  bolt(2.104,1.898,.327,.033);
  tube([[2.104,1.249,.14],[2.093,1.075,-.228],[1.899,1.068,-.492],[1.784,1.071,-.495]],.047,blue);
  const valve=cyl(.104,.272,steel,1.788,1.216,.598);valve.rotation.x=Math.PI/2;
  b.ring(.151,.027,b.orange,1.788,1.216,.736);
  for(const a of [0,Math.PI/2])box(.252,.028,.027,b.orange,1.788,1.216,.732).rotation.z=a;
  tube([[1.788,2.451,.485],[1.784,2.583,.716],[1.63,2.603,.842],[right,2.603,.842]],.041,blue);
  // Each shelf is a pair of separate nutrient troughs with a common
  // return manifold. Keep an air gap below the linear grow lights.
  for(let row=0;row<3;row++){
    const y=.124+.849*row;
    for(const x of [left,right]){
      box(.126,.14,1.564,steel,x,y+.017,0);
      box(.189,.213,.038,trim,x,y+.072,.796);
      bolt(x,y+.085,.829,.037);
    }
    for(const s of [-1,1]){
      const z=s*.343;
      box(3.462,.122,.588,enamel,center,y,z);
      box(3.413,.071,.077,steel,center,y-.052,z+.293);
      box(3.345,.024,.534,trim,center,y+.068,z);
      for(let i=0;i<5;i++){
        const x=-1.716+.66*i;
        cyl(.183,.105,graphite,x,y+.126,z);
        cyl(.194,.034,b.white,x,y+.188,z);
        plant(x,y+.205,z,10*row+i+(s>0?5:0),s>0?1.032:.952);
      }
      // Bridge from the standpipes to the two bed inlets.
      const port=.683+.723*row;
      const path=[[1.788,port,s*.49],[1.627,port,s*.49],
        [1.566,y+.227,z],[1.498,y+.044,z],[1.309,y+.016,z]];
      tube(path,.043,s>0?blue:stainless);
      cyl(.093,.107,graphite,1.788,port,s*.49);
      cyl(.084,.073,aluminum,1.464,y+.041,z).rotation.z=Math.PI/2;
      box(3.636,.113,.303,graphite,center,y+.809,s*.457);
      box(3.501,.046,.218,light,center,y+.728,s*.457);
      box(3.491,.033,.04,s>0?light:cyan,center,y+.762,s*.457+.151);
    }
    for(const x of [left,right])box(.166,.095,1.493,aluminum,x,y+.812,0);
  }
  // Servo-driven spray mast with stainless guide, locking collars,
  // individual solenoids and paired falling drops at each atomiser.
  const mast=[box(.103,2.414,.092,graphite,0,1.384,.873),
    cyl(.031,2.346,stainless,-.055,1.394,.926)];
  const drops=[],mist=[];
  for(const y of [.193,2.602]){
    box(3.63,.066,.075,stainless,center,y,.841);
    box(3.61,.031,.021,trim,center,y,.885);
    box(.188,.196,.196,graphite,left,y,.884);
    box(.128,.137,.214,blue,left,y,.901);
    mast.push(box(.334,.152,.126,enamel,0,y,.929),
      box(.177,.082,.052,b.cobalt,0,y,1.001));
    for(const s of [-1,1])mast.push(bolt(.132*s,y,1.003,.024));
  }
  mast.push(box(.042,2.142,.031,b.yellow,.021,1.394,.924));
  for(let row=0;row<3;row++){
    const y=.73+.849*row;
    mast.push(box(.399,.095,.11,enamel,.132,y,.881),
      box(.12,.136,.111,graphite,.274,y,.865),
      cyl(.072,.083,stainless,.274,y-.079,.854),
      cyl(.048,.038,blue,.274,y-.126,.854));
    mist.push(b.glow(0,y-.304,.672,.658,0x7ceaff));
    for(const s of [-1,1])drops.push({s,y,row,drop:sphere(.042,cyan,0,0,0)});
  }
  const sprayer=b.rigid('Irrigation carriage',...mast);
  b.moving('Nutrient spray',...drops.map(d=>d.drop));
  b.animate(t=>{
    const x=-.542+1.301*Math.sin(t*1.437);
    sprayer.position.x=x;
    mist.forEach((glow,i)=>{
      glow.position.x=x+.274;
      glow.material.opacity=.552+.208*Math.sin(8*t-i);
    });
    for(const {s,y,row,drop} of drops){
      const u=(2.69*t+.17*row+(s>0?.5:0))%1;
      drop.position.set(x+.274+s*.135*u,y-.147-.287*u*u,.851-.412*u);
      drop.rotation.set(-.92,-s*.248,0);
      drop.scale.set(.82,2.413,.82).multiplyScalar(Math.sin(Math.PI*u));
    }
  });
}
