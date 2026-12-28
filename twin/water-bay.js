import * as THREE from '../vendor/three.module.min.js';

// Reflect long windows and ceiling strips in the brushed vessels and elbows.
// A small local matcap avoids a cube map pass for the polished surfaces.
function stainless(){
  const n=160, pixels=new Uint8ClampedArray(n*n*4);
  const strip=(p,w)=>Math.exp(-((p/w)**2));
  for(let i=0;i<n*n;i++){
    let x=2*((i%n+.5)/n)-1, y=2*((Math.floor(i/n)+.5)/n)-1;
    const d=Math.max(1,Math.hypot(x,y)/.998);
    x/=d;y/=d;
    const z=Math.sqrt(1-x*x-y*y);
    const a=2*x*z, b=2*y*z;
    const room=111+34*y+15*z+14*Math.sin(13*x)+8*Math.cos(23*x)
        +97*strip(x+.58,.085)+70*strip(x-.26,.18)+67*strip(x-.76,.071)
        -43*strip(x+.17,.08)-49*strip(x-.51,.072)
        +98*strip(b-.61-.09*a,.087)+88*strip(b-.83+.044*a,.041)
        +54*strip(b+.42,.047)-51*strip(b+.197,.068)+57*(1-z)**3;
    pixels.set([room*.956,room*.976,room*1.038,255],4*i);
  }
  const map=new THREE.DataTexture(new Uint8Array(pixels.buffer),n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return new THREE.MeshMatcapMaterial({matcap:map,toneMapped:false});
}

function fittings(parent,kit){
  const {geom,mesh,standard}=kit;
  const chrome=stainless(), blue=standard(0x075abe,.44,.26);
  const yellow=standard(0xffb910,.12,.32),red=standard(0xbe1924,.18,.33);
  const cyan=new THREE.MeshBasicMaterial({color:0x35d8ff,toneMapped:false});
  const green=new THREE.MeshBasicMaterial({color:0x65ff89,toneMapped:false});
  const cube=geom('skid-box',()=>new THREE.BoxGeometry(1,1,1));
  function box(m,x,y,z,w,h,d){
    const part=mesh(parent,cube,m,x,y,z);
    part.scale.set(w,h,d);return part;
  }
  function rod(m,x,y,z,r,length,axis='y',segments=14){
    const shape=geom('skid-rod-'+segments,()=>new THREE.CylinderGeometry(1,1,1,segments));
    const part=mesh(parent,shape,m,x,y,z);
    part.scale.set(r,length,r);
    if(axis==='x')part.rotation.z=Math.PI/2;
    if(axis==='z')part.rotation.x=Math.PI/2;
    return part;
  }
  // Straight extrusions and tangent quarter turns keep long pipe runs crisp.
  function pipe(radius,points,material=chrome){
    const nodes=points.map(p=>new THREE.Vector3(...p));
    let start=nodes[0];
    function straight(end){
      const delta=end.clone().sub(start);
      const mid=start.clone().lerp(end,.5);
      rod(material,mid.x,mid.y,mid.z,radius,delta.length(),
        delta.x?'x':delta.y?'y':'z');
    }
    for(let i=1;i<nodes.length-1;i++){
      const p=nodes[i], next=nodes[i+1];
      const r=Math.min(radius*1.96,start.distanceTo(p)*.44,next.distanceTo(p)*.44);
      const u=p.clone().sub(next).normalize(),v=p.clone().sub(start).normalize();
      const a=p.clone().addScaledVector(v,-r);
      straight(a);
      const center=a.clone().addScaledVector(u,-r);
      const elbow=geom('skid-elbow-'+r+'-'+radius,()=>new THREE.TorusGeometry(r,radius,14,8,Math.PI/2));
      const bend=mesh(parent,elbow,material,...center.toArray());
      bend.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u,v,u.clone().cross(v)));
      start=p.clone().addScaledVector(u,-r);
    }
    straight(nodes.at(-1));
  }
  return {parent,...kit,chrome,blue,yellow,red,cyan,green,box,rod,pipe};
}

