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
    target.set(0,lerp(1.2+2.7*pull,3,rise),lerp(carZ,plan.position.z,rise));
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
  // A tiny repeatable noise tile keeps the cloud layer stable through
  // the orbit. Bilinear filtering keeps each octave to one texture lookup.
  const pixels=new Uint8Array(64*64);
  let seed=647;
  for(let i=0;i<pixels.length;i++){
    seed=seed*16807%2147483647;
    pixels[i]=seed&255;
  }
  const field=new THREE.DataTexture(pixels,64,64,THREE.RedFormat);
  field.wrapS=field.wrapT=THREE.RepeatWrapping;
  field.minFilter=field.magFilter=THREE.LinearFilter;
  field.needsUpdate=true;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(380,32,20),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{cloudField:{value:field}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D cloudField;
      void main(){
        vec3 v=normalize(ray);
        float altitude=max(v.y,0.);
        float glow=max(0.,dot(v,normalize(vec3(-.43,.18,-.92))));
        vec3 sky=mix(vec3(.68,.80,.94),vec3(.072,.173,.382),smoothstep(-.04,.63,altitude));
        sky+=vec3(.33,.22,.12)*pow(glow,14.);

        // Low, wind-stretched banks perspective-corrected towards the horizon.
        vec2 p=v.xz*vec2(2.35,4.65)/((altitude+.14)*64.);
        float density=.54*texture2D(cloudField,p).r
                     +.31*texture2D(cloudField,p*2.81+.25).r
                     +.15*texture2D(cloudField,p*7.37+.56).r;
        float veil=smoothstep(.38,.75,density)*smoothstep(.04,.22,altitude);
        vec3 cloud=mix(vec3(.63,.75,.89),vec3(1.,.92,.80),glow*glow);
        sky=mix(sky,cloud,.39*veil);
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;
  sky.renderOrder=-5;
  parent.add(sky);
}
