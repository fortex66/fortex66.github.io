import * as THREE from '../vendor/three.module.min.js';

// A car travels nose-first down -X. The aisle-facing face of both fixtures
// stays open. Repeated stations share the baked frame and robot geometries.
const templates=new WeakMap();
const white=new THREE.MeshBasicMaterial({color:0xf5fcff,toneMapped:false});
const green=new THREE.MeshBasicMaterial({color:0x44ff8c,toneMapped:false});
const amber=new THREE.MeshBasicMaterial({color:0xffac19,toneMapped:false});
const halfPi=Math.PI/2;
const shoulderY=1.34, upper=1.44, lower=1.31;
const mounts=[[-1.04,2.70],[1.04,-2.70]];

function meshScreen() {
  const pixels=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++)pixels.set([18,27,37,(i%32<3||i<96)?255:0],i*4);
  const map=new THREE.DataTexture(pixels,32,32);
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.wrapT=map.wrapS=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return new THREE.MeshBasicMaterial({map,alphaTest:.36,side:THREE.DoubleSide,toneMapped:false});
}

function tools(kit) {
  const {mesh,geom,standard}=kit;
  const cube=geom('line-component',()=>new THREE.BoxGeometry(1,1,1));
  const hub=geom('line-motor',()=>new THREE.CylinderGeometry(1,1,1,18));
  const screen=meshScreen();
  function box(g,m,x,y,z,w,h,d) {
    const piece=mesh(g,cube,m,x,y,z);
    piece.scale.set(w,h,d);
    return piece;
  }
  function disk(g,m,x,y,z,r,h,side=false) {
    const piece=mesh(g,hub,m,x,y,z);
    piece.scale.set(r,h,r);
    if(side)piece.rotation.x=halfPi;
    return piece;
  }
  function cable(g,key,m,r,...points) {
    const shape=geom('harness-'+key,()=>new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),14,r,6));
    mesh(g,shape,m);
  }
  return {...kit,box,disk,cable,screen,blue:standard(0x125eb1,.55,.22),yellow:standard(0xffbe19,.18,.36)};
}

function fence(g,k,x,z,width,count,side=false) {
  const {geom,mesh,box,trim,yellow,screen,steel}=k;
  const panel=new THREE.Group();
  panel.position.set(x,0,z);
  if(side)panel.rotation.y=halfPi;
  g.add(panel);
  const screenGeo=geom('fence-section-'+width,()=>{
    const geometry=new THREE.PlaneGeometry(width,1.83);
    const uv=geometry.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/.099,uv.getY(i)*18);
    return geometry;
  });
  mesh(panel,screenGeo,screen,0,1.045,0).castShadow=false;
  for(const h of [.124,1.051,1.967])box(panel,trim,0,h,0,width,.046,.067);
  for(let i=0;i<=count;i++){
    const dx=width*(i/count-.5);
    box(panel,trim,dx,1.023,0,.069,2,.086);
    box(panel,steel,dx,.047,0,.178,.093,.176);
    if(i===0||i===count){
      box(panel,yellow,dx,1.052,0,.095,1.979,.096);
      box(panel,trim,dx,2.047,0,.1,.042,.1);
    }
  }
}

function controls(g,k,x,z) {
  const {box,steel,shell,trim,light,orange,disk}=k;
  const cabinet=new THREE.Group();
  cabinet.position.set(x,0,z);
  cabinet.rotation.y=-1.24;
  g.add(cabinet);
  box(cabinet,trim,0,.082,0,1.35,.164,.742);
  box(cabinet,shell,0,1.216,0,1.476,2.117,.78);
  box(cabinet,trim,0,1.189,.392,1.427,2.035,.025);
  for(const sign of [-1,1]){
    box(cabinet,shell,.355*sign,1.19,.412,.696,2.004,.035);
    box(cabinet,trim,.056*sign,1.17,.442,.022,.224,.036);
    for(const y of [.364,2.037])box(cabinet,steel,.684*sign,y,.442,.037,.127,.034);
    for(let j=0;j<6;j++)box(cabinet,steel,.369*sign,.357+j*.04,.435,.444,.017,.015);
  }
  box(cabinet,trim,-.344,1.733,.467,.58,.445,.112);
  box(cabinet,steel,-.344,1.733,.529,.527,.373,.018);
  box(cabinet,trim,-.344,1.753,.545,.465,.26,.028);
  for(let j=0;j<3;j++){
    box(cabinet,j===0?green:light,-.402+j*.021,1.813-j*.063,.56,.27+j*.042,.022,.007);
    box(cabinet,j===2?orange:shell,-.495+j*.079,1.586,.548,.053,.041,.031);
  }
  box(cabinet,k.yellow,.316,1.309,.442,.161,.16,.035);
  disk(cabinet,trim,.316,1.309,.476,.053,.057,true);
  disk(cabinet,steel,-.59,2.451,.18,.028,.359);
  disk(cabinet,trim,-.59,2.797,.18,.083,.413);
  for(const [i,m] of [green,amber,orange].entries())disk(cabinet,m,-.59,2.679+i*.119,.18,.087,.105);
}

