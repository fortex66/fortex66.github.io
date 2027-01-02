// The equipment mounts at y=0. The shop floor is 760 mm below that datum.
// Each frame transfers the load through feet aligned with its uprights.
export function buildChassis(id,b){
  const {box,cyl,satin,graphite,black,stainless}=b;
  const wet=id==='water'||id==='smartfarm';
  const tool=id==='g90'||id==='vision'||id==='process'||id==='countryman';
  const chassis=wet?'Pump skid':tool?'Tooling frame':'Instrument cabinet';
  for(const x of [-2.16,2.16])for(const z of [-.87,.87]){
    cyl(.136,.037,black,x,-.741,z);
    cyl(.119,.045,satin,x,-.703,z);
    cyl(.054,.117,stainless,x,-.636,z);
    box(.202,.076,.203,graphite,x,-.587,z);
    box(.143,.436,.143,wet?stainless:graphite,x,-.351,z);
  }
  // Keep the top plate exposed and flat where a jig or enclosure bolts down.
  box(4.8,.09,2.12,wet?stainless:tool?b.steel:b.satin,0,-.045,0);
  for(const s of [-1,1]){
    box(4.62,.094,.122,wet?b.steel:graphite,0,-.137,s*.956);
    box(.136,.098,1.83,graphite,2.24*s,-.139,0);
    for(const x of [-2.31,2.31])b.bolt(x,.003,.976*s,.037,'y');
  }
  if(wet)plumbing(b,id==='smartfarm');
  else if(tool)tooling(b,id);
  else instruments(b,id);
  services(b,wet);
  return chassis;
}

// Route the feeds into a recessed floor box behind the machine. The two
// vertical pipe runs on a wet skid are independent of the electrical feed.
function services(b,wet){
  const {box,tube,cyl,trim,satin,loom}=b;
  const x=wet?-1.59:.95;
  box(.82,.083,.405,trim,x,-.715,-1.313);
  box(.772,.034,.352,satin,x,-.663,-1.313);
  const feeds=wet?[b.stainless,b.blue,loom]:[loom,loom,b.cobalt];
  for(const [j,material] of feeds.entries()){
    const u=x+.221*(j-1),r=wet&&j<2?.057:.041;
    cyl(r*1.53,.086,trim,u,-.611,-1.306);
    cyl(r*1.32,.061,satin,u,-.561,-1.306);
    tube([[u,-.556,-1.306],[u,-.269,-1.294],[u,-.151,-1.176],[u,-.144,-.95]],r,material);
    cyl(r*1.45,.102,satin,u,-.145,-1.068).rotation.x=Math.PI/2;
  }
}

function instruments(b,id){
  const {box,cyl,bolt,black,graphite,satin,enamel,stainless}=b;
  const rack=id==='local-llm',test=id==='battery'||id==='embedded';
  box(4.59,.437,1.977,graphite,0,-.392,0);
  box(4.52,.052,1.96,black,0,-.608,0);
  for(const s of [-1,1]){
    box(.035,.371,1.86,enamel,2.295*s,-.392,0);
    box(.123,.423,.074,satin,2.226*s,-.37,1.012);
    for(let i=0;i<5;i++)box(.038,.023,.756,graphite,s*2.297,-.463+.045*i,-.463);
  }
  // Removable filter grilles, slide-out instrument trays and a recessed
  // mains disconnect. Only the test benches have double drawers.
  const bays=rack?3:2;
  const pitch=3.37/bays;
  for(let i=0;i<bays;i++){
    const x=-2.151+pitch*(i+.5);
    if(test&&i===0){
      for(const y of [-.296,-.493]){
        box(pitch-.031,.174,.084,enamel,x,y,1);
        box(.779,.078,.037,black,x,y,1.049);
        box(.71,.029,.063,stainless,x,y+.012,1.075);
      }
    }else{
      box(pitch-.036,.371,.072,rack?graphite:enamel,x,-.39,1.001);
      box(pitch-.35,.226,.021,black,x-.054,-.39,1.043);
      for(let n=0;n<4;n++){
        box(pitch-.362,.025,.034,rack?satin:b.steel,x-.054,-.458+.048*n,1.057).rotation.x=-.35;
      }
      box(.084,.168,.034,black,x+pitch*.5-.156,-.384,1.053);
      for(const v of [-1,1])bolt(x-pitch*.5+.064,-.39+v*.121,1.043,.022);
    }
  }
  box(.893,.371,.066,enamel,1.689,-.39,1.002);
  box(.294,.259,.042,b.yellow,1.552,-.39,1.059);
  cyl(.093,.073,b.black,1.552,-.39,1.083).rotation.x=Math.PI/2;
  box(.067,.166,.077,b.orange,1.552,-.39,1.136).rotation.z=.59;
  for(let j=0;j<2;j++)box(.27,.038,.015,satin,1.921,-.362-j*.079,1.042);
  if(id==='plc-ai'||rack||id==='embedded'){
    // Task lighting and a vertical cable chase behind the operator console.
    const top=rack?2.784:2.726;
    for(const x of [.363,2.321]){
      box(.116,top,.148,satin,x,top/2,-.284);
      box(.042,top,.026,graphite,x,top/2,-.209);
      box(.158,.127,.503,black,x,.069,-.393);
      box(.14,.143,.222,b.aluminum,x,top-.031,-.212);
      bolt(x,top-.032,-.099,.034);
    }
    box(1.862,.124,.19,graphite,1.341,top,-.206);
    box(1.8,.033,.115,b.light,1.341,top-.061,-.145);
    box(1.98,.245,.145,graphite,1.341,.308,-.392);
    box(1.784,.083,.042,satin,1.341,.327,-.312);
    for(const s of [-1,1]){
      const x=1.32+.131*s;
      b.tube([[x+s*.204,.327,-.246],[x+s*.24,.513,-.22],[x+s*.174,.85,-.18],[x,1.01,-.071]],.031,b.loom);
      cyl(.057,.106,satin,x+s*.204,.327,-.263).rotation.x=Math.PI/2;
    }
  }
}

