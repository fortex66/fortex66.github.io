import * as THREE from '../vendor/three.module.min.js';

// Equipment outside the carrier envelope. The hanging boards and utility
// drops belong to the building, so the roof cutaway also removes them.
export function buildLineServices(building,kit,stops,carrierZ){
  const {mesh,geom,box,cylinder,texture,trim,shell,cobalt,steel,black,orange}=kit;
  const fixed=new THREE.Group(),inserts=new THREE.Group();
  building.add(fixed,inserts);
  const yellow=kit.standard(0xffbb08,.28,.36);
  const red=kit.standard(0xd63019,.27,.38);
  const live=new THREE.MeshBasicMaterial({color:0x76ffbb,toneMapped:false});
  const ready=new THREE.MeshBasicMaterial({color:0x285360,toneMapped:false});
  const boards=[];
  const face=geom('line-sign',()=>new THREE.PlaneGeometry(4.23,.991));
  const wire=texture((c,w,h)=>{
    c.fillStyle='#162332';
    c.fillRect(0,0,w,2);c.fillRect(0,0,2,h);
  },32,32);
  wire.wrapS=wire.wrapT=THREE.RepeatWrapping;
  wire.repeat.set(34,15);
  const screen=new THREE.MeshBasicMaterial({map:wire,side:THREE.DoubleSide,transparent:true,depthWrite:false});
  const grid=geom('cell-guard',()=>new THREE.PlaneGeometry(2.86,1.25));
  const panel=geom('hmi-screen',()=>new THREE.PlaneGeometry(.52,.31));
  const hmi=new THREE.MeshBasicMaterial({map:texture((c,w,h)=>{
    c.fillStyle='#06243d';c.fillRect(0,0,w,h);
    c.fillStyle='#2376bc';c.fillRect(0,0,w,25);
    c.fillStyle='#edfaff';c.fillRect(10,8,65,9);
    for(let i=0;i<6;i++){
      c.fillStyle=i===4?'#ffaf34':'#36efbc';
      c.fillRect(11,37+i*18,11,11);
      c.fillStyle='#87b9d8';c.fillRect(31,39+i*18,66,6);
      c.fillStyle='#426079';c.fillRect(109,38+i*18,121,9);
      c.fillStyle='#58dcff';c.fillRect(109,38+i*18,10+(i*43)%100,9);
    }
  },256,160),toneMapped:false});
  const bar=(...args)=>box(fixed,...args);
  // Readable from the approaching car. Longer project names have a
  // short shop-floor name here and keep their full title in the caption.
  const names={
    g90:['G90 · GV90 램프','G90 · GV90 Lamps'],vision:['Active Align','Active Align'],
    process:['도포 가변제어','Variable Dispensing'],water:['수처리 SCADA','Water SCADA'],
    embedded:['지거 염색기 HMI','Jigger HMI'],battery:['전기차 배터리','EV Battery']
  };
  let language=window.factoryState?.lang;
  function board(stop,z){
    const {index:i,id,zone}=stop;
    const sign=new THREE.Group();
    sign.name='Sign · '+stop.title;
    const end=i===stops.length-1;
    sign.position.set(end?-5.58:-6.81,end?4.32:4.352,z-(end?5.73:1.51));
    sign.rotation.y=end?0:.52;
    sign.scale.y=.87;
    building.add(sign);
    const frame=new THREE.Group();
    sign.add(frame);
    box(frame,3.51,.086,.086,steel,0,2.076,0);
    for(const dx of [-1.57,1.57]){
      box(frame,.065,1.54,.073,steel,dx,1.32,0);
      box(frame,.18,.15,.22,trim,dx,.57,0);
    }
    box(frame,4.41,1.15,.16,trim);
    box(frame,4.38,.055,.201,steel,0,.562,0);
    kit.batchEnamel(frame,true);
    function paint(c,w,h){
      sign.name='Sign · '+stop.title;
      const accent=['#bba8ff','#ffbf71','#73deff'][zone];
      c.fillStyle='#08182a';c.fillRect(0,0,w,h);
      c.fillStyle=accent;c.fillRect(0,0,201,h);
      c.textAlign='center';c.textBaseline='middle';
      c.fillStyle='#06172b';c.font='bold 128px Arial';
      c.fillText(String(i+1).padStart(2,'0'),100,h*.52);
      c.fillStyle='#f4faff';
      const name=names[id]?.[language==='ko'?0:1]||stop.title;
      c.font='bold 97px Arial';
      c.font='bold '+Math.min(97,Math.floor(97*669/c.measureText(name).width))+'px Arial';
      c.fillText(name,556,h*.49);
      // Viewfinder brackets are printed on the sign, not over the equipment.
      c.strokeStyle=accent;c.lineWidth=7;c.lineCap='round';
      for(const x of [-1,1])for(const y of [-1,1]){
        c.beginPath();c.moveTo(955+x*11,120+y*33);
        c.lineTo(955+x*33,120+y*33);c.lineTo(955+x*33,120+y*11);c.stroke();
      }
    }
    const map=texture(paint,1024,240);
    const label=mesh(sign,face,new THREE.MeshBasicMaterial({map,toneMapped:false}),0,0,.091);
    label.castShadow=false;
    const lamp=box(sign,3.06,.034,.024,ready,.405,-.433,.104);
    boards.push({label,lamp,refresh(){
      paint(map.image.getContext('2d'),map.image.width,map.image.height);
      map.needsUpdate=true;
    }});
  }
  // Safety interlocks, access gates and local reset terminals stay clear
  // of the right-hand exhibit. The tallest panels protect the robot side.
  function guard(side,z,meshGuard){
    const x=side*4.72;
    const h=meshGuard?1.69:1.03;
    for(const d of [-1.46,1.46]){
      bar(.212,.094,.244,trim,x,.049,z+d);
      bar(.086,h,.086,yellow,x,h/2,z+d);
      bar(.092,.046,.092,trim,x,h,z+d);
    }
    for(const y of [meshGuard?.28:.491,h-.09])bar(.052,.057,2.93,yellow,x,y,z);
    bar(.062,.169,2.89,trim,x,.136,z);
    if(meshGuard)mesh(inserts,grid,screen,x,.93,z).rotation.y=Math.PI/2;
  }
  function terminal(side,z){
    const x=side*4.51;
    bar(.476,.079,.49,trim,x,.043,z);
    bar(.153,1.364,.146,steel,x,.683,z);
    bar(.24,.464,.23,cobalt,x,.31,z);
    bar(.897,.687,.226,shell,x,1.41,z);
    bar(.605,.392,.067,trim,x-.042,1.487,z+.125);
    mesh(inserts,panel,hmi,x-.042,1.486,z+.16);
    bar(.131,.135,.047,yellow,x+.326,1.292,z+.126);
    cylinder(fixed,.051,.064,red,x+.326,1.292,z+.164).rotation.x=Math.PI/2;
    for(let n=0;n<5;n++)cylinder(fixed,.03,.056,[trim,cobalt,trim,trim,orange][n],
      x-.302+.106*n,1.182,z+.128).rotation.x=Math.PI/2;
    bar(.047,.45,.048,trim,x+.328,1.959,z);
    for(let n=0;n<3;n++)cylinder(n===0?inserts:fixed,.064,.114,[live,orange,red][n],x+.328,2.21+n*.13,z);
  }
  function partsCart(z){
    const x=-3.71;
    for(const dx of [-.405,.405])for(const dz of [-.79,.79]){
      cylinder(fixed,.102,.07,black,x+dx,.119,z+dz).rotation.z=Math.PI/2;
      bar(.052,1.374,.052,steel,x+dx,.897,z+dz);
    }
    for(const y of [.241,.857,1.449]){
      bar(.919,.08,1.757,trim,x,y,z);
      for(const dz of [-.54,0,.54]){
        bar(.788,.286,.499,cobalt,x,y+.165,z+dz);
        bar(.811,.047,.52,trim,x,y+.305,z+dz);
        bar(.218,.088,.024,shell,x-.183,y+.177,z+dz+.257);
        bar(.024,.088,.218,shell,x+.404,y+.177,z+dz);
      }
    }
  }
  // End-of-line light booth. Repeated grazing strips expose surface
  // defects as the body enters the final inspection area.
  function finishBooth(z){
    const lamps=new THREE.MeshBasicMaterial({color:0xdaeeff,toneMapped:false});
    for(const s of [-1,1]){
      bar(.188,3.48,4.64,trim,s*2.624,1.74,z-2.25);
      bar(.285,.29,4.54,steel,s*2.546,.18,z-2.25);
      bar(.158,1.05,1.21,yellow,s*2.709,.54,z-.51);
    }
    bar(5.428,.137,4.63,trim,0,3.52,z-2.25);
    for(let n=0;n<7;n++){
      const d=z-.69*n;
      for(const s of [-1,1]){
        bar(.2,2.68,.22,steel,s*2.438,1.59,d);
        bar(.192,.995,.22,steel,s*2.123,3.121,d).rotation.z=s*Math.PI/4;
        box(inserts,.091,2.62,.106,lamps,s*2.346,1.58,d+.088);
        box(inserts,.091,.911,.106,lamps,s*2.036,3.049,d+.088).rotation.z=s*Math.PI/4;
      }
      bar(3.7,.175,.215,steel,0,3.431,d);
      box(inserts,3.535,.072,.106,lamps,0,3.343,d+.088);
    }
  }
  for(const stop of stops){
    const i=stop.index;
    const z=carrierZ(i);
    board(stop,z);
    if(i<stops.length-1){
      terminal(i===5||i===8||i===9?-1:1,z+2.91);
    }
    if([1,2,6,10].includes(i)){
      guard(-1,z+.49,true);
      guard(1,z-.59,true);
    }else if([0,3,4,7].includes(i)){
      guard(-1,z+.46,false);
      guard(1,z-.56,false);
      if(i!==0)partsCart(z-(i===3?0:1.61));
    }
  }
  finishBooth(carrierZ(stops.length-1)-3.61);
  kit.batchEnamel(fixed,true);
  inserts.traverse(o=>{o.castShadow=false;});
  kit.batchStatic(inserts);
  return progress=>{
    if(language!==window.factoryState?.lang){
      language=window.factoryState?.lang;
      for(const board of boards)board.refresh();
    }
    for(let i=0;i<boards.length;i++){
      const {label,lamp}=boards[i],distance=Math.abs(i-progress);
      lamp.material=distance<.37?live:ready;
      label.material.color.setScalar(1-.84*THREE.MathUtils.smoothstep(distance,.14,.82));
    }
  };
}