function serviceDeck(k){
  const {box,trim,steel,aluminum,yellow}=k;
  box(trim,-.48,.688,-.696,5.987,.115,2.44);
  box(aluminum,-.48,.767,-.695,6.015,.067,2.478);
  for(const z of [-1.818,.438])for(const x of [-3.295,-2.582,-1.348,.038,1.459,2.411]){
    box(steel,x,.349,z,.084,.692,.084);
    box(trim,x,.028,z,.163,.054,.163);
  }
  // Raised edge of the grated catwalk and a two-rail safety barrier.
  for(let i=0;i<68;i++)box(steel,-3.417+i*.088,.808,.242,.051,.016,.481);
  for(const y of [1.13,1.545])box(yellow,-.083,y,.534,5.096,.038,.038);
  for(let i=0;i<9;i++){
    const x=-2.613+i*.634;
    box(yellow,x,1.163,.534,.042,.807,.042);
    box(yellow,x,.806,.534,.091,.1,.068);
  }
  for(const x of [-3.444,-2.613]){
    box(steel,x,.429,1.068,.063,1.314,.108).rotation.x=-.948;
    for(const [y,z] of [[.984,1.588],[1.544,.527]])box(yellow,x,y-.376,z,.04,.789,.04);
    for(const y of [1.272,.893])box(yellow,x,y,1.056,.039,.04,1.202).rotation.x=.488;
  }
  for(let i=0;i<4;i++){
    const y=.176+i*.166, z=1.503-i*.253;
    box(aluminum,-3.028,y,z,.794,.047,.232);
    box(trim,-3.028,y-.011,z+.115,.783,.029,.015);
  }
  box(trim,-.425,.049,.903,4.422,.098,.724);
  box(steel,-.425,.102,.903,4.422,.022,.739);
}

function vessels(g,k){
  const {chrome,blue,trim,steel,rod,box,mesh,geom,cyan}=k;
  const gauges=[];
  const skin=geom('process-vessel',()=>{
    const profile=[[0,.875],[.341,.89],[.533,.93],[.62,.991],[.655,1.036],
      [.672,1.11],[.672,2.828],[.666,2.878],[.642,2.932],[.59,2.98],
      [.51,3.03],[.42,3.072],[.293,3.109],[.166,3.135],[0,3.14]];
    return new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),48);
  });
  for(const x of [-1.931,-.35,1.231]){
    const z=-1.101;
    // The three bodies are independent meshes. All smaller fittings are batched.
    const tank=mesh(g,skin,chrome,x,0,z);
    tank.name='water-treatment-vessel';
    for(const y of [1.105,2.831]){
      rod(trim,x,y,z,.675,.019,'y',40);
      rod(chrome,x,y+.014,z,.678,.018,'y',40);
    }
    for(const dx of [-.399,.399])for(const dz of [-.275,.275])
      rod(steel,x+dx,.895,z+dz,.063,.19);
    rod(chrome,x,3.159,z,.153,.091);
    rod(steel,x,3.206,z,.211,.054);
    rod(chrome,x,3.243,z,.213,.029);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      rod(steel,x+.182*Math.cos(a),3.269,z+.182*Math.sin(a),.017,.025,'y',6);
    }
    rod(chrome,x+.336,3.092,z-.109,.048,.216);
    rod(blue,x+.336,3.192,z-.109,.079,.04);
    // Mechanical level glasses stay synchronized with the operator display.
    box(steel,x,2.032,-.419,.094,1.13,.067);
    box(trim,x,2.032,-.378,.062,1.083,.025);
    for(const y of [1.467,2.597]){
      rod(chrome,x,y,-.405,.058,.12,'z');
      rod(trim,x,y,-.342,.027,.017,'z');
    }
    for(let i=0;i<=10;i++)box(steel,x+.021,1.528+i*.10,-.36,.019,.01,.009);
    const level=mesh(g,geom('level-glass',()=>new THREE.BoxGeometry(.021,1,.012)),cyan,x,2,-.36);
    level.name='tank-level-indicator';gauges.push(level);
  }
  return gauges;
}

