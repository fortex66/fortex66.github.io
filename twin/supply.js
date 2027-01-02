import * as THREE from '../vendor/three.module.min.js';

// A narrow rolled edge for the larger panels. Positions stay in the unit
// cube so the original dimensions and origins also work for servo slides.
function casing(w,h,d){
  const g=new THREE.BoxGeometry(w,h,d,3,3,3);
  const {position,normal}=g.attributes;
  const r=Math.min(.026,Math.min(w,h,d)*.16);
  const p=new THREE.Vector3(),n=new THREE.Vector3();
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i);
    n.fromBufferAttribute(normal,i);
    for(const [axis,length] of [['x',w],['y',h],['z',d]]){
      const side=Math.sign(p[axis]);
      const outer=Math.abs(p[axis])>length*.4;
      if(outer)n[axis]=side;
      p[axis]=side*(length/2-r);
    }
    n.normalize();
    p.addScaledVector(n,r);
    position.setXYZ(i,p.x/w,p.y/h,p.z/d);
    // The model's normal matrix will undo the non-uniform scale.
    normal.setXYZ(i,n.x*w,n.y*h,n.z*d);
  }
  return g;
}

// The left bench shows the hardware behind the project across the aisle.
// Each unit is built with its opposite bay and can be culled independently.
export function buildSupply(parent,kit,{planting,buildControls,buildProcessUnit,buildStudyUnit,buildChassis,buildCountryman}){
  const {standard,mesh,geom,texture}=kit;
  const lit=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const palette={
    ...Object.fromEntries(['black','trim','steel','white','cobalt','orange','rubber','light','graphite','aluminum'].map(k=>[k,kit[k]])),
    stainless:standard(0xd5dce1,.91,.21),satin:standard(0x8394a4,.67,.41),
    loom:standard(0x101821,.03,.73),enamel:standard(0xcdd9e3,.16,.34),
    blue:standard(0x0088df),yellow:standard(0xffb819),
    leaf:standard(0x259357,.16,.7),
    green:lit(0x52ffae),cyan:lit(0x6fe9ff),red:lit(0xff3a36),amber:lit(0xffb232)
  };
  const cube=geom('unit-cube',()=>new THREE.BoxGeometry());
  const drum=n=>geom('unit-cylinder-'+n,()=>new THREE.CylinderGeometry(1,1,1,n));
  const plane=geom('unit-screen',()=>new THREE.PlaneGeometry());
  // A tiled wire guard can share one material across moving-tool stations.
  const grid=texture((ctx,w,h)=>{
    ctx.fillStyle='#0c1c2c';
    ctx.fillRect(0,0,5,h);ctx.fillRect(0,0,w,5);
    ctx.fillStyle='#516578';
    ctx.fillRect(4,0,1,h);ctx.fillRect(0,4,w,1);
  },32,32);
  grid.wrapS=grid.wrapT=THREE.RepeatWrapping;
  const wire=new THREE.MeshBasicMaterial({map:grid,side:THREE.DoubleSide,
    transparent:true,depthWrite:false,toneMapped:false});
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
    const end=stop.isExit;
    bench.position.set(end?-5.58:-7.16,.76,z+(end?-2.92:1.12));
    bench.rotation.y=end?0:.63;
    bench.add(paint,signals);
    parent.add(bench);
    function piece(shape,material,x,y,z){
      return mesh(material.isMeshBasicMaterial||material===b.vesselSteel?signals:paint,shape,material,x,y,z);
    }
    function box(w,h,d,m,x,y,z){
      const shape=!m.isMeshBasicMaterial&&Math.min(w,h,d)>.085&&Math.max(w,h,d)>.56?
        geom('casing:'+w+':'+h+':'+d,()=>casing(w,h,d)):cube;
      const p=piece(shape,m,x,y,z);p.scale.set(w,h,d);return p;
    }
    function cyl(r,h,m,x,y,z){
      const p=piece(drum(r<.045?10:r<.125?16:28),m,x,y,z);p.scale.set(r,h,r);return p;
    }
    function bolt(x,y,z,r=.023,axis='z'){
      const p=piece(drum(6),palette.stainless,x,y,z);
      p.scale.set(r,.65*r,r);
      if(axis==='z')p.rotation.x=Math.PI/2;
      if(axis==='x')p.rotation.z=Math.PI/2;
      return p;
    }
    function strut(points,r,m){
      const up=new THREE.Vector3(0,1,0);
      return points.slice(1).map((end,i)=>{
        const a=new THREE.Vector3(...points[i]),v=new THREE.Vector3(...end).sub(a);
        const p=cyl(r,v.length(),m,...a.addScaledVector(v,.5).toArray());
        p.quaternion.setFromUnitVectors(up,v.normalize());
        return p;
      });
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
    function guard(w,h,x,y,z){
      const panel=geom('wire-guard:'+w+':'+h,()=>{
        const g=new THREE.PlaneGeometry(w,h),uv=g.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*8,uv.getY(i)*h*8);
        return g;
      });
      return piece(panel,wire,x,y,z);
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
      // Resolve ladder contacts and labels at the inspection distance.
      const width=320,height=Math.round(width*h/w);
      const scale=w>1.58?2:1;
      const p=screen(w,h,x,y,z,c=>{
        c.scale(scale,scale);
        draw(c,width,height,0);
      },width*scale);
      const map=p.material.map;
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
    const b={...palette,waterCycle:kit.waterCycle,piece,box,rounded,cyl,bolt,strut,sphere,ring,tube,guard,screen,liveScreen,moving,rigid,glow,animate};
    paint.name=buildChassis(stop.id,b);
    if(stop.id==='water')Object.assign(b,{vesselSteel:kit.vesselFinish(),waterDiagram:kit.waterDiagram,waterRemote:kit.waterRemote});
    if(stop.id==='smartfarm')b.plant=planting(signals,kit);
    if(stop.id==='countryman')animate(buildCountryman(bench,kit));
    else if(['battery','journey','smartfarm'].includes(stop.id))buildStudyUnit(stop.id,b);
    else if(['g90','vision','process','water'].includes(stop.id))buildProcessUnit(stop.id,b);
    else buildControls(stop.id,b);
    kit.batchEnamel(paint,true);
    signals.traverse(o=>{o.castShadow=false;});
    kit.batchStatic(signals);
    let lastTime,lastLanguage;
    function operate(time){
      const lang=window.factoryState?.lang;
      if(lastTime===time&&lastLanguage===lang)return;
      lastTime=time;
      lastLanguage=lang;
      for(const move of motions)move(time);
    }
    operate(0);
    return {bench,operate};
  };
}
