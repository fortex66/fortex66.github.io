import * as THREE from '../vendor/three.module.min.js';

const {clamp,lerp,smootherstep:ease,radToDeg}=THREE.MathUtils;
export const dispatchDuration=15.4;

// Integrate a trapezoidal velocity profile. The same distance drives the
// wheel rotation, the vehicle transform, and the tracking shot.
export function departureAt(t){
  const ramp=1.45,brake=1.75,duration=6.35;
  const speed=28.1/(duration-(ramp+brake)/2);
  const u=clamp(t-1.35,0,duration);
  const distance=u<ramp?speed*u*u/(2*ramp):
    u<duration-brake?speed*(u-ramp/2):28.1-speed*(duration-u)**2/(2*brake);
  return {t,distance,lower:ease(t,0,1.32),
    gate:ease(t,.25,2.44)*(1-ease(t,8.7,11.4)),match:ease(t,12.72,dispatchDuration)};
}

const axis=new THREE.Vector3(),target=new THREE.Vector3();

// Start at the exact ROAD finish pose. Stay low through the light booth,
// then orbit the nose once both the lens and the car clear the shutter.
export function frameDeparture(camera,shot,w,h,portrait,z,plan){
  const {t,distance,match}=shot;
  const narrow=1-THREE.MathUtils.smoothstep(w/h,.55,1.5);
  const align=ease(t,0,2.42);
  const turn=ease(t,4.84,8.8);
  const pull=ease(t,7.4,11.05);
  const rise=ease(t,8.62,13.7);
  const radius=6.3+1.24*narrow+1.8*turn+22*pull;
  const carZ=z-distance;
  const heading=turn*2.68;
  const eyeY=2.03+.3*narrow+1.02*turn+8.8*pull;
  const f=lerp(.89,.81,pull);
  const lens=Math.min(w*f,h*1.17);
  const tilt=Math.atan2(eyeY-(.98+.22*turn+2.7*pull),radius);
  camera.position.x=lerp(camera.position.x,radius*Math.sin(heading),align);
  camera.position.y=lerp(camera.position.y,eyeY,align);
  camera.position.z=carZ+lerp(camera.position.z-z,radius*Math.cos(heading),align);
  camera.rotation.set(lerp(camera.rotation.x,-tilt,align),lerp(camera.rotation.y,heading,align),0,'YXZ');
  camera.fov=lerp(camera.fov,radToDeg(2*Math.atan(.5*h/lens)),align);
  camera.clearViewOffset();
  if(portrait)camera.setViewOffset(w,h,0,-.019*h*(1-align),w,h);
  camera.far=570;
  camera.near=lerp(.16,1.5,rise);

  if(rise>0){
    // Move the pivot from the vehicle to the centre of the actual hall.
    const yaw=lerp(heading,portrait?2.92:1.98,rise);
    const elevation=lerp(tilt,portrait?1.08:.82,rise);
    const range=lerp(Math.hypot(radius,eyeY-(1.2+2.7*pull)),portrait?149:143,rise);
    camera.rotation.set(-elevation,yaw,0,'YXZ');
    target.set(0,lerp(1.2+2.7*pull,3,rise),lerp(carZ,-48.45,rise));
    camera.fov=lerp(camera.fov,radToDeg(2*Math.atan(Math.max(portrait?.62:.355,(portrait?.273:.61)*h/w))),rise);
    if(match>0){
      // Match the map's real on-screen rectangle, including the portrait
      // rotation. At the end the roof and the floor share one projection.
      camera.quaternion.slerp(plan.quaternion,match);
      target.y*=1-match;
    }
    axis.set(0,0,1).applyQuaternion(camera.quaternion);
    camera.position.copy(target).addScaledVector(axis,range);
    camera.updateProjectionMatrix();
    if(match>0){
      const p=camera.projectionMatrix.elements,o=plan.projectionMatrix.elements;
      // Scale both homogeneous matrices to the same w at the focal plane.
      for(let i=0;i<16;i++)p[i]=lerp(p[i],o[i]*range,match);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
  }else camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

// A soft late-afternoon sky that turns with the camera, with no HDR fetch.
export function buildSky(parent){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(380,32,20),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      void main(){
        vec3 v=normalize(ray);
        vec3 sky=mix(vec3(.72,.85,.97),vec3(.095,.225,.49),smoothstep(-.03,.55,v.y));
        float glow=max(0.,dot(v,normalize(vec3(-.43,.18,-.92))));
        sky+=vec3(.40,.29,.17)*pow(glow,12.);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=-5;
  parent.add(sky);
}
