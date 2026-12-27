// Physical counterparts to the battery monitor, itinerary planner and farm
// marketplace. Each display sits on the same datum as the production skids.
export function buildStudyUnit(id,b){
  if(id==='battery')batteryBench(b);
  if(id==='journey')itinerary(b);
  if(id==='smartfarm')growingRack(b);
}

function batteryBench(b){
  const {box,cyl,tube,black,white,trim,steel,blue,light,green,orange}=b;
  // Exposed bus bars connect the rows of cylindrical cells.
  box(2.73,.19,1.58,trim,-.89,.095,.123);
  box(2.66,.075,1.53,steel,-.89,.223,.123);
  for(let col=0;col<5;col++){
    const x=-1.91+.51*col;
    for(const z of [-.375,.12,.615]){
      cyl(.229,1.016,blue,x,.762,z);
      cyl(.233,.103,white,x,1.205,z);
      cyl(.181,.071,black,x,1.302,z);
      cyl(.102,.095,steel,x,1.374,z);
    }
    box(.133,.044,.147,steel,x,1.431,.12);
  }
  for(const z of [-.375,.615])box(2.22,.044,.141,orange,-.89,1.431,z);
  // A large battery gauge remains readable behind the cells.
  for(const x of [-1.8,.07])box(.106,2,.121,steel,x,1,-.791);
  box(2.55,1.084,.187,white,-.865,2.182,-.761);
  box(2.42,.951,.04,black,-.865,2.18,-.654);
  box(1.85,.613,.026,light,-.925,2.18,-.626);
  box(.112,.26,.024,light,.052,2.18,-.626);
  box(1.743,.504,.024,trim,-.925,2.18,-.605);
  const level=box(1,.412,.021,green,0,2.18,-.584);
  for(let i=1;i<10;i++)box(.026,.424,.011,trim,-1.75+.165*i,2.18,-.565);
  const edge=b.glow(0,2.18,-.539,.751,0x66ffdd);

  // Bidirectional power supply, isolated connectors and paired HV leads.
  box(1.298,2.411,1.297,white,1.531,1.206,-.144);
  box(1.16,2.27,.073,trim,1.531,1.206,.506);
  const meters=[];
  for(const y of [1.22,1.65,2.08]){
    box(1.104,.383,.09,steel,1.531,y,.581);
    box(.685,.244,.051,black,1.401,y,.643);
    meters.push(box(1,.112,.028,green,1.36,y,.674));
    cyl(.102,.087,trim,1.92,y,.651).rotation.x=Math.PI/2;
  }
  for(const x of [1.301,1.781]){
    cyl(.151,.175,black,x,.722,.624).rotation.x=Math.PI/2;
    cyl(.122,.071,orange,x,.722,.721).rotation.x=Math.PI/2;
  }
  const lead=tube([[1.301,.722,.742],[1.212,.712,.856],[.761,.693,.74],[.532,1.317,.627],[.129,1.43,.615]],.07,orange);
  tube([[1.781,.722,.742],[1.72,.33,.856],[.737,.311,.77],[.593,1.269,-.272],[.129,1.43,-.375]],.07,orange);
  const path=lead.geometry.parameters.path;
  const current=[0,1,2].map(()=>b.sphere(.104,light,0,0,0));
  const tracer=b.glow(0,0,0,.581,0x62ffdb);
  b.moving('Charge and discharge instruments',level,...meters,...current);
  // Follow the eight-second charge and discharge halves of the opposite
  // BMS display. Current moves along the lead and across the front bus.
  b.animate(t=>{
    const phase=t%16/16,charging=phase<.5;
    const soc=.62+.06*(1-Math.cos(phase*2*Math.PI));
    level.material=charging?green:b.cyan;
    level.scale.x=1.65*soc;
    level.position.x=-1.75+level.scale.x/2;
    edge.position.x=-1.75+level.scale.x;
    edge.material.opacity=.35+.22*Math.sin(t*4);
    meters.forEach((bar,i)=>{
      bar.material=level.material;
      bar.scale.x=.374+.227*Math.sin(t*3.8-i*1.72);
      bar.position.x=1.094+bar.scale.x/2;
    });
    current.forEach((dot,i)=>{
      const u=(t*.5+i/3)%1;
      const f=charging?u:1-u;
      if(f<.5)path.getPointAt(2*f,dot.position);
      else dot.position.set(.129-4.08*(f-.5),1.43,.615);
      dot.material=level.material;
      dot.scale.setScalar(Math.min(1,f*18,(1-f)*18));
    });
    tracer.position.copy(current[0].position);
    tracer.material.opacity=.85*current[0].scale.x;
  });
}

