import * as THREE from '../vendor/three.module.min.js';

// Cache a single shadow atlas for the current set of visible models.
function skylight(renderer){
  const view=new THREE.OrthographicCamera(-23,23,19,-19,1,65);
  const size=Math.min(renderer.capabilities.maxTextureSize,1536);
  const target=new THREE.WebGLRenderTarget(size,size*.625,{
    depthTexture:new THREE.DepthTexture(size,size*.625)
  });
  const material=new THREE.MeshDepthMaterial({side:THREE.DoubleSide});
  const transform=new THREE.Matrix4();
  let revision;
  function capture(scene,key){
    if(revision===key)return;
    revision=key;
    const center=scene.userData.shadowZ||0;
    view.position.set(-9,28,center+10);
    view.up.set(0,0,1);
    view.lookAt(0,0,center);
    view.updateMatrixWorld();
    transform.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    const hidden=[];
    scene.traverseVisible(obj=>{
      if(obj.isSprite || obj.name==='Pick arm' || obj.name==='Housing' ||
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
    road:{value:false},detailed:{value:true},overview:{value:false},near:{value:camera.near},far:{value:camera.far},
    inverseVP:{value:new THREE.Matrix4()},sunVP:{value:sun.transform},
    skyDepth:{value:sun.depth},gaugeZ:{value:0},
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
      uniform bool detailed,overview,road;

      uniform float near,far,focus,strength,gaugeZ;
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
        float blur=smoothstep(focus+4.,focus+10.,d)*strength;
        if((!overview||road) && detailed && blur>.02){
          vec2 r=vec2(blur*(road?1.68:2.8),0.);
          vec4 sum=col*2.;
          for(int i=0;i<8;i++){
            sum+=texture2D(frame,vUv+r*pixel);
            r=mat2(.7071,-.7071,.7071,.7071)*r;
          }
          col=sum*.1;
        }
        if(detailed && d<focus+5. && col.a>.95){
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
          float falloff=1.-smoothstep(focus+1.,focus+5.,d);
          col.rgb*=max(.32,1.-occ*(overview ? .078 : .087)*strength*falloff);
        }
        float shade=shadow(pos);
        vec3 film=mix(vec3(1.04,1.10,1.14),vec3(.31,.41,.53),shade);
        float ground=1.-smoothstep(-.84,-.81,pos.y);
        vec2 pos2=vUv-.5;
        film*=1.-ground*min(.84,dot(pos2,pos2)*1.9);
        if(overview){
          film=mix(vec3(1.11,1.11,1.1),vec3(.42,.51,.65),shade);
          // Overlapping pools of light under the 5.5 m ceiling bays.
          // Keep the inspection aisle bright and let the rear cells recede.
          float interior=strength*(1.-smoothstep(7.,10.,pos.y));
          float pool=.5+.5*cos((pos.z-1.02)*1.142397);
          float falloff=smoothstep(14.,32.,d);
          film*=mix(1.,.87+.245*pool-.28*falloff,interior);
          // Local contrast plus a small halo from high-output LED strips.
          vec3 glare=vec3(0.);
          if(detailed){
            vec2 tap=vec2(2.25,1.04);
            for(int i=0;i<8;i++){
              glare+=max(texture2D(frame,vUv+tap*pixel).rgb-.71,0.);
              tap=mat2(-.83,.76,-.76,-.83)*tap;
            }
          }
          col.rgb=pow(col.rgb*film,vec3(1.045))+.098*glare;
          col.rgb=mix(col.rgb,vec3(.087,.146,.237),.26*falloff*interior);
          // Project the scanner's light plane onto the visible sheet metal.
          // Reusing scene depth lets the stripe follow every roof rib and
          // aperture and keeps it off the deck and the equipment alongside.
          if(road && abs(pos.x)<1.13 && pos.y>.66 && pos.y<2.32){
            float dz=abs(pos.z-gaugeZ);
            float beam=1.-smoothstep(.009,.034,dz);
            float spill=1.-smoothstep(0.,.125,dz);
            col.rgb+=vec3(.015,.54,1.)*(beam+.28*spill);
          }
        }else col.rgb*=film;
        // Fade the far floor into the studio backdrop on tall screens.
        float haze=overview?0.:smoothstep(focus+23.,focus+56.,d);
        gl_FragColor=mix(col,vec4(.004,.008,.015,1.),haze);
        #include <colorspace_fragment>
      }`
  });
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
  return (scene,key,focus,amount,quality)=>{
    uniforms.detailed.value=quality>.8;
    uniforms.overview.value=key<0;
    uniforms.road.value=key < -1;
    uniforms.gaugeZ.value=scene.userData.gaugeZ??-camera.far;
    sun.capture(scene,key);
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    uniforms.inverseVP.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);

    uniforms.pixel.value.set(1/size.x,1/size.y);
    uniforms.near.value=camera.near;
    uniforms.far.value=camera.far;
    uniforms.focus.value=focus;
    uniforms.strength.value=amount;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,quadCamera);
  };
}
