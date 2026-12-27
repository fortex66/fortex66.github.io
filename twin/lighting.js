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
      materials.set(key,paint);
    }
    return materials.get(key);
  };
}