function itinerary(b){
  const {box,cyl,ring,tube,steel,trim,blue,white,cyan,light,red,amber}=b;
  box(4.55,.163,1.82,trim,0,.082,0);
  box(4.441,.064,1.73,blue,0,.194,0);
  box(4.361,.054,.88,steel,0,.249,-.372);
  // A miniature skyline and observation tower behind the raised route.
  for(const [x,h] of [[-1.785,.657],[-1.281,1.25],[-.785,.912],[.562,.752],[1.056,1.091],[1.571,.579]]){
    box(.405,h,.471,white,x,.275+h/2,-.387);
    for(let j=0;j<Math.floor(h/.21);j++){
      box(.341,.099,.036,trim,x,.39+j*.21,-.143);
    }
  }
  cyl(.144,1.702,white,-.126,1.124,-.42);
  cyl(.363,.101,white,-.126,1.927,-.42);
  cyl(.324,.238,trim,-.126,2.063,-.42);
  cyl(.334,.054,cyan,-.126,2.091,-.42);
  cyl(.363,.081,white,-.126,2.217,-.42);
  cyl(.044,.505,steel,-.126,2.509,-.42);
  cyl(.061,.072,red,-.126,2.777,-.42);

  const route=tube([[-1.575,.272,.496],[-1.05,.272,.225],[-.29,.272,.706],[.392,.272,.684],[1.014,.272,.227],[1.485,.272,.462]],.049,cyan);
  const pins=[];
  // Teardrop pins with a bright inset face stand clear of the skyline.
  for(const [x,z,size,color] of [[-1.575,.496,.77,amber],[1.485,.462,1,red]]){
    cyl(.235,.084,light,x,.27,z);
    const y=.337+1.286*size;
    pins.push(b.glow(x,y,z+.124,1.42,x<0?0xffb132:0xff493e));
    ring(.446*size,.161*size,color,x,y,z);
    cyl(.31*size,.142,light,x,y,z).rotation.x=Math.PI/2;
    tube([[x-.411*size,y-.186*size,z],[x-.226*size,y-.691*size,z],[x,.347,z],[x+.226*size,y-.691*size,z],[x+.411*size,y-.186*size,z]],.128*size,color);
  }
  // The aircraft follows a raised arc while its map marker reports the
  // same progress on the winding route below. Reverse on every return leg.
  const fuselage=b.sphere(.111,white,0,0,0);
  fuselage.scale.set(4.89,1.08,1);
  const fin=box(.153,.225,.057,b.blue,-.404,.131,0);
  fin.rotation.z=.397;
  const jet=b.rigid('Itinerary flight',fuselage,fin,
    box(.174,.041,.442,white,-.363,.017,0),
    box(.124,.044,.158,trim,.371,.074,0),
    ...[-1,1].flatMap(s=>{
      const wing=box(.21,.057,.479,white,-.039,.01,.265*s);
      wing.rotation.y=-s*.408;
      const nacelle=cyl(.071,.215,b.blue,.077,-.058,.246*s);
      nacelle.rotation.z=Math.PI/2;
      return [wing,nacelle];
    }));
  const marker=b.sphere(.126,amber,0,0,0);
  b.moving('Itinerary marker',marker);
  const track=route.geometry.parameters.path;
  b.animate(t=>{
    const leg=(t+.94)%6.8/3.4,outbound=leg<1;
    const f=.5-.5*Math.cos(leg*Math.PI);
    const direction=outbound?1:-1;
    track.getPointAt(f,marker.position);
    marker.position.y+=.108;
    const altitude=4*f*(1-f);
    // Clear both marker rims, pitching the nose along the arc tangent.
    const rise=.425,bow=.26;
    jet.position.set(-1.575+3.06*f,1.986+rise*f+bow*altitude,.428);
    jet.rotation.set(.457,outbound?0:Math.PI,direction*Math.atan((rise+4*bow*(1-2*f))/3.06),'YXZ');
    jet.scale.setScalar(Math.min(1,altitude*3.2));
    pins[0].material.opacity=.976*(1-f)**4;
    pins[1].material.opacity=.976*f**4;
  });
}

