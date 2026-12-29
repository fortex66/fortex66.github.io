import * as THREE from '../vendor/three.module.min.js';

// Cache a single shadow atlas for the current set of visible models.
function skylight(renderer){
  const view=new THREE.OrthographicCamera(-23,23,19,-19,1,65);
  const size=Math.min(renderer.capabilities.maxTextureSize,1792);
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
  // Extract only high-output lights before downsampling. Sampling the mip
  // chain replaces the full-resolution halo loop and keeps signage legible.
  const glow=new THREE.WebGLRenderTarget(1,1,{
    depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter
  });
  const uniforms={
    frame:{value:target.texture}, depth:{value:target.depthTexture},
    halo:{value:glow.texture},
    road:{value:false},detailed:{value:true},overview:{value:false},near:{value:camera.near},far:{value:camera.far},
    inverseVP:{value:new THREE.Matrix4()},sunVP:{value:sun.transform},
    skyDepth:{value:sun.depth},gaugeZ:{value:0},
    pixel:{value:new THREE.Vector2()},focus:{value:8},strength:{value:1},inspection:{value:0}
  };
  const vertexShader=`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`;
  const extract=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,vertexShader,
    uniforms:{frame:uniforms.frame,pixel:uniforms.pixel},
    fragmentShader:`
      varying vec2 vUv;
      uniform vec2 pixel;
      uniform sampler2D frame;
      vec3 emission(vec2 offset){
        vec3 c=texture2D(frame,vUv+pixel*offset).rgb;
        float led=smoothstep(.74,.96,c.b)*smoothstep(.43,.85,c.g);
        float tail=smoothstep(.85,1.,c.r)*(1.-smoothstep(.04,.18,c.g));
        return c*vec3(.75,.89,1.)*led+vec3(.88,.022,.011)*tail;
      }
      void main(){
        gl_FragColor=vec4(.25*(emission(vec2(-1.,-1.))+emission(vec2(1.,-1.))
          +emission(vec2(-1.,1.))+emission(vec2(1.,1.))),1.);
      }`
  });
  const material=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,vertexShader,
    fragmentShader:`
      uniform sampler2D frame, depth, skyDepth, halo;
      uniform mat4 inverseVP, sunVP;
      uniform bool detailed,overview,road;

      uniform float near,far,focus,strength,gaugeZ,inspection;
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
        vec2 r=vec2(.00039,.00035);
        float cover=0.;
        for(int i=0;i<6;i++){
          float h=texture2D(skyDepth,s.xy+r*vec2(1.,1.2)).x;
          cover+=smoothstep(.00048,.0022,s.z-h);
          r=mat2(-.844,.774,-.774,-.844)*r;
        }
        return cover*(1.-border)/6.;
      }
      void main(){
        float z=texture2D(depth,vUv).x;
        vec4 P=inverseVP*vec4(vUv*2.-1.,z*2.-1.,1.);
        vec3 pos=P.xyz/P.w;
        vec4 col=texture2D(frame,vUv);
        float d=near*far/(far-z*(far-near));
        float blur=smoothstep(focus+4.-inspection*2.,focus+10.-inspection*4.,d)*strength;
        if((!overview||road) && detailed && blur>.02){
          vec2 r=vec2(blur*(road?1.68+inspection*2.4:2.8),0.);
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
            vec2 dv=pixel*r*(1.35+float(i)*1.62);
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
          col.rgb*=max(.23,1.-occ*(road ? .112 : .087)*strength*falloff);
        }
        float shade=shadow(pos);
        vec3 film=mix(vec3(1.04,1.10,1.14),vec3(.31,.41,.53),shade);
        float ground=1.-smoothstep(-.84,-.81,pos.y);
        vec2 pos2=vUv-.5;
        film*=1.-ground*min(.84,dot(pos2,pos2)*1.9);
        if(overview){
          film=mix(vec3(1.12,1.135,1.13),vec3(.31,.41,.56),shade);
          // Overlapping pools of light under the 5.5 m ceiling bays.
          // Keep the inspection aisle bright and let the rear cells recede.
          float interior=strength*(1.-smoothstep(7.,10.,pos.y));
          float pool=.5+.5*cos((pos.z-1.02)*1.142397);
          float falloff=smoothstep(14.,32.,d);
          film*=mix(1.,.81+.33*pool-.32*falloff,interior);
          col.rgb=pow(col.rgb*film,vec3(1.066,1.048,1.035));
          col.rgb=mix(col.rgb,vec3(.052,.105,.19),.24*falloff*interior);
          if(detailed){
            vec3 soft=.11*textureLod(halo,vUv,.84).rgb+.17*textureLod(halo,vUv,2.05).rgb
              +.13*textureLod(halo,vUv,3.42).rgb;
            col.rgb+=soft*(.95-.63*falloff)*strength;
          }
          // Project the scanner's light plane onto the visible sheet metal.
          // Reusing scene depth lets the stripe follow every roof rib and
          // aperture and keeps it off the deck and the equipment alongside.
          if(road && abs(pos.z-gaugeZ)<1.75){
            float dz=abs(pos.z-gaugeZ);
            float bounce=(1.-smoothstep(.04,1.75,dz))*(1.-smoothstep(1.5,3.1,abs(pos.x)));
            col.rgb+=vec3(.004,.046,.097)*bounce*(1.-smoothstep(1.96,2.6,pos.y));
            if(abs(pos.x)<1.13 && pos.y>.66 && pos.y<2.32){
              float beam=1.-smoothstep(.009,.034,dz);
              float spill=1.-smoothstep(0.,.125,dz);
              col.rgb+=vec3(.015,.54,1.)*(beam+.28*spill);
            }
          }
          // Dim the far aisle while the illuminated near cell stays in focus.
          col.rgb*=1.-.68*inspection*smoothstep(focus+2.,focus+6.,d);
        }else col.rgb*=film;
        // Fade the far floor into the studio backdrop on tall screens.
        float haze=overview?0.:smoothstep(focus+23.,focus+56.,d);
        gl_FragColor=mix(col,vec4(.004,.008,.015,1.),haze);
        #include <colorspace_fragment>
      }`
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  screen.add(quad);
  return (scene,key,focus,amount,quality,inspection=0)=>{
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
    uniforms.inspection.value=inspection;
    uniforms.strength.value=amount;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    if(uniforms.detailed.value&&uniforms.overview.value){
      glow.setSize(Math.ceil(size.x/4),Math.ceil(size.y/4));
      quad.material=extract;
      renderer.setRenderTarget(glow);
      renderer.render(screen,quadCamera);
      quad.material=material;
    }
    renderer.setRenderTarget(null);
    renderer.render(screen,quadCamera);
  };
}
