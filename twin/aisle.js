import * as THREE from '../vendor/three.module.min.js';

// One quarter of an 11 m bay. The flush access plates, wheel wear, grated
// channels and rubber mats share one surface, so nothing floats above the
// carrier's contact shadow. Mipmaps soften the fine grooves in the distance.
function guideway(c,w,h){
  c.fillStyle='#303b49';c.fillRect(0,0,w,h);
  c.translate(w/2,0);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    // Steel access panels with a narrow rubber centre seam.
    for(let i=0;i<4;i++){
      const y=i*h/4;
      const steel=c.createLinearGradient(0,y,0,y+h/4);
      steel.addColorStop(0,'#a5b6c5');
      steel.addColorStop(.025,'#788897');
      steel.addColorStop(.91,'#657482');
      steel.addColorStop(1,'#475769');
      c.fillStyle=steel;c.fillRect(8,y+1,232,h/4-3);
      c.fillStyle='#c2d3e1';c.fillRect(8,y+1,2,h/4-3);
      c.fillStyle='#46596a';c.fillRect(238,y+2,2,h/4-4);
      for(const x of [19,229])for(const dy of [12,h/4-12]){
        for(const [r,offset,tint] of [[4.5,1,'#c4d3df'],[4,0,'#253141'],[2.9,.6,'#92a3b3'],[1.5,.4,'#253141']]){
          c.beginPath();c.arc(x,y+dy+offset,r,0,2*Math.PI);
          c.fillStyle=tint;c.fill();
        }
      }
    }
    const track=c.createLinearGradient(164,0,213,0);
    track.addColorStop(0,'#0b172200');track.addColorStop(.5,'#0b172239');track.addColorStop(1,'#0b172200');
    c.fillStyle=track;c.fillRect(164,0,49,h);
    c.fillStyle='#9aabba';c.fillRect(243,0,7,h);c.fillRect(278,0,6,h);
    for(let y=0;y<h;y+=9){
      c.fillStyle='#546575';c.fillRect(251,y,26,5);
      c.fillStyle='#8c9eaf';c.fillRect(251,y,26,2);
    }
    // The band alongside the track stays clear for tooling.
    c.fillStyle='#d29e38';c.fillRect(289,0,10,h);
    for(let x=310;x<479;x+=6){
      c.fillStyle='#404d5b';c.fillRect(x,4,4,h-8);
    }
    c.fillStyle='#6f8192';c.fillRect(481,0,4,h);
    c.restore();
  }
}

// Stamp the bottom faces of each stationary fixture into a single mask as
// its bay is built. Two mip levels give a tight contact and a soft penumbra,
// following the actual base plates even for mirrored and rotated tooling.
function floorContacts(start,length){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=length*16;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(16,0,0,-16,192,start*16);
  const mask=new THREE.CanvasTexture(canvas);
  // UV zero is the first row of the mask, at the start of the line.
  mask.flipY=false;
  const point=new THREE.Vector3();
  function stamp(root){
    root.updateWorldMatrix(true,true);
    root.traverseVisible(obj=>{
      if(!obj.isMesh||!obj.castShadow)return;
      const {index,attributes:{position}}=obj.geometry;
      const end=index?index.count:position.count;
      for(let i=0;i<end;i+=3){
        for(let j=0;j<3;j++){
          point.fromBufferAttribute(position,index?index.getX(i+j):i+j).applyMatrix4(obj.matrixWorld);
          if(point.y>.145)break;
          if(j===0){ctx.beginPath();ctx.moveTo(point.x,point.z);}
          else ctx.lineTo(point.x,point.z);
          if(j===2)ctx.fill();
        }
      }
    });
    mask.needsUpdate=true;
  }
  return {mask,stamp};
}