function plumbing(k){
  const {geom,mesh,box,rod,pipe,blue,chrome,trim,steel,shell}=k;
  function flange(x,y,z,axis){
    rod(blue,x,y,z,.132,.114,axis,22);
    rod(trim,x,y,z,.135,.017,axis,22);
    for(const sign of [-1,1])rod(chrome,x+(axis==='x'?sign*.065:0),y+(axis==='y'?sign*.065:0),z,.093,.022,axis);
  }
  function valve(x,y,z){
    rod(blue,x,y,z,.109,.229);
    for(const side of [-1,1])rod(chrome,x,y+side*.118,z,.129,.035);
    rod(chrome,x,y,z+.114,.049,.171,'z');
    rod(blue,x,y,z+.207,.039,.057,'z');
    const hand=geom('process-valve',()=>new THREE.TorusGeometry(.132,.017,6,20));
    mesh(k.parent,hand,blue,x,y,z+.222);
    for(let i=0;i<3;i++)box(blue,x,y,z+.222,.251,.019,.021).rotation.z=i*Math.PI/3;
    rod(chrome,x,y,z+.247,.024,.026,'z');
  }
  function dial(x,y,z){
    rod(steel,x,y-.142,z,.018,.278);
    rod(chrome,x,y,z,.101,.094,'z',22);
    rod(shell,x,y,z+.049,.085,.01,'z',22);
    box(trim,x+.016,y+.01,z+.058,.1,.009,.006).rotation.z=.638;
    for(let i=0;i<7;i++){
      const a=i*Math.PI/6;
      box(trim,x+.066*Math.cos(a),y+.066*Math.sin(a),z+.058,.013,.006,.006).rotation.z=a;
    }
  }
  pipe(.076,[[-1.931,3.226,-1.101],[-1.931,3.58,-1.101],[-1.139,3.58,-1.101],
    [-1.139,3.58,-.125],[-1.139,.887,-.125],[-1.139,.887,-.955]]);
  flange(-1.604,3.58,-1.101,'x');flange(-1.139,3.118,-.125,'y');
  valve(-1.139,2.176,-.125);
  pipe(.079,[[-.35,3.226,-1.101],[-.35,3.759,-1.101],[2.496,3.759,-1.101],
    [2.496,.449,-1.101],[1.231,.449,-1.101],[1.231,.93,-1.101]]);
  flange(.052,3.759,-1.101,'x');flange(1.853,3.759,-1.101,'x');
  pipe(.077,[[1.231,3.226,-1.101],[1.231,3.54,-1.101],[1.231,3.54,-.394],
    [2.207,3.54,-.394],[2.207,.231,-.394],[1.344,.231,-.394]]);
  flange(2.207,3.082,-.394,'y');dial(1.977,2.802,-.394);
  rod(chrome,2.084,2.542,-.394,.028,.252,'x');
  pipe(.06,[[-2.535,2.716,-1.101],[-2.834,2.716,-1.101],[-2.834,.445,-1.101],[-1.931,.445,-1.101],[-1.931,.959,-1.101]]);
  valve(-2.834,2.133,-1.101);
  for(const [i,x] of [-1.932,-.691].entries()){
    const z=.916;
    box(steel,x,.156,z,.765,.096,.504);
    box(blue,x,.227,z,.536,.067,.352);
    rod(blue,x-.108,.397,z,.153,.445,'x',22);
    rod(blue,x-.339,.397,z,.166,.074,'x',22);
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7;
      box(blue,x-.116,.397+.154*Math.cos(a),z+.154*Math.sin(a),.358,.036,.017).rotation.x=a;
    }
    rod(trim,x+.123,.397,z,.161,.042,'x');
    rod(blue,x+.204,.397,z,.19,.153,'x',22);
    rod(chrome,x+.296,.397,z,.104,.034,'x');
    rod(chrome,x+.216,.597,z,.068,.162);
    rod(steel,x+.216,.68,z,.1,.032);
    if(i===0){
      pipe(.069,[[x+.287,.397,z],[x+.584,.397,z],[x+.584,1.928,z],[x+.584,1.928,-.12],[-1.139,1.928,-.12]]);
      valve(x+.584,1.267,z);
      dial(x+.584,2.123,z-.263);
    }else{
      pipe(.069,[[x+.287,.397,z],[x+.651,.397,z],[x+.651,.188,z],[x+.651,.188,-1.101],[-.35,.188,-1.101],[-.35,.958,-1.101]]);
    }
  }
}

