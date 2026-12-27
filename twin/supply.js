import * as THREE from '../vendor/three.module.min.js';

// The left bench shows the hardware behind the project across the aisle.
// Each unit is built with its opposite bay and can be culled independently.
export function buildSupply(parent,kit,{buildProcessUnit,buildStudyUnit}){
  const {standard,mesh,geom,texture}=kit;
  const lit=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const palette={
    ...Object.fromEntries(['black','trim','steel','white','cobalt','orange','rubber','light'].map(k=>[k,kit[k]])),
    blue:standard(0x0088df),yellow:standard(0xffb819),
    leaf:standard(0x259357,.16,.7),lime:standard(0x82cd42,.16,.6),
    green:lit(0x52ffae),cyan:lit(0x6fe9ff),red:lit(0xff3a36),amber:lit(0xffb232)
  };
  const cube=geom('unit-cube',()=>new THREE.BoxGeometry());
  const drum=geom('unit-cylinder',()=>new THREE.CylinderGeometry(1,1,1,16));
  const plane=geom('unit-screen',()=>new THREE.PlaneGeometry());
  return function prepare(stop,z){
    const bench=new THREE.Group(),paint=new THREE.Group(),signals=new THREE.Group();
    bench.name='Equipment · '+stop.title;
    bench.userData.project=stop.id;
    // The last rack faces back along the aisle beside the delivery gate,
    // remaining visible when the car turns into a three-quarter view.
    const end=stop.id==='smartfarm';
    bench.position.set(end?-5.38:-7.59,.76,z-(end?3.12:0));
    bench.rotation.y=end?0:.64;
    bench.add(paint,signals);
    parent.add(bench);
    function piece(shape,material,x,y,z){
      return mesh(material.isMeshBasicMaterial?signals:paint,shape,material,x,y,z);
    }
    function box(w,h,d,m,x,y,z){
      const p=piece(cube,m,x,y,z);p.scale.set(w,h,d);return p;
    }
    function cyl(r,h,m,x,y,z){
      const p=piece(drum,m,x,y,z);p.scale.set(r,h,r);return p;
    }
    function sphere(r,m,x,y,z){
      return piece(geom('unit-sphere:'+r,()=>new THREE.SphereGeometry(r,12,8)),m,x,y,z);
    }
    function ring(r,t,m,x,y,z){
      return piece(geom('unit-ring:'+r+':'+t,()=>new THREE.TorusGeometry(r,t,6,28)),m,x,y,z);
    }
    function tube(points,r,m){
      const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
      return piece(new THREE.TubeGeometry(curve,points.length*3,r,6),m,0,0,0);
    }
    function screen(w,h,x,y,z,draw){
      const map=texture(draw,512,Math.round(512*h/w));
      const p=piece(plane,new THREE.MeshBasicMaterial({map,toneMapped:false}),x,y,z);
      p.scale.set(w,h,1);return p;
    }
    const b={...palette,box,cyl,sphere,ring,tube,screen};
    // Plinth, toe kick, access hatches and levelling pads.
    box(4.8,.13,2.12,b.steel,0,-.065,0);
    box(4.76,.08,2.09,b.cobalt,0,-.17,0);
    box(4.59,.416,1.98,b.trim,0,-.42,0);
    for(const x of [-1.5,0,1.5]){
      box(1.46,.342,.04,b.white,x,-.42,1);
      box(.31,.044,.06,b.black,x,-.329,1.04);
    }
    for(const x of [-2.01,2.01])for(const z of [-.84,.84])cyl(.144,.13,b.black,x,-.695,z);
    if(['battery','journey','smartfarm'].includes(stop.id))buildStudyUnit(stop.id,b);
    else if(['g90','vision','process','water'].includes(stop.id))buildProcessUnit(stop.id,b);
    else buildControls(stop.id,b);
    kit.batchEnamel(paint,true);
    signals.traverse(o=>{o.castShadow=false;});
    kit.batchStatic(signals);
    return bench;
  };
}

