import * as THREE from '../vendor/three.module.min.js';

// Rake light across the aisles. Bake the nearby structural silhouettes only
// when the camera moves into a new section. The moving tool is excluded.
function skylight(renderer){
  const view=new THREE.OrthographicCamera(-23,23,15,-15,1,65);
  const size=Math.min(renderer.capabilities.maxTextureSize,1536);
  const target=new THREE.WebGLRenderTarget(size,size*.625,{
    depthTexture:new THREE.DepthTexture(size,size*.625)
  });
  const material=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
  const transform=new THREE.Matrix4();
  let center=Infinity;
  function capture(scene,x){
    if(Math.abs(center-x)<6)return;
    center=x;
    view.position.set(x-9,28,14);
    view.up.set(0,0,1);
    view.lookAt(x,0,2);
    view.updateMatrixWorld();
    transform.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    const hidden=[];
    scene.traverseVisible(obj=>{
      if(obj.isSprite || obj.name==='road-carrier' || obj.name==='Pick arm' || obj.name==='Housing' ||
         (obj.isMesh&&(!obj.castShadow || obj.material.transparent))){
        hidden.push(obj);
        obj.visible=false;
      }
    });
    scene.overrideMaterial=material;
    renderer.setRenderTarget(target);
    renderer.render(scene,view);
    renderer.setRenderTarget(null);
    scene.overrideMaterial=null;
    for(const item of hidden)item.visible=true;
  }
  return {capture,transform,depth:target.depthTexture};
}

export function optics(renderer, camera) {
  const sun=skylight(renderer);
  const target=new THREE.WebGLRenderTarget(1,1,{
    depthTexture:new THREE.DepthTexture(1,1),
    samples:2,
    colorSpace:THREE.SRGBColorSpace
  });
  const screen=new THREE.Scene();
  const quadCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const size=new THREE.Vector2();
  const uniforms={
    frame:{value:target.texture}, depth:{value:target.depthTexture},
    detailed:{value:true},near:{value:camera.near},far:{value:camera.far},
    inverseVP:{value:new THREE.Matrix4()},sunVP:{value:sun.transform},
    skyDepth:{value:sun.depth},cell:{value:new THREE.Vector3()},
    pixel:{value:new THREE.Vector2()},focus:{value:8},strength:{value:1}
  };
  const material=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D frame, depth, skyDepth;
      uniform mat4 inverseVP, sunVP;
      uniform bool detailed;
      uniform vec3 cell;
      uniform float near,far,focus,strength;
      uniform vec2 pixel;
      varying vec2 vUv;
      float distanceAt(vec2 p){
        float z=texture2D(depth,p).x;
        return near*far/(far-z*(far-near));
      }
      float shadow(vec3 pos){
        vec3 s=(sunVP*vec4(pos,1.)).xyz*.5+.5;
        float border=smoothstep(.34,.5,max(abs(s.x-.5),abs(s.y-.5)));
        if(border>.998)return 0.;
        if(!detailed)return smoothstep(.0009,.0026,s.z-texture2D(skyDepth,s.xy).x)*(1.-border);
        vec2 r=vec2(.00045,.00043);
        float cover=0.;
        for(int i=0;i<6;i++){
          float h=texture2D(skyDepth,s.xy+r).x;
          cover+=smoothstep(.00036,.0022,s.z-h);
          r=mat2(-.7743,.7092,-.7092,-.7743)*r;
        }
        return cover*(1.-border)/6.;
      }
      void main(){
        float z=texture2D(depth,vUv).x;
        vec4 P=inverseVP*vec4(vUv*2.-1.,z*2.-1.,1.);
        vec3 pos=P.xyz/P.w;
        vec4 col=texture2D(frame,vUv);
        float d=near*far/(far-z*(far-near));
        float blur=smoothstep(focus+2.2,focus+8.,d)*strength;
        if(detailed && blur>.02){
          vec2 r=vec2(blur*2.8,0.);
          vec4 sum=col*2.;
          for(int i=0;i<8;i++){
            sum+=texture2D(frame,vUv+r*pixel);
            r=mat2(.7071,-.7071,.7071,.7071)*r;
          }
          col=sum*.1;
        }
        if(detailed && d<focus+4. && col.a>.95){
          vec2 r=vec2(.95,.54);
          float occ=0.;
          for(int i=0;i<9;i++){
            vec2 dv=pixel*r*(1.25+float(i)*1.48);
            float a=d-distanceAt(vUv+dv);
            float b=d-distanceAt(vUv-dv);
            float span=max(.018,length(dv)*d*1.5);
            float shape=smoothstep(.002,span,a+b);
            vec2 v=vec2(a,b);
            vec2 hit=smoothstep(vec2(.002),vec2(span),v)*(1.-smoothstep(vec2(.18),vec2(.54),v));
            occ+=shape*(hit.x+hit.y);
            r=mat2(-.737,.676,-.676,-.737)*r;
          }
          col.rgb*=max(.28,1.-occ*.087*strength);
        }
        vec2 q=(pos.xz-cell.xz)*vec2(.208,.184);
        float lit=exp(-dot(q,q));
        vec3 film=vec3(.37,.47,.60)+lit*vec3(.94,.78,.64);
        float windowWash=exp(-.018*pow(abs(pos.z-10.8),2.))*smoothstep(6.,10.,pos.z);
        film+=windowWash*vec3(.19,.26,.33);
        float shade=shadow(pos);
        film*=mix(vec3(1.),vec3(.23,.31,.42),shade);
        vec3 glow=col.rgb*col.rgb;
        col.rgb=mix(col.rgb,col.rgb*film+glow*.16,strength);
        col.rgb*=1.-blur*.32;
        col.rgb+=strength*windowWash*vec3(.007,.021,.035);
        gl_FragColor=col;
        #include <colorspace_fragment>
      }`
  });
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
  return (scene,cell,focus,amount,quality)=>{
    uniforms.detailed.value=quality>.8;
    sun.capture(scene,cell.x);
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    uniforms.inverseVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    uniforms.cell.value.copy(cell);
    uniforms.pixel.value.set(1/size.x,1/size.y);
    uniforms.focus.value=focus;
    uniforms.strength.value=amount;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,quadCamera);
  };
}