// Low-resolution planar reflection of fixed architecture. Mobile units cast
// contact shadows of their own so the mirror does not need a pass per frame.
export function buildAisle(renderer,scene,kit,vehicles,extra=0,ground=scene){
  const more=extra*11,start=17,length=73+more;
  const {box,mesh,texture,geom,batchStatic}=kit;
  const contacts=extra?floorContacts(start,length):null;
  const mirror=new THREE.PerspectiveCamera();
  const target=new THREE.WebGLRenderTarget(512,320,{
    generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter
  });
  // Seeded, tiled surface texture for the rough patches in the epoxy coating.
  const noise=texture((c,w,h)=>{
    let seed=91;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const layer=document.createElement('canvas');layer.width=w;layer.height=h;
    const ctx=layer.getContext('2d'),pixels=ctx.createImageData(w,h);
    for(let i=0;i<pixels.data.length;i+=4){
      const a=random()*255;pixels.data.set([a,a,a,255],i);
    }
    ctx.putImageData(pixels,0,0);
    c.fillStyle='#818181';c.fillRect(0,0,w,h);
    for(let n=4;n<=w;n*=2){
      c.globalAlpha=n===w?.36:.165;
      c.drawImage(layer,0,0,n,n,0,0,w,h);
    }
  },256,256);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;noise.colorSpace=THREE.NoColorSpace;
  const epoxy=new THREE.ShaderMaterial({
    defines:extra?{ASSEMBLY_DECK:1}:{},
    uniforms:{reflected:{value:target.texture},grain:{value:noise},weight:{value:0},mirrorVP:{value:new THREE.Matrix4()}},
    vertexShader:`
      varying vec3 point;
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }
    `,
    fragmentShader:`
      varying vec3 point;
      uniform sampler2D reflected,grain;
      #ifdef ASSEMBLY_DECK
        uniform sampler2D deck,contacts;
        uniform vec2 floorSpan;
      #endif
      uniform float weight;
      uniform mat4 mirrorVP;
      void main(){
        vec2 p=point.xz;
        vec4 projected=mirrorVP*vec4(point,1.);
        vec2 uv=projected.xy/max(.01,projected.w)*.5+.5;
        vec2 edge=1.-smoothstep(vec2(.42),vec2(.5),abs(uv-.5));
        float n=texture2D(grain,p*.174).r-.5;
        float n2=texture2D(grain,p*.057).r-.5;
        float distanceToEye=length(cameraPosition-point);
        float grazing=1.-abs(normalize(cameraPosition-point).y);
        float footprint=smoothstep(6.,24.,distanceToEye);
        vec2 offset=vec2(n*.013,n2*.022);
        vec3 sky=textureLod(reflected,uv+offset,1.48+1.2*footprint+n*2.).rgb;
        vec2 seam=abs(fract((p-vec2(2.,1.))/vec2(4.,5.))-.5);
        float joint=smoothstep(.498,.5,max(seam.x,seam.y));
        float aisle=1.-smoothstep(4.8,6.4,abs(p.x));
        float light=.88+.147*cos((p.y-1.02)*1.142397)+.08*cos(p.x*2.03);
        vec3 coat=vec3(.063,.077,.1)*(.52+.48*aisle)*light;
        float occlusion=0.;
        #ifdef ASSEMBLY_DECK
          float deckMask=1.-smoothstep(2.60,2.74,abs(p.x));
          vec3 plate=texture2D(deck,vec2(.5+p.x/5.5,(p.y-8.1)/2.75)).rgb;
          float brush=texture2D(grain,p*vec2(.08,1.58)).r-.5;
          coat=mix(coat,plate*light*(.91+.43*brush),deckMask);
          joint*=1.-deckMask;
          vec2 contactUV=vec2(.5+p.x/24.,(floorSpan.x-p.y)/floorSpan.y);
          occlusion=.83*textureLod(contacts,contactUV,1.8).a+.73*textureLod(contacts,contactUV,3.45).a;
        #endif
        coat*=1.+n*.29+n2*.31-joint*.49;
        vec3 color=coat+sky*(.17+.46*grazing*grazing+.16*n)*weight*edge.x*edge.y;
        color*=max(.12,1.-occlusion);
        gl_FragColor=vec4(mix(color,vec3(.047,.07,.108),smoothstep(25.,105.,distanceToEye)),1.);
        #include <colorspace_fragment>
      }
    `
  });
  if(extra){
    const deck=texture(guideway,1024,512);
    deck.wrapT=THREE.RepeatWrapping;
    epoxy.uniforms.deck={value:deck};
    epoxy.uniforms.contacts={value:contacts.mask};
    epoxy.uniforms.floorSpan={value:new THREE.Vector2(start,length)};
  }
  const floor=mesh(ground,geom('aisle-floor-'+length,()=>new THREE.PlaneGeometry(46,length)),epoxy,0,0,start-length/2);
  floor.rotation.x=-Math.PI/2;floor.castShadow=false;
  const paint=new THREE.Group();ground.add(paint);
  const flat=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const ochre=flat(0xfcb126),snow=flat(0xc5d3e3),data=flat(0x66e6fb);
  const stroke=(x,z,w,d,m,angle=0,y=.005)=>{
    const b=box(paint,w,.004,d,m,x,y,z);b.rotation.y=angle;b.castShadow=false;
  };
  for(const s of [-1,1]){
    stroke(s*5.29,-20-more/2,.086,72+more,ochre);
    stroke(s*5.144,-20-more/2,.028,72+more,snow);
    if(!extra)for(let z=-55;z<16;z+=2.4)stroke(s*3.175,z,.061,1.16,snow);
    for(let z=-50-more;z<=10;z+=11){
      stroke(s*10,z,8.94,.075,ochre);
      for(let i=0;i<7;i++)stroke(s*(5.76+.153*i),z-.32,.078,.64,ochre,s*.54);
    }
  }
  if(!extra)for(let z=-55-more;z<17;z+=2.45)stroke(-.6,z,.069,.98,snow);
  for(const z of [-34,-12,.4]){
    for(const x of [-4.38,4.38])for(let i=0;i<7;i++)stroke(x,z+i*.189,1.21,.083,snow);
  }
  for(const x of extra?[]:[-2.5,4.36]){
    for(let z=-55;z<16;z+=.55)stroke(x,z,.031,.29,data,0,.009);
    for(const z of [-28,-18,-6,1,7])stroke(x,z,.157,.157,data,.785,.011);
  }
  for(const z of extra?[]:[-16,-5.25]){
    for(let i=0;i<9;i++)stroke(-2.32-.343*i,z,.169,.039,data,0,.009);
    for(let i=0;i<4;i++)stroke(4.58+.32*i,z,.189,.039,data,0,.009);
  }
  batchStatic(paint);
  let lastView='';
  function reflect(camera){
    const key=[camera.aspect,camera.fov,camera.position.x,camera.position.y,camera.position.z,camera.rotation.x,camera.rotation.y].join('/');
    if(lastView===key)return;
    lastView=key;
    floor.visible=paint.visible=vehicles.visible=false;
    mirror.copy(camera);
    mirror.position.y*=-1;mirror.rotation.x*=-1;
    mirror.projectionMatrix.elements[9]*=-1;
    const width=camera.aspect<1?304:608;
    target.setSize(width,Math.max(128,Math.min(525,Math.round(width/camera.aspect))));
    renderer.setRenderTarget(target);
    renderer.render(scene,mirror);
    epoxy.uniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    renderer.setRenderTarget(null);
    epoxy.uniforms.weight.value=1;
    floor.visible=paint.visible=vehicles.visible=true;
  }
  return {reflect,stamp:contacts?.stamp};
}

