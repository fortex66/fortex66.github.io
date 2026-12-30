import * as THREE from '../vendor/three.module.min.js';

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
    const {locked,exposure,passed,index}=sample;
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
    if(passed<=index){
      const xs=points.map(p=>p[0]);
      const x=THREE.MathUtils.lerp(Math.min(...xs),Math.max(...xs),exposure);
      sweep.setAttribute('transform','translate('+x.toFixed(2)+' 0)');
    }
  };
}
