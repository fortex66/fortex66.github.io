import * as THREE from '../vendor/three.module.min.js';

// One full-screen pass for short-range occlusion and distance blur. Keep
// the scene transparent so the distant hall stays a single compressed layer.
export function optics(renderer, camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: new THREE.DepthTexture(1, 1),
    samples: 2,
    colorSpace: THREE.SRGBColorSpace
  });
  const screen=new THREE.Scene();
  const quadCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const size=new THREE.Vector2();
  const uniforms={
    frame:{value:target.texture}, depth:{value:target.depthTexture},
    near:{value:camera.near},far:{value:camera.far},
    pixel:{value:new THREE.Vector2()},focus:{value:8},strength:{value:1}
  };
  const material=new THREE.ShaderMaterial({
    depthTest:false, depthWrite:false, uniforms,
    vertexShader:`
      varying vec2 vUv;
      void main(){
        vUv=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D frame,depth;
      uniform float near,far,focus,strength;
      uniform vec2 pixel;
      varying vec2 vUv;
      float distanceAt(vec2 p){
        float z=texture2D(depth,p).x;
        return near*far/(far-z*(far-near));
      }
      void main(){
        vec4 col=texture2D(frame,vUv);
        float d=distanceAt(vUv);
        float blur=smoothstep(focus+1.6,focus+6.2,d)*strength;
        if(blur>0.02){
          vec2 r=vec2(blur*2.2,0.);
          vec4 sum=col*2.;
          for(int i=0;i<8;i++){
            sum+=texture2D(frame,vUv+r*pixel);
            r=mat2(.7071,-.7071,.7071,.7071)*r;
          }
          col=sum*.1;
          col.rgb*=1.-blur*.45;
        }
        if(d<focus+4. && col.a>.95){
          vec2 r=vec2(.95,.54);
          float occ=0.;
          for(int i=0;i<12;i++){
            vec2 dv=pixel*r*(1.25+float(i)*1.28);
            float a=d-distanceAt(vUv+dv);
            float b=d-distanceAt(vUv-dv);
            // Reject samples across silhouettes and flat sloped surfaces.
            float span=max(.018,length(dv)*d*1.5);
            float shape=smoothstep(.002,span,a+b);
            vec2 v=vec2(a,b);
            vec2 hit=smoothstep(vec2(.002),vec2(span),v)*(1.-smoothstep(vec2(.18),vec2(.54),v));
            occ+=shape*(hit.x+hit.y);
            r=mat2(-.737,.676,-.676,-.737)*r;
          }
          col.rgb*=max(.28,1.-occ*.062*strength);
        }
        gl_FragColor=col;
        #include <colorspace_fragment>
      }`
  });
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
  return (scene,focus,amount)=>{
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    uniforms.pixel.value.set(1/size.x,1/size.y);
    uniforms.focus.value=focus;
    uniforms.strength.value=amount;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,quadCamera);
  };
}