// Project close-ups share the same access floor and fixtures. Only the active
// organization's equipment needs to be present on the inspection stage.
export function buildBench(stage,kit){
  const {box,cylinder,batchStatic,standard,steel,trim,light,graphite,orange}=kit;
  const room=new THREE.Group();stage.add(room);
  const concrete=standard(0x4c596b,.13,.83),panel=standard(0x2e4058,.21,.51);
  const beam=(...args)=>box(room,...args);
  beam(70,.2,45,concrete,0,-.1,0);
  for(let x=-19;x<=19;x+=2){
    beam(1.99,9,.14,panel,x,4,-6);
    beam(.08,9,.16,graphite,x-1,4,-5.92);
    for(const z of [1.85,2.95])beam(.115,.64,.115,trim,x,.32,z);
    for(const z of [-4.3,4.3]){
      beam(.024,.008,8.6,graphite,x,.002,z);
    }
  }
  for(let i=-18;i<19;i+=4){
    beam(.24,9,.24,steel,i,4,-5.82);
    beam(3.2,.061,.1,light,i+2,4.33,-5.81);
  }
  for(const z of [-4.4,3.43])beam(40,.01,.053,orange,0,.007,z);
  for(const z of [1.85,2.95]){
    beam(40,.2,.11,graphite,0,.654,z);
    beam(40,.045,.13,steel,0,.766,z);
    beam(40,.022,.14,light,0,.675,z);
  }
  for(let i=-96;i<=96;i++){
    const roll=cylinder(room,.081,1.06,steel,i*.205,.685,2.4);roll.rotation.x=Math.PI/2;
  }
  batchStatic(room);
}
