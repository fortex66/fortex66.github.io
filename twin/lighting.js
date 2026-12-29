import * as THREE from '../vendor/three.module.min.js';

// A shared, locally generated light field. The repeated bays let the
// lookup use one horizontal quadrant plus elevation for all directions.
// Store linear radiance divided by four to keep headroom for the windows.
// The mip chain integrates wider angles for satin paint and rubber.
let radiance;
function hallMap(){
  if(radiance)return radiance;
  const w=128,h=256,data=new Uint8Array(w*h*4);
  const band=(x,r)=>Math.exp(-(x*x)/(r*r));
  for(let i=0;i<h;i++){
    const y=(i+.5)*2/h-1;
    for(let j=0;j<w;j++){
      const u=(j+.5)/w;
      const window=band(y-.26,.123)*(.42+.58*band(u-.79,.33));
      const mullion=.76+.24*Math.cos(u*66);
      const rail=band(y-.07,.027)+.64*band(y-.48,.046);
      const wall=.14+.105*Math.cos(26*y)+.075*band(y+.27,.16);
      const roof=.17+.39*band(y-.88,.21)+.06*Math.cos(u*49);
      const bounce=y<-.36?.14+.07*band(y+.47,.09):y>.63?roof:wall;
      const light=1.7*window*mullion+.87*band(y-.69,.032)
        +.44*band(y+.15,.018)+.51*band(y-.96,.023);
      const k=(i*w+j)*4;
      data[k]   =Math.min(255,64*(.8*bounce+.87*light+.048*rail));
      data[k+1] =Math.min(255,64*(.94*bounce+.98*light+.115*rail));
      data[k+2] =Math.min(255,64*(1.11*bounce+1.11*light+.218*rail));
      data[k+3] =255;
    }
  }
  radiance=new THREE.DataTexture(data,w,h);
  radiance.generateMipmaps=true;
  radiance.magFilter=THREE.LinearFilter;
  radiance.minFilter=THREE.LinearMipmapLinearFilter;
  radiance.needsUpdate=true;
  return radiance;
}

export function studioPaint(){
  const materials=new Map();
  return (color,metalness=.5,roughness=.35)=>{
    const key=[color,metalness,roughness].join('/');
    if(!materials.has(key)){
      const paint=new THREE.MeshMatcapMaterial({color});
      paint.userData.finish=[metalness,roughness];
      materials.set(key,hallFinish(paint,metalness,roughness));
    }
    return materials.get(key);
  };
}

