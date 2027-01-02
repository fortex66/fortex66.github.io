import * as THREE from '../vendor/three.module.min.js';

// The dispatch elevation faces -Z. Everything outside the shutter belongs
// to one group so the same roof can lift away for the line's cutaway view.
export function buildExterior(parent,kit,shutterZ){
  const {mesh,geom,texture,standard,trim,steel,black}=kit;
  const fixed=new THREE.Group(),decals=new THREE.Group();
  fixed.name='Final assembly exterior';parent.add(fixed,decals);
  // Keep the dispatch apron, sill, parked cars and yard together in the
  // facade's local coordinates. The opposite wall stays at world Z = 16.
  const facade=-111;
  fixed.position.z=decals.position.z=shutterZ-.25-facade;
  const length=16-fixed.position.z-facade,mid=facade+length/2;
  const panels=Math.round(length/10.6),span=length/panels;
  const cube=geom('yard-block',()=>new THREE.BoxGeometry());
  const panel=geom('yard-face',()=>new THREE.PlaneGeometry());
  const drum=geom('yard-post',()=>new THREE.CylinderGeometry(1,1,1,12));
  const flat=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  const blue=standard(0x20476b,.53,.44),zinc=standard(0x8fa7ba,.35,.46);
  const yellow=standard(0xffb020,.22,.45),slate=standard(0x48596d,.32,.54);
  const ice=flat(0xc6edff),lamp=flat(0xf5faff),amber=flat(0xffbc53),green=flat(0x75ffbd);
  const ivory=flat(0xb5c1c8),gold=flat(0xeab653);
  // Road markings and module tops share long sight lines in the flyover.
  for(const m of [ivory,gold]){
    m.polygonOffset=true;
    m.polygonOffsetFactor=-1;
    m.polygonOffsetUnits=-1;
  }
  let seed=2157;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const sides=[-1,1];
  function bar(w,h,d,m,x,y,z){
    const p=mesh(fixed,cube,m,x,y,z);p.scale.set(w,h,d);
    return p;
  }
  function post(r,h,m,x,y,z){
    const p=mesh(fixed,drum,m,x,y,z);p.scale.set(r,h,r);
    return p;
  }
  function map(draw,width,height,u=1,v=1){
    const t=texture(draw,width,height);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.repeat.set(u,v);
    return new THREE.MeshBasicMaterial({map:t,toneMapped:false});
  }
  function face(w,h,m,x,y,z,yaw=Math.PI){
    const p=mesh(fixed,panel,m,x,y,z);p.scale.set(w,h,1);p.rotation.y=yaw;return p;
  }
  function top(w,d,m,x,y,z){
    const p=mesh(m.transparent?decals:fixed,panel,m,x,y,z);p.scale.set(w,d,1);
    p.rotation.x=-Math.PI/2;return p;
  }
  function pool(color){
    const m=map((c,w,h)=>{
      const fill=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
      fill.addColorStop(0,color);fill.addColorStop(1,'transparent');
      c.fillStyle=fill;c.fillRect(0,0,w,h);
    },64,64);
    m.transparent=true;m.depthWrite=false;
    return m;
  }
  const shade=pool('#000614ef'),light=pool('#b3e5ff52');
  const siding=map((c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#657e98');g.addColorStop(.67,'#455d78');g.addColorStop(1,'#1d3048');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=12){
      c.fillStyle='#0d1e3588';c.fillRect(x,0,3,h);
      c.fillStyle='#dcedff3f';c.fillRect(x+3,0,2,h);
    }
    c.fillStyle='#182a38';c.fillRect(0,0,3,h);
    for(let y=0;y<h;y+=h/4)c.fillRect(0,y,w,2);
  },384,384);
  const glass=map((c,w,h)=>{
    c.fillStyle='#102632';c.fillRect(0,0,w,h);
    for(let j=0;j<8;j++){
      const x=j*64;
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#16324a');g.addColorStop(.45,j%3?'#6797bf':'#517391');
      g.addColorStop(.8,j===5?'#ffd891':'#b0e0ff');g.addColorStop(1,'#446785');
      c.fillStyle=g;c.fillRect(x+2,3,60,h-5);
      c.fillStyle='#dcf6ff';c.fillRect(x+4,25,56,3);
      c.fillStyle='#101e35a8';c.fillRect(x+48,20,6,h);
    }
    c.fillStyle='#152b40';c.fillRect(0,47,w,4);
  },512,96);
  // The wall is split in three around the 7.4 m clear exit. The fixed
  // lintel supports the illuminated canopy and the station nameplate.
  for(const s of sides){
    for(const x of [8.525,18.175])face(9.65,10,siding,s*x,5,-111.155);
    bar(19.3,.84,.34,slate,s*13.35,.42,-111.135);
    bar(.32,5.72,.52,trim,s*3.807,2.86,-111.086);
    bar(.089,5.48,.084,ice,s*3.71,2.744,-111.361);
    for(const x of [10.1,17.61]){
      bar(5.06,4.502,.216,trim,x*s,2.252,-111.244);
      bar(4.72,4.29,.214,slate,x*s,2.15,-111.329);
      for(let i=1;i<=8;i++)bar(4.71,.031,.05,trim,x*s,i*.477,-111.443);
      for(const dx of [-1.52,0,1.52])bar(1.184,.416,.059,black,x*s+dx,2.603,-111.46);
      bar(5.48,.211,1.15,blue,x*s,4.619,-111.797);
      bar(3.79,.049,.067,ice,x*s,4.488,-112.289);
      top(8.74,7.5,light,x*s,-.004,-112.55);
      for(const d of sides){
        bar(.08,.26,.061,amber,x*s+2.44*d,3.89,-111.395);
        for(const y of [.56,.99])bar(.172,.17,.302,trim,x*s+2.54*d,y,-111.436);
      }
      for(const d of [-2.54,2.54])bar(.162,1.26,.294,yellow,x*s+d,.635,-111.436);
    }
    for(const x of [7.13,19.41]){
      bar(7.02,1.973,.121,trim,x*s,7.513,-111.167);
      face(6.88,1.77,glass,x*s,7.55,-111.24);
    }
    bar(1.938,8.634,.39,blue,s*5.44,4.322,-111.468);
    for(const x of [2.85,5.32]){
      post(.163,.108,black,x*s,.064,-113.238);
      post(.097,1.117,yellow,x*s,.593,-113.238);
      for(const y of [.316,.741])post(.099,.156,trim,x*s,y,-113.238);
      post(.102,.062,amber,x*s,1.128,-113.238);
      top(1.25,1.72,shade,x*s,-.008,-113.28);
    }
    bar(.158,.47,.258,black,s*4.064,3.237,-111.455);
    bar(.093,.285,.044,green,s*4.064,3.237,-111.598);
  }
  bar(7.4,4.53,.18,trim,0,7.767,-111.073);
  bar(11.1,.878,.31,blue,0,6.515,-111.378);
  bar(10.994,1.793,.389,blue,0,7.76,-111.442);
  bar(13,.335,2.06,trim,0,5.922,-112.02);
  bar(12.88,.084,.171,ice,0,5.766,-113.031);
  bar(46.7,.247,.232,steel,0,9.806,-111.448);
  bar(46.5,.078,.122,ice,0,9.605,-111.44);
  function sign(str,size,w,h,x,y,z){
    const m=map((c,tw,th)=>{
      c.fillStyle='#173a5c';c.fillRect(0,0,tw,th);
      c.fillStyle='#f2fbff';c.textAlign='center';c.textBaseline='middle';
      c.font='bold '+size+'px Arial';c.fillText(str,tw/2,th*.542,.956*tw);
    },str.length>2?1024:192,160);
    face(w,h,m,x,y,z);
  }
  sign('FINAL ASSEMBLY',108,10.718,1.621,0,7.74,-111.724);
  sign('01',144,1.816,1.577,5.44,4.353,-111.69);
  // Ribbed side elevations, upper gallery and dark service plinth.
  face(46,10,siding,0,5,facade+length+.167,0);
  for(const s of sides){
    for(let i=0;i<panels;i++){
      const z=facade+span*(i+.5);
      face(span+.02,10,siding,s*23.094,5,z,s*Math.PI/2);
      face(span-.4,1.915,glass,s*23.184,7.368,z,s*Math.PI/2);
      bar(.316,9.8,.238,zinc,s*23.166,4.91,z+span/2);
      bar(.566,.152,4.31,trim,s*23.352,4.41,z);
      bar(.115,.099,3.65,ice,s*23.602,4.312,z);
      top(6.6,6.6,light,s*25.1,-.01,z);
    }
    for(const y of [6.32,8.398,9.943])bar(.46,.174,length+.632,trim,s*23.126,y,mid);
    bar(.367,.857,length+.235,slate,s*23.08,.433,mid);
    bar(.14,.08,length+.27,ice,s*23.278,9.663,mid);
  }
  const roofing=map((c,w,h)=>{
    c.fillStyle='#65788a';c.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=8){
      c.fillStyle='#31475a';c.fillRect(i,0,2,h);
      c.fillStyle='#96aaba';c.fillRect(i+2,0,1,h);
    }
    c.fillStyle='#112b43';c.fillRect(0,0,w,3);
  },256,256,4,panels);
  const solar=map((c,w,h)=>{
    c.fillStyle='#162f47';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=32)for(let y=0;y<h;y+=64){
      c.fillStyle='#6593ab';c.fillRect(x,y,31,63);
      c.fillStyle=random()>.44?'#234569':'#193c5f';c.fillRect(x+1,y+1,29,61);
      c.fillStyle='#416486';for(let j=0;j<6;j++)c.fillRect(x+2,y+6+j*10,28,1);
    }
  },128,512);
  solar.polygonOffset=true;
  solar.polygonOffsetFactor=-1;
  solar.polygonOffsetUnits=-1;
  top(46.54,length+.41,roofing,0,10.022,mid).name='Assembly hall roof';
  const arrays=Math.floor(length/20);
  for(const s of sides){
    bar(.269,.57,length+.66,slate,s*23.21,10.235,mid);
    bar(46.64,.57,.30,slate,0,10.235,mid+s*(length/2+.156));
    for(const x of [4.29,19.85]){
      bar(.163,.29,length-6,trim,s*x,10.214,mid);
      bar(.132,.12,length-6,zinc,s*x,10.4,mid);
    }
    for(let i=0;i<arrays;i++){
      const z=facade+(i+.5)*length/arrays;
      for(let j=0;j<3;j++){
        const x=s*(7.158+j*4.42);
        bar(4.15,.116,18.31,trim,x,10.107,z);
        top(3.986,18.14,solar,x,10.232,z);
      }
      bar(1.577,.318,15.284,trim,s*18.672,10.211,z);
      bar(1.366,.186,15.074,glass,s*18.672,10.457,z);
      for(let j=-3;j<=3;j++)bar(1.536,.236,.098,zinc,s*18.672,10.472,z+j*2.18);
      // Pairs of axial fans and removable end covers on each air handler.
      const x=2.1*s;
      bar(3.08,.27,7.49,trim,x,10.167,z);
      bar(2.84,1.246,7.21,zinc,x,10.903,z);
      for(const dz of [-1.67,1.67]){
        post(1.156,.12,trim,x,11.574,z+dz);
        post(1.031,.104,black,x,11.686,z+dz);
        for(let k=0;k<4;k++)bar(1.92,.12,.102,slate,x,11.752,z+dz).rotation.y=k*Math.PI/4;
        post(.254,.13,steel,x,11.816,z+dz);
      }
      top(7.9,14.87,shade,x,10.042,z);
    }
  }

  // Exterior apron, access road and pedestrian crossings. The tarmac sits
  // just below the indoor floor to preserve contact shadows at the sill.
  const asphalt=map((c,w,h)=>{
    const data=c.createImageData(w,h);
    for(let p=0;p<data.data.length;p+=4){
      const grain=46+random()*24;
      data.data.set([grain,grain+10,grain+22,255],p);
    }
    c.putImageData(data,0,0);
    c.fillStyle='#17253759';c.fillRect(0,0,2,h);c.fillRect(0,0,w,2);
    c.fillStyle='#141f3124';
    for(let i=0;i<58;i++)c.fillRect(random()*w-45,random()*h,random()*92,random()*4);
  },256,256,74,74);
  top(910,910,asphalt,0,-.018,-46);
  bar(6.3,.062,.365,steel,0,.001,-111.125);
  top(78,21,shade,0,-.009,-107);
  top(16.4,15,light,0,-.005,-112);
  for(const s of sides){
    bar(.142,.009,74,gold,s*2.351,-.003,-148);
    bar(.085,.009,74,ivory,s*2.564,-.007,-148);
    for(const z of [-117,-137,-156]){
      for(let i=0;i<9;i++)bar(.237,.008,1.652,ivory,s*(3.068+i*.59),0,z);
    }
    for(const z of [-118.54,-140,-160]){
      bar(.192,.019,1.51,ivory,s*.471,.005,z).rotation.y=s*.656;
    }
    for(let j=0;j<9;j++){
      const x=s*(9.5+j*2.8);
      for(const z of [-128,-144])bar(.126,.01,6,ivory,x,-.006,z);
    }
    for(const z of [-123.53,-148.47]){
      bar(22.71,.02,.142,gold,s*20.63,-.005,z);
      for(let k=0;k<8;k++)bar(1.107,.107,.183,slate,s*(10.9+k*2.8),.047,z+(z<-140?1.693:-1.693));
    }
    for(const x of [26.61,32.72])bar(.143,.015,length,ivory,s*x,-.004,mid);
    for(let j=4;j<length;j+=6)bar(.127,.01,3,gold,29.664*s,-.005,facade+j);
    top(24,242,shade,s*20,-.012,mid);
    for(const z of [-67,-103,-133,-164]){
      const x=s*(z<-111?19.48:34.184);
      post(.252,1.1,trim,x,.542,z);
      post(.082,6.32,steel,x,3.15,z);
      bar(.095,.082,1.64,zinc,x,6.264,z+.692);
      bar(.366,.112,1.27,trim,x,6.215,z+1.1);
      bar(.312,.08,1.19,lamp,x,6.142,z+1.1);
      top(14,15,light,x,-.003,z+2.56);
    }
  }
  // Completed cars wait under photovoltaic shelters on either side of
  // the test lane. The shells share two small lofts, including the windows.
  function shell(name,sections){
    return geom('yard-'+name,()=>{
      const vertices=[],indices=[];
      for(const [z,y,w,topY,topW] of sections){
        const n=vertices.length/3;
        vertices.push(-w,y,z,w,y,z,topW,topY,z,-topW,topY,z);
        if(n)for(let i=0;i<4;i++){
          const a=n+i,b=n+(i+1)%4;
          indices.push(a-4,b-4,b,b,a,a-4);
        }
      }
      const end=vertices.length/3-4;
      indices.push(0,2,1,0,3,2,end,end+1,end+2,end,end+2,end+3);
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(vertices.length/3*2),2));
      g.setIndex(indices);
      const skin=g.toNonIndexed();
      skin.computeVertexNormals();
      return skin;
    });
  }
  const body=shell('body',[[-2.23,.28,.82,.83,.87],[-1.67,.22,.96,.95,.95],
    [-.98,.22,.96,1.02,.95],[1.84,.22,.96,1.02,.95],[2.21,.34,.87,.98,.88]]);
  const cabin=shell('cabin',[[-1.24,.97,.91,1.01,.89],[-.47,.96,.91,1.55,.76],
    [1.49,.96,.91,1.55,.76],[1.99,.96,.91,1.02,.89]]);
  const red=flat(0xd43a34);
  const rims=map((c,w,h)=>{
    c.fillStyle='#111825';c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);
    c.strokeStyle='#9aa8b4';c.lineWidth=6;
    c.beginPath();c.arc(0,0,w*.319,0,2*Math.PI);c.stroke();
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*.4);
      c.fillStyle='#8b9ba7';c.fillRect(-5,0,10,h*.317);
    }
    c.fillStyle='#ced4d9';c.beginPath();c.arc(0,0,11,0,2*Math.PI);c.fill();
  },128,128);
  const wheel=geom('yard-wheel',()=>new THREE.CircleGeometry(.354,16));
  const paints=[kit.white,blue,zinc,slate];
  function parked(x,z,paint){
    mesh(fixed,body,paint,x,0,z);
    mesh(fixed,cabin,trim,x,0,z);
    bar(1.55,.078,2.07,paint,x,1.56,z+.5);
    bar(1.76,.167,4.43,black,x,.278,z);
    bar(1.79,.075,.212,steel,x,.388,z-2.141);
    bar(1.48,.164,.084,trim,x,.532,z+2.194);
    bar(.469,.123,.054,ivory,x,.532,z+2.245);
    bar(1.52,.078,.285,paint,x,1.57,z+1.562);
    bar(1.72,.184,.064,trim,x,.678,z-2.243);
    bar(1.71,.084,.063,red,x,.85,z+2.223);
    for(const s of sides){
      bar(.099,.091,2.197,trim,x+s*.934,.31,z);
      bar(.113,.043,3.56,steel,x+s*.907,1.01,z+.322);
      bar(.068,.089,.53,red,x+s*.894,.863,z+1.947);
      bar(.245,.112,.187,paint,x+s*.946,1.125,z-.822);
      bar(.436,.064,.07,ice,x+s*.624,.734,z-2.251);
      bar(.111,.6,.13,paint,x+s*.844,1.25,z+.475).rotation.z=s*.26;
      for(const d of sides){
        const wz=z+1.415*d;
        post(.35,.223,black,x+s*.896,.343,wz).rotation.z=Math.PI/2;
        mesh(fixed,wheel,rims,x+s*1.011,.343,wz).rotation.y=s*Math.PI/2;
        bar(.052,.043,.204,trim,x+s*.946,.875,z+.181+d*.51);
      }
    }
    top(5.34,9.1,shade,x,.012,z);
    top(4.72,8.2,shade,x,.014,z);
  }
  for(const s of sides){
    for(const z of [-128,-144]){
      const cx=20.7*s;
      top(34,12,shade,cx,-.002,z);
      bar(22.7,.177,5.94,trim,cx,3.37,z);
      for(const d of sides){
        bar(22.8,.241,.119,steel,cx,3.39,z+d*2.99);
        bar(22.44,.049,.051,ice,cx,3.246,z+d*2.92);
      }
      for(let i=0;i<5;i++){
        const x=s*(9.5+5.6*i);
        bar(.36,.514,.482,slate,x,.257,z);
        bar(.158,3.22,.259,zinc,x,1.61,z);
        bar(.18,.17,5.81,zinc,x,3.21,z);
        for(const d of sides)bar(.107,.116,2.35,zinc,x,2.811,z+d*1.092).rotation.x=-d*.32;
        if(i<4)top(5.49,5.74,solar,x+s*2.8,3.478,z);
      }
      for(let i=0;i<8;i++){
        const x=s*(10.9+i*2.8);
        const slot=i+(s<0?1:0)+(z<-140?2:0);
        if(slot%3!==1)parked(x,z,paints[slot%paints.length]);
      }
    }
  }

  // High-level glazed passage links the service halls. Keep a clear line
  // of sight through the exit to the ridgeline beyond the campus.
  bar(18.32,3.1,4.25,blue,0,7.34,-198);
  face(18.1,2.52,glass,0,7.37,-195.86,0);
  for(const y of [5.91,8.83])bar(18.48,.253,4.95,zinc,0,y,-198);
  bar(18.13,.073,.086,ice,0,5.77,-195.59);
  for(const s of sides){
    for(const x of [4.25,7.64]){
      bar(.684,5.96,.892,slate,x*s,2.98,-198);
      bar(.09,4.23,.089,ice,x*s,3.6,-197.532);
    }
    for(let i=0;i<4;i++)bar(.174,3,.181,trim,s*(.18+i*2.24),7.37,-195.75);
  }

  // Staggered office wings behind the shelters give the orbit depth.
  // Slab edges, lit glass and a recessed lobby read at both camera scales.
  for(const s of sides){
    const x=s*54,z=s<0?-133:-151;
    const floors=s<0?5:3;
    bar(23.9,4,29,trim,x,2,z);
    top(44,58,shade,x,-.004,z);
    for(let i=0;i<floors;i++){
      const y=4+i*3.44;
      bar(25,3.44,30,blue,x,y+1.72,z);
      bar(25.7,.38,30.7,zinc,x,y,z);
      for(let j=-1;j<2;j++){
        face(9.83,2.72,glass,x-s*12.526,y+1.72,z+10*j,-s*Math.PI/2);
        for(const d of sides)face(8.18,2.72,glass,x+8.3*j,y+1.72,z+d*15.03,d===1?0:Math.PI);
      }
      if(i===0||i===floors-1)bar(.082,.093,30.47,ice,x-s*12.861,y-.21,z);
    }
    const roof=4+floors*3.44;
    bar(25.84,.67,30.84,slate,x,roof,z);
    bar(12,2.14,21,zinc,x+s*3,roof+1,z);
    for(let j=-5;j<=5;j++)bar(.39,roof-4,.202,trim,x-s*12.704,roof/2+2,z+j*3);
    for(let j=-2;j<=2;j++){
      bar(1.1,4.02,1,zinc,x-s*12,2,z+j*6);
      if(j<2)face(5.52,3.1,glass,x-s*11.99,1.63,z+j*6+3,-s*Math.PI/2);
    }
  }
  // Crossed leaf sprays follow the branch tips. A single cutout texture
  // gives a broken silhouette even in the close shot past the office.
  const grass=flat(0x283f40);
  const leaves=map((c,w,h)=>{
    c.translate(w/2,h/2);
    for(let i=0;i<64;i++){
      const angle=i*2.4,r=64*Math.sqrt(random());
      const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
      for(let j=0;j<32;j++){
        const a=random()*Math.PI*2,d=random()*22;
        const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;
        const l=Math.round(26-v*.12+random()*13-d*.35);
        c.fillStyle='hsl('+(154+random()*12)+', 25%, '+l+'%)';
        c.beginPath();c.ellipse(u,v,3+random()*4,2+random()*2,a,0,Math.PI*2);c.fill();
      }
    }
  },192,192);
  leaves.alphaTest=.45;
  leaves.side=THREE.DoubleSide;
  const lowerLeaves=leaves.clone();
  lowerLeaves.color.set(0x9aaba8);
  const wood=standard(0x463e39,.03,.91);
  const limb=geom('yard-limb',()=>new THREE.CylinderGeometry(.38,1,1,6,1,true));
  const up=new THREE.Vector3(0,1,0);
  function tree(x,z,planted=true){
    const h=4.56+random()*2.12,spread=h*(.24+random()*.13),phase=random()*6.28;
    const trunk=mesh(fixed,limb,wood,x,h*.38,z);
    trunk.scale.set(.152,h*.76,.152);
    for(let i=0;i<8;i++){
      const angle=phase+i*2.4;
      const reach=spread*(.45+random()*.28)*(1-i*.082);
      const dx=Math.cos(angle)*reach,dz=Math.sin(angle)*reach;
      const root=h*(.25+.047*i),dy=h*(.22+random()*.08);
      const branch=mesh(fixed,limb,wood,x+dx*.5,root+dy*.5,z+dz*.5);
      const axis=new THREE.Vector3(dx,dy,dz);
      branch.scale.set(.067,axis.length(),.067);
      branch.quaternion.setFromUnitVectors(up,axis.normalize());
      const width=spread*(1.23+random()*.5);
      for(let j=0;j<3;j++){
        const spray=mesh(fixed,panel,i<4?lowerLeaves:leaves,x+dx,root+dy,z+dz);
        spray.rotation.set(j===2?1.24:.43-random()*.86,angle+j*1.57,random()-.5,'YXZ');
        spray.scale.set(width,width*(.85+random()*.4),1);
      }
    }
    top(9,7,shade,x,planted ? .178 : -.002,z);
  }
  for(const s of sides){
    for(const z of [-114,-152]){
      const short=z===-152||s<0;
      const width=short?17.56:43.146,x=s*(22.177+width/2);
      bar(width,.161,4.6,slate,x,.051,z);
      bar(width-.24,.096,4.38,grass,x,.12,z);
      for(let i=0;i<(short?3:6);i++)tree(s*(24.26+i*(short?6.34:7.46)),z);
    }
    bar(7.412,.135,length-4.65,slate,s*39.74,.052,mid);
    bar(7.12,.092,length-4.93,grass,s*39.74,.118,mid);
    for(let i=0;i<16;i++)tree(s*(38+random()*3.417),10-i*7.48);
    for(let i=0;i<8;i++)tree(s*(6.65+random()*1.42),-157.3-i*7.4,false);
  }
  // Far service halls and a two-layer mountain silhouette frame the drive
  // out. Fog is left to the main camera so it follows the crane movement.
  for(const s of sides)for(const [a,z,w,d,h] of [
    [87,-45,42,112,7.64],[28,-203,38,21,9],[106,-183,58,36,12],[67,84,72,31,11]
  ]){
    const x=a*s;
    bar(w,h,d,slate,x,h/2,z);
    bar(w+.458,.413,d+.56,slate,x,h,z);
    for(let k=-1;k<=1;k++){
      bar(w*.88,.175,d*.146,trim,x,h+.32,z+k*d*.302);
      for(let n=0;n<5;n++)bar(w*.141,.21,d*.113,blue,x+(n-2)*w*.169,h+.414,z+k*d*.302);
    }
    // Loading bays, soffit downlights and dock bumpers give the distant
    // buildings a human scale as the gate opens.
    for(let k=0;k<5;k++){
      const dx=x-w*.4+k*w*.2,front=z+d/2;
      bar(4.44,4.73,.217,trim,dx,2.379,front+.06);
      bar(4.14,4.392,.33,blue,dx,2.202,front+.054);
      bar(4.58,.32,1.54,trim,dx,4.719,front+.753);
      bar(3.288,.177,.156,ice,dx,4.555,front+1.537);
      for(const side of sides)bar(.206,1.66,.213,yellow,dx+side*2.18,.832,front+.193);
    }
    for(let i=0;i<4;i++){
      const length=w/4;
      face(length-1.36,h*.26,glass,x-w/2+length*(i+.5),h*.73,z+d/2+.06,0);
    }
    for(let i=0;i<6;i++)face(d/6-1.05,h*.23,glass,x-s*(w/2+.05),h*.71,z-d/2+d*(i+.5)/6,-s*Math.PI/2);
    top(w*2,d*1.81,shade,x,-.013,z);
  }
  // A separate utilities yard, set outside the vehicle's dispatch apron.
  for(const s of sides){
    for(let n=0;n<5;n++){
      const z=-91+n*19.5;
      const x=s*55.5;
      bar(12,.234,15,trim,x,.103,z);
      bar(11.32,.177,14.16,slate,x,.303,z);
      for(const side of sides){
        post(3.04,6.41,zinc,x,3.591,z+side*3.58);
        for(const h of [.717,5.703,6.823])post(3.117,.24,blue,x,h,z+side*3.58);
        post(.853,.49,steel,x,7.052,z+side*3.58);
      }
    }
    for(const z of [-186.13,-180.65]){
      const x=50.87*s;
      for(let k=0;k<4;k++){
        const dx=x+s*6.47*k;
        bar(4.52,3.15,4.68,slate,dx,1.581,z);
        post(.42,12.71,steel,dx,6.37,z);
        post(.424,1.095,trim,dx,12.385,z);
        post(.221,.263,amber,dx,13.037,z);
      }
    }
  }
  for(const [r,h,color] of [[220,38,0x385875],[276,59,0x54728b]]){
    const positions=[];
    let prev;
    // Continuous rolling ridges with different profiles at each depth.
    // Reduce the amplitude at each frequency to avoid sharp sawtooth peaks.
    for(let i=0;i<=640;i++){
      const a=Math.PI*2*i/640;
      const ridge=.59+.132*Math.cos(a*9+r)+.084*Math.sin(a*13+h)
        +.029*Math.sin(a*28+r)+.014*Math.cos(a*57+h)+.006*Math.sin(a*103+r);
      const v=[Math.cos(a)*r,h*ridge,-48+Math.sin(a)*r];
      if(prev){
        const p=[prev[0],-.2,prev[2]],q=[v[0],-.2,v[2]];
        positions.push(...p,...v,...prev,...p,...q,...v);
      }
      prev=v;
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    // Cool valleys and lighter upper slopes keep separate ridges readable
    // through the distance fog. Vary the colours per vertex, not per face.
    const colors=[],base=new THREE.Color(color),haze=new THREE.Color(0xbed3e2);
    const tint=new THREE.Color();
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i],y=positions[i+1],z=positions[i+2];
      const height=Math.max(0,y/h);
      const slope=Math.sin(x*.146+z*.073)*.035+Math.cos(x*.112-z*.09)*.049;
      tint.copy(base).lerp(haze,.31*(1-height)+slope).toArray(colors,i);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    const m=flat(0xffffff);m.vertexColors=true;m.side=THREE.DoubleSide;
    mesh(parent,geo,m).castShadow=false;
  }
  fixed.traverse(o=>{o.castShadow=false;});
  decals.traverse(o=>{o.castShadow=false;});
  kit.batchStatic(fixed);
  // These ground-aligned decals have deterministic order. Combine their
  // quads per texture instead of issuing a draw for every tree shadow.
  shade.transparent=light.transparent=false;
  kit.batchStatic(decals);
  shade.transparent=light.transparent=true;
}
