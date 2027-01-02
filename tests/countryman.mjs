import assert from 'node:assert/strict';
import {Box3,Group,Mesh,MeshBasicMaterial} from '../vendor/three.module.min.js';
import {buildCountryman,countrymanSample as at,countrymanPeriod as period} from '../twin/countryman.js';

assert.ok(period>=10&&period<=14);
const sequence=[
  [0,'Pending','Pending','ID linked'],
  [1.67,'Checking','Pending','Clamped'],
  [2.9,'Checking','Pending','Clamped'],
  [4.5,'OK','Checking','Clamped'],
  [6,'OK','Adjust','Clamped'],
  [7.5,'OK','Recheck','Clamped'],
  [8.5,'OK','OK','Clamped'],
  [9.4,'OK','OK','Marking'],
  [10.2,'OK','OK','Marked'],
  [11.4,'OK','OK','Recorded']
];
for(const [t,...signals] of sequence){
  const sample=at(t);
  assert.deepEqual([sample.gap,sample.flush,sample.mes],signals);
  // Jump across phase boundaries, then rewind. No record can accumulate.
  at(11.55);at(18.3);at(8.9);
  assert.deepEqual(at(t),sample);
}
assert.deepEqual(at(period),at(0));
assert.deepEqual(at(-1),at(period-1));
assert.ok(at(2.9).gapLine&&!at(2.9).flushLine);
assert.ok(at(4.5).gapLine&&at(4.5).flushLine);
assert.ok(at(6).lift>0&&at(6).lift<at(7.5).lift);
assert.equal(at(7.5).lift,at(11.4).lift);
assert.equal(at(12.8).clamp,0);
assert.equal(at(12.8).approach,0);
assert.equal(at(12.99).lift,at(0).lift);
assert.deepEqual(at(12).record,{id:at(0).id,result:'OK'});

for(const fps of [24,60,120]){
  let markEdges=0,recordEdges=0,previous=at(0);
  for(let i=1;i<period*fps;i++){
    const s=at(i/fps);
    for(const value of [s.lift,s.screw,s.approach,s.clamp,s.marker,s.sweep]){
      assert.ok(Number.isFinite(value));
    }
    if(s.gapLine||s.flushLine){
      assert.equal(s.approach,1);
      assert.equal(s.clamp,1);
    }
    if(s.flushLine)assert.equal(s.gap,'OK');
    if(s.lift>previous.lift){
      assert.equal(s.flush,'Adjust');
      assert.ok(s.screw>previous.screw);
      assert.ok(Math.abs(s.lift-s.screw*.112/(2*Math.PI))<1e-10);
      assert.ok(!s.marked&&!s.record);
    }
    if(s.lift<previous.lift){
      assert.equal(s.clamp,0);
      assert.ok(s.screw<previous.screw);
      assert.ok(s.marked&&s.record);
    }
    if(s.marking){
      assert.ok(s.marker===1&&s.clamp===1);
      assert.ok(!s.marked&&!s.record);
      assert.ok(s.sweep>=previous.sweep);
      if(!previous.marking)markEdges++;
    }
    if(s.marking||s.marked)assert.deepEqual([s.gap,s.flush],['OK','OK']);
    if(s.record){
      assert.ok(s.marked&&!s.marking);
      assert.deepEqual(s.record,{id:s.id,result:'OK'});
      if(!previous.record)recordEdges++;
    }
    previous=s;
  }
  assert.equal(markEdges,1);
  assert.equal(recordEdges,1);
}
// Measure the actual moving meshes before batching. No GPU or DOM is
// needed here. The browser suite checks the display and rendered tags.
const station=new Group(),material=new MeshBasicMaterial();
const context={fillRect(){},fillText(){}};
globalThis.window={factoryState:{lang:"ko"}};
const run=buildCountryman(station,{
  standard:()=>material,
  geom:(_,create)=>create(),
  mesh(parent,geometry,paint,x=0,y=0,z=0){
    const part=new Mesh(geometry,paint||material);
    part.position.set(x,y,z);
    parent.add(part);
    return part;
  },
  texture:()=>({image:{getContext:()=>context}}),
  rounded(){},tube(){},batchEnamel(){},batchStatic(){}
});
const part=name=>station.getObjectByName(name);
const bounds=object=>new Box3().setFromObject(object,true);
const frame=part('Lamp inspection station').getObjectByName('Structure');
const fixed=frame.children.map(bounds);
const saddle=part('Measurement carriage').getObjectByName('Structure');
const marker=part('Marking head'),probe=part('Measuring head');
const nest=part('Lamp nest'),lamp=part('Lamp housing');
const jaws=part('Fixture clamps'),screw=part('Adjustment screw');
for(let i=0;i<=period*120;i++){
  run(i/120);
  station.updateMatrixWorld(true);
  const head=bounds(probe),laser=bounds(marker),housing=bounds(lamp),fixture=bounds(nest);
  assert.ok(fixed.some(box=>box.intersectsBox(laser)), 'Marking head detached from its support');
  assert.ok(bounds(saddle).intersectsBox(head), 'Measuring head detached from its guide');
  assert.ok(head.min.y>Math.max(1.32,fixture.max.y), 'Sensor touches the datum or lamp');
  assert.ok(laser.min.y>housing.max.y, 'Marking head touches the lamp');
  assert.ok(bounds(screw).max.y>=fixture.min.y, 'Lifting screw detached');
  assert.ok(bounds(jaws).max.z<=housing.min.z+1e-6, 'Clamps intersect the lamp');
  assert.ok(Math.abs(housing.min.y-nest.position.y-.628)<1e-6, 'Lamp moved off its pads');
}
console.log('PASS Countryman head support and clearance, clamp, perpendicular checks, lift and recheck, marking, MES trace and replay');
