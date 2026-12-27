import * as THREE from '../vendor/three.module.min.js';

// The left bench shows the hardware behind the project across the aisle.
// Each unit is built with its opposite bay and can be culled independently.
export function buildSupply(parent,kit,{planting,buildControls,buildProcessUnit,buildStudyUnit}){
  const {standard,mesh,geom,texture}=kit;
  const lit=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const palette={
    ...Object.fromEntries(['black','trim','steel','white','cobalt','orange','rubber','light'].map(k=>[k,kit[k]])),
    blue:standard(0x0088df),yellow:standard(0xffb819),
    leaf:standard(0x259357,.16,.7),
    green:lit(0x52ffae),cyan:lit(0x6fe9ff),red:lit(0xff3a36),amber:lit(0xffb232)
  };
  const cube=geom('unit-cube',()=>new THREE.BoxGeometry());
  const drum=geom('unit-cylinder',()=>new THREE.CylinderGeometry(1,1,1,24));
  const plane=geom('unit-screen',()=>new THREE.PlaneGeometry());
  const bloom=texture((c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    g.addColorStop(0,'#fff');g.addColorStop(.16,'#ffffff99');
    g.addColorStop(.53,'#ffffff29');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  },64,64);
  return function prepare(stop,z){
    const bench=new THREE.Group(),paint=new THREE.Group(),signals=new THREE.Group();
    bench.name='Equipment · '+stop.title;
    bench.userData.project=stop.id;
    // The last rack faces back along the aisle beside the delivery gate,
    // remaining visible when the car turns into a three-quarter view.
    const end=stop.id==='smartfarm';
    bench.position.set(end?-5.38:-7.59,.76,z-(end?3.12:0));
    bench.rotation.y=end?0:.64;
    bench.add(paint,signals);
    parent.add(bench);
    function piece(shape,material,x,y,z){
      return mesh(material.isMeshBasicMaterial?signals:paint,shape,material,x,y,z);
    }
    function box(w,h,d,m,x,y,z){
      const p=piece(cube,m,x,y,z);p.scale.set(w,h,d);return p;
    }
    function cyl(r,h,m,x,y,z){
      const p=piece(drum,m,x,y,z);p.scale.set(r,h,r);return p;
    }
    function sphere(r,m,x,y,z){
      return piece(geom('unit-sphere:'+r,()=>new THREE.SphereGeometry(r,12,8)),m,x,y,z);
    }
    function ring(r,t,m,x,y,z){
      return piece(geom('unit-ring:'+r+':'+t,()=>new THREE.TorusGeometry(r,t,6,28)),m,x,y,z);
    }
    function tube(points,r,m){
      const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
      return piece(new THREE.TubeGeometry(curve,points.length*3,r,6),m,0,0,0);
    }
    function screen(w,h,x,y,z,draw,width=512){
      const map=texture(draw,width,Math.round(width*h/w));
      const p=piece(plane,new THREE.MeshBasicMaterial({map,toneMapped:false}),x,y,z);
      p.scale.set(w,h,1);return p;
    }
    function rounded(w,h,d,m,x,y,z,r=.04){
      return kit.rounded(m.isMeshBasicMaterial?signals:paint,w,h,d,m,x,y,z,r);
    }
    // Lift moving parts out of the static batches in bench-local space.
    // A slide with many solid parts still travels in a single draw call.
    function moving(name,...parts){
      const g=new THREE.Group();
      g.name=name;
      bench.add(g);
      if(parts.length)g.add(...parts);
      // The hall caches its directional shadows for a whole station.
      // Let the depth pass handle contact shadows for the moving parts.
      g.traverse(o=>{o.castShadow=false;});
      return g;
    }
    function rigid(name,...parts){
      const g=moving(name,...parts);
      kit.batchEnamel(g);
      return g;
    }
    function glow(x,y,z,size,color){
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
        map:bloom,color,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false
      }));
      sprite.position.set(x,y,z);
      sprite.scale.set(size,size,1);
      bench.add(sprite);
      return sprite;
    }
    const motions=[];
    const animate=fn=>motions.push(fn);
    function liveScreen(w,h,x,y,z,draw){
      const p=screen(w,h,x,y,z,(c,w,h)=>draw(c,w,h,0),320);
      const map=p.material.map,{width,height}=map.image;
      const c=map.image.getContext('2d');
      let sample=0;
      animate(time=>{
        const frame=Math.floor(time*12);
        if(sample===frame)return;
        sample=frame;
        c.save();
        draw(c,width,height,frame/12);
        c.restore();
        map.needsUpdate=true;
      });
      return p;
    }
    const b={...palette,box,rounded,cyl,sphere,ring,tube,screen,liveScreen,moving,rigid,glow,animate};
    // Plinth, toe kick, access hatches and levelling pads.
    rounded(4.8,.13,2.12,b.steel,0,-.065,0);
    box(4.76,.08,2.09,b.cobalt,0,-.17,0);
    box(4.74,.02,.036,b.black,0,-.132,1.035);
    box(4.59,.416,1.98,b.trim,0,-.42,0);
    for(const x of [-1.5,0,1.5]){
      rounded(1.46,.342,.055,b.white,x,-.42,1);
      box(.31,.044,.06,b.black,x,-.329,1.04);
      for(const dx of [-.635,.635])for(const y of [-.328,-.51])
        cyl(.023,.032,b.trim,x+dx,y,1.034).rotation.x=Math.PI/2;
      for(let i=0;i<9;i++)box(.033,.112,.014,b.trim,x+.057*(i-4),-.471,1.029);
    }
    for(const x of [-2.01,2.01])for(const z of [-.84,.84])cyl(.144,.13,b.black,x,-.695,z);
    if(end)b.plant=planting(signals,kit);
    if(['battery','journey','smartfarm'].includes(stop.id))buildStudyUnit(stop.id,b);
    else if(['g90','vision','process','water'].includes(stop.id))buildProcessUnit(stop.id,b);
    else buildControls(stop.id,b);
    kit.batchEnamel(paint,true);
    signals.traverse(o=>{o.castShadow=false;});
    kit.batchStatic(signals);
    let lastTime;
    function operate(time){
      if(lastTime===time)return;
      lastTime=time;
      for(const move of motions)move(time);
    }
    operate(0);
    return {bench,operate};
  };
}