function growingRack(b){
  const {box,cyl,sphere,trim,white,steel,blue,light,plant}=b;
  for(const x of [-2.181,1.387])for(const z of [-.764,.745]){
    box(.115,2.716,.112,steel,x,1.358,z);
  }
  // Feed and return standpipes, three grow trays and their light bars.
  for(const z of [-.49,.469])cyl(.088,2.384,blue,1.791,1.192,z);
  box(.75,.612,1.458,trim,1.848,.306,0);
  box(.632,.429,.056,blue,1.847,.302,.741);
  for(let row=0;row<3;row++){
    const y=.129+.849*row;
    box(3.634,.158,1.414,white,-.393,y,0);
    box(3.376,.04,1.173,trim,-.393,y+.086,0);
    for(const z of [-.49,.469])cyl(.062,.439,blue,1.591,y,z).rotation.z=Math.PI/2;
    box(3.647,.103,1.489,steel,-.393,y+.8,0);
    box(3.418,.061,.177,light,-.393,y+.724,.567);
    for(let i=0;i<5;i++){
      const x=-1.719+.663*i;
      const z=(i+row)%2?.216:-.086;
      cyl(.201,.137,white,x,y+.149,z);
      cyl(.179,.012,trim,x,y+.221,z);
      plant(x,y+.225,z,row*5+i,1.07);
    }
  }

  // A travelling mast takes one spray head along each bed. The three
  // nozzles discharge into the crop in staggered pairs of falling drops.
  const mast=[box(.124,2.386,.106,trim,0,1.393,.792)];
  const drops=[],mist=[];
  for(const y of [.194,2.601]){
    box(3.61,.065,.084,steel,-.393,y,.794);
    mast.push(box(.397,.171,.194,white,0,y,.796),
      box(.258,.109,.052,b.cobalt,0,y,.912));
  }
  mast.push(box(.057,2.14,.03,b.yellow,0,1.394,.853));
  for(let row=0;row<3;row++){
    const y=.73+.849*row;
    mast.push(box(.426,.094,.112,white,.136,y,.793),
      cyl(.084,.112,b.blue,.283,y-.073,.771));
    mist.push(b.glow(0,y-.273,.643,.713,0x7ceaff));
    for(const s of [-1,1]){
      drops.push({s,y,row,drop:sphere(.048,b.cyan,0,0,0)});
    }
  }
  const sprayer=b.rigid('Irrigation carriage',...mast);
  b.moving('Nutrient spray',...drops.map(d=>d.drop));
  b.animate(t=>{
    const x=-.542+1.301*Math.sin(t*1.437);
    sprayer.position.x=x;
    mist.forEach((glow,i)=>{
      glow.position.x=x+.283;
      glow.material.opacity=.552+.208*Math.sin(8*t-i);
    });
    for(const {s,y,row,drop} of drops){
      const u=(2.69*t+.17*row+(s>0?.5:0))%1;
      drop.position.set(x+.283+s*.135*u,y-.132-.293*u*u,.766-.412*u);
      drop.rotation.set(-.92,-s*.248,0);
      drop.scale.set(.82,2.413,.82).multiplyScalar(Math.sin(Math.PI*u));
    }
  });
}
