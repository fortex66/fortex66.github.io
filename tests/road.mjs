// Sample the production camera math at fixed frame rates without relying on
// WebGL timing or an instrumented browser.
import assert from 'node:assert/strict';
import {PerspectiveCamera,OrthographicCamera,Vector3} from '../vendor/three.module.min.js';
import {followRoad,frameRoad,framePlan} from '../twin/road.js';

const camera=new PerspectiveCamera(),point=new Vector3();
const sizes=[[2560,1080],[1440,900],[1920,1080],[1024,768],[768,1024],[390,844],[320,568],[844,390]];
for(const hz of [30,60,120]){
  const dolly=followRoad(0,10);
  const dt=1/hz;
  const step=goal=>{
    const moving=dolly.advance(goal,dt,false,false);
    for(const [w,h] of sizes){
      const centerZ=frameRoad(camera,dolly,w,h,h>w);
      // Track the aisle cross section as it moves past the eleven paired bays.
      // The two lines must flank the AMR while approaching and leaving a stop.
      // The last bay intentionally changes to a view of the finished car.
      if(dolly.finish===0)for(const x of [-9.14,8.82]){
        point.set(x,2,5-11*dolly.position).project(camera);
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
    assert.equal(dolly.finish,goal===10?1:0);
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
  for(let i=2;i<=10;i++)travelTo(i);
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
// The projection and the button grid must agree even when the route rotates.
const plan=new OrthographicCamera(-1,1,1,-1,.5,260);
for(const [w,h] of sizes){
  const portrait=h>w;
  const width=portrait?h*.64*27/121:w*.88;
  const height=portrait?h*.64:width*27/121;
  const rect={left:(w-width)/2,top:(h-height)/2,width,height};
  framePlan(plan,rect,w,h,portrait,11);
  for(let i=0;i<=10;i++){
    for(const [x,z] of [[0,8.1],[8.82,5],[-9.14,5]]){
      point.set(x,1,z-11*i).project(plan);
      const u=((1+point.x)*w/2-rect.left)/width;
      const v=((1-point.y)*h/2-rect.top)/height;
      assert.ok(u>0&&u<1&&v>0&&v<1);
      assert.equal(Math.floor(11*(portrait?v:u)),i);
    }
  }
}
console.log('PASS assembly timing, overhead station alignment, both production lines, continuous carrier framing, chapter transitions, reversals and reduced motion');