// The front is free of cross braces. A rear spine feeds both tool heads.
function steelwork(g,k) {
  const {box,disk,cable,trim,steel,blue,aluminum,yellow,shell}=k;
  fence(g,k,3.323,0,8.43,5,true);
  fence(g,k,0,-4.266,6.647,4);
  fence(g,k,2.16,4.273,2.3,2);
  fence(g,k,-3.325,-3.324,1.782,1,true);
  for(const x of [-2.869,2.869]){
    for(const z of [-3.89,3.89]){
      box(g,trim,x,.068,z,.442,.134,.406);
      box(g,aluminum,x,2.019,z,.169,3.924,.17);
      box(g,trim,x-.087,2.033,z,.011,3.798,.024);
      box(g,yellow,x,.46,z,.206,.79,.212);
      box(g,steel,x,3.962,z,.344,.346,.316);
      for(const dy of [-.088,.088])box(g,trim,x-.181,3.963+dy,z,.027,.042,.043);
    }
    box(g,aluminum,x,4.048,0,.236,.195,8.279);
    box(g,blue,x,4.149,0,.244,.081,8.27);
    box(g,steel,x,3.939,0,.236,.035,8.239);
    box(g,trim,x,4.207,0,.154,.052,7.956);
    for(let j=-4;j<=4;j++)box(g,aluminum,x,4.215,j*.959,.172,.067,.031);
    for(const z of [-1.402,1.402]) {
      box(g,trim,x,3.917,z,.152,.064,1.838);
      box(g,white,x,3.875,z,.155,.045,1.695);
    }
  }
  for(const z of [-3.89,3.89]){
    box(g,aluminum,0,3.986,z,5.731,.175,.17);
    box(g,trim,0,4.097,z,5.682,.048,.084);
    box(g,blue,0,4.142,z,5.781,.045,.14);
  }
  cable(g,'feed',trim,.039,[2.868,4.21,1],[2.846,4.234,3.48],[2.758,4.141,3.77],[2.714,3.655,3.77],[2.714,.23,3.77],[2.45,.082,3.453]);
  for(const [x,z] of mounts){
    box(g,trim,x,.061,z,.965,.121,.963);
    box(g,shell,x,.442,z,.794,.697,.798);
    box(g,steel,x,.813,z,.872,.09,.88);
    box(g,trim,x-.397,.425,z,.027,.546,.534);
    box(g,shell,x-.418,.43,z,.017,.501,.488);
    disk(g,trim,x,.908,z,.389,.105);
    disk(g,steel,x,.987,z,.332,.057);
    disk(g,shell,x,1.112,z,.313,.211);
    const side=Math.sign(z);
    cable(g,'motor-'+side,trim,.036,[x,.992,z+side*.28],[x,.836,z+side*.541],
      [x,.301,z+side*.608],[x+.142,.111,z+side*.697],[x+.589,.092,z+side*.765]);
    box(g,steel,(x+3.16)/2,.065,side*3.457,2.32-x,.122,.191);
    box(g,trim,(x+3.16)/2,.132,side*3.457,2.32-x,.022,.098);
    for(const dx of [-.39,.39])for(const dz of [-.39,.39])disk(g,steel,x+dx,.141,z+dz,.031,.044);
  }
  for(const x of [-2.74,-1.912,-.813,.813,1.912,2.74])
    box(g,steel,x,.097,0,.149,.094,1.961);
  for(const sign of [-1,1]){
    const z=sign*.769;
    box(g,trim,0,.062,z,6.32,.124,.297);
    box(g,steel,0,.146,z,6.28,.052,.244);
    for(const x of [-1.912,-.813,.813,1.912]){
      box(g,yellow,x,.231,z,.26,.133,.307);
      box(g,trim,x,.313,z,.23,.036,.273);
      box(g,yellow,x,.391,z+sign*.297,.115,.428,.076);
      box(g,steel,x,.236,z+sign*.191,.135,.099,.237);
      box(g,trim,x,.577,z+sign*.269,.13,.066,.139);
      disk(g,steel,x,.452,z+sign*.346,.037,.034,true);
    }
  }
  controls(g,k,-3.181,-1.498);
}

