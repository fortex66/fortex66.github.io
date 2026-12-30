import * as THREE from '../vendor/three.module.min.js';

// Illustrative drawings in mm, independent of the measured geometry.
// Both fixtures follow scanZones order, but inspect different features.
export const limits={
  shell:[
    {nominal:123,tolerance:.5},
    {nominal:236,tolerance:.8},
    {nominal:88.5,tolerance:.4},
    {nominal:139,tolerance:.6}
  ],
  finished:[
    {nominal:116,tolerance:.5},
    {nominal:197,tolerance:.3},
    {nominal:91.5,tolerance:.4},
    {nominal:60,tolerance:.5}
  ]
};

export function checkDimension(mm,{nominal,tolerance}){
  // Compare the model distance before formatting the display. Include
  // both limits, allowing only floating-point noise from the 3D transform.
  const slack=Number.EPSILON*Math.max(1,nominal)*8;
  const pass=Number.isFinite(mm)&&Math.abs(mm-nominal)<=tolerance+slack;
  return {mm,pass};
}

// Project the measured part through the same wrist camera as the scissored
// render. Screen coordinates are only for drawing, never for measuring.
export function buildOverlay(finder){
  const contour=finder.querySelector('polygon'),ruler=finder.querySelector('path');
  const sweep=finder.querySelector('line');
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3();
  const project=p=>{
    v.copy(p).applyMatrix4(matrix);
    return [100*(1+v.x),50*(1-v.y)];
  };
  const xy=([x,y])=>x.toFixed(2)+','+y.toFixed(2);
  return function trace(camera,car,gauge,sample){
    const {locked,exposure,captured,index}=sample;
    // Acquire only on the last part of the approach, when the feature
    // is inside the camera's field of view.
    finder.toggleAttribute('data-locked',locked);
    if(!locked)return;
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(car.matrixWorld);
    const points=gauge.outline.map(project);
    const polygon=points.map(xy).join(' ');
    if(contour.getAttribute('points')!==polygon){
      contour.setAttribute('points',polygon);
      const a=project(gauge.a),b=project(gauge.b);
      const normal=new THREE.Vector2(a[1]-b[1],b[0]-a[0]).setLength(3);
      const tick=([x,y])=>'M'+xy([x-normal.x,y-normal.y])+'L'+xy([x+normal.x,y+normal.y]);
      ruler.setAttribute('d','M'+xy(a)+'L'+xy(b)+tick(a)+tick(b));
    }
    if(captured<=index){
      const xs=points.map(p=>p[0]);
      const x=THREE.MathUtils.lerp(Math.min(...xs),Math.max(...xs),exposure);
      sweep.setAttribute('transform','translate('+x.toFixed(2)+' 0)');
    }
  };
}