function tooling(b,id){
  const {box,cyl,bolt,trim,black,satin,steel,blue,orange,loom,tube}=b;
  for(const s of [-1,1]){
    box(4.56,.093,.105,trim,0,-.559,s*.883);
    box(4.49,.032,.102,b.aluminum,0,-.121,s*.969);
    box(4.4,.034,.054,black,0,-.129,s*1.009);
    for(let k=-3;k<=3;k++)bolt(k*.648,-.127,s*1.034,.024);
    box(.11,.097,1.7,trim,2.16*s,-.559,0);
    box(.139,.389,.149,steel,s*.862,-.368,.876);
    // Covers terminate at the uprights on either side of the air manifold.
    box(1.124,.341,.104,b.cobalt,s*1.503,-.362,.902);
    box(.486,.08,.042,black,s*1.503,-.352,.969);
    for(const dx of [-.475,.475])bolt(s*1.503+dx,-.346,.953,.032);
  }
  box(1.572,.381,.043,trim,0,-.357,.309);
  box(1.557,.055,.454,satin,0,-.523,.612);
  box(1.23,.149,.188,satin,-.087,-.323,.647);
  for(let k=0;k<6;k++){
    const x=-.527+.183*k;
    box(.118,.12,.186,loom,x,-.316,.801);
    cyl(.039,.091,steel,x,-.315,.923).rotation.x=Math.PI/2;
    tube([[x,-.315,.947],[x,-.324,1.027],[x+.049,-.457,1.048],[x+.077,-.474,.694]],.024,k%2?blue:orange);
  }
  cyl(.112,.183,steel,.632,-.341,.844).rotation.x=Math.PI/2;
  cyl(.089,.024,b.enamel,.632,-.341,.945).rotation.x=Math.PI/2;
  box(.019,.098,.014,trim,.632,-.341,.964).rotation.z=-.68;
  if(id==='g90'||id==='countryman')return; // These machines have integral guards.
  const top=id==='vision'?2.473:2.283;
  const z=-.962;
  b.guard(4.542,top-.204,0,top*.5+.068,z);
  for(const s of [-1,1]){
    box(.109,top,.11,trim,2.268*s,top/2,z);
    box(.046,top-.204,.046,b.yellow,2.27*s,top/2,z+.059);
    box(.163,.091,.302,satin,2.268*s,.046,z+.07);
  }
  for(const y of [.121,top-.023])box(4.589,.103,.115,trim,0,y,z);
}

function plumbing(b,farm){
  const {box,cyl,tube,steel,stainless,trim,blue}=b;
  const pipe=farm?steel:blue;
  for(const s of [-1,1]){
    box(4.544,.1,.134,steel,0,-.547,s*.873);
    box(.125,.091,1.66,steel,2.166*s,-.542,0);
    box(.107,.446,.117,steel,s*.832,-.339,.873);
    box(.154,.123,.138,trim,s*1.58,-.462,.303);
  }
  // Supply and return loops sit behind the front spar on anti-vibration mounts.
  tube([[-1.56,-.041,.29],[-1.56,-.315,.29],[-1.421,-.367,.29],[1.42,-.367,.29],
    [1.56,-.315,.29],[1.56,-.041,.29]],.079,pipe);
  cyl(.057,3.76,stainless,0,-.252,-.432).rotation.z=Math.PI/2;
  for(const x of [-1.321,-.43,.43,1.321]){
    cyl(.128,.093,trim,x,-.367,.29).rotation.z=Math.PI/2;
    cyl(.134,.046,stainless,x,-.367,.29).rotation.z=Math.PI/2;
  }
  box(.58,.239,.43,trim,0,-.356,.355);
  cyl(.106,.291,steel,0,-.339,.624).rotation.x=Math.PI/2;
  box(.426,.064,.075,farm?blue:b.orange,0,-.338,.793).rotation.z=.328;
  if(!farm){
    // A separate stainless return leaves the process manifold accessible.
    for(const s of [-1,1]){
      const x=s*1.847;
      tube([[x,-.357,.29],[x,-.312,-.723],[x,.093,-.814],[x,1.087,-.818],
        [x,1.331,-.674],[x,1.347,-.31]],.067,steel);
      for(const h of [.066,.87])cyl(.104,.073,trim,x,h,-.815);
      cyl(.065,.36,pipe,s*1.706,-.357,.29).rotation.z=Math.PI/2;
    }
  }
}