// A compact piping diagram with a shared header, three level columns and
// scrolling trend. The instruments and the display sample the same cycle.
function diagram(c,t,levels){
  const line=(color,width,...points)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.stroke();
  };
  const fill=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const water='#34deff',silver='#cbeafb';
  fill('#051825',0,0,768,512);
  fill('#0a2335',16,16,736,347);
  c.lineJoin='round';
  line(silver,5,50,51,710,51,710,328,51,328,51,284);
  for(const x of [247,493])for(const y of [51,328]){
    fill('#0a2335',x-16,y-16,32,32);
    line(water,4,x-13,y-11,x+13,y+11,x+13,y-11,x-13,y+11,x-13,y-11);
  }
  for(const [i,x] of [148,374,598].entries()){
    line(silver,5,x,51,x,328);
    for(const y of [51,328])fill(water,x-7,y-7,14,14);
    const gradient=c.createLinearGradient(x-49,0,x+49,0);
    gradient.addColorStop(0,'#213a4b');gradient.addColorStop(.48,'#42627a');gradient.addColorStop(1,'#122c40');
    c.beginPath();c.roundRect(x-49,101,98,175,21);
    c.fillStyle=gradient;c.fill();c.strokeStyle=silver;c.lineWidth=4;c.stroke();
    const height=levels[i]*154;
    fill('#08b9df',x-42,267-height,84,height);
    fill(water,x-42,267-height,84,5);
    c.fillStyle='white';c.font='bold 23px monospace';c.textAlign='center';
    c.fillText(Math.round(levels[i]*100)+'%',x,238);
  }
  const cursor=(t*112)%660;
  fill(water,49+cursor,46,17,10);fill(water,695-cursor,323,17,10);
  fill('#081e2f',17,380,734,117);
  for(let i=0;i<=20;i++)fill('#205268',17+i*36.6,380,1.75,117);
  for(let i=0;i<=4;i++)fill('#205268',17,380+i*29,733,1.6);
  const trend=[];
  for(let i=0;i<=144;i++){
    const x=i*.187+t*1.533;
    trend.push(20+i*5.05,438+Math.sin(x)*17+Math.cos(x*.454)*8+Math.sin(x*.297)*9);
  }
  line(water,4,...trend);
}

function remote(c){
  c.fillStyle='#072d40';c.fillRect(0,0,320,240);
  c.fillStyle='#98efec';c.font='bold 22px monospace';c.fillText('REMOTE',20,35);
  c.fillStyle='#58e896';c.fillRect(280,17,17,17);
  c.fillStyle='#487f8f';c.fillRect(20,110,275,7);c.fillRect(157,90,7,79);
  for(const x of [23,129,235]){
    c.fillStyle='#22c692';c.fillRect(x,73,63,66);
    c.fillStyle='#114951';c.fillRect(x+9,82,45,47);
    c.fillStyle='#80e1d8';c.fillRect(x+11,111,41,15);
  }
  c.fillStyle='#2a8193';c.fillRect(21,168,279,48);
  c.fillStyle='#e3feff';c.fillText('PUMPS  /  AUTO',58,199);
}