// Untextured rigid batches keep the finish per part in their UV pair.
// Single materials use a uniform so every colour shares one program.
// The vehicle has its own reflection atlas for its stamped panels.
export function hallFinish(material,metalness,roughness){
  const batch=metalness===undefined;
  const car=!!material.matcap;
  const varying='varying vec2 vFinish;\nvarying vec3 vHallPoint;\n';
  material.customProgramCacheKey=()=>batch?'assembly':car?'vehicle':'fixture';
  material.onBeforeCompile=shader=>{
    shader.uniforms.hallLight={value:hallMap()};
    if(!batch)shader.uniforms.finish={value:new THREE.Vector2(metalness,roughness)};
    shader.vertexShader=varying+'uniform vec2 finish;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vFinish=${batch?'uv':'finish'};
      vHallPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    `);
    shader.fragmentShader=varying+'uniform sampler2D hallLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 R=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
      float metal=vFinish.x, rough=vFinish.y;
      // Widen specular lobes on sub-pixel bevels and curved pipes to
      // suppress flicker as the camera passes a row of polished parts.
      vec3 spread=fwidth(N);
      rough=sqrt(rough*rough+min(.095,.115*dot(spread,spread)));
      vec3 base=diffuseColor.rgb;
      float indoor=smoothstep(-114.,-109.,vHallPoint.z);
      float gloss=1.-smoothstep(.14,.7,rough);
      float rim=pow(1.-clamp(dot(viewDir,normal),0.,1.),4.);

      // Soft key from above, cool bounce from the opposite strip and
      // broad window reflections that follow the angle of the workpiece.
      float key=max(0.,dot(N,vec3(-.49,.81,.32)));
      float fill=max(0.,dot(N,vec3(.69,.61,-.39)));
      vec3 diffuseLight=vec3(.26,.30,.38)*(.92+.66*N.y)
        +vec3(.86,.86,.83)*key+vec3(.39,.49,.67)*fill;
      float azimuth=abs(R.x)/max(.001,abs(R.x)+abs(R.z));
      vec2 lookup=vec2(azimuth,R.y*.5+.5);
      vec3 env=4.*textureLod(hallLight,lookup,1.+rough*5.7).rgb;
      float windowHeight=vHallPoint.y+R.y*4.;
      env*=.68+.42*smoothstep(.3,4.,windowHeight);
      vec3 f0=mix(vec3(.033),base,.78*metal*metal);
      vec3 fresnel=mix(f0,vec3(.86),rim)*(.34+.66*gloss);

      // Ray intersection with the 5.5 m pitch ceiling luminaires. The
      // projected pixel width filters highlights on thin curved surfaces.
      vec2 roof=vHallPoint.xz+R.xz*(7.81-vHallPoint.y)/max(.15,R.y);
      float xRoof=abs(roof.x);
      float dx=min(abs(xRoof-1.58),min(abs(xRoof-5.82),abs(xRoof-10.36)));
      float dz=abs(mod(roof.y-1.02+2.75,5.5)-2.75);
      float width=.15+rough*rough*4.;
      float blur=min(1.,fwidth(dx)+.37*fwidth(dz));
      float strip=(1.-smoothstep(.06,.10+width+blur,dx))*(1.-smoothstep(1.15,1.55+width,dz));
      strip*=width/(width+blur)*smoothstep(.16,.53,R.y);
      vec3 beam=vec3(.88,.96,1.)*strip*gloss*indoor;
      ${car?`
      // Reflect the side columns and high service rails in the glazing.
      // Intersect the reflected view ray with the nearer side of the line.
      float glossCoat=1.-smoothstep(.145,.23,vFinish.y);
      vec2 side=vHallPoint.yz+R.yz*(8.38-sign(R.x)*vHallPoint.x)/max(.14,abs(R.x));
      float bay=abs(mod(side.y-10.5+5.5,11.)-5.5);
      float crossbar=abs(side.x-5.21);
      float column=1.-smoothstep(.14,.35+min(1.,fwidth(bay)),bay);
      float view=smoothstep(.19,.51,abs(R.x))*(1.-smoothstep(7.8,9.,side.x));
      float band=smoothstep(2.8,5.04,side.x)*(1.-smoothstep(5.8,7.9,side.x));
      vec3 hall=vec3(.102,.16,.22)*band*(1.-smoothstep(.18,.27,crossbar));
      hall+=vec3(.14,.177,.212)*column+vec3(.031,.078,.14)*band;
      vec3 glazing=hall*view*(.18+.82*glossCoat);
      outgoingLight=outgoingLight*(.94-.13*glossCoat)
        +indoor*(env*fresnel*(.41+.68*glossCoat)+beam*(.39+.37*metal)+glazing);
      `:`
      // Powder-coated steel still scatters a diffuse base under its clear
      // coat. Machined aluminium picks up more of the reflected light.
      outgoingLight=base*diffuseLight*(1.-.69*metal*metal)
        +fresnel*env+beam*(fresnel*1.47+.106);
      outgoingLight*=.84+.16*smoothstep(.01,1.,vHallPoint.y);
      `}
      vec3 peak=max(outgoingLight-.68,0.);
      outgoingLight=min(outgoingLight,vec3(.68))+.32*peak/(.32+peak);
      #include <opaque_fragment>
    `);
  };
  return material;
}
