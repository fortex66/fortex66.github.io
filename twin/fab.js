import * as THREE from '../vendor/three.module.min.js';

const lit=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
const colors=['#51e6ff','#ffb15e','#b69bff'];

// Lithography masks catch several bands of light in the polished silicon.
// A tiny procedural texture is shared by all the discs, including the carriers.
function silicon(ctx,w,h){
  const gradient=ctx.createLinearGradient(0,h*.14,w,h*.85);
  ['#101938','#345f99','#82d8eb','#499dbe','#25478e','#744ca7','#d88696','#ffd3a2','#58a3b2','#23447a','#10183a']
    .forEach((c,i)=>gradient.addColorStop(i/10,c));
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#020a3ca6';ctx.lineWidth=1.5;
  for(let x=0;x<w;x+=16)for(let y=0;y<h;y+=16){
    ctx.strokeRect(x,y,16,16);
    ctx.fillStyle=(x+y)%48?'#fff2':'#0002';
    ctx.fillRect(x+3,y+3,10,6);
  }
}

export function buildFab(scene,kit,plan,builders){
  const {box,mesh,geom,texture,steel,black,graphite,standard,batchStatic}=kit;
  const shell=standard(0xd1ddea,.31,.35),trim=standard(0x152942,.42,.32);
  const wafer=new THREE.MeshBasicMaterial({map:texture(silicon,256,256),toneMapped:false});
  const frost=standard(0x96abc4,.48,.42);
  const deck=standard(0x3b516e,.34,.44);
  const white=lit(0xc7eeff);
  const plane=geom('fab-plane',()=>new THREE.PlaneGeometry());
  const backdrop=texture((c,w,h)=>{
    const sky=c.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,w*.4);
    sky.addColorStop(0,'#2f4e73');sky.addColorStop(.23,'#142439');sky.addColorStop(.54,'#08111d');sky.addColorStop(1,'#040811');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.strokeStyle='#7098cf16';c.lineWidth=.55;
    for(let i=0;i<w;i+=24){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.moveTo(0,i);c.lineTo(w,i);c.stroke();}
  },1024,1024);
  const ground=mesh(scene,plane,new THREE.MeshBasicMaterial({map:backdrop,toneMapped:false}),0,-1.34,0);
  ground.rotation.x=-Math.PI/2;ground.scale.set(105,105,1);ground.castShadow=false;
  const tile=texture((c,w,h)=>{
    c.fillStyle='#53677e';c.fillRect(0,0,w,h);
    c.lineWidth=3;c.strokeStyle='#142031aa';c.strokeRect(0,0,w,h);
    c.strokeStyle='#d4f2fe88';c.lineWidth=1;c.strokeRect(3,3,w-5,h-5);
    c.fillStyle='#0a163678';
    for(let x=0;x<12;x++)for(let y=0;y<12;y++)c.fillRect(13+x*20,13+y*20,7,7);
  },256,256);
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;tile.repeat.set(23,5);
  const surface=new THREE.MeshBasicMaterial({map:tile,toneMapped:false});
  const track=texture((c,w,h)=>{
    c.fillStyle='#102037';c.fillRect(0,0,w,h);
    c.fillStyle='#192d44'; c.fillRect(0,0,w,h*.42);
    for(let x=0;x<w;x+=12){
      c.fillStyle='#020c1599';c.fillRect(x,0,2,h);
      c.fillStyle='#314563';c.fillRect(x+2,0,1,h);
    }
    c.strokeStyle='#8fb0c7'; c.lineWidth=4;
    for(const x of [63,83]){
      c.beginPath();c.moveTo(x,15);c.lineTo(x+16,32);c.lineTo(x,49);c.stroke();
    }
  },192,64);
  track.wrapS=THREE.RepeatWrapping;track.repeat.x=10;
  const belt=new THREE.MeshBasicMaterial({map:track,toneMapped:false});
  const shadowMap=texture((c,w,h)=>{
    const r=c.createRadialGradient(w/2,h/2,12,w/2,h/2,w/2);
    r.addColorStop(0,'#000817d9');r.addColorStop(.54,'#010714a0');r.addColorStop(1,'#00091800');
    c.fillStyle=r;c.fillRect(0,0,w,h);
  },128,128);
  const shadow=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
  const place=(g,w,d,m,x,y,z)=>{
    const panel=mesh(g,plane,m,x,y,z);panel.scale.set(w,d,1);panel.rotation.x=-Math.PI/2;
    panel.castShadow=false;
    return panel;
  };
  function line(z,i){
    const root=new THREE.Group();root.name='Line '+(i+1);root.position.z=z;scene.add(root);
    const hardware=new THREE.Group();root.add(hardware);
    const light=lit(colors[i]), railKit={...kit,shell,trim,light,wafer};
    const beam=(...args)=>box(hardware,...args);
    // Suspended cleanroom access floor with cable and air returns below it.
    beam(30.9,.58,6.35,black,0,-.77,.69);
    beam(31.1,.12,6.6,frost,0,-.44,.69);
    beam(31.16,.34,6.67,trim,0,-.23,.69);
    beam(31.18,.065,6.7,steel,0,-.032,.69);
    place(hardware,31.04,6.53,surface,0,.008,.69);
    for(const side of [-1,1]){
      beam(.093,.051,6.6,light,side*15.49,.032,.69);
      beam(.055,.066,6.13,light,side*15.56,-.24,.69);
      beam(30.84,.046,.055,light,0,.028,.69+side*3.19);
      beam(29.99,.046,.055,light,0,-.233,.69+side*3.342);
    }
    for(let x=-14;x<=14;x+=2){
      beam(1.89,.22,.115,graphite,x,-.74,3.84);
      beam(1.51,.026,.023,frost,x,-.735,3.905);
    }
    // Utilities behind the process tools. Cross-feed pipes stop at each bay.
    for(const dz of [-2.35,-2.05]){
      beam(29.88,.19,.19,steel,0,.34,dz);
      for(let x=-14;x<=14;x+=2)beam(.18,.46,.29,trim,x,.231,dz);
    }
    // A straight, independent linear motor track on the operator side.
    const path=2.43;
    beam(30.4,.41,1.52,graphite,0,.574,path);
    beam(30.36,.073,1.58,trim,0,.815,path);
    place(hardware,30.34,1.32,belt,0,.856,path);
    for(const side of [-1,1]){
      const offset=path+side*.769;
      beam(30.43,.134,.118,steel,0,.846,offset);
      beam(30.28,.221,.061,shell,0,.626,offset);
      beam(30.36,.056,.062,light,0,.445,offset);
      for(let x=-14;x<=14;x+=2){
        beam(.124,.44,.136,trim,x,.224,offset);
        beam(.24,.061,.275,steel,x,.049,offset);
        beam(.035,.24,.064,deck,x,.614,offset);
      }
    }
    for(const side of [-1,1]){
      const x=side*14.36;
      for(const d of [-1,1]){
        beam(1.666,1.13,.143,trim,x,.692,path+d*.853);
        beam(1.716,.192,.192,shell,x,1.317,path+d*.853);
        beam(.091,.623,.177,light,x-.761*side,.998,path+d*.853);
      }
      beam(1.761,.147,1.91,steel,x,1.442,path);
      beam(1.606,.087,1.811,shell,x,1.549,path);
      beam(.086,.037,1.378,light,x-.816*side,1.546,path);
      beam(.694,.037,.866,trim,x,1.604,path);
      for(let j=-2;j<=2;j++)beam(.466,.012,.063,frost,x,1.635,path+j*.138);
    }
    // Static duplicate meshes are batched per line, including the side cabinets.
    const machines=new THREE.Group();root.add(machines);
    const ticks=[];
    const cell=(x,type,variant)=>{
      const g=new THREE.Group();g.position.x=x;machines.add(g);
      g.name=type+' '+x;
      place(g,6.6,4.55,shadow,0,.028,0);
      const tick=builders[type](g,railKit,variant);
      if(tick)ticks.push(tick);
      if(type==='tool')batchStatic(g);
    };
    if(i===0){
      cell(-11.5,'arm',0);cell(-5.75,'tool',0);cell(0,'arm',1);
      cell(5.75,'tool',0);cell(11.5,'arm',2);
    }else{
      cell(-11.5,'tool',i-1);cell(0,'cluster',i-1);cell(11.5,'tool',i-1);
      for(const side of [-1,1]){
        const x=5.75*side;
        if(i===1){
          cell(x,'cluster',0);
        }else{
          cell(x,'arm',side<0?2:1);
        }
      }
    }
    batchStatic(hardware);
    const carrier=new THREE.Group();
    box(carrier,1.31,.08,1.20,trim,0,.046,0);
    box(carrier,1.21,.046,1.15,steel,0,.106,0);
    box(carrier,.95,.028,.058,light,0,.082,.588);
    const seat=geom('wafer-tray',()=>new THREE.CylinderGeometry(.564,.586,.06,40));
    mesh(carrier,seat,trim,0,.158,0);
    const disc=geom('wafer-disc',()=>new THREE.CircleGeometry(.518,48));
    mesh(carrier,disc,wafer,0,.191,0).rotation.x=-Math.PI/2;
    batchStatic(carrier);
    carrier.traverse(o=>{o.castShadow=false;});
    const shuttles=Array.from({length:6},(_,n)=>{
      const shuttle=carrier.clone();shuttle.name='Wafer shuttle '+n;
      root.add(shuttle);return shuttle;
    });
    const paint=new THREE.MeshBasicMaterial({color:colors[i],transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
    place(root,31,6.55,paint,0,.051,.69);
    function update(t){
      if(!root.visible)return;
      if(machines.visible)for(const tick of ticks)tick(t);
      shuttles.forEach((shuttle,n)=>{
        const u=(n/6+i*.05+(t*(.035+i*.004)))%1;
        shuttle.position.set((u-.5)*28.76,.864,path);
      });
    }
    update(0);
    return {root,paint,machines,shuttles,update};
  }
  return plan.lines.map(line);
}
