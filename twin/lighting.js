import * as THREE from '../vendor/three.module.min.js';

// Pre-integrate the hall's strip lights over a sphere. This keeps polished
// aluminium reflections at one texture lookup and needs no HDR download.
export function studioPaint(){
  const maps=new Map();
  const materials=new Map();
  function studio(metal,rough){
    const size=192, data=new Uint8Array(size*size*4);
    const band=(d,width,falloff)=>Math.exp(-(Math.max(0,Math.abs(d)-width)**2)/falloff);
    for(let i=0;i<size*size;i++){
      let x=((i%size)+.5)/size*2-1,y=(Math.floor(i/size)+.5)/size*2-1;
      const dist=Math.hypot(x,y);
      if(dist>.998){x*=.998/dist;y*=.998/dist;}
      const z=Math.sqrt(1-x*x-y*y);
      const rx=2*x*z, ry=2*y*z, rz=z*z*2-1;
      const sky=.33+.53*y+.12*z;
      const diffuse=.12+.56*sky+.58*Math.max(0,-.45*x+.89*y+.37*z);
      const blur=rough*rough;
      let light=.025+.10*sky;
      light+=band(ry-.61-.14*rx,.069,blur*.09)*2.5;
      light+=band(ry-.91,.022,blur*.06)*2.15;
      light+=band(ry+.28+.22*rx,.015,blur*.088)*.57;
      light+=band(rx+.64,.032,blur*.08)*Math.max(0,rz)*1.7;
      light+=band(rx-.8,.038,blur*.075)*1.1;
      light+=band(ry+.82,.04,blur*.14)*.29;
      const rim=(1-z)**3;
      const shading=diffuse*(1-metal)+light*metal+1.15*rim;
      const tint=[.88,.96,1.08];
      for(let j=0;j<3;j++)data[4*i+j]=Math.min(255,Math.round(255*shading*tint[j]/2.5));
      data[4*i+3]=255;
    }
    const map=new THREE.DataTexture(data,size,size);
    map.magFilter=map.minFilter=THREE.LinearFilter;
    map.needsUpdate=true;
    return map;
  }
  return (color,metalness=.5,roughness=.35)=>{
    const key=[color,metalness,roughness].join('/');
    if(!materials.has(key)){
      const polished=metalness>=.74;
      const type=polished?'metal':roughness>.5?'matte':'paint';
      if(!maps.has(type))maps.set(type,studio(polished?.95:type==='paint'?.13:.05,polished?.10:.32));
      const paint=new THREE.MeshMatcapMaterial({
        color:new THREE.Color(color).multiplyScalar(2.5),matcap:maps.get(type)
      });
      paint.userData.finish=[metalness,roughness];
      materials.set(key,paint);
    }
    return materials.get(key);
  };
}

// Project the reflected view ray onto the actual rows of roof lights
// (works.js). A rail stays fixed in the hall while its highlight travels
// across the moving vehicle and tooling. No environment probes to refresh.
export function hallFinish(material,metalness,roughness){
  const finish=metalness===undefined?'uv':'vec2('+metalness+', '+roughness+')';
  const varying='varying vec2 vFinish;\nvarying vec3 vHallPoint;\n';
  material.customProgramCacheKey=()=> 'hall-'+finish;
  material.onBeforeCompile=shader=>{
    shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vFinish=${finish};
      vHallPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float metal=vFinish.x, rough=vFinish.y;
      float gloss=1.-smoothstep(.15,.65,rough);
      vec3 R=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
      vec2 roof=vHallPoint.xz+R.xz*(7.81-vHallPoint.y)/max(.15,R.y);
      float xRoof=abs(roof.x);
      float dx=min(abs(xRoof-1.58),min(abs(xRoof-5.82),abs(xRoof-10.36)));
      float dz=abs(mod(roof.y-1.02+2.75,5.5)-2.75);
      float width=.16+rough*rough*4.;
      float blur=min(1.,fwidth(dx));
      float strip=(1.-smoothstep(.06,.10+width+blur,dx))*(1.-smoothstep(1.15,1.55+width,dz));
      strip*=width/(width+blur);
      strip*=smoothstep(.16,.53,R.y);
      float rim=pow(1.-clamp(dot(viewDir,normal),0.,1.),3.);
      // Broad reflections from the glazed walls and a cooler edge on
      // machined parts. Rubber, loom jackets and tyres stay matte.
      float wall=abs(R.x)*(1.-smoothstep(.025,.12+rough*.47,abs(R.y-.255)));
      float specular=strip*(.24+metal*.76)+wall*(.035+.12*metal)+rim*(.036+.10*metal);
      float indoor=smoothstep(-113.,-109.,vHallPoint.z);
      vec3 tint=mix(vec3(.82,.92,1.),diffuseColor.rgb,.45*metal);
      outgoingLight+=indoor*tint*gloss*specular;
      #include <opaque_fragment>
    `);
  };
  return material;
}
