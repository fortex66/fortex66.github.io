import * as THREE from './vendor/three.module.min.js';

import {departureAt,dispatchDuration,frameDeparture,buildSky} from './twin/dispatch.js?v=ac528470998d';
import {buildExterior} from './twin/exterior.js?v=4943f03cb2e8';
import {buildRoad,followRoad} from './twin/road.js?v=9ebbd4f13958';
import {buildWaterBay} from './twin/water-bay.js?v=52274541dd64';
import {buildGantry} from './twin/gantries.js?v=7b9f95280ace';
import {buildFitter} from './twin/fitters.js?v=7f24df262694';
import {buildLineArms,buildAuxiliaryArms} from './twin/line-arms.js?v=d99a3d08728c';
import {buildLineServices} from './twin/line-services.js?v=ef614ce24ef1';
import {buildWorks} from './twin/works.js?v=db619efd92b4';
import {buildAisle,buildBench} from './twin/aisle.js?v=89f9e7c4de8e';
import {buildControls} from './twin/control-units.js?v=dde3553aa221';
import {buildProcessUnit} from './twin/process-units.js?v=4f620898dc6a';
import {buildStudyUnit} from './twin/study-units.js?v=fbd060d2e801';
import {buildSupply} from './twin/supply.js?v=73ad054fb59b';
import {buildChassis} from './twin/chassis.js?v=513eb1b2b1cc';
import {buildVehicle,vehicleContact} from './twin/bodywork.js?v=ffbb877a2754';
import {buildCarrier} from './twin/carrier.js?v=bb24f6143a10';
import {buildFixture} from './twin/fixtures.js?v=4e5adc77c82b';
import {buildServices} from './twin/services.js?v=264068a9823c';
import {buildFarm,buildJourney,planting} from './twin/study.js?v=fa63c5cb6286';
import {buildEmbedded,buildViewer} from './twin/console.js?v=c2b0a2c01f6d';
import {dressCell} from './twin/hall.js?v=dc49d73482cd';
import {optics} from './twin/optics.js?v=51f1192f2f15';
import {studioPaint,hallFinish} from './twin/lighting.js?v=ddc3be43cb3e';
import {buildArm} from './twin/arm.js?v=5d050bef8acb';
import {buildCell} from './twin/cell.js?v=4e7fdbee8ebe';
import {batchStatic,batchEnamel} from './twin/batch.js?v=4c6e91eeda41';
import {instrumentation, createReadouts} from './twin/readouts.js?v=fd2f560f7100';

const stage=document.querySelector('#scene-viewport');
const canvas=document.querySelector('#identity-canvas');
const motionButton=document.querySelector('#motion-toggle');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let renderer;
try {
  renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  createFactory();
} catch(error) { fail(error); }
function fail(error){console.warn('Factory view unavailable',error);window.dispatchEvent(new Event('factory-unavailable'));}

