// Sample the production camera math at fixed frame rates without relying on
// WebGL timing or an instrumented browser.
import assert from 'node:assert/strict';
import {PerspectiveCamera,OrthographicCamera,Vector3} from '../vendor/three.module.min.js';
import {followRoad,frameRoad,framePlan} from '../twin/road.js';
import {departureAt,dispatchDuration,frameDeparture} from '../twin/dispatch.js';
import {inspectionSample,scanDuration} from '../twin/line-arms.js';
import {vehicleContact} from '../twin/bodywork.js';
import {limits,checkDimension} from '../twin/inspection.js';
import {alignmentSample} from '../twin/process-units.js';

for(const station of Object.values(limits)){
  assert.equal(station.length,4);
  for(const spec of station){
    const {nominal,tolerance}=spec;
    const low=nominal-tolerance,high=nominal+tolerance;
    for(const mm of [low,nominal,high])assert.ok(checkDimension(mm,spec).pass);
    for(const mm of [low-.001,high+.001,NaN,Infinity,null])assert.ok(!checkDimension(mm,spec).pass);
  }
}

// Every exposure must happen after motion has settled, not mid-correction.
for(const hz of [30,60,120]){
  const shots=new Map(),areas=new Set();
  let count=0;
  for(let frame=0;frame<scanDuration*hz;frame++){
    const t=frame/hz;
    const final=inspectionSample(t,true);
    assert.ok(!final.complete);
    if(final.captured!==count){
      assert.ok(final.capture && final.move===1);
      assert.equal(final.index,count);
      assert.equal(final.captured,++count);
    }
    const inspection=inspectionSample(t);
    if(inspection.capture){
      assert.equal(inspection.move,1);
      areas.add(inspection.zone);
    }
    if(t>=5.7)continue;
    const {step,settled,capture,dx,dy,dz}=alignmentSample(t+2.9);
    if(capture<=0)continue;
    assert.ok(settled);
    const pose=[dx,dy,dz];
    if(shots.has(step))assert.deepEqual(pose,shots.get(step));
    shots.set(step,pose);
  }
  assert.equal(areas.size,4);
  assert.equal(count,4);
  const held=inspectionSample(scanDuration,true);
  assert.ok(held.complete && held.captured===4 && held.move===1 && held.zone==='Roof rail');
  assert.deepEqual(inspectionSample(90,true),held);
  assert.equal(inspectionSample(scanDuration).captured,0);
  assert.deepEqual([...shots.keys()],[1,2,3,4]);
  for(let i=2;i<=4;i++){
    assert.ok(Math.hypot(...shots.get(i))<Math.hypot(...shots.get(i-1)));
  }
}

const camera=new PerspectiveCamera(),point=new Vector3();
const count=12,lastStop=count-1,pitch=11,mapLength=count*pitch;
const boothZ=-112.9,gateZ=-121.75;
const sizes=[[2560,1080],[1440,900],[1920,1080],[1024,768],[768,1024],[390,844],[320,568],[844,390]];
for(const hz of [30,60,120]){
  const dolly=followRoad(0,lastStop);
  const dt=1/hz;
  const step=goal=>{
    const moving=dolly.advance(goal,dt,false,false);
    for(const [w,h] of sizes){
      const centerZ=frameRoad(camera,dolly,w,h,h>w);
      // Track the aisle cross section as it moves past all paired bays.
      // The two lines must flank the AMR while approaching and leaving a stop.
      // The last bay intentionally changes to a view of the finished car.
      if(dolly.finish===0)for(const x of [-9.14,8.82]){
        point.set(x,2,5-pitch*dolly.position).project(camera);
        const side=point.x*Math.sign(x);
        assert.ok(side>.3 && side<.93 && Math.abs(point.y)<.55 && point.z<1,
          JSON.stringify({w,h,point,x,goal,at:dolly.position}));
      }
      point.set(0,1,centerZ).project(camera);
      assert.ok(Math.abs(point.x)<.25 && point.y<0 && point.y>-.4,
        JSON.stringify({w,h,point,goal,at:dolly.position}));
      // The full deck must stay on screen, even when reversing or crossing chapters.
      for(const x of [-1.18,1.18])for(const dz of [-2.46,2.46]){
        point.set(x,.1,centerZ+dz).project(camera);
        assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<.8 && point.z<1,
          JSON.stringify({w,h,point,goal,at:dolly.position}));
      }
    }
    return moving;
  };
  function travelTo(goal){
    const from=dolly.position;
    let n=0;
    while(step(goal)){
      assert.ok(++n<4*hz,'camera did not settle');
      assert.ok(dolly.position>=Math.min(from,goal)&&dolly.position<=Math.max(from,goal));
    }
    assert.equal(dolly.position,goal);
    assert.equal(dolly.travel,0);
    assert.equal(dolly.finish,goal===lastStop?1:0);
  }
  // A wheel step gives the installation time to read before accepting
  // another sweep. The absolute trajectory should match at all refresh rates.
  let elapsed=0;
  const until=p=>{
    while(dolly.position<p){
      step(1);
      elapsed+=dt;
      assert.ok(elapsed<3);
    }
    return elapsed;
  };
  const startFit=until(.72);
  const installed=until(.955);
  assert.ok(startFit>.85 && startFit<.95);
  assert.ok(installed-startFit>.77 && installed-startFit<.9);
  assert.ok(installed>1.67 && installed<1.76);
  travelTo(1);
  for(let i=2;i<=lastStop;i++)travelTo(i);
  // Reversing between the bumper bay and inspection must leave the fitted
  // bumper in place. Only backing out of the fitting itself displaces it.
  const fitted=vehicleContact(10,10);
  for(let i=0;i<hz/2;i++){
    step(10);
    assert.deepEqual(vehicleContact(10,dolly.position),fitted);
  }
  assert.ok(dolly.position>10&&dolly.position<lastStop);
  step(lastStop);
  assert.deepEqual(vehicleContact(10,dolly.position),fitted);
  let reverseSteps=0;
  while(step(lastStop)){
    assert.ok(++reverseSteps<hz*4);
    assert.deepEqual(vehicleContact(10,dolly.position),fitted);
  }
  travelTo(10);
  travelTo(9);
  assert.notDeepEqual(vehicleContact(10,dolly.position),fitted);
  travelTo(lastStop);
  travelTo(0);
  for(let i=0;i<hz/5;i++)step(1);
  const before=dolly.position;
  assert.ok(before>0&&before<1);
  step(0);
  assert.ok(Math.abs(dolly.position-before)<.1,'camera snapped when reversing');
  for(let i=0;i<hz*3;i++)step(0);
  assert.equal(dolly.position,0);
  assert.equal(dolly.advance(5,0,true,false),false);
  assert.equal(dolly.position,5);
}