function consoleBay(g,k) {
  const {parent,rod,box,steel,trim,graphite,aluminum,black,shell,rounded,green,blue,yellow,red,texture,mesh,geom}=k;
  function panel(name,x,y,z,w,h,draw){
    const node=new THREE.Group();
    node.name=name;node.position.set(x,y,z);g.add(node);
    const large=w>1;
    const map=texture(draw,large?768:320,large?512:240);
    const border=large?.099:.061;
    rounded(parent,w+border,h+border,.118,graphite,x,y,z-.068,.03);
    box(black,x,y,z-.006,w+border*.64,h+border*.64,.013);
    const front=mesh(node,geom('operator-screen',()=>new THREE.PlaneGeometry()),
      new THREE.MeshBasicMaterial({map,toneMapped:false}),0,0,.002);
    front.scale.set(w,h,1);
    front.castShadow=false;
    return map;
  }
  // Standalone supervisory workstation and companion terminal.
  box(steel,.971,.036,1.36,1.003,.072,.588);
  box(aluminum,.971,.477,1.365,.768,.851,.436);
  box(shell,1.028,.963,1.45,2.117,.119,.877);
  box(graphite,.999,1.061,1.041,.185,.116,.154);
  box(black,.932,1.054,1.588,.945,.056,.243);
  for(let i=0;i<4;i++)for(let j=0;j<13;j++)
    box(graphite,.518+.069*j,1.089,1.51+i*.052,.06,.022,.045);
  rounded(parent,.125,.066,.159,trim,1.681,1.055,1.581,.024);
  const display=panel('scada-supervisory-monitor',.998,1.845,1.169,1.976,1.331,()=>{});
  box(steel,2.318,.922,.59,.171,1.813,.138);
  box(steel,2.315,.074,.579,.41,.144,.376);
  box(shell,2.317,1.652,.586,.454,.744,.153);
  panel('remote-control-terminal',2.316,1.865,.789,.486,.398,remote);

  const x=3.049;
  box(trim,x,.067,.405,.922,.134,.765);
  box(shell,x,1.471,.368,.948,2.686,.781);
  box(trim,x,1.469,.762,.902,2.557,.024);
  box(shell,x,1.47,.784,.874,2.525,.038);
  box(black,x+.031,2.065,.808,.668,.982,.036);
  box(trim,x+.031,2.054,.829,.579,.824,.027);
  for(let i=0;i<6;i++){
    const px=x-.203+i*.093;
    box(graphite,px,2.203,.849,.085,.323,.059);
    box(steel,px,2.171,.883,.062,.133,.011);
    box(green,px,2.298,.888,.064,.026,.009);
    box(blue,px,1.999,.845,.024,.099,.022);
    box(blue,px,1.736,.844,.022,.137,.017);
    box(black,px,1.879,.862,.079,.148,.032);
    box(aluminum,px,1.905,.88,.042,.05,.013);
  }
  box(steel,x+.032,1.972,.866,.598,.045,.037);
  box(black,x-.351,1.346,.839,.052,.288,.063);
  for(let i=0;i<9;i++){
    box(trim,x,.335+i*.031,.811,.484,.016,.022);
    box(trim,x+.475,.327+i*.033,.445,.021,.015,.39);
  }
  for(const [px,y,z] of [[x+.126,1.338,.841],[2.319,1.428,.699]]){
    box(yellow,px,y,z,.193,.19,.078);
    rod(black,px,y,z+.052,.065,.048,'z');
    rod(red,px,y,z+.089,.058,.055,'z');
    rod(red,px,y,z+.128,.076,.04,'z',20);
  }
  return display;
}

export function buildWaterBay(g,kit) {
  g.userData.equipment='remote-water-treatment-scada';
  const fixed=new THREE.Group();
  fixed.name='Treatment skid';
  g.add(fixed);
  const k=fittings(fixed,kit);
  serviceDeck(k);
  const levels=vessels(g,k);
  plumbing(k);
  const display=consoleBay(g,k);
  kit.batchStatic(fixed);
  const ctx=display.image.getContext('2d');
  let last=-1;
  function update(t){
    // Only refresh the console at an instrument-like rate.
    const sample=Math.floor(t*8);
    if(sample===last)return;
    last=sample;
    const now=sample/8;
    const values=[.56+.06*Math.sin(now*.25),.73+.06*Math.sin(now*.25+.8),.43+.04*Math.sin(now*.25+1.8)];
    levels.forEach((gauge,i)=>{
      gauge.scale.y=values[i];
      gauge.position.y=1.53+values[i]*.5;
    });
    diagram(ctx,now,values);
    display.needsUpdate=true;
  }
  update(0);
  return update;
}