function buildControls(id,b){
  const {box,cyl,screen,trim,black,cobalt,white,steel,green,cyan,amber}=b;
  function display(x,y,w,h,paint){
    box(w+.16,h+.17,.24,black,x,y,.23);
    screen(w,h,x,y,.355,paint);
    box(.12,.025,.018,cyan,x+w*.42,y-h/2-.046,.36);
    box(.22,y-h/2,.24,steel,x,(y-h/2)/2,0);
    box(.85,.07,.55,black,x,.045,0);
  }
  function controls(x,y,z){
    box(1.29,.37,.27,white,x,y,z);
    for(const [j,m] of [green,black,amber,b.red].entries()){
      const u=x-.447+j*.295;
      cyl(.119,.034,trim,u,y,z+.146).rotation.x=Math.PI/2;
      cyl(.082,j===3?.13:.052,m,u,y,z+.17).rotation.x=Math.PI/2;
    }
  }
  if(id==='plc-ai'){
    // Open cabinet. DIN rails, CPU, digital I/O, terminal blocks, patch cords.
    box(2.5,2.71,.95,white,-1.013,1.355,-.24);
    box(2.29,2.46,.084,trim,-1.013,1.367,.25);
    for(const y of [.5,1.14,1.97,2.4])box(2.148,.104,.099,steel,-1.02,y,.337);
    for(let i=0;i<8;i++){
      const x=-1.997+.28*i;
      box(.24,1.13,.37,i<2?cobalt:black,x,1.742,.496);
      box(.179,.081,.033,i<2?white:cyan,x,2.19,.69);
      for(let j=0;j<4;j++)box(.059,.056,.035,(i+j)%3?green:amber,x-.046,2.016-j*.124,.695);
      box(.198,.235,.046,b.rubber,x,1.334,.692);
      b.tube([[x,1.31,.691],[x,1.19,.856],[x-.051,.91,.781],[x,.75,.595]],.029,i%2?b.blue:b.orange);
      box(.235,.26,.24,white,x,.68,.479);
      box(.059,.207,.02,i%2?b.blue:b.orange,x,.68,.608);
      box(.22,.172,.22,steel,x,.336,.456);
    }
    display(1.3,1.66,1.76,1.36,ladder);
    controls(1.3,.487,.457);
  }else if(id==='local-llm'){
    // Local inference servers with a front patch bay and a signal monitor.
    for(const x of [-1.65,-.34]){
      box(1.265,2.68,1.12,trim,x,1.34,-.14);
      for(const s of [-1,1])box(.059,2.53,.133,steel,x+s*.579,1.34,.44);
      for(let i=0;i<7;i++){
        const y=.32+i*.331;
        box(1.086,.285,.175,black,x,y,.501);
        for(let j=0;j<5;j++)box(.113,.167,.053,steel,x-.413+.14*j,y,.61);
        box(.214,.043,.054,i%3?cyan:green,x+.341,y,.61);
      }
    }
    display(1.34,1.56,1.754,1.74,(c,w,h)=>{
      c.fillStyle='#07132b';c.fillRect(0,0,w,h);
      c.fillStyle='#ebfaff';c.font='bold 114px Arial';c.fillText('LLM',121,152);
      for(let i=0;i<25;i++){
        const a=38+200*Math.sin(i*.38)**2*Math.sin(i*1.85)**2;
        c.fillStyle=i%4?'#62dcff':'#baa6ff';c.fillRect(36+18*i,321-a/2,10,a);
      }
    });
  }else if(id==='embedded'){
    // An exposed controller board with headers and ribbon cable to a Qt HMI.
    box(2.47,2.55,.288,white,-1,1.29,-.15);
    box(2.24,2.32,.133,b.leaf,-1,1.29,.065);
    box(.95,.9,.148,black,-1,1.34,.236);
    box(.61,.56,.031,trim,-1,1.34,.321);
    for(let i=0;i<11;i++){
      const d=(i-5)*.082;
      for(const s of [-1,1]){
        box(.178,.038,.065,steel,-1+s*.551,1.34+d,.183);
        box(.038,.168,.065,steel,-1+d,1.34+s*.52,.183);
      }
      box(.16,.219,.231,i%2?b.blue:cobalt,-1+2.27*d,2.224,.26);
      box(.14,.19,.153,white,-1+2.27*d,.409,.23);
    }
    for(const x of [-1.868,-.132])for(let k=0;k<4;k++)box(.246,.224,.159,trim,x,.798+k*.318,.23);
    display(1.26,1.5,1.766,1.46,trend);
    controls(1.26,.452,.51);
  }else if(id==='viewer'){
    // The PLC data viewer spans a pair of industrial displays.
    display(-.97,1.731,2.468,1.7,trend);
    display(1.32,1.731,1.686,1.7,ladder);
    box(3.789,.441,.73,white,0,.249,.322);
    for(let i=0;i<12;i++){
      box(.218,.199,.067,trim,i*.292-1.605,.234,.701);
      box(.12,.059,.019,i%4?green:amber,i*.292-1.605,.295,.748);
    }
  }
}

function ladder(c,w,h){
  c.fillStyle='#071c30';c.fillRect(0,0,w,h);
  c.fillStyle='#7fd9ff';c.fillRect(0,0,w,26);
  for(const x of [37,464])c.fillRect(x,54,9,h-91);
  for(let j=0;j<4;j++){
    const y=64+(j+.5)*(h-123)/4;
    c.fillStyle=j%2?'#91b9d5':'#52ffb1';
    c.fillRect(37,y,427,6);
    for(const x of [118,234]){
      c.fillRect(x-13,y-19,7,42);c.fillRect(x+13,y-19,7,42);
      c.clearRect(x-6,y,19,6);
    }
    c.beginPath();c.arc(390,y,23,0,Math.PI*2);
    c.strokeStyle=c.fillStyle;c.lineWidth=7;c.stroke();
  }
}
function trend(c,w,h){
  c.fillStyle='#0b1e38';c.fillRect(0,0,w,h);
  c.fillStyle='#146498';c.fillRect(0,0,w,41);
  for(let y=75;y<h;y+=44){c.fillStyle='#294764';c.fillRect(20,y,w-40,3);}
  for(const [i,color] of ['#4cfcdc','#ffbc4e','#61b7ff'].entries()){
    c.beginPath();c.lineWidth=10;c.strokeStyle=color;
    for(let x=20;x<w-20;x+=5)c.lineTo(x,86+i*(h-135)/3+33*Math.sin(x/45+i)+21*Math.sin(x/17+i));
    c.stroke();
  }
}
