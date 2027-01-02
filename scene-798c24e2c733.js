import * as THREE from './vendor/three.module.min.js';

import {departureAt,dispatchDuration,frameDeparture,buildSky} from './twin/dispatch.js?v=826715ca7b6a';
import {buildExterior} from './twin/exterior.js?v=27fe5f36e3ae';
import {buildRoad,followRoad} from './twin/road.js?v=7c65bad9403c';
import {buildWaterBay,waterCycle,vesselFinish,diagram as waterDiagram,remote as waterRemote} from './twin/water-bay.js?v=d8be12f5f056';
import {buildGantry} from './twin/gantries.js?v=5506afbfcdf5';
import {buildFitter} from './twin/fitters.js?v=63f0e6bc9369';
import {buildLineArms,buildAuxiliaryArms,inspectionSample,scanDuration,scanZones} from './twin/line-arms.js?v=9c0018ea65ee';
import {buildOverlay,checkDimension,limits} from './twin/inspection.js?v=8a22d1e641b1';
import {buildLineServices} from './twin/line-services.js?v=b14e65449ff0';
import {buildWorks} from './twin/works.js?v=a5bb7a2e1f06';
import {buildAisle,buildBench} from './twin/aisle.js?v=c748c366106d';
import {buildControls,ladder,floorPlan,shiftSample,thermalCycle,dyeScreen,dyeRecipe,dyeStep} from './twin/control-units.js?v=ef3e4267fb8e';
import {buildProcessUnit,buildLampModule,alignmentSample,drawAlignment,sealPath,dispenseCycle,armDrive} from './twin/process-units.js?v=111474e0942a';
import {buildStudyUnit,batteryCycle,chargeHistory,cellVoltages} from './twin/study-units.js?v=98738b392763';
import {buildSupply} from './twin/supply.js?v=4dfecf45df33';
import {buildChassis} from './twin/chassis.js?v=0d2a57c51c25';
import {buildCountryman} from './twin/countryman.js?v=a14225e7037e';
import {buildVehicle,vehicleContact} from './twin/bodywork.js?v=8740a0e84d43';
import {buildCarrier} from './twin/carrier.js?v=bb24f6143a10';
import {buildFixture} from './twin/fixtures.js?v=c78329107442';
import {buildServices} from './twin/services.js?v=381f256d6b8e';
import {buildFarm,buildJourney,planting} from './twin/study.js?v=25d025fbe5e5';
import {buildEmbedded,buildViewer} from './twin/console.js?v=7dd659f86d7e';
import {dressCell} from './twin/hall.js?v=987ed4aab428';
import {optics} from './twin/optics.js?v=b1e6087ed35c';
import {studioPaint,hallFinish} from './twin/lighting.js?v=ddc3be43cb3e';
import {buildArm} from './twin/arm.js?v=5d050bef8acb';
import {buildCell} from './twin/cell.js?v=48f137204787';
import {batchStatic,batchEnamel} from './twin/batch.js?v=4c6e91eeda41';
import {instrumentation, createReadouts} from './twin/readouts.js?v=e099eba22369';