function casting(length,radius) {
  const s=new THREE.Shape(),small=radius*.744;
  s.moveTo(0,-radius);
  s.absarc(0,0,radius,-halfPi,halfPi,true);
  s.lineTo(length,small);
  s.absarc(length,0,small,halfPi,-halfPi,true);
  s.closePath();
  const depth=radius*1.18;
  const shape=new THREE.ExtrudeGeometry(s,{depth,steps:1,curveSegments:5,bevelSize:.032,bevelThickness:.04,bevelSegments:2});
  return shape.translate(0,0,-depth*.5);
}

// The geometry of each moving link is baked separately, preserving the
// three axes and keeping both ends of the black service loops attached.
function robotParts(k){
  const {mesh,geom,cable,box,disk,trim,steel,shell,yellow,batchStatic}=k;
  const arm=new THREE.Group(),fore=new THREE.Group(),head=new THREE.Group();
  function joint(g,x,r,depth){
    disk(g,shell,x,0,0,r,depth,true);
    for(const d of [-1,1]){
      disk(g,trim,x,0,d*depth*.5,r*.867,.092,true);
      disk(g,steel,x,0,d*(depth*.5+.047),r*.716,.029,true);
      disk(g,trim,x,0,d*(depth*.5+.062),r*.642,.022,true);
      for(let j=0;j<5;j++){
        const a=j*2*Math.PI/5;
        box(g,steel,x+Math.cos(a)*r*.445,Math.sin(a)*r*.445,d*(depth*.5+.076),.02,.02,.014);
      }
    }
  }
  mesh(arm,geom('body-weld-upper',()=>casting(upper,.192)),shell,0,0,-.098);
  mesh(fore,geom('body-weld-lower',()=>casting(lower,.149)),shell,0,0,.088);
  joint(arm,0,.308,.544);
  joint(fore,0,.237,.462);
  joint(fore,lower,.161,.377);
  cable(arm,'feed-upper',trim,.045,[0,-.207,-.276],[-.215,.037,-.258],[.057,.295,-.157],[.918,.249,-.137],[upper,.19,-.145]);
  cable(fore,'feed-lower',trim,.041,[-.075,.18,-.089],[.273,.242,.105],[1.118,.23,.09],[lower,.047,.066]);
  box(arm,steel,.677,-.071,.066,.372,.099,.042);
  box(fore,trim,.369,0,.218,.063,.302,.057);
  box(fore,trim,1.095,0,.201,.062,.249,.059);
  disk(head,shell,0,-.151,0,.143,.182);
  disk(head,trim,0,-.244,0,.157,.068);
  disk(head,steel,0,-.306,0,.106,.069);
  box(head,yellow,0,-.39,0,.184,.121,.184);
  disk(head,trim,0,-.487,0,.063,.083);
  for(const part of [arm,fore,head])batchStatic(part);
  return [arm,fore,head];
}

function fitRobot(root,parts,x,z){
  const pivot=new THREE.Group();
  pivot.position.set(x,shoulderY,z);
  root.add(pivot);
  const [arm,fore,head]=parts.map(obj=>obj.clone());
  pivot.add(arm,fore,head);
  const probe=new THREE.Mesh(new THREE.CylinderGeometry(.043,.043,.023,10),amber);
  probe.position.y=-.529;
  head.add(probe);
  // Smooth dwell / traverse / dwell. Solve in the yaw plane so the tip
  // stays vertical, first drawing back from the body and then approaching.
  const side=Math.sign(z);
  return t=>{
    const phase=((t+side*1.085)%8+8)%8;
    const reach=THREE.MathUtils.smootherstep(phase<4?phase:8-phase,.63,3.37);
    const retreat=4*reach*(1-reach);
    const targetX=side>0?-.341+.711*reach:1.407-.79*reach;
    // Follow the pressed roof rail's taper on the body-in-white model.
    const dx=targetX-x;
    const dz=side*(.92*(.761-.038*(targetX-.515)**2)+.145*retreat)-z;
    const height=2.349-.052*(targetX-.506)**2+.372*retreat-shoulderY;
    const run=Math.hypot(dx,dz);
    const distance=Math.hypot(run,height);
    const a=Math.atan2(height,run)+Math.acos(THREE.MathUtils.clamp(
      (upper*upper+distance*distance-lower*lower)/(2*upper*distance),-1,1));
    pivot.rotation.y=Math.atan2(-dz,dx);
    arm.rotation.z=a;
    fore.position.set(Math.cos(a)*upper,Math.sin(a)*upper,0);
    fore.rotation.z=Math.atan2(height-fore.position.y,run-fore.position.x);
    head.position.set(run,height,0);
    probe.visible=retreat<.01;
  };
}

