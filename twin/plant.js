import * as THREE from '../vendor/three.module.min.js';

const colors=[0x67eaff,0xffbe56,0xceb1ff];

// The hall repeats the same stamped panels and actuator castings across
// production cells. Keep each joint live, but submit matching geometry once.
function instanceRepeats(parent){
  const batches=new Map();
  parent.traverse(node=>{
    if(!node.isMesh||node.isInstancedMesh||node.material.transparent||node.children.length)return;
    const key=node.geometry.id+':'+node.material.id+':'+Number(node.castShadow);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(node);
  });
  const instances=[];
  for(const parts of batches.values()){
    if(parts.length<2)continue;
    const first=parts[0];
    const mesh=new THREE.InstancedMesh(first.geometry,first.material,parts.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow=first.castShadow;
    mesh.frustumCulled=false;
    parent.add(mesh);
    parts.forEach(p=>p.visible=false);
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
    instances.push({mesh,parts});
  }
  const clip=new THREE.Matrix4(),frustum=new THREE.Frustum(),sphere=new THREE.Sphere();
  return camera=>{
    parent.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const {mesh,parts} of instances){
      mesh.count=0;
      for(const node of parts){
        sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(node.matrixWorld);
        if(frustum.intersectsSphere(sphere))mesh.setMatrixAt(mesh.count++,node.matrixWorld);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
  };
}

export function buildPlant(renderer,kit,{buildAisle,buildWorks,buildBody,buildAssembly,buildTraffic}){
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x384963);
  scene.fog=new THREE.FogExp2(0x7a8898,.012);
  const factory=new THREE.Group(),vehicles=new THREE.Group();
  scene.add(factory,vehicles);
  buildWorks(factory,kit);
  const body=buildBody(kit),finished=buildBody(kit,true);
  const traffic=buildTraffic(vehicles,kit,body);
  const {reflect}=buildAisle(renderer,scene,kit,vehicles);
  const cells=[],targets=[];
  const addTarget=(node,zone,w,h,d)=>{
    const bounds=new THREE.Box3(),size=new THREE.Vector3(w,h,d);
    targets.push({node,zone,bounds,size});
  };
  const contactMap=kit.texture((ctx,w,h)=>{
    for(let i=0;i<21;i++){
      const d=i*1.75;
      ctx.fillStyle='#00061118';
      ctx.beginPath();ctx.roundRect(d,d,w-2*d,h-2*d,16);ctx.fill();
    }
  },256,256);
  const shadow=new THREE.MeshBasicMaterial({map:contactMap,transparent:true,depthWrite:false});
  const tile=kit.geom('floor-tile',()=>new THREE.PlaneGeometry());
  for(const side of [1,-1]){
    for(let i=0;i<6;i++){
      const tunnel=i===(side>0?2:3);
      const g=new THREE.Group();
      g.position.set(10*side,0,5-i*11);
      if(side<0)g.rotation.y=Math.PI;
      g.name=tunnel?'Optical inspection':'Body assembly';
      factory.add(g);
      const car=(tunnel?finished:body).clone();
      car.rotation.y=-Math.PI/2;
      const tick=buildAssembly(g,kit,car,Number(tunnel));
      const shade=kit.mesh(g,tile,shadow,0,.022,0);
      shade.scale.set(8.73,9.76,1);shade.rotation.x=-Math.PI/2;
      cells.push({g,car,tunnel,tick});
      addTarget(g,tunnel?2:0,7.8,3.5,9.3);
    }
  }
  for(const carrier of traffic.carriers)addTarget(carrier,0,2.42,2.23,4.97);
  for(const cart of traffic.carts)addTarget(cart,1,1.32,1.25,1.67);
  // A tool-space XYZ triad travels with the near robot's wrist.
  const axes=new THREE.AxesHelper(.64);
  axes.setColors(0xff5754,0x80ed54,0x4dbbff);
  axes.material.depthTest=false;axes.material.transparent=true;
  axes.material.toneMapped=false;axes.renderOrder=20;
  const tool=cells[1].g.children.find(n=>n.isGroup&&n.position.y>1&&n.children.length===3);
  if(tool)tool.children[2].add(axes);

  const updateCells=instanceRepeats(factory),updateTraffic=instanceRepeats(vehicles);
  const marker=kit.mesh(scene,tile,new THREE.MeshBasicMaterial({
    map:kit.texture((c,w,h)=>{
      c.fillStyle='#ffffff26';c.fillRect(0,0,w,h);
      c.fillStyle='white';
      for(const x of [0,w])for(const y of [0,h]){
        c.fillRect(x,y,x?-60:60,y?-5:5);
        c.fillRect(x,y,x?-5:5,y?-60:60);
      }
    },256,256),transparent:true,toneMapped:false,depthWrite:false,blending:THREE.AdditiveBlending
  }));
  marker.rotation.x=-Math.PI/2;marker.visible=false;
  const center=new THREE.Vector3(),hit=new THREE.Vector3();
  const ray=new THREE.Raycaster();
  function pick(point,camera){
    ray.setFromCamera(point,camera);
    let distance=Infinity,best=null;
    for(const target of targets){
      const {node,bounds,size}=target;
      center.copy(node.position);center.y=size.y*.5;
      bounds.setFromCenterAndSize(center,size);
      if(!ray.ray.intersectBox(bounds,hit))continue;
      const d=hit.distanceToSquared(camera.position);
      if(d<distance){distance=d;best=target;}
    }
    return best;
  }
  function tick(t){
    traffic.tick(t);
    let nearest=Infinity;
    for(const cart of traffic.carts){
      const distance=Math.abs(cart.position.z-1);
      if(cart.position.z<6&&distance<nearest){presets[1]=cart;nearest=distance;}
    }
    for(const [i,cell] of cells.entries())cell.tick(t+i*1.37);
  }
  // Use the closest inbound AMR so a date selection never turns the
  // camera towards a vehicle that has already driven past the viewpoint.
  const presets=[cells[1].g,traffic.carts[0],cells[2].g];
  function highlight(zone,chosen){
    const node=chosen?.node||presets[zone];
    const target=targets.find(t=>t.node===node);
    marker.visible=!!target;
    if(!target)return;
    const {size}=target;
    marker.material.color.setHex(colors[zone]);
    marker.scale.set(size.x+.45,size.z+.45,1);
    marker.position.set(node.position.x,.043,node.position.z);
  }
  let mirrorView=false;
  function draw(camera,time,zone,chosen,steady,optics,quality){
    tick(time);
    updateCells(camera);updateTraffic(camera);
    highlight(zone,chosen);
    if(steady||!mirrorView){
      marker.visible=false;
      reflect(camera);
      highlight(zone,chosen);
      mirrorView=true;
    }
    optics(scene,-1,20,.82,quality);
  }
  return {draw,pick,traffic,cells,presets,targets,tick};
}
