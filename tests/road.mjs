// Sample the production camera math at fixed frame rates without relying on
// WebGL timing or an instrumented browser.
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../vendor/three.module.min.js';
import {followRoad,frameRoad} from '../twin/road.js';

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
      const bayZ=5-11*dolly.position;
      for(const [x,z] of [[-9.14,bayZ-.84],[8.82,bayZ]]){
        point.set(x,2,z).project(camera);
        const side=point.x*Math.sign(x);
        assert.ok(side>.3 && side<.93 && Math.abs(point.y)<.55 && point.z<1,
          JSON.stringify({w,h,point,x,goal,at:dolly.position}));
      }
      point.set(1.23,1,centerZ).project(camera);
      assert.ok(Math.abs(point.x)<.25 && point.y<0 && point.y>-.4,
        JSON.stringify({w,h,point,goal,at:dolly.position}));
      // The full deck must stay on screen, even when reversing or crossing chapters.
      for(const x of [.05,2.41])for(const dz of [-2.46,2.46]){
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
  }
  for(let i=1;i<=10;i++)travelTo(i);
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
console.log('PASS both production lines, continuous carrier framing, chapter transitions, reversals and reduced motion');