// The car starts only after the deck sinks and the shutter stays open
// until the rear bumper clears the end of the extended line.
const dt=1/60;
const departure=Array.from({length:Math.ceil(dispatchDuration/dt)+1},
  (_,i)=>departureAt(Math.min(i*dt,dispatchDuration)));
const first=departure[0],last=departure.at(-1);
assert.deepEqual([first.distance,first.lower,first.gate],[0,0,0]);
assert.deepEqual([last.distance,last.lower,last.gate],[28.1,1,0]);
let speed=0;
for(const [i,shot] of departure.entries()){
  if(!i)continue;
  const previous=departure[i-1],velocity=(shot.distance-previous.distance)/dt;
  assert.ok(velocity>=0 && velocity<6.5 && Math.abs(velocity-speed)<5*dt,'vehicle speed jumped');
  assert.ok(shot.lower>=previous.lower && shot.lower<=1 && shot.gate>=0 && shot.gate<=1);
  if(shot.distance>0)assert.equal(shot.lower,1);
  if(Math.abs(boothZ-shot.distance-gateZ)<2.5)assert.equal(shot.gate,1);
  speed=velocity;
}
assert.equal(speed,0);

// The projection and the button grid must agree even when the route rotates.
const plan=new OrthographicCamera(-1,1,1,-1,.5,260);
for(const [w,h] of sizes){
  const portrait=h>w;
  const width=portrait?h*.64*27/mapLength:w*.88;
  const height=portrait?h*.64:width*27/mapLength;
  const rect={left:(w-width)/2,top:(h-height)/2,width,height};
  framePlan(plan,rect,w,h,portrait,count);
  assert.ok(Math.abs(plan.position.z+53.95)<1e-8);
  const finish=followRoad(lastStop,lastStop);
  const z=frameRoad(camera,finish,w,h,portrait);
  assert.ok(Math.abs(z-boothZ)<1e-8);
  const eye=camera.position.clone(),rotation=camera.quaternion.clone();
  const start=point.set(0,1,z).project(camera).clone();
  let throughDoor=false;
  for(const shot of departure){
    // The production renderer always rebuilds the ROAD pose before sampling
    // the shot, even when seeking directly to the last frame.
    frameRoad(camera,finish,w,h,portrait);
    frameDeparture(camera,shot,w,h,portrait,z,plan);
    const {t}=shot;
    if(t===0){
      point.set(0,1,z).project(camera);
      assert.ok(eye.distanceTo(camera.position)<1e-9 && rotation.angleTo(camera.quaternion)<1e-7);
      assert.ok(Math.hypot(point.x-start.x,point.y-start.y)<1e-9);
    }
    // The flyover travels faster than the initial tracking shot.
    assert.ok(eye.distanceTo(camera.position)<dt*(t<8.6?16:65) &&
      rotation.angleTo(camera.quaternion)<dt*1.5,JSON.stringify({w,h,t}));
    eye.copy(camera.position);
    rotation.copy(camera.quaternion);
    if(t<8.6){
      if(eye.z<=gateZ+4.75 && eye.z>=gateZ-2.75){
        assert.ok(Math.abs(eye.x)<.4 && eye.y>1 && eye.y<3 && shot.gate===1);
        if(eye.z<gateZ)throughDoor=true;
      }
      // Include the roof, both mirrors, the tyres and the bumper corners.
      for(const x of [-1.16,1.16])for(const y of [0,1.69])for(const dz of [-2.43,2.43]){
        point.set(x,y+.482*(1-shot.lower),z-shot.distance+dz).project(camera);
        assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1 && Math.abs(point.z)<1,
          JSON.stringify({w,h,t,point}));
      }
    }
  }
  assert.ok(throughDoor,'the tracking camera must pass through the shutter');
  for(let i=0;i<count;i++){
    for(const [x,z] of [[0,8.1],[8.82,5],[-9.14,5]]){
      point.set(x,1,z-pitch*i).project(plan);
      // The final flyover and the selectable plan must match on screen,
      // independently of their different camera distances and depth ranges.
      const end=new Vector3(x,1,z-pitch*i).project(camera);
      assert.ok(Math.hypot(point.x-end.x,point.y-end.y)<1e-8,JSON.stringify({w,h,i,point,end}));
      const u=((1+point.x)*w/2-rect.left)/width;
      const v=((1-point.y)*h/2-rect.top)/height;
      assert.ok(u>0&&u<1&&v>0&&v<1);
      assert.equal(Math.floor(count*(portrait?v:u)),i);
    }
  }
}
console.log('PASS assembly timing, overhead alignment, both production lines, carrier framing, chapter transitions, reversals, reduced motion, drive-out and flyover');