const stage=document.querySelector('#scene-viewport');
const canvas=document.querySelector('#identity-canvas');
const motionButton=document.querySelector('#motion-toggle');
let renderer;
export function startFactory(){
  if(renderer)return;
  try {
    // Pass the context to Three so disabled WebGL can go straight to text notes.
    const options={alpha:true,antialias:true,powerPreference:'high-performance'};
    const context=canvas.getContext('webgl2',options);
    if(!context){
      window.dispatchEvent(new Event('factory-unavailable'));
      return;
    }
    renderer=new THREE.WebGLRenderer({canvas,context,...options});
    createFactory();
  } catch(error) { fail(error); }
}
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
  let raf=0,last=0,time=0,disposed=false;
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
  let vesselMaterial;
  Object.assign(kit,{ladder,thermalCycle,dyeScreen,dyeRecipe,dyeStep,shiftSample,batteryCycle,waterCycle,dispenseCycle,waterDiagram,waterRemote,
    vesselFinish:()=>vesselMaterial??=vesselFinish()});
  const builders={buildAisle,buildWorks,buildExterior,buildSky,frameDeparture,buildVehicle,vehicleContact,buildCarrier,buildLineArms,buildAuxiliaryArms,buildGantry,buildFitter,buildLineServices,buildSupply,buildChassis,planting,buildControls,buildProcessUnit,buildStudyUnit,buildCountryman};
  function platform(stop,index){
    const group=new THREE.Group();
    group.name='station-'+stop.id;
    group.userData.stopIndex=index;
    group.position.set(stop.x,stop.baseY,0);
    group.scale.setScalar(stop.size);
    scene.add(group);
    if(stop.id!=='plc-ai'&&stop.id!=='water'){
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
    box(arm,.035,.23,.11,steel,1.05,.67,.08);box(arm,.035,.23,.11,steel,1.23,.67,.08);
    batchStatic(arm);
    animateStation(parent,t=>{arm.rotation.y=Math.sin(t*.45+(options.phase??x))*.13;});return g;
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
    const lamp=new THREE.Group();
    lamp.name='automotive-headlamp';lamp.position.set(0,1.62,.15);parent.add(lamp);
    const piece=(shape,m,x,y,z)=>mesh(lamp,shape,m,x-1.12,y-1.471,z-.096);
    const zones=buildLampModule({piece,trim:graphite,steel,black,cobalt,light:kit.light,
      amber:new THREE.MeshBasicMaterial({color:0xffad45,toneMapped:false})},1);
    const bracket=new THREE.Group();
    lamp.add(bracket);
    for(const x of [-.64,.64]){
      box(bracket,.323,.153,.477,graphite,x,-.419,-.051);
      box(bracket,.198,.172,.263,steel,x,-.304,-.049);
      cylinder(bracket,.041,.043,black,x,-.419,.199).rotation.x=Math.PI/2;
    }
    for(let k=0;k<8;k++)box(bracket,.037,.251,.264,graphite,-.478+.141*k,-.091,-.367);
    tube(bracket,[[-.373,-.038,-.264],[-.611,-.277,-.496],[-.427,-.641,-.53],[.093,-.741,-.241]],.034,rubber);
    kit.batchEnamel(bracket,true);
    const beamFade=texture((c,w,h)=>{
      const gradient=c.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.24,'#565656');gradient.addColorStop(1,'#000');
      c.fillStyle=gradient;c.fillRect(0,0,w,h);
    },32,128);beamFade.colorSpace=THREE.NoColorSpace;
    const beams=zones.map(({x,y,z})=>{
      const material=new THREE.MeshBasicMaterial({color:0xb5dfff,alphaMap:beamFade,transparent:true,
        blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false});
      for(const row of [-1,1]){
        const beam=mesh(lamp,geom('matrix-beam',()=>new THREE.CylinderGeometry(.047,.235,1.48,16,1,true)),
          material,x-1.12,y-1.485+.163*row,z+.644);
        beam.name='headlamp-beam';beam.scale.x=1.574;
        beam.rotation.x=-Math.PI/2;beam.castShadow=beam.receiveShadow=false;
      }
      return material;
    });
    const spill=new THREE.PointLight(0xb8dfff,2.2,4,2);spill.position.set(0,0,.65);lamp.add(spill);
    const illuminate=t=>{
      let intensity=0;
      for(let i=0;i<zones.length;i++){
        const power=1-THREE.MathUtils.smootherstep(Math.abs(1.709*Math.sin(t*1.07)-zones[i].x),.084,1.023);
        zones[i].material.color.setHex(0xd8efff).multiplyScalar(.12+power);
        beams[i].opacity=.04+.159*power;
        intensity+=power;
      }
      spill.intensity=1.56+intensity*.852;
    };
    illuminate(0);animateStation(parent,illuminate);
    batchStatic(lamp);
    return lamp;
  }
  function llmMonitoring(parent){
    const monitor=new THREE.Group();monitor.name='llm-monitoring-console';parent.add(monitor);
    for(const x of [-1.35,1.35])column(monitor,x,.2,-.75,1.7);
    rounded(monitor,3.96,2.3,.18,graphite,0,1.98,-.57,.08);
    const map=texture((c,w,h)=>floorPlan(c,w,h,0),1024,580);
    const display=mesh(monitor,new THREE.PlaneGeometry(3.78,2.16),
      new THREE.MeshBasicMaterial({map,toneMapped:false}),0,1.98,-.466);
    display.name='Live site layout';
    const context=map.image.getContext('2d');

    // A scaled tabletop model repeats the displayed cells. The position
    // marker travels along its actual aisles, following the same sample.
    const px=x=>(x-318)*.0053,pz=y=>.39+(y-197)*.00258;
    rounded(monitor,3.65,.15,1.18,aluminum,0,.65,.39);
    box(monitor,3.52,.05,1.1,graphite,0,.737,.39);
    for(let i=0;i<4;i++){
      const x=i%2?363:87,y=i<2?61:225;
      box(monitor,.969,.033,.276,cobalt,px(x+94),.774,pz(y+53));
      for(let j=0;j<3;j++){
        const u=px(x+76+39*j),v=pz(y+54);
        box(monitor,.173,.145,.202,white,u,.856,v);
        box(monitor,.116,.015,.144,steel,u,.936,v);
        box(monitor,.124,.039,.011,i===1&&j===2?amber:glow,u,.864,v+.102);
      }
    }
    const line=new THREE.MeshBasicMaterial({color:0x5ccffb,toneMapped:false});
    for(const x of [47,319,590])box(monitor,.03,.008,.886,line,px(x),.767,.39);
    for(const y of [31,190,362])box(monitor,2.886,.008,.03,line,0,.767,pz(y));
    tube(monitor,[[-1.35,.45,-.75],[-1.35,.31,-.1],[1.2,.31,-.1],[1.2,.52,.43]],.028,black);
    batchStatic(monitor);
    const marker=sphere(monitor,.066,new THREE.MeshBasicMaterial({color:0xffbf4c,toneMapped:false}),0,.84,0);
    marker.name='Sample route position';marker.castShadow=false;
    let frame=-1;
    const update=t=>{
      const s=shiftSample(t);
      marker.position.set(px(s.x),.84,pz(s.y));
      if(state.active!==parent.userData.stopIndex||frame===Math.floor(t*10))return;
      frame=Math.floor(t*10);
      floorPlan(context,1024,580,t);map.needsUpdate=true;
    };
    update(0);animateStation(parent,update);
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
    robot(g,-1.62,-.674,.86,{name:'lamp-robot-left'});
    robot(g,1.62,-.674,.86,{name:'lamp-robot-right',yaw:Math.PI,phase:1.8});
    rounded(g,1.95,.48,.95,white,0,.6,.15,.09);rounded(g,1.8,.15,.8,graphite,0,.96,.15);
    for(const x of [-.64,.64])cylinder(g,.045,.35,steel,x,1.16,.18);
    headlamp(g);
    for(const x of [-1.93,1.93])column(g,x,.2,-1.399,2.7);
    box(g,3.96,.11,.11,aluminum,0,2.9,-1.399);
    // Side-by-side beam profiles on a photometric grid. The vertical
    // cursor travels with the physical detector on the opposite bench.
    rounded(g,2.377,.671,.107,graphite,0,2.621,-1.312);
    const map=texture((c,w,h)=>{
      c.fillStyle='#081923';c.fillRect(0,0,w,h);
      c.strokeStyle='#426179';c.lineWidth=1.5;
      for(let x=0;x<=w;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
      for(let y=0;y<=h;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
      for(const x of [137,375]){
        c.save();c.translate(x,79);c.scale(1,.358);
        const beam=c.createRadialGradient(0,0,2,0,0,114);
        for(const [r,col] of [[0,'#fffac8'],[.22,'#ffc440'],[.48,'#5cffc1'],[.73,'#2299ef'],[1,'#0644bd00']])beam.addColorStop(r,col);
        c.fillStyle=beam;c.fillRect(-115,-112,230,224);
        c.restore();
      }
      c.fillStyle='#cde6f5';c.font='bold 24px monospace';c.fillText('LAMP INSPECTION',16,29);
    },512,128);
    const monitor=mesh(g,new THREE.PlaneGeometry(2.289,.573),new THREE.MeshBasicMaterial({map,toneMapped:false}),0,2.621,-1.249);
    monitor.name='beam-pattern';
    const cursor=box(g,.015,.404,.009,kit.light,0,2.547,-1.237);
    animateStation(g,t=>cursor.position.x=.912*Math.sin(t*1.07));
  }
  // Work in each arm's local radial plane. The two jaws follow the
  // chuck tabs, while the other two wrists keep the optical axis in view.
  function alignmentArm(parent,direction,x,z,yaw,vision){
    const base=new THREE.Group(),plane=new THREE.Group();
    base.name='vision-robot-'+direction;
    base.userData.role=vision?'vision':'gripper';
    base.position.set(x,0,z);base.rotation.y=yaw;
    parent.add(base);base.add(plane);
    const span=Math.hypot(x,z);
    plane.position.x=span;
    cylinder(base,.264,.119,graphite,0,.309,0);
    cylinder(base,.195,.364,white,0,.546,0);
    cylinder(base,.219,.061,steel,0,.693,0);
    function link(length,r){
      const part=new THREE.Group();plane.add(part);
      rounded(part,length,r*1.38,r*1.5,white,length*.5,0,0);
      box(part,length*.58,r*.64,r*1.53,steel,length*.49,0,0);
      cylinder(part,r,r*2.04,graphite,0,0,0).rotation.x=Math.PI/2;
      for(const sign of [-1,1]){
        cylinder(part,r*.72,.023,steel,0,0,sign*r).rotation.x=Math.PI/2;
        ring(part,r*.556,.011,amber,0,0,sign*(r+.016));
      }
      tube(part,[[0,0,-r],[.12,.13,-r],[length*.73,.13,-r],[length,0,-r]],.019,rubber);
      kit.batchEnamel(part,true);
      return part;
    }
    const a=vision?.786:1.031,b=vision?.64:.89;
    const move=armDrive(link(a,.132),link(b,.117),-span,.75,0,a,b);
    const wrist=new THREE.Group();
    wrist.name=vision?'Tracking microscope':'Chuck gripper';
    plane.add(wrist);
    cylinder(wrist,.094,.19,graphite).rotation.x=Math.PI/2;
    if(vision){
      const lens=sensor(wrist,0,0,0);
      lens.rotation.y=Math.PI/2;lens.scale.setScalar(.604);
      ring(wrist,.094,.012,glow,.203,0,0).rotation.y=Math.PI/2;
    }else{
      box(wrist,.125,.197,.136,graphite,0,-.121,0);
      for(const sign of [-1,1]){
        box(wrist,.085,.128,.027,steel,0,-.262,sign*.08);
        box(wrist,.078,.038,.02,black,0,-.289,sign*.072);
      }
    }
    batchStatic(wrist);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return (chuck,engage)=>{
      const tx=chuck.x*c-chuck.z*s,tz=chuck.x*s+chuck.z*c;
      const reach=vision?.516+.22*(1-engage):.282;
      const rise=vision?.169+.11*(1-engage):.286;
      wrist.position.set(tx-reach,chuck.y+rise,tz);
      if(vision)wrist.rotation.z=-Math.atan2(rise,reach);
      move(wrist.position.x,wrist.position.y,tz);
    };
  }
  function visionCell(g){
    g.userData.equipment='four-direction-vision-and-pick-place';
    g.userData.alignment=alignmentSample;
    fixture(g);
    // Crossed slides with a gold-contact sensor carrier under the lens chuck.
    const table=new THREE.Group(),chuck=new THREE.Group();
    g.add(table,chuck);chuck.name='alignment-lens-chuck';
    for(const sign of [-1,1]){
      box(table,.96,.062,.112,graphite,0,.895,.263*sign);
      box(table,.102,.044,.74,steel,.292*sign,.984,0);
      cylinder(table,.068,.239,steel,.374*sign,1.192,0);
      box(table,.087,.078,.364,graphite,.374*sign,1.302,0);
      for(let k=-3;k<=3;k++)box(table,.035,.013,.081,amber,k*.065,1.141,sign*.188);
    }
    box(table,.84,.052,.75,aluminum,0,.946,0);
    box(table,.782,.059,.657,graphite,0,1.039,0);
    box(table,.61,.072,.487,black,0,1.105,0);
    box(table,.436,.012,.275,steel,0,1.147,0);
    box(table,.412,.025,.251,cobalt,0,1.162,0);
    kit.batchEnamel(table,true);
    for(const sign of [-1,1])box(chuck,.227,.052,.133,steel,.282*sign,0,0);
    for(const [r,h,y,mat] of [[.142,.079,-.092,black],[.187,.039,-.047,steel],
        [.202,.122,.022,graphite],[.192,.022,.084,amber],[.159,.029,.109,black],[.123,.017,.132,cobalt]]){
      cylinder(chuck,r,h,mat,0,y,0);
    }
    kit.batchEnamel(chuck);
    ring(chuck,.141,.012,glow,0,.127,0).rotation.x=Math.PI/2;
    // The four bases form a compass around the shared alignment fixture.
    const handlers=[
      alignmentArm(g,'west',-1.65,0,0,false),
      alignmentArm(g,'east',1.65,0,Math.PI,false),
      alignmentArm(g,'north',0,-1.2,-Math.PI/2,true),
      alignmentArm(g,'south',0,1.2,Math.PI/2,true)
    ];
    for(const x of [-1.55,1.55]){
      rounded(g,.7,.11,.46,graphite,x,.38,.93);
      for(const dx of [-.17,.17])rounded(g,.16,.07,.18,white,x+dx,.48,.93);
    }
    const optic=ring(g,.277,.014,aqua.clone(),0,1.19,0);
    optic.rotation.x=-Math.PI/2;optic.name='alignment-target';
    const pulse=new THREE.MeshBasicMaterial({color:0x80ddf0,transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false});
    const scan=mesh(g,new THREE.CylinderGeometry(.085,.235,.949,24,1,true),pulse,0,1.955,-.153);
    scan.rotation.x=-.174;scan.castShadow=scan.receiveShadow=false;scan.name='vision-scan';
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
    const align=t=>{
      const {dx,dy,dz,locked,engage,capture}=alignmentSample(t);
      chuck.position.set(dx*.014*engage,1.338+dz*.012*engage+.135*(1-engage),dy*.014*engage);
      for(const move of handlers)move(chuck.position,engage);
      optic.material.color.copy(locked?green.color:aqua.color);
      lightMaterial.emissiveIntensity=.32+engage*.34+capture*1.74;
      pulse.opacity=(.044+capture*.209)*engage;
      sightMaterial.opacity=(.138+capture*.359)*engage;
    };
    align(0);animateStation(g,align);
    for(const side of [-1,1]){
      const x=1.107*side,y=2.51,z=-1.37;
      box(g,.11,.351,.113,steel,x,3.058,z);
      rounded(g,1.33,1.031,.115,graphite,x,y,z);
      const map=texture((c,w,h)=>drawAlignment(c,w,h,0,side),320,244);
      const face=mesh(g,new THREE.PlaneGeometry(1.251,.954),new THREE.MeshBasicMaterial({map,toneMapped:false}),x,y,z+.063);
      face.name=side<0?'alignment-microscope':'alignment-feedback';
      const canvas=map.image,ctx=canvas.getContext('2d');
      let frame=0;
      animateStation(g,t=>{
        const next=Math.floor(t*12);
        if(next===frame||state.active!==g.userData.stopIndex)return;
        frame=next;
        drawAlignment(ctx,canvas.width,canvas.height,frame/12,side);
        map.needsUpdate=true;
      });
    }
  }

  function dispensingCell(g){
    g.userData.equipment='robot-dispensing-feedback-cell';
    const robot=new THREE.Group();robot.name='dispensing-robot';robot.userData.role='dispenser';g.add(robot);
    cylinder(robot,.36,.142,graphite,-1.35,.303,.1);
    cylinder(robot,.249,.546,white,-1.35,.603,.1);
    cylinder(robot,.265,.071,steel,-1.35,.86,.1);
    batchStatic(robot);
    const link=(length,r)=>{
      const limb=new THREE.Group();robot.add(limb);
      rounded(limb,length,1.24*r,1.31*r,white,length/2,0,0);
      rounded(limb,length*.57,.53*r,1.43*r,steel,length/2,0,0);
      cylinder(limb,r,2*r,graphite).rotateX(Math.PI/2);
      cylinder(limb,.8*r,.038,steel,0,0,r).rotateX(Math.PI/2);
      ring(limb,.565*r,.015,amber,0,0,r+.024);
      tube(limb,[[0,0,-r],[.143,.181,-r],[length*.71,.185,-r],[length,.071,-r]],.036,black);
      kit.batchEnamel(limb,true);
      return limb;
    };
    const drive=armDrive(link(1.125,.173),link(1.047,.144),-1.35,.966,.1,1.125,1.047);
    const nozzle=new THREE.Group();nozzle.name='dispensing-nozzle';robot.add(nozzle);
    cylinder(nozzle,.134,.31,graphite,0,0,0).rotateX(Math.PI/2);
    cylinder(nozzle,.092,.292,steel,0,-.221,0);
    cylinder(nozzle,.105,.157,cobalt,0,-.277,0);
    cylinder(nozzle,.058,.12,white,0,-.427,0);
    cylinder(nozzle,.025,.124,kit.orange,0,-.538,0);
    kit.batchEnamel(nozzle,true);
    rounded(g,1.45,.55,1.05,white,-.2,.55,.2);
    rounded(g,1.5,.13,1.1,steel,-.2,.91,.2);
    rounded(g,1.12,.04,.74,graphite,-.2,.995,.2);
    const sweep=sealPath((x,d)=>new THREE.Vector3(-.2+.623*x,1.035,.209+1.34*d));
    for(const s of [-1,1])mesh(g,new THREE.TubeGeometry(sweep.path,48,.012,6),steel,0,-.014,s*.044);
    const bead=mesh(g,new THREE.TubeGeometry(sweep.path,112,.021,8),aqua.clone());
    bead.name='deposited-bead';
    const stream=cylinder(robot,.013,.047,glow);stream.name='dispensing-stream';
    const dose=t=>{
      const {tip,lift,flow}=sweep.trace(bead,t);
      stream.position.copy(tip);stream.position.y+=.018;
      stream.visible=flow>0;
      nozzle.position.copy(tip);nozzle.position.y+=.64+.17*lift;
      drive(nozzle.position.x,nozzle.position.y,nozzle.position.z);
    };
    dose(0);animateStation(g,dose);
    tank(g,-1.65,-1.05,.27,1.05);
    tube(g,[[-1.65,1.8,-1.05],[-1.8,2,-.7],[-1.35,1.6,-.15],[-1.25,.9,-.05]],.035,cobalt);
    rounded(g,.82,1.5,.58,white,1.5,.98,-.15);column(g,1.5,.2,-.15,.3);
    const controller=dashboard(g,'dispensing-controller','DISPENSE CONTROL',(c,t)=>{
      c.fillStyle='#81d9e9';c.font='600 115px Arial';c.fillText(dispenseCycle(t).flow.toFixed(1),56,285);
      c.font='30px monospace';c.fillText('FLOW / DEMO',60,335);
      c.beginPath();
      for(let i=0;i<=128;i++)c.lineTo(56+i*8.44,563-3.36*dispenseCycle(t-5.8+i*5.8/128).flow);
      c.strokeStyle='#81d9e9';c.lineWidth=9;c.stroke();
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
  }
  function waterCell(g){
    animateStation(g,buildWaterBay(g,kit));
  }
  function batteryCell(g){
    g.userData.equipment='battery-charge-discharge-monitoring';
    const pack=new THREE.Group();pack.name='battery-cell-pack';g.add(pack);
    rounded(pack,2.14,.24,1.65,graphite,-.94,.42,.28);
    for(const z of [-.12,.68]){
      for(let col=0;col<6;col++){
        const x=-1.8+col*.34;
        const cell=cylinder(pack,.136,.64,cobalt,x,.88,z);cell.name='battery-cell';
        cylinder(pack,.14,.053,steel,x,1.184,z);
        cylinder(pack,.088,.036,black,x,1.224,z);
        cylinder(pack,.037,.089,steel,x,1.258,z);
      }
      box(pack,1.86,.023,.073,copper,-.95,1.26,z);
    }
    for(const x of [-1.971,.061])box(pack,.087,.746,1.18,aluminum,x,.917,.277);
    for(const y of [.61,1.168])box(pack,2.036,.081,.068,steel,-.95,y,.877);
    // The board is tilted toward the operator on four insulated standoffs.
    const board=new THREE.Group();board.name='charge-discharge-circuit';
    board.position.set(1.047,1.012,.24);board.rotation.x=-.667;g.add(board);
    const solder=standard(0xd7deeb,.85,.26),mask=standard(0x10745b,.17,.48);
    rounded(board,1.537,1.024,.074,mask,0,0,0,.023);
    for(const s of [-1,1])for(const d of [-1,1]){
      const x=.702*s,y=.444*d;
      cylinder(board,.031,.107,solder,x,y,.011).rotation.x=Math.PI/2;
      const h=1.012+y*.786-.037;
      cylinder(g,.041,h-.215,amber,1.047+x,(h+.215)/2,.213-y*.619);
    }
    // Hand-fitted QFP, solder fillets, copper traces, FETs and terminal blocks.
    const cx=-.164,cy=.024;
    box(board,.372,.372,.075,black,cx,cy,.076);
    box(board,.249,.249,.014,graphite,cx,cy,.115);
    for(let i=0;i<8;i++)for(const s of [-1,1]){
      const a=(i-3.5)*.04;
      box(board,.087,.018,.023,solder,cx+s*.213,cy+a,.059);
      box(board,.017,.091,.023,solder,cx+a,cy+s*.213,.059);
      box(board,.125,.009,.007,copper,cx+s*.308,cy+a,.041);
      box(board,.009,.125,.007,copper,cx+a,cy+s*.311,.041);
    }
    for(const s of [-1,1]){
      const y=.236*s;
      cylinder(board,.097,.15,graphite,.601,y,.119).rotation.x=Math.PI/2;
      cylinder(board,.082,.017,solder,.601,y,.195).rotation.x=Math.PI/2;
      ring(board,.105,.039,copper,.342,y,.096);
      for(const x of [-.438,-.301,-.164,-.027,.11]){
        box(board,.085,.09,.038,solder,x,s*.407,.058);
        box(board,.063,.062,.052,black,x,s*.409,.082);
      }
    }
    box(board,.171,.697,.164,steel,-.616,0,.111);
    for(let i=0;i<6;i++){
      const y=(i-2.5)*.111;
      box(board,.151,.095,.053,kit.trim,-.616,y,.21);
      cylinder(board,.021,.027,solder,-.616,y,.246).rotation.x=Math.PI/2;
      box(board,.059,.04,.02,i<4?green:kit.orange,.213+i*.083,-.008,.064);
    }
    for(let j=0;j<3;j++){
      const z=-.102+j*.352;
      tube(g,[[.025,1.27,z],[.176,1.322,z],[.232,1.061,.374],[.41,.972+j*.072,.419-j*.044]],.026,
        [kit.orange,steel,black][j]);
    }
    batchStatic(board);
    const supply=new THREE.Group();supply.name='bidirectional-charger';g.add(supply);
    rounded(supply,1.486,.481,.718,white,1.062,.46,1.01);
    screen(supply,'REMOTE I/O','CHARGE  /  DISCHARGE',1.014,.326,.917,.467,1.378);
    for(const y of [.36,.56]){
      cylinder(supply,.078,.074,graphite,1.611,y,1.382).rotation.x=Math.PI/2;
      cylinder(supply,.052,.026,y>.4?green:aqua,1.611,y,1.426).rotation.x=Math.PI/2;
    }
    // Axial PWM cooling fan. Rotate only the impeller inside its fixed shroud.
    const fx=-1.447,fy=.903;
    rounded(pack,.778,.773,.157,black,fx,fy,.949);
    ring(pack,.348,.028,aluminum,fx,fy,1.028);
    const fan=new THREE.Group();fan.name='bms-pwm-impeller';fan.position.set(fx,fy,1.068);g.add(fan);
    for(let i=0;i<7;i++){
      const a=2*Math.PI*i/7;
      const vane=box(fan,.115,.228,.033,i?steel:cobalt,-.205*Math.sin(a),.205*Math.cos(a),0);
      vane.rotation.set(0,.34,a+.25,'ZXY');
    }
    cylinder(fan,.116,.108,graphite,0,0,.012).rotation.x=Math.PI/2;
    cylinder(fan,.072,.028,solder,0,0,.072).rotation.x=Math.PI/2;
    kit.batchEnamel(fan);
    tube(pack,[[fx+.356,fy,.955],[-.84,fy,.95],[-.314,.551,.914],[.073,.586,.902],[.554,.647,.58]],.034,rubber);
    const energyCurve=new THREE.CatmullRomCurve3([[1.05,.709,1.01],[.494,.766,.819],[.123,1.359,.682],[-.94,1.313,.68]].map(p=>new THREE.Vector3(...p)));
    mesh(g,new THREE.TubeGeometry(energyCurve,32,.019,6,false),kit.orange);
    const chargeDot=sphere(g,.055,green);chargeDot.name='charge-discharge-current';chargeDot.castShadow=false;
    const flow=t=>{
      const state=batteryCycle(t),u=(t*.25)%1;
      energyCurve.getPointAt(state.charging?u:1-u,chargeDot.position);
      chargeDot.material=state.charging?green:aqua;
      fan.rotation.z=-state.angle;
    };
    flow(0);animateStation(g,flow);
    for(const x of [-1.35,1.35])column(g,x,.2,-1.02,1.5);
    dashboard(g,'battery-live-monitor','BMS  /  REMOTE CONTROL',(c,t)=>{
      const {charging,pwm,temp}=batteryCycle(t);
      for(const [i,draw] of [chargeHistory,cellVoltages].entries()){
        c.save();c.translate(23+580*i,157);draw(c,564,329,t);c.restore();
      }
      c.fillStyle='#173549';c.fillRect(35,505,1128,57);
      c.fillStyle='#c0e0ef';c.font='bold 39px Arial';c.fillText(temp.toFixed(1)+'°C',54,548);
      c.fillText('FAN PWM   '+pwm+'%',284,548);
      c.fillStyle='#67d9fd';c.fillRect(658,524,4.84*pwm,20);
      for(let j=0;j<2;j++){
        const on=charging===(j===0),x=35+574*j;
        c.fillStyle=on?(charging?'#71efb2':'#69c7ff'):'#1a3448';c.fillRect(x,581,554,102);
        c.fillStyle=on?'#092138':'#96b0cb';c.font='bold 51px Arial';c.fillText(j?'DISCHARGE':'CHARGE',x+104,650);
      }
    },{x:0,y:2.285,z:-.87,w:3.469,h:1.747});
  }

  const halo=texture((ctx,w,h)=>{
    const fade=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,h/2);
    fade.addColorStop(0,'#fff');fade.addColorStop(.2,'#fff9');fade.addColorStop(.45,'#fff3');fade.addColorStop(1,'#fff0');
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  },64,64);

  const staticProjects={embedded:buildEmbedded,viewer:buildViewer,journey:buildJourney,smartfarm:buildFarm};
  const machines={g90:lampCell,vision:visionCell,process:dispensingCell,
    countryman:g=>animateStation(g,buildCountryman(g,kit,.18)),
    water:waterCell,battery:batteryCell,'local-llm':llmMonitoring};

  // Reuse each machine in its full-sized road bay and its instrumented close-up.
  const hasEnclosure=id=>['g90','vision','process'].includes(id);
  const plcIndex=stops.findIndex(stop=>stop.id==='plc-ai');
  function enclosure(g,i){
    const cell=new THREE.Group();
    const {plc,update}=buildCell(cell,kit,stops[i]);
    if(update)animateStation(g,update);
    dressCell(cell,kit,stops[i].zone);
    buildServices(cell,kit,stops[i]);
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
    if(id==='plc-ai'){
      ({plc}=enclosure(g,i));
      arm=buildArm(g,kit);
      signals=arm.update(0);
    }else if(staticProjects[id]){
      const equipment=new THREE.Group();
      const tick=staticProjects[id](equipment,kit);
      if(tick)animateStation(g,tick);
      batchStatic(equipment);
      g.add(equipment);
    }else machines[id](g);
    readouts[i]=instrumentation(g,id,arm,plc,kit);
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
  const inspect=document.querySelector('#equipment-zoom');
  const inspection=document.querySelector('#inspection');
  const finder=inspection.querySelector('.viewfinder');
  const trace=buildOverlay(finder);
  const channel=finder.querySelector('.camera-id');
  const region=inspection.querySelector('.reading span');
  const status=inspection.querySelector('.reading b');
  const measurement=inspection.querySelector('.reading output');
  const live=inspection.querySelector('.live-dimensions');
  const spec=live.querySelector('.spec');
  const table=inspection.querySelector('.inspection-table');
  const formatSpec=({nominal,tolerance})=>nominal.toFixed(1)+' ±'+tolerance.toFixed(1);
  const millimetres=result=>Number.isFinite(result.mm)?result.mm.toFixed(1)+' mm':'N/A';
  const results=inspection.querySelector('.inspection-results');
  const tr=(ko,en)=>state.lang==='en'?en:ko;
  const feature=i=>tr(['하단 플랜지','램프 장착부','필러','루프 레일'][i],scanZones[i]);
  const phases={Move:'이동',Settle:'정지',Capture:'촬영',Complete:'완료'};
  const readings=scanZones.map((zone,i)=>{
    const row=document.createElement('li');
    const label=document.createElement('div');
    label.textContent=feature(i);
    const dimension=document.createElement('output');
    const reference=document.createElement('strong');
    reference.className='spec';
    reference.textContent=formatSpec(limits.finished[i]);
    reference.setAttribute('aria-label',tr('기준값과 공차(mm) ','Nominal and tolerance in mm ')+reference.textContent);
    const verdict=document.createElement('span');
    row.append(label,dimension,reference,verdict);
    results.append(row);
    return {row,dimension,verdict,label,reference};
  });
  const probe=new THREE.PerspectiveCamera(40,2,.03,7);
  const focusPoint=new THREE.Vector3(),clearColor=new THREE.Color();
  // A second, scissored view of just the car. No canvas readback, second
  // WebGL context, or duplicate factory render. The optical wrist supplies
  // both the eye and the optical axis in station coordinates.
  function showInspection(on,w,h){
    const station=road.tools[state.active]?.auxiliary;
    const view=station?.userData.view;
    inspection.hidden=!on||!view;
    if(inspection.hidden)return;
    const final=finalBay();
    const sample=final?finalInspection:inspectionSample(time);
    const {phase,index,captured,complete}=sample;
    const gauges=final?road.vehicle.gauges.finished:road.vehicle.gauges.shell;
    // The looping first station has no results table. Keep the last reading
    // legible during the return stroke, until the next feature comes into view.
    const hold=!final&&time>=scanDuration/scanZones.length&&!sample.locked;
    const display=hold?(index+scanZones.length-1)%scanZones.length:index;
    const key=[final,display,phase,captured].join('/');
    if(inspection.dataset.sample!==key){
      inspection.dataset.sample=key;
      table.hidden=!final;
      live.hidden=final;
      let current=finalReadings[display];
      if(!final){
        const limit=limits.shell[display];
        current=hold||captured>index?checkDimension(gauges[display].mm,limit):null;
        spec.textContent=formatSpec(limit);
        measurement.textContent=current?millimetres(current):'';
      }
      const passed=finalReadings.filter(r=>r.pass).length;
      const blocked=complete&&inspectionHeld();
      const verdict=current?(current.pass?'PASS':'FAIL'):'';
      status.textContent=complete?(blocked?'HOLD':tr('완료','Complete')):(verdict||tr(phases[phase],phase));
      region.textContent=complete?tr(scanZones.length+'곳 중 '+passed+'곳 합격',passed+' of '+scanZones.length+' passed'):feature(display);
      channel.textContent='VISION  0'+(display+1)+'/0'+scanZones.length;
      inspection.dataset.verdict=verdict;
      inspection.toggleAttribute('data-hold',blocked);
      if(final)readings.forEach(({row,dimension,verdict},i)=>{
        const result=finalReadings[i];
        const state=result?(result.pass?'pass':'fail'):(i===index?'active':'pending');
        if(row.dataset.state===state&&(!result||dimension.textContent===millimetres(result)))return;
        row.dataset.state=state;
        dimension.textContent=result?millimetres(result):'';
        verdict.textContent=result?state.toUpperCase():i===index?'•••':'—';
      });
    }
    const rect=finder.getBoundingClientRect();
    const y=h-rect.bottom;
    probe.position.copy(view.eye).add(station.position);
    probe.lookAt(focusPoint.copy(view.target).add(station.position));
    probe.fov=final?40:34;
    probe.aspect=rect.width/rect.height;
    probe.updateProjectionMatrix();
    const alpha=renderer.getClearAlpha();
    renderer.getClearColor(clearColor);
    renderer.setClearColor(0x112233,1);
    renderer.setScissorTest(true);
    renderer.setScissor(rect.left,y,rect.width,rect.height);
    renderer.setViewport(rect.left,y,rect.width,rect.height);
    renderer.render(road.vehicle.car,probe);
    trace(probe,road.vehicle.car,gauges[index],sample);
    renderer.setScissorTest(false);
    renderer.setViewport(0,0,w,h);
    renderer.setClearColor(clearColor,alpha);
  }
  let focus=0,zoom=0,inspecting=false,hitKey='';
  function labelZoom(){
    const name=stops[state.active].title;
    inspect.setAttribute('aria-label',inspecting?tr('조립라인으로 돌아가기','Back to Road'):tr(name+' 설비 확대','Zoom in on '+name+' equipment'));
  }
  function setInspection(on){
    inspecting=on;
    labelZoom();
    inspect.setAttribute('aria-pressed',String(on));
    portfolio.toggleAttribute('data-inspecting',on);
  }
  inspect.addEventListener('click',()=>{
    if(state.mode!=='road'||driveTime!==null)return;
    focus=state.active;
    setInspection(!inspecting);
    // Leave control of departure with the visitor after a bench close-up.
    departureRequested=false;
    labelMotion();
    wake();
  });
  const corner=new THREE.Vector3();
  function locateEquipment(w,h){
    const key=state.active+'/'+w+'/'+h;
    if(hitKey===key)return;
    const bench=road.tools[state.active].bench;
    let left=1,top=1,right=0,bottom=0;
    for(const x of [-2.37,2.37])for(const y of [-.48,4.36]){
      corner.set(x,y,.86).applyMatrix4(bench.matrixWorld).project(camera);
      left=Math.min(left,(1+corner.x)/2);right=Math.max(right,(1+corner.x)/2);
      top=Math.min(top,(1-corner.y)/2);bottom=Math.max(bottom,(1-corner.y)/2);
    }
    const bounds={x:left,y:top,w:right-left,h:bottom-top};
    for(const [k,v] of Object.entries(bounds))inspect.style.setProperty('--'+k,v*100+'%');
    hitKey=key;
  }
  const finalBay=()=>state.mode==='road'&&state.active===stops.length-1;
  let moving=false,previousMode;
  // A visit from the map or from the project notes is for inspection.
  // Only play automatically on arrival along the line.
  const resultHold=1.5;
  const finalReadings=[];
  let finalElapsed=0,finalInspection=inspectionSample(0,true);
  let departureRequested=false,driveTime=null,restorePause=false;
  const inspectionHeld=()=>finalInspection.complete&&finalReadings.some(r=>!r.pass);
  function resetInspection(){
    finalElapsed=0;
    finalInspection=inspectionSample(0,true);
    finalReadings.length=0;
    delete inspection.dataset.sample;
  }
  function playDeparture(){
    if(!finalBay()||disposed||driveTime!==null||inspecting||inspectionHeld())return;
    // Repeated wheel events can request departure, never bypass a check.
    departureRequested=true;
    restorePause||=state.paused;
    state.paused=false;
    refreshMotion();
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
      if(moving||state.drag||state.paused||inspecting||zoom||!finalBay())return null;
      // Start from the first zone on arrival, independently of the factory
      // clock. Hold the last exposure so the visitor can read every result.
      if(inspectionHeld())return null;
      finalElapsed=Math.min(scanDuration+resultHold,finalElapsed+delta);
      finalInspection=inspectionSample(finalElapsed,true);
      // Latch one measurement per exposure, including frames that span
      // multiple zones. The result table and shutter use the same samples.
      while(finalReadings.length<finalInspection.captured){
        const i=finalReadings.length;
        finalReadings.push(checkDimension(road.vehicle.gauges.finished[i].mm,limits.finished[i]));
      }
      if(!finalInspection.complete)return null;
      if(inspectionHeld()){
        departureRequested=false;
        labelMotion();
        return null;
      }
      if(!departureRequested||finalElapsed<scanDuration+resultHold)return null;
      driveTime=0;
      portfolio.dataset.driving='';
      lineMap.hidden=false;
      labelMotion();
    }else if(!state.paused)driveTime=Math.min(dispatchDuration,driveTime+Math.min(delta,.12));
    return departureAt(driveTime);
  }
  function select(){
    const entering=previousMode!==state.mode;
    inspection.hidden=true;
    setInspection(false);
    if(entering)zoom=0;
    inspect.hidden=true;
    stage.querySelector('.roof-transition')?.remove();
    if(restorePause){state.paused=true;restorePause=false;}
    driveTime=null;
    resetInspection();
    departureRequested=finalBay()&&!entering;
    delete portfolio.dataset.driving;
    labelMotion();
    previousMode=state.mode;
    if(!visible3D()){suspend();return;}
    if(entering)setResolution();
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
    if(project&&hasEnclosure(stops[state.active].id)&&!enclosures.has(state.active)){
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
    const height=state.active===plcIndex||hasEnclosure(stops[state.active].id)?1.82:1.42;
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
    const speed=state.paused?1:1-Math.exp(-delta*8.6);
    const w=stage.clientWidth,h=stage.clientHeight;
    moving=false;
    if(state.mode==='road'||state.mode==='factory'){
      const overview=state.mode==='factory';
      const drag=driveTime===null?state.drag||0:0;
      moving=dolly.advance(state.active+drag,Math.min(delta,.075),state.paused,!!drag);
      zoom=toward(zoom,inspecting?1:0,speed);
      const travelling=moving;
      moving=moving||(zoom>0&&zoom<1);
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
      if(stations[plcIndex]?.visible)arm.update(time);
      const shot=advanceDeparture(delta);
      const mapRect=overview||shot?.match?lineMap.getBoundingClientRect():null;
      road.draw(camera,w,h,state.portrait,dolly,time,renderOptics,quality,moving,
        {overview,shot,mapRect,delivered:state.delivered,focus,zoom,finalInspection});
      showInspection(!overview&&!shot&&!zoom&&!inspecting&&!travelling&&!drag,w,h);
      inspect.hidden=overview||!!shot||travelling;
      if(!inspect.hidden&&!zoom)locateEquipment(w,h);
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
    if(stations[plcIndex]?.visible)signals=arm.update(time);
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
    if(!state.paused)time+=delta;
    draw(delta);
    if(!raf&&(!state.paused||moving))raf=requestAnimationFrame(frame);
  }
  function wake(){
    if(!disposed&&!raf&&visible3D()&&!document.hidden&&!document.querySelector('dialog[open]')){
      last=0;
      raf=requestAnimationFrame(frame);
    }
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
  function suspend(){
    cancelAnimationFrame(raf);
    raf=last=0;
  }
  function resize(){
    if(!visible3D())return;
    setResolution();
    wake();
  }
  function labelMotion(){
    const {paused}=state;
    dispatch.textContent=driveTime!==null?tr('전체 지도로 건너뛰기','Skip to overview'):
      inspectionHeld()?tr('재검사','Reinspect'):tr('출고 재생','Play drive-out');
    dispatch.hidden=!finalBay()||disposed||(driveTime===null&&departureRequested&&!paused);
    motionButton.setAttribute('aria-pressed',String(paused));
    motionButton.setAttribute('aria-label',driveTime===null?
      (paused?tr('애니메이션 재생','Play animations'):tr('애니메이션 일시정지','Pause animations')):
      (paused?tr('출고 재개','Resume drive-out'):tr('출고 일시정지','Pause drive-out')));
  }
  function refreshMotion(){
    labelMotion();
    wake();
  }
  dispatch.addEventListener('click',()=>{
    if(inspectionHeld())resetInspection();
    if(driveTime===null)playDeparture();
    else window.dispatchEvent(new Event('factory-departed'));
  });
  window.addEventListener('factory-dispatch',()=>{if(!state.paused)playDeparture();});
  window.addEventListener('factory-motion',refreshMotion);
  window.addEventListener('factory-mode',select);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake());
  window.addEventListener('factory-overlay',suspend);
  window.addEventListener('factory-language',()=>{
    readings.forEach(({label,reference},i)=>{
      label.textContent=feature(i);
      reference.setAttribute('aria-label',tr('기준값과 공차(mm) ','Nominal and tolerance in mm ')+reference.textContent);
    });
    delete inspection.dataset.sample;
    labelZoom();
    refreshMotion();
  });
  window.addEventListener('factory-resume',wake);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();disposed=true;setInspection(false);inspect.hidden=inspection.hidden=true;
    cancelAnimationFrame(raf);fail('WebGL context lost');
  });
  setResolution();select();if(visible3D())draw();labelMotion();
  if(state.paused){cancelAnimationFrame(raf);raf=0;}
  stage.classList.add('webgl-ready');
  window.dispatchEvent(new CustomEvent('factory-ready'));
}