// A strip running around an inspection arch remains continuous across its
// two 45 degree corners. The rear flange is exposed between the ribs.
function arch(g,k,x,span,shoulder,depth,width,m){
  const {box}=k;
  const cut=.704;
  for(const s of [-1,1]){
    box(g,m,x,shoulder*.5,s*span,width,shoulder,depth);
    box(g,m,x,shoulder+cut*.5,s*(span-cut*.5),width,Math.SQRT2*cut+depth*.42,depth)
      .rotation.x=-s*Math.PI/4;
  }
  box(g,m,x,shoulder+cut,0,width,depth,2*(span-cut)+depth*.44);
}

function tunnel(g,k){
  const {box,steel,trim,aluminum,yellow}=k;
  for(const s of [-1,1]){
    // Neither the passage nor the illuminated floor rails have an entry lip.
    box(g,steel,0,.048,s*.825,7.23,.095,.573);
    box(g,trim,0,.091,s*.825,7.19,.028,.369);
    box(g,steel,0,.054,s*1.605,6.45,.109,.334);
    box(g,white,0,.112,s*1.605,6.418,.016,.123);
    box(g,trim,0,.157,s*2.164,6.304,.313,.239);
    box(g,aluminum,0,2.49,s*2.225,6.245,.094,.065);
    box(g,steel,0,3.309,s*1.363,6.25,.087,.103);
    box(g,trim,0,3.368,s*1.363,6.144,.04,.051);
    for(const x of [-3.487,3.487]){
      box(g,trim,x,.062,s*2.11,.339,.124,.339);
      box(g,yellow,x,.536,s*2.11,.134,.978,.134);
      for(const y of [.751,.948])box(g,trim,x,y,s*2.11,.136,.081,.136);
    }
  }
  for(let i=0;i<8;i++){
    const x=-3.01+i*.86;
    arch(g,k,x,2.12,2.495,.232,.219,trim);
    arch(g,k,x-.014,1.997,2.371,.043,.143,white);
    arch(g,k,x-.112,2.081,2.456,.059,.014,white);
  }
  for(const x of [-3.143,3.143])arch(g,k,x,2.144,2.519,.197,.092,steel);
  controls(g,k,-2.632,-3.158);
}

function templateFactory(kit){
  const k=tools(kit);
  const frames=[];
  return variant=>{
    if(frames[variant])return frames[variant];
    const fixed=new THREE.Group();
    fixed.name=variant?'Inspection arch':'Body shop';
    if(variant)tunnel(fixed,k);
    else steelwork(fixed,k);
    const arm=variant?null:robotParts(k);
    const reader=new THREE.Group();
    if(variant){
      k.box(reader,k.trim,0,2.927,0,.284,.153,2.283);
      k.box(reader,k.steel,0,3.045,0,.178,.101,2.413);
      k.box(reader,k.light,0,2.844,0,.206,.038,2.134);
      for(const z of [-1.21,1.21]){
        k.box(fixed,k.steel,0,3.104,z,6.184,.091,.077);
        k.box(reader,k.trim,0,3.033,z,.352,.137,.139);
      }
      k.batchStatic(reader);
    }
    k.batchStatic(fixed);
    return frames[variant]={fixed,arm,reader};
  };
}

export function buildAssembly(root,kit,car,variant=0){
  if(!templates.has(kit))templates.set(kit,templateFactory(kit));
  const {fixed,arm,reader}=templates.get(kit)(variant);
  car.position.y+=variant?.105:.33;
  root.add(fixed.clone(),car);
  if(variant){
    const carriage=reader.clone();
    carriage.name='Inspection scanner';
    root.add(carriage);
    return t=>{carriage.position.x=2.581*Math.sin(t*Math.PI/6);};
  }
  const robots=mounts.map(([x,z])=>fitRobot(root,arm,x,z));
  function tick(t){for(const update of robots)update(t);}
  tick(0);
  return tick;
}