function createFactory(){
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(38,1,1.5,500);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  scene.add(new THREE.HemisphereLight(0xe1efff,0x304456,1.36));
  const key=new THREE.DirectionalLight(0xfffbf2,2.35);key.position.set(5,12,-10);scene.add(key);
  const rim=new THREE.DirectionalLight(0xb2d5ff,3.45);rim.position.set(10,7,-10);scene.add(rim);
  const renderOptics=optics(renderer,camera);
  let quality=1,slow=0,steady=0;
  const standard=studioPaint();
  const steel=standard(0xaebcc6,.9,.26),aluminum=standard(0xc5d1d8,.75,.32),black=standard(0x0a121b,.3,.65),graphite=standard(0x25313c,.7,.38),rubber=standard(0x14202b,.1,.76);
  const white=standard(0xe1e6ea,.22,.31);
  const cobalt=standard(0x19589f,.7,.3),amber=standard(0xae8250,.65,.32);
  const glow=new THREE.MeshStandardMaterial({color:0xa4d5ef,emissive:0x669fbd,emissiveIntensity:.8,roughness:.4});
  const geometryCache=new Map();
  const renderTags=createReadouts(),readouts=[];
  let arm,signals;
  const animations=[],stations=[],stops=window.factoryStops;
  const state=window.factoryState;
  let paused=reduced.matches,raf=0,last=0,time=0,disposed=false;
  function geom(key,build){if(!geometryCache.has(key))geometryCache.set(key,build());return geometryCache.get(key);}
  function mesh(parent,geometry,material,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function box(parent,w,h,d,material,x=0,y=0,z=0){return mesh(parent,geom(`box:${w}:${h}:${d}`,()=>new THREE.BoxGeometry(w,h,d)),material,x,y,z);}
  function cylinder(parent,r,h,material,x=0,y=0,z=0){return mesh(parent,geom(`cyl:${r}:${h}`,()=>new THREE.CylinderGeometry(r,r,h,24)),material,x,y,z);}
  function sphere(parent,r,material,x=0,y=0,z=0){return mesh(parent,geom(`ball:${r}`,()=>new THREE.SphereGeometry(r,20,13)),material,x,y,z);}
  function rounded(parent,w,h,d,material,x=0,y=0,z=0,r=.055){
    r=Math.min(r,w/5,h/5,d/3);const geometry=geom(`rounded:${w}:${h}:${d}:${r}`,()=>{
      const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-b-r);s.lineTo(a,-b-r);s.quadraticCurveTo(a+r,-b-r,a+r,-b);s.lineTo(a+r,b);s.quadraticCurveTo(a+r,b+r,a,b+r);s.lineTo(-a,b+r);s.quadraticCurveTo(-a-r,b+r,-a-r,b);s.lineTo(-a-r,-b);s.quadraticCurveTo(-a-r,-b-r,-a,-b-r);
      const g=new THREE.ExtrudeGeometry(s,{depth:d-r*2,bevelEnabled:true,bevelThickness:r,bevelSize:r*.5,bevelSegments:2,curveSegments:5,steps:1});g.translate(0,0,-d/2+r);return g;
    });return mesh(parent,geometry,material,x,y,z);
  }
  function tube(parent,points,r,material){return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>Array.isArray(p)?new THREE.Vector3(...p):p)),30,r,7,false),material);}
  function ring(parent,r,t,material,x=0,y=0,z=0){return mesh(parent,geom(`ring:${r}:${t}`,()=>new THREE.TorusGeometry(r,t,8,40)),material,x,y,z);}
  function texture(draw,w=1024,h=512){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);return t;}
  function labelMap(title,subtitle){return texture((c,w,h)=>{c.fillStyle='#172b3c';c.fillRect(0,0,w,h);c.fillStyle='#c9d7e1';c.font='500 52px Arial';c.fillText(title,48,103);c.fillStyle='#91adc4';c.font='25px monospace';c.fillText(subtitle,50,162);c.strokeStyle='#4f7492';c.lineWidth=3;for(let i=0;i<4;i++){let y=235+i*53;c.beginPath();c.moveTo(50,y);c.lineTo(w-50,y);c.stroke();c.fillStyle='#9dbbd1';c.fillRect(140+i*137,y-9,35,18);}},1024,512);}
  function screen(parent,title,subtitle,w=1.5,h=.8,x=0,y=1.5,z=0){
    rounded(parent,w+.1,h+.1,.12,graphite,x,y,z);
    return mesh(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:labelMap(title,subtitle),toneMapped:false}),x,y,z+.073);
  }
  function bolts(parent,w,h,z){for(const x of [-w/2,w/2])for(const y of [-h/2,h/2]){const b=cylinder(parent,.035,.025,steel,x,y,z);b.rotation.x=Math.PI/2;}}

  const kit={batchStatic,mesh,geom,box,cylinder,rounded,ring,sphere,tube,standard,texture,white,steel,black,aluminum,graphite,rubber,cobalt,amber,glow};

  const enamel=hallFinish(standard(0xffffff,.35,.32).clone());
  kit.hallFinish=hallFinish;
  enamel.vertexColors=true;
  kit.batchEnamel=(group,shadow)=>batchEnamel(group,enamel,shadow);
  kit.shell=standard(0xdbe4ef,.22,.35);
  kit.trim=standard(0x152133,.31,.42);
  kit.light=new THREE.MeshBasicMaterial({color:0xf6fcff,toneMapped:false,fog:false});
  kit.orange=standard(0xff941a,.23,.33);
  let road,benchBuilt=false;
  const builders={buildAisle,buildWorks,buildExterior,buildSky,frameDeparture,buildVehicle,vehicleContact,buildCarrier,buildLineArms,buildAuxiliaryArms,buildGantry,buildFitter,buildLineServices,buildSupply,buildChassis,planting,buildControls,buildProcessUnit,buildStudyUnit};
  function platform(stop,index){
    const group=new THREE.Group();
    group.name='station-'+stop.id;
    group.userData.stopIndex=index;
    group.position.set(stop.x,stop.baseY,0);
    group.scale.setScalar(stop.size);
    scene.add(group);
    if(index&&stop.id!=='water'){
      const fixture=new THREE.Group();
      buildFixture(fixture,kit,stop.id);
      batchStatic(fixture);
      group.add(fixture);
    }
    group.visible=false;
    stations[index]=group;
  }
  function column(parent,x,y,z,height=2.6){box(parent,.1,height,.1,aluminum,x,y+height/2,z);box(parent,.3,.035,.3,steel,x,y,z);}
  function robot(parent,x,z,scale=1,options={}){
    const g=new THREE.Group();g.name=options.name||'industrial-robot';g.userData.role=options.tool||'gripper';g.position.set(x,.22,z);g.scale.setScalar(scale);g.rotation.y=options.yaw||0;parent.add(g);
    cylinder(g,.49,.15,graphite,0,.07,0);cylinder(g,.33,.49,white,0,.35,0);const arm=new THREE.Group();arm.position.y=.64;g.add(arm);
    const p=[new THREE.Vector3(0,0,0),new THREE.Vector3(-.35,.95,0),new THREE.Vector3(.42,1.66,0),new THREE.Vector3(1.14,1,.08)];
    for(let i=0;i<3;i++){
      const d=p[i+1].clone().sub(p[i]);const limb=rounded(arm,.28-i*.04,d.length(),.29-i*.04,white);limb.position.copy(p[i]).add(p[i+1]).multiplyScalar(.5);limb.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
      const servo=cylinder(arm,.19-i*.025,.36,graphite,...p[i].toArray());servo.rotation.x=Math.PI/2;
      const cap=cylinder(arm,.14-i*.018,.025,steel,p[i].x,p[i].y,.2);cap.rotation.x=Math.PI/2;
      const seal=ring(arm,.12-i*.015,.014,amber,p[i].x,p[i].y,.22);
    }
    tube(arm,[[.12,-.1,-.2],[-.53,.75,-.23],[-.42,1.08,-.18],[.26,1.83,-.15],[.9,1.42,-.15],[1.14,1,.05]],.038,black);
    rounded(arm,.26,.18,.23,graphite,1.14,.87,.08);
    if(options.tool==='dispenser'){
      cylinder(arm,.065,.34,steel,1.14,.61,.08);cylinder(arm,.025,.16,amber,1.14,.36,.08);
      const strand=cylinder(arm,.012,.08,glow,1.14,.24,.08);strand.name='dispensing-stream';
      tube(arm,[[0,.1,-.2],[-.45,1,-.25],[.3,1.9,-.2],[1.1,1.2,-.12],[1.14,.75,.08]],.028,cobalt);
    }else{
      box(arm,.035,.23,.11,steel,1.05,.67,.08);box(arm,.035,.23,.11,steel,1.23,.67,.08);
      if(options.tool==='vision'){
        const camera=sensor(arm,1.14,.89,.32);camera.rotation.x=Math.PI/2;camera.scale.setScalar(.55);
        const optic=ring(arm,.13,.018,glow,1.14,.53,.08);optic.rotation.x=Math.PI/2;
      }
    }
    if(options.tool!=='dispenser')batchStatic(arm);
    animateStation(parent,t=>{arm.rotation.y=options.sweep?options.sweep(t):Math.sin(t*.45+(options.phase??x))*.13;});return g;
  }
  function sensor(parent,x,y,z){
    const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);rounded(g,.37,.33,.5,graphite);const lens=cylinder(g,.11,.12,steel,0,0,.29);lens.rotation.x=Math.PI/2;const glass=cylinder(g,.082,.015,cobalt,0,0,.36);glass.rotation.x=Math.PI/2;return g;
  }
  function tank(parent,x,z,r=.55,height=1.5){
    const g=new THREE.Group();g.position.set(x,.26,z);parent.add(g);cylinder(g,r,height,steel,0,height/2+.25,0);
    const dome=mesh(g,new THREE.SphereGeometry(r,32,20),steel,0,height+.25,0);dome.scale.y=.35;
    for(const y of [.42,height+.09]){const hoop=ring(g,r+.016,.025,aluminum,0,y,0);hoop.rotation.x=Math.PI/2;}
    for(const angle of [0,2.094,4.188])box(g,.07,.34,.07,graphite,Math.cos(angle)*r*.7,.12,Math.sin(angle)*r*.7);
    cylinder(g,.12,.18,graphite,0,height+.5,0);return g;
  }
  function headlamp(parent){
    // An original, generic automotive lamp: tapered housing, optics and twin DRLs.
    const lamp=new THREE.Group();lamp.name='automotive-headlamp';lamp.position.set(0,1.62,.15);parent.add(lamp);
    const outline=new THREE.Shape();outline.moveTo(-1.1,-.37);outline.lineTo(.84,-.32);outline.quadraticCurveTo(1.15,-.27,1.18,-.05);outline.lineTo(.98,.29);outline.quadraticCurveTo(.88,.4,.68,.4);outline.lineTo(-1.06,.34);outline.quadraticCurveTo(-1.18,.28,-1.1,-.37);
    const housingGeometry=new THREE.ExtrudeGeometry(outline,{depth:.34,bevelEnabled:true,bevelThickness:.045,bevelSize:.04,bevelSegments:3,curveSegments:16,steps:1});housingGeometry.translate(0,0,-.2);
    mesh(lamp,housingGeometry,graphite);
    const inset=mesh(lamp,new THREE.ShapeGeometry(outline),black,0,0,.17);inset.scale.set(.94,.9,1);
    const led=new THREE.MeshStandardMaterial({color:0xe8f5ff,emissive:0xbedfff,emissiveIntensity:2,metalness:.15,roughness:.2});
    for(const x of [-.69,-.08,.53]){
      const cup=cylinder(lamp,.175,.1,steel,x,0,.23);cup.rotation.x=Math.PI/2;
      const optical=cylinder(lamp,.136,.06,black,x,0,.3);optical.rotation.x=Math.PI/2;
      const lens=sphere(lamp,.108,cobalt,x,0,.34);lens.scale.z=.42;
      ring(lamp,.116,.015,aluminum,x,0,.362);
      sphere(lamp,.03,led,x+.035,.035,.39);
    }
    for(const y of [-.235,.235])tube(lamp,[[-.98,y,.29],[-.35,y,.32],[.52,y,.32],[.86,y*.83,.29]],.028,led);
    tube(lamp,[[.94,-.19,.26],[1.01,-.04,.26],[.9,.2,.26]],.019,amber);
    const glass=new THREE.MeshPhysicalMaterial({color:0xc4e5f4,metalness:.08,roughness:.08,transparent:true,opacity:.13,clearcoat:1,side:THREE.DoubleSide,depthWrite:false});
    const cover=mesh(lamp,new THREE.ShapeGeometry(outline),glass,0,0,.41);cover.castShadow=false;
    for(const x of [-.75,.65]){box(lamp,.13,.18,.15,steel,x,-.46,0);cylinder(lamp,.035,.07,black,x,-.37,.22).rotation.x=Math.PI/2;}
    const beamFade=texture((c,w,h)=>{
      const gradient=c.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,'#dddddd');gradient.addColorStop(.35,'#666666');gradient.addColorStop(1,'#000000');
      c.fillStyle=gradient;c.fillRect(0,0,w,h);
    },32,128);beamFade.colorSpace=THREE.NoColorSpace;
    const beamMaterial=new THREE.MeshBasicMaterial({color:0xb5dfff,alphaMap:beamFade,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false});
    for(const x of [-.69,-.08,.53]){
      const beam=mesh(lamp,new THREE.ConeGeometry(.34,1.6,24,1,true),beamMaterial,x,0,1.21);
      beam.name='headlamp-beam';beam.rotation.x=-Math.PI/2;beam.castShadow=false;beam.receiveShadow=false;
    }
    const spill=new THREE.PointLight(0xb8dfff,2.2,4,2);spill.position.set(0,0,.65);lamp.add(spill);
    animateStation(parent,t=>{const intensity=.9+Math.sin(t*.9)*.1;led.emissiveIntensity=2.6*intensity;beamMaterial.opacity=.1*intensity;spill.intensity=2.2*intensity;});
    batchStatic(lamp);
    return lamp;
  }
  function llmMonitoring(parent){
    const monitor=new THREE.Group();monitor.name='llm-monitoring-console';parent.add(monitor);
    for(const x of [-1.35,1.35])column(monitor,x,.2,-.75,1.7);
    rounded(monitor,3.96,2.3,.18,graphite,0,1.98,-.57,.08);
    const dashboard=texture((c,w,h)=>{
      c.fillStyle='#0b1725';c.fillRect(0,0,w,h);
      c.fillStyle='#e4eff7';c.font='600 108px Arial';c.fillText('LOCAL LLM',70,139);
      c.fillStyle='#91b2cc';c.font='34px monospace';c.fillText('LANGUAGE → TOOLS → MONITORING',73,207);
      c.fillStyle='#152e45';c.fillRect(70,265,560,430);c.strokeStyle='#6ea6cd';c.lineWidth=3;c.strokeRect(70,265,560,430);
      c.fillStyle='#e7f2fa';c.font='600 138px Arial';c.fillText('LLM',197,473);
      c.fillStyle='#9fc4df';c.font='36px monospace';c.fillText('LOCAL INFERENCE',187,536);
      const network=[[150,603],[240,645],[350,595],[465,644],[546,602]];
      c.strokeStyle='#608da9';c.lineWidth=3;for(let i=0;i<network.length-1;i++){c.beginPath();c.moveTo(...network[i]);c.lineTo(...network[i+1]);c.stroke();}
      c.fillStyle='#c0e5ff';for(const [x,y] of network){c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.fill();}
      c.fillStyle='#e4eff7';c.font='54px Arial';c.fillText('LabVIEW',775,330);
      c.fillStyle='#93b4cf';c.font='29px monospace';c.fillText('SYSTEM MONITORING',777,379);
      for(let i=0;i<4;i++){const y=435+i*65;c.strokeStyle='#243e53';c.beginPath();c.moveTo(775,y);c.lineTo(w-75,y);c.stroke();}
      for(let line=0;line<2;line++){c.strokeStyle=line?'#a0b8c9':'#80d1ff';c.lineWidth=5;c.beginPath();for(let i=0;i<70;i++){const x=775+i*9,y=525+line*65-Math.sin(i*.18+line)*28-Math.cos(i*.53)*12;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}
      c.strokeStyle='#93bbd5';c.lineWidth=4;c.beginPath();c.moveTo(657,477);c.lineTo(735,477);c.lineTo(721,465);c.moveTo(735,477);c.lineTo(721,489);c.stroke();
      c.fillStyle='#a9c3d5';c.font='34px monospace';c.fillText('REQUEST',90,810);c.fillText('VALIDATED TOOL CALL',470,810);c.fillText('STATUS',1260,810);
      c.strokeStyle='#416983';c.lineWidth=4;c.beginPath();c.moveTo(90,742);c.lineTo(w-90,742);c.stroke();
    },1536,900);
    mesh(monitor,new THREE.PlaneGeometry(3.78,2.16),new THREE.MeshBasicMaterial({map:dashboard,toneMapped:false}),0,1.98,-.466);
    rounded(monitor,3.65,.15,.85,white,0,.65,.43);rounded(monitor,2.35,.045,.48,graphite,-.15,.76,.47);
    for(let row=0;row<3;row++)for(let col=0;col<12;col++)box(monitor,.12,.014,.06,aluminum,-1.02+col*.15,.79,.3+row*.1);
    const mouse=rounded(monitor,.19,.06,.26,graphite,1.37,.77,.46);
    batchStatic(monitor);
    for(let i=0;i<3;i++){
      const signal=sphere(monitor,.026,glow,0,1.98+2.16*(.5-742/900),-.442);
      animateStation(parent,t=>signal.position.x=-1.65+((t*.18+i/3)%1)*3.3);
    }
    tube(monitor,[[-1.35,.45,-.75],[-1.35,.31,-.1],[1.2,.31,-.1],[1.2,.52,.43]],.028,black);
  }
  // Project monitors and actuators only run in the visible inspection.
  function animateStation(station,update){
    animations.push(t=>{if(station.visible)update(t);});
  }
  function statusMaterial(color){return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.7,roughness:.35});}
  const aqua=statusMaterial(0x59cbdc),green=statusMaterial(0x6dcca3),copper=standard(0xbd8054,.7,.3);
  function dataLink(station,name,points,material=aqua,bidirectional=false){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const cable=mesh(station,new THREE.TubeGeometry(path,32,.023,6,false),graphite);cable.name=name;
    const packets=[sphere(station,.05,material),sphere(station,.05,material)];
    packets.forEach(p=>{p.castShadow=false;p.name=`${name}-packet`;});
    const point=new THREE.Vector3();
    const update=t=>packets.forEach((packet,i)=>{
      let u=(t*.22+i*.5)%1;if(bidirectional&&i)u=1-u;
      path.getPointAt(u,point);packet.position.copy(point);
    });update(0);animateStation(station,update);return cable;
  }
  function dashboard(station,name,title,paint,{x=0,y=2,z=-.8,w=2.6,h=1.5}={}){
    const panel=new THREE.Group();panel.name=name;panel.position.set(x,y,z);station.add(panel);
    rounded(panel,w+.12,h+.12,.16,graphite,0,0,0,.06);
    const c=document.createElement('canvas');c.width=1200;c.height=720;const ctx=c.getContext('2d');
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
    mesh(panel,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,toneMapped:false}),0,0,.091);
    const render=t=>{
      ctx.fillStyle='#091724';ctx.fillRect(0,0,1200,720);
      ctx.fillStyle='#e0eff8';ctx.font='600 58px Arial';ctx.fillText(title,42,76);
      ctx.fillStyle='#7798b2';ctx.font='22px monospace';ctx.fillText('ILLUSTRATIVE DATA / LIVE DEMO',44,121);
      paint(ctx,t);map.needsUpdate=true;
    };
    render(0);let lastTime=0;
    // Neighboring stations show the initial chart frame. Upload new
    // high-resolution chart textures only for the machine under inspection.
    animateStation(station,t=>{
      if(state.active!==station.userData.stopIndex||Math.abs(t-lastTime)<.1)return;
      lastTime=t;render(t);
    });
    return panel;
  }
  function chart(ctx,x,y,w,h,t,color='#7cdbed',phase=0){
    ctx.strokeStyle='#254156';ctx.lineWidth=2;
    for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(x,y+i*h/3);ctx.lineTo(x+w,y+i*h/3);ctx.stroke();}
    ctx.strokeStyle=color;ctx.lineWidth=5;ctx.beginPath();
    for(let i=0;i<64;i++){const px=x+i*w/63,py=y+h*.5+Math.sin(i*.19-t+phase)*h*.23+Math.cos(i*.47+phase)*h*.08;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.stroke();
  }
  function fixture(parent,x=0,z=0){
    rounded(parent,1.25,.44,1.1,white,x,.5,z);rounded(parent,1.4,.12,1.22,steel,x,.8,z);
    for(const dx of [-.5,.5])for(const dz of [-.4,.4])cylinder(parent,.036,.1,graphite,x+dx,.9,z+dz);
  }
  function lampCell(g){
    g.userData.equipment='dual-robot-headlamp-cell';
    robot(g,-1.62,-.18,.86,{name:'lamp-robot-left'});
    robot(g,1.62,-.18,.86,{name:'lamp-robot-right',yaw:Math.PI,phase:1.8});
    rounded(g,1.95,.48,.95,white,0,.6,.15,.09);rounded(g,1.8,.15,.8,graphite,0,.96,.15);
    for(const x of [-.64,.64])cylinder(g,.045,.35,steel,x,1.16,.18);
    headlamp(g);
    for(const x of [-1.93,1.93])column(g,x,.2,-1.1,2.7);
    box(g,3.96,.11,.11,aluminum,0,2.9,-1.1);screen(g,'LAMP INSPECTION','DUAL ROBOT CELL',1.4,.42,0,2.65,-1.05);
  }
  function visionCell(g){
    g.userData.equipment='four-direction-vision-and-pick-place';
    fixture(g,0,0);rounded(g,.66,.14,.48,graphite,0,.97,0);
    rounded(g,.35,.12,.28,white,0,1.1,0);
    // The four bases form a compass around the shared alignment fixture.
    const specs=[['west',-1.65,0,0,'gripper',.72],['east',1.65,0,Math.PI,'gripper',.72],['north',0,-1.2,-Math.PI/2,'vision',.65],['south',0,1.2,Math.PI/2,'vision',.6]];
    specs.forEach(([direction,x,z,yaw,tool,scale],i)=>robot(g,x,z,scale,{name:`vision-robot-${direction}`,yaw,tool,phase:i*1.6}));
    for(const x of [-1.55,1.55]){
      rounded(g,.7,.11,.46,graphite,x,.38,.93);
      for(const dx of [-.17,.17])rounded(g,.16,.07,.18,white,x+dx,.48,.93);
    }
    const optic=ring(g,.27,.02,aqua,0,1.19,0);optic.rotation.x=-Math.PI/2;optic.name='alignment-target';
    box(g,.54,.008,.018,aqua,0,1.18,0);box(g,.018,.008,.5,aqua,0,1.18,0);
    const pulse=new THREE.MeshBasicMaterial({color:0x80ddf0,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false});
    const scan=mesh(g,new THREE.PlaneGeometry(.7,.5),pulse,0,1.24,0);scan.rotation.x=-Math.PI/2;scan.castShadow=false;scan.name='vision-scan';
    animateStation(g,t=>{scan.position.y=1.22+(Math.sin(t*1.2)+1)*.09;pulse.opacity=.1+(Math.sin(t*1.2)+1)*.06;});
    for(const x of [-1.6,1.6])column(g,x,.2,-1.5,3.05);
    box(g,3.3,.12,.12,aluminum,0,3.25,-1.5);
    for(const x of [-.38,.38])box(g,.075,.12,1.2,steel,x,3.25,-.9);
    box(g,.9,.12,.14,aluminum,0,3.25,-.3);
    cylinder(g,.08,.25,steel,0,3.08,-.3);
    const cameraRig=new THREE.Group();cameraRig.name='overhead-vision-camera';cameraRig.position.set(0,2.9,-.3);g.add(cameraRig);
    const target=new THREE.Vector3(0,1.19,0);
    cameraRig.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),target.clone().sub(cameraRig.position).normalize());
    rounded(cameraRig,.64,.48,.4,graphite,0,0,0,.06);
    for(const x of [-.24,.24])box(cameraRig,.04,.36,.3,steel,x,0,-.015);
    for(let i=0;i<5;i++)box(cameraRig,.3,.018,.018,black,0,-.12+i*.06,-.21);
    const barrel=cylinder(cameraRig,.19,.26,black,0,0,.31);barrel.rotation.x=Math.PI/2;
    ring(cameraRig,.19,.025,steel,0,0,.4);
    const lens=cylinder(cameraRig,.135,.025,cobalt,0,0,.445);lens.rotation.x=Math.PI/2;lens.name='overhead-camera-lens';
    const lightMaterial=aqua.clone();
    ring(cameraRig,.245,.035,lightMaterial,0,0,.42);
    sphere(cameraRig,.025,glow,.21,.15,.215);
    tube(g,[[.23,2.94,-.48],[.36,3.12,-.53],[.38,3.34,-.9],[.38,3.34,-1.5],[1.55,3.34,-1.5],[1.6,2.2,-1.5]],.022,black);
    // Fine optical sight-lines reveal the inspected area without covering the robots.
    const sightMaterial=new THREE.LineBasicMaterial({color:0x78d2ee,transparent:true,opacity:.22,depthWrite:false});
    const origin=new THREE.Vector3(0,0,.47).applyQuaternion(cameraRig.quaternion).add(cameraRig.position);
    const points=[];
    for(const x of [-.35,.35])for(const z of [-.25,.25])points.push(origin,new THREE.Vector3(x,1.2,z));
    const sights=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),sightMaterial);g.add(sights);
    animateStation(g,t=>{lightMaterial.emissiveIntensity=.65+Math.sin(t*1.2)*.15;sightMaterial.opacity=.18+(Math.sin(t*1.2)+1)*.035;});
    screen(g,'PICK & PLACE / ACTIVE ALIGN','OVERHEAD VISION / SHARED FIXTURE',2.6,.4,0,2.61,-1.45);
  }

  function dispensingCell(g){
    g.userData.equipment='robot-dispensing-feedback-cell';
    const sweep=t=>Math.sin(t*.5)*.28;
    robot(g,-1.25,.1,.9,{name:'dispensing-robot',tool:'dispenser',sweep});
    rounded(g,1.45,.55,1.05,white,-.2,.55,.2);
    rounded(g,1.5,.13,1.1,steel,-.2,.91,.2);
    rounded(g,1.12,.04,.74,graphite,-.2,.995,.2);
    // The deposited bead follows the actual nozzle's horizontal sweep.
    const beadPoints=[];for(let i=0;i<=40;i++){
      const a=-.28+i*.56/40;
      beadPoints.push([-1.25+.9*(Math.cos(a)*1.14+Math.sin(a)*.08),1.023,.1+.9*(-Math.sin(a)*1.14+Math.cos(a)*.08)]);
    }
    const bead=tube(g,beadPoints,.025,aqua.clone());bead.name='deposited-bead';
    tank(g,-1.65,-1.05,.27,1.05);
    tube(g,[[-1.65,1.8,-1.05],[-1.8,2,-.7],[-1.35,1.6,-.15],[-1.25,.9,-.05]],.035,cobalt);
    rounded(g,.82,1.5,.58,white,1.5,.98,-.15);column(g,1.5,.2,-.15,.3);
    const controller=dashboard(g,'dispensing-controller','DISPENSE CONTROL',(c,t)=>{
      c.fillStyle='#81d9e9';c.font='600 115px Arial';c.fillText((48+Math.sin(t*.5)*3).toFixed(1),56,285);
      c.font='30px monospace';c.fillText('FLOW / DEMO',60,335);chart(c,56,390,1080,175,t);
      c.fillStyle='#a3bacc';c.font='34px Arial';c.fillText('SETPOINT  /  MEASURE  /  ADJUST',56,654);
    },{x:1.5,y:1.45,z:.17,w:.72,h:.8});
    controller.userData.control='variable-flow-feedback';
    // A separate networked machine makes controller-to-equipment communication visible.
    rounded(g,1.4,.8,.7,graphite,.05,.66,-1.12);
    rounded(g,1.26,.54,.07,white,.05,.75,-.72);
    screen(g,'EQUIPMENT','COMMAND / FEEDBACK',1.13,.37,.05,1.36,-.68);
    for(const x of [-.45,0,.45])box(g,.08,.08,.04,green,x,.72,-.66);
    dataLink(g,'controller-equipment-link',[[1.5,.54,-.15],[1.18,.3,-.65],[.65,.3,-1.12],[.6,.75,-1.12]],aqua,true);
    dataLink(g,'nozzle-feedback-link',[[-.2,1.03,.4],[.45,.32,.62],[1.45,.32,.62],[1.5,.74,.18]],green);
    animateStation(g,t=>{bead.material.emissiveIntensity=.65+Math.sin(t*.5)*.12;});
  }
  function waterCell(g){
    animateStation(g,buildWaterBay(g,kit));
  }
  function batteryCell(g){
    g.userData.equipment='battery-charge-discharge-monitoring';
    rounded(g,2.14,.24,1.65,graphite,-.94,.42,.28);
    const cells=new THREE.Group();cells.name='battery-cell-pack';g.add(cells);
    for(let row=0;row<2;row++)for(let col=0;col<6;col++){
      const x=-1.8+col*.34,z=-.12+row*.8;
      const cell=cylinder(cells,.136,.64,cobalt,x,.88,z);cell.name='battery-cell';
      cylinder(cells,.1,.03,steel,x,1.216,z);cylinder(cells,.04,.025,copper,x,1.24,z);
    }
    for(const z of [-.12,.68])box(g,1.86,.023,.055,copper,-.95,1.26,z);
    const board=new THREE.Group();board.name='charge-discharge-circuit';board.position.set(1.05,.68,.04);g.add(board);
    rounded(board,1.34,.1,1.28,standard(0x1d5d59,.25,.55));
    for(const x of [-.51,.51])for(const z of [-.5,.5])cylinder(board,.025,.11,steel,x,.01,z);
    for(const x of [-.28,.28]){
      rounded(board,.33,.12,.39,black,x,.12,0);
      for(let k=0;k<5;k++)box(board,.4,.035,.022,steel,x,.14,-.15+k*.07);
    }
    for(const z of [-.4,.4]){
      cylinder(board,.095,.2,graphite,-.46,.16,z);
      const coil=ring(board,.1,.035,copper,.43,.13,z);coil.rotation.x=-Math.PI/2;
      for(const x of [-.2,0,.2])box(board,.1,.028,.045,amber,x,.075,z);
      box(board,.9,.008,.016,copper,0,.059,z+.08);
    }
    const supply=new THREE.Group();supply.name='bidirectional-charger';g.add(supply);
    rounded(supply,1.28,.46,.62,white,1.06,.46,1.01);screen(supply,'CHARGE ↔ DISCHARGE','CURRENT CONTROL',1.05,.29,1.06,.5,1.34);
    const positive=standard(0xc46359,.25,.4);
    tube(g,[[-.05,1.26,-.12],[.28,1.32,-.12],[.3,.85,.1],[.4,.78,.1]],.027,positive);
    tube(g,[[-.05,1.26,.68],[.25,1.1,.72],[.35,.81,.38],[.43,.78,.35]],.027,black);
    tube(g,[[1.05,.72,.6],[1.05,.82,.78],[1.05,.72,1.02]],.03,black);
    const energyCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(1.05,.76,1.02),new THREE.Vector3(.5,.86,.8),new THREE.Vector3(.1,1.3,.5),new THREE.Vector3(-.94,1.3,.28)]);
    mesh(g,new THREE.TubeGeometry(energyCurve,32,.018,6,false),graphite);
    const chargeDot=sphere(g,.055,green);chargeDot.name='charge-discharge-current';chargeDot.castShadow=false;
    const sample=t=>{const phase=(t%16)/16;return{charging:phase<.5,soc:62+12*(1-Math.cos(phase*Math.PI*2))/2};};
    const point=new THREE.Vector3();
    const flow=t=>{const state=sample(t),u=(t*.25)%1;energyCurve.getPointAt(state.charging?u:1-u,point);chargeDot.position.copy(point);chargeDot.material=state.charging?green:aqua;};flow(0);animateStation(g,flow);
    for(const x of [-1.35,1.35])column(g,x,.2,-1.02,1.5);
    dashboard(g,'battery-live-monitor','BATTERY / LIVE MONITORING',(c,t)=>{
      const state=sample(t);c.fillStyle=state.charging?'#92e9b9':'#88d9ff';c.font='600 46px Arial';c.fillText(state.charging?'CHARGING':'DISCHARGING',48,195);
      c.fillStyle='#deeff8';c.font='56px Arial';c.fillText(`${state.soc.toFixed(0)}% SOC`,48,278);c.fillText(`${state.charging?'+':'−'}2.4 A`,440,278);c.fillText(`${(28+Math.sin(t*.3)*.8).toFixed(1)}°C`,840,278);
      for(let i=0;i<12;i++){
        const height=90+state.soc*.65+Math.sin(i*.8+t*.3)*13,x=50+i*92;
        c.fillStyle='#234052';c.fillRect(x,324,62,185);c.fillStyle=i%3?'#65bbd0':'#84dac7';c.fillRect(x,509-height,62,height);
        c.fillStyle='#aac9dd';c.font='22px monospace';c.fillText(String(i+1).padStart(2,'0'),x+16,542);
      }
      chart(c,50,574,1090,80,t*.5);c.fillStyle='#92b5cb';c.font='23px monospace';c.fillText('CELL VOLTAGES  /  CURRENT  /  TEMPERATURE',50,695);
    },{x:0,y:2.25,z:-.87,w:3.15,h:1.48});
  }

  const halo=texture((ctx,w,h)=>{
    const fade=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,h/2);
    fade.addColorStop(0,'#fff');fade.addColorStop(.2,'#fff9');fade.addColorStop(.45,'#fff3');fade.addColorStop(1,'#fff0');
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  },64,64);

  const staticProjects={embedded:buildEmbedded,viewer:buildViewer,journey:buildJourney,smartfarm:buildFarm};
  const machines={g90:lampCell,vision:visionCell,process:dispensingCell,
    water:waterCell,battery:batteryCell,'local-llm':llmMonitoring};

  // Reuse each machine in its full-sized road bay and its instrumented close-up.
  function enclosure(g,i){
    const cell=new THREE.Group();
    const {plc}=buildCell(cell,kit,i);
    dressCell(cell,kit,i);
    buildServices(cell,kit,i);
    const bloom=new THREE.SpriteMaterial({map:halo,color:0xff9417,transparent:true,depthTest:false,
      opacity:.43,depthWrite:false,blending:THREE.AdditiveBlending});
    const beacon=new THREE.Sprite(bloom);
    beacon.scale.set(.83,.83,1);beacon.position.set(2.13,3.935,-.25);cell.add(beacon);
    batchStatic(cell);
    g.add(cell);
    return {cell,plc};
  }
  const enclosures=new Map();
  function prepareStation(stop){
    const {index:i,id}=stop;
    if(stations[i])return;
    platform(stop,i);
    const g=stations[i];
    let plc;
    if(i===0){
      ({plc}=enclosure(g,i));
      arm=buildArm(g,kit);
      signals=arm.update(0);
    }else if(staticProjects[id]){
      const equipment=new THREE.Group();
      staticProjects[id](equipment,kit);
      batchStatic(equipment);
      g.add(equipment);
    }else machines[id](g);
    readouts[i]=instrumentation(g,id,arm,plc);
  }

  const visible3D=()=>state.mode==='road'||state.mode==='factory'||state.mode==='project';
  let revision=0;
  let centerX=stops[state.active].x,scaleFactor=stops[state.active].size;
  let baseY=stops[state.active].baseY;
  const lineMap=document.querySelector('#line-map');
  const aim=new THREE.Vector3();
  const toward=(x,to,speed)=>Math.abs(x-to)<.0004?to:x+(to-x)*speed;
  const caption=document.querySelector('#station-card');
  const phase=document.querySelector('#build-stage');
  const dolly=followRoad(state.active,stops.length-1);
  const portfolio=stage.parentElement;
  const dispatch=document.querySelector('#dispatch');
  const finalBay=()=>state.mode==='road'&&state.active===stops.length-1;
  let moving=false,previousMode;
  // A visit from the map or from the project notes is for inspection.
  // Only play automatically on arrival along the line.
  let dwell=Infinity,driveTime=null,restorePause=false;
  function playDeparture(){
    if(!finalBay()||disposed||driveTime!==null||dwell===0)return;
    dwell=0;
    restorePause=paused;
    motion(false);
  }
  function revealPlan(){
    // Preserve the last WebGL frame just for the roof-to-floor dissolve.
    // Both views share the map projection, including in portrait.
    const roof=document.createElement('canvas');
    roof.className='roof-transition';
    roof.width=canvas.width;roof.height=canvas.height;
    roof.setAttribute('aria-hidden','true');
    roof.getContext('2d').drawImage(canvas,0,0);
    window.dispatchEvent(new Event('factory-departed'));
    draw();
    stage.append(roof);
    const fade={duration:1150,easing:'ease-in-out'};
    roof.animate({opacity:[1,0]},fade).onfinish=()=>roof.remove();
    lineMap.animate({opacity:[0,0,1]},fade);
  }
  function advanceDeparture(delta){
    if(driveTime===null){
      if(moving||state.drag||paused||!finalBay())return null;
      dwell-=delta;
      if(dwell>0)return null;
      driveTime=0;
      portfolio.dataset.driving='';
      lineMap.hidden=false;
      dispatch.textContent='Skip to overview';
      labelMotion();
    }else if(!paused)driveTime=Math.min(dispatchDuration,driveTime+Math.min(delta,.12));
    return departureAt(driveTime);
  }
  function select(){
    const entering=previousMode!==state.mode;
    stage.querySelector('.roof-transition')?.remove();
    if(restorePause){paused=true;restorePause=false;}
    driveTime=null;
    dwell=finalBay()&&!entering&&!paused&&!reduced.matches?2.4:Infinity;
    delete portfolio.dataset.driving;
    dispatch.hidden=!finalBay()||disposed;
    dispatch.textContent='Play drive-out';
    labelMotion();
    previousMode=state.mode;
    if(!visible3D())return;
    const project=state.mode==='project';
    if(entering)caption.style.opacity=phase.style.opacity='';
    if(!project){
      if(!road)road=buildRoad(renderer,kit,builders,stops);
      if(entering)dolly.advance(state.active,0,true);
    }
    if(project){
      if(!benchBuilt){buildBench(scene,kit);benchBuilt=true;}
      for(const p of stops)if(p.zone===state.zone){
        prepareStation(p);
        const g=stations[p.index];
        scene.add(g);g.position.set(p.x,p.baseY,0);g.rotation.y=0;g.scale.setScalar(p.size);
      }
      if(entering){
        const p=stops[state.active];
        centerX=p.x;scaleFactor=p.size;baseY=p.baseY;
      }
    }
    if(project&&[2,3,4].includes(state.active)&&!enclosures.has(state.active)){
      const {cell}=enclosure(stations[state.active],state.active);
      enclosures.set(state.active,cell);
    }
    for(const [i,cell] of enclosures)cell.visible=project&&i===state.active;
    stations.forEach((g,i)=>g.visible=project&&stops[i].zone===state.zone);
    stage.dataset.currentStation=String(state.active);
    revision++;
    wake();
  }
  function detailCamera(w,h,travel){
    const {portrait}=state;
    const yaw=portrait?-.19:.29;
    const elevation=.37;
    const distance=(18+7*travel)*scaleFactor;
    const inspectUnit=portrait?Math.min(w/7.6,h/14.7):Math.min(w/11.2,h/7.3);
    const scale=inspectUnit/scaleFactor*(1-.33*travel);
    const height=[0,2,3,4].includes(state.active)?1.82:1.42;
    aim.set(centerX,height*scaleFactor+baseY,0);
    camera.position.set(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),Math.cos(yaw)*Math.cos(elevation))
      .multiplyScalar(distance).add(aim);
    camera.near=1.5;camera.far=500;
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(h/(2*scale*distance)));
    camera.setViewOffset(w,h,portrait?0:-.165*w,portrait?.086*h:0,w,h);
    camera.lookAt(aim);camera.updateMatrixWorld();
    return distance;
  }
  function draw(delta=0){
    const speed=reduced.matches||paused?1:1-Math.exp(-delta*8.6);
    const w=stage.clientWidth,h=stage.clientHeight;
    moving=false;
    if(state.mode==='road'||state.mode==='factory'){
      const overview=state.mode==='factory';
      const drag=driveTime===null?state.drag||0:0;
      moving=dolly.advance(state.active+(reduced.matches?0:drag),Math.min(delta,.075),reduced.matches,!!drag);
      const p=dolly.position;
      // Keep the title tied to the approaching bay, even during long jumps.
      if(moving||caption.style.opacity){
        const distance=Math.abs(p-state.active);
        caption.style.opacity=distance<.035?'':String(1-THREE.MathUtils.smoothstep(distance,.035,.67));
        phase.style.opacity=distance<.035?'':String(1-THREE.MathUtils.smoothstep(distance,.035,.23));
      }
      for(const stop of stops){
        const i=stop.index;
        const visible=overview||(i>=p-1.02 && i<=p+2.55);
        if(visible){
          prepareStation(stop);
          road.place(i,stations[i]);
        }
        if(stations[i])stations[i].visible=visible;
      }
      animations.forEach(fn=>fn(time));
      if(stations[0]?.visible)arm.update(time);
      const shot=advanceDeparture(delta);
      const mapRect=overview||shot?.match?lineMap.getBoundingClientRect():null;
      road.draw(camera,w,h,state.portrait,dolly,time,renderOptics,quality,moving,
        {overview,shot,mapRect,delivered:state.delivered});
      if(driveTime===dispatchDuration)revealPlan();
      return;
    }
    const next=stops[state.active];
    centerX=toward(centerX,next.x,speed);
    scaleFactor=toward(scaleFactor,next.size,speed);
    baseY=toward(baseY,next.baseY,speed);
    const travel=Math.min(1,Math.abs(centerX-next.x)/4);
    const distance=detailCamera(w,h,travel);
    animations.forEach(fn=>fn(time));
    if(stations[0]?.visible)signals=arm.update(time);
    renderOptics(scene,revision,distance,1,quality);
    const showTags=travel<.075;
    renderTags(camera,readouts[state.active],time,signals,showTags?1:0);
  }
  function frame(now){
    raf=0;
    if(disposed||document.hidden||document.querySelector('dialog[open]')||!visible3D()){last=0;return;}
    const elapsed=(now-(last||now))/1000;
    if(elapsed>.044){slow++;steady=0;}else if(elapsed>0){slow=0;steady=elapsed<.022?steady+1:0;}
    if(slow>=6&&quality>.74){quality-=.16;slow=0;setResolution();}
    else if(steady>180&&quality<.99){quality+=.16;steady=0;setResolution();}
    const delta=Math.min(elapsed,.24);
    last=now;
    if(!paused)time+=delta;
    draw(delta);
    if(!raf&&(!paused||moving))raf=requestAnimationFrame(frame);
  }
  function wake(){
    if(!disposed&&!raf){last=0;raf=requestAnimationFrame(frame);}
  }
  function setResolution(){
    const w=stage.clientWidth,h=stage.clientHeight;
    // Supersample fine cables and metal edges when the frame budget
    // allows it. Retain the lower tiers for slower GPUs and swipes.
    const high=quality>.99;
    const density=THREE.MathUtils.clamp(devicePixelRatio,high?1.33:1.16,high?2:1.75);
    const ratio=quality*Math.min(density,Math.sqrt((high?3300000:2650000)/Math.max(w*h,1)));
    renderer.setDrawingBufferSize(w,h,ratio);
  }
  function resize(){
    setResolution();
    wake();
  }
  function labelMotion(){
    motionButton.setAttribute('aria-pressed',String(paused));
    motionButton.setAttribute('aria-label',driveTime===null?
      (paused?'Enable ambient motion':'Pause ambient motion'):(paused?'Resume drive-out':'Pause drive-out'));
  }
  function motion(value){
    paused=value;labelMotion();wake();
  }
  dispatch.addEventListener('click',()=>{
    if(driveTime===null)playDeparture();
    else window.dispatchEvent(new Event('factory-departed'));
  });
  window.addEventListener('factory-dispatch',()=>{if(!paused)playDeparture();});
  motionButton.addEventListener('click',()=>motion(!paused));
  reduced.addEventListener('change',()=>motion(reduced.matches));
  window.addEventListener('factory-mode',select);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',wake);
  window.addEventListener('factory-resume',wake);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disposed=true;cancelAnimationFrame(raf);fail('WebGL context lost');});
  setResolution();select();if(visible3D())draw();labelMotion();
  if(paused){cancelAnimationFrame(raf);raf=0;}
  stage.classList.add('webgl-ready');
  window.dispatchEvent(new CustomEvent('factory-ready'));
}
