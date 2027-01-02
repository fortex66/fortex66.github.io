import * as THREE from '../vendor/three.module.min.js';

const tau=2*Math.PI, halfPi=Math.PI/2;
const mix=(a,b,t)=>a+(b-a)*t;
const samples=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
const sides=[-1,1];

// A studio reflection atlas for bare pressed metal. White roof lights and
// darker bands at the horizon pick out even the shallowest stamped ribs.
let reflections;
function metal(color) {
  if(!reflections) {
    const n=192, pixels=new Uint8ClampedArray(n*n*4);
    const band=(x,w)=>Math.exp(-x*x/(w*w));
    for(let i=0;i<n*n;i++) {
      const x=(i%n+.5)*2/n-1, y=(Math.floor(i/n)+.5)*2/n-1;
      const z=Math.sqrt(Math.max(0,1-x*x-y*y)), rx=2*x*z, ry=2*y*z;
      const sky=137+45*y+17*z+31*Math.cos(ry*7-1.6);
      const light=sky+95*band(ry-.65-.15*rx,.085)+59*band(ry-.89-.17*rx,.031)
        +32*band(ry+.49-.23*rx,.044)+66*band(rx+.72,.045)+58*band(rx-.82,.093)
        -41*band(ry+.18+rx*.22,.16)+72*(1-z)**3;
      pixels.set([light*.938,light*.982,light*1.055,255],i*4);
    }
    reflections=new THREE.DataTexture(new Uint8Array(pixels.buffer),n,n);
    reflections.colorSpace=THREE.SRGBColorSpace;
    reflections.magFilter=reflections.minFilter=THREE.LinearFilter;
    reflections.needsUpdate=true;
  }
  return new THREE.MeshMatcapMaterial({
    color,matcap:reflections,side:THREE.DoubleSide,toneMapped:false
  });
}

export function buildVehicle(kit) {
  const {geom,mesh,box,batchStatic}=kit;
  const car=new THREE.Group();
  car.name='Assembly vehicle';
  // Both optical stations measure in the vehicle frame (metres). Each
  // section joins opposing edges of a feature, in order along the part.
  const datum=-.052;
  const gauges={shell:[],finished:[]};
  function gauge(sections,ends){
    const point=([x,y,z])=>new THREE.Vector3(x,y+datum,z);
    const outline=sections.map(p=>point(p[0])).concat(sections.map(p=>point(p[1])).reverse());
    const [a,b]=ends.map(point);
    return {outline,a,b,mm:a.distanceTo(b)*1000};
  }
  let g=new THREE.Group();
  g.name='Body in white';
  car.add(g);
  const paint=metal(0xdbe3ec), flange=metal(0x929daa), inside=metal(0x53606d), recess=metal(0x303944);
  const bright=metal(0xffffff), black=metal(0x19232c), glass=metal(0x304c64);
  kit.hallFinish(paint,.69,.23);
  kit.hallFinish(glass,.37,.14);
  kit.hallFinish(bright,.69,.23);
  const headlamp=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false});
  const tail=headlamp.clone();

  // Loft surfaces with shared normals within a pressing. The longitudinal
  // stations are nonuniform so panel seams and hems keep a crisp highlight.
  function surface(mat,rows,cols,at) {
    const coords=[],faces=[],w=cols.length;
    for(let j=0;j<rows.length;j++){
      for(let i=0;i<w;i++){
        coords.push(...at(rows[j],cols[i]));
        const k=i+j*w;
        if(i&&j)faces.push(k-w-1,k-1,k,k-w-1,k,k-w);
      }
    }
    const skin=new THREE.BufferGeometry();
    skin.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    skin.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(coords.length/3*2),2));
    skin.setIndex(faces);
    skin.computeVertexNormals();
    return mesh(g,skin,mat);
  }
  function seam(mat,points,r=.008) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    mesh(g,new THREE.TubeGeometry(curve,Math.max(4,points.length+2),r,5,false),mat);
  }
  function pad(mat,x,y,z,r,d,axis='z',segments=10) {
    const disk=mesh(g,geom('body-pad-'+segments,()=>new THREE.CylinderGeometry(1,1,1,segments)),mat,x,y,z);
    disk.scale.set(r,d,r);
    if(axis==='z')disk.rotation.x=Math.PI/2;
    if(axis==='x')disk.rotation.z=Math.PI/2;
    return disk;
  }
  function plate(mat,x,y,z,w,h,d) {return box(g,w,h,d,mat,x,y,z);}
  const cross=samples(24,-1,1);
  const top=z=>1.54-.052*(z+.506)**2;
  const roofWidth=z=>.761-.038*(z+.515)**2;
  const roof=(z,u)=>[u*roofWidth(z),top(z)-.066*u**4,z];
  const belt=z=>.9-.027*z;
  const sideX=(y,z)=>.933+.035*Math.sin((y-.11)*Math.PI/.76)
    +.019*Math.exp(-((y-.764)**2)/.004)+.012*z*z/4;
  const edge=(y,z)=>mix(sideX(Math.min(y,belt(z)),z),roofWidth(z),
    THREE.MathUtils.clamp((y-belt(z))/(top(z)-.066-belt(z)),0,1));
  const rearPillar=[[-2.153,-1.893,.93],[-2.103,-1.888,1.027],[-1.829,-1.649,1.248],[-1.599,-1.407,1.427]];
  const nose=(u)=>2.322-.195*u**4;
  const hood=(t,u,skin=false)=>{
    const z=mix(1.004+.107*(1-u*u),nose(u),t);
    const rib=Math.exp(-(((Math.abs(u)-.588)/.053)**2));
    const stamp=skin?0:.032*Math.sin(Math.PI*THREE.MathUtils.smoothstep(Math.abs(u),.284,.557))*
      Math.sin(Math.PI*THREE.MathUtils.smoothstep(t,.136,.821));
    const y=.946-.025*t-.131*t*t-.073*u**4+.026*rib*Math.sin(t*Math.PI)-stamp;
    return [.938*u,y,z];
  };

  // Roof aperture, headers and stamped bows over the passenger compartment.
  for(const [a,b] of [[-1.62,-1.401],[.115,.391]])surface(paint,samples(4,a,b),cross,roof);
  for(const z of [-1.102,-.486]){
    surface(flange,[[-.038,-.048],[-.038,-.021],[-.029,-.011],[.037,-.011]],samples(14,-.928,.928),([dz,dy],u)=>{
      const p=roof(z+dz,u);p[1]+=dy;return p;
    });
  }
  for(const s of sides){
    surface(paint,samples(15,-1.401,.115),samples(5,.8,1),(z,u)=>roof(z,s*u));
    seam(bright,samples(14,-1.557,.322).map(z=>roof(z,s*.928)),.013);
    seam(flange,samples(12,-1.396,.113).map(z=>roof(z,s*.801)),.012);
  }
  surface(paint,samples(11),cross,hood);
  for(const t of [.119,.336,.554,.731]) {
    surface(flange,[0,.25,.75,1],samples(14,-.347,.347),(a,u)=>{
      const p=hood(t+a*.064,u);
      p[1]+=.004+.018*Math.sin(Math.PI*a)*Math.min(1,(.35-Math.abs(u))*20);
      return p;
    });
  }
  for(const u of [-.713,-.478,.478,.713]){
    const [x,y,z]=hood(.061,u);
    pad(inside,x,y+.003,z,.024,.008,'y');
  }
  for(const s of sides){
    seam(inside,samples(11).map(t=>hood(t,s*.787)),.005);
    seam(bright,samples(8,.096,.899).map(t=>hood(t,s*.588)),.009);
  }

  const windshield=(t,u)=>{
    const p=roof(.391,u);
    const y=mix(.873+.073*(1-u**4),p[1],t);
    const z=mix(1.004+.107*(1-u*u),.391,t)+.025*Math.sin(Math.PI*t);
    return [mix(.938*u,p[0],t),y,z];
  };
  for(const s of sides) {
    surface(paint,samples(10),samples(4,.91,1),(t,u)=>windshield(t,s*u));
    seam(flange,samples(8).map(t=>windshield(t,s*.913)),.014);
  }
  seam(flange,cross.map(u=>windshield(0,u)),.014);
  seam(bright,cross.map(u=>windshield(1,u)),.016);

  // A continuous stamped floor runs from the cargo tub through the seat
  // riser and footwells up to the cowl. Narrow it only between wheel wells.
  plate(recess,0,.105,0,1.395,.098,4.166);
  plate(inside,0,.127,.015,1.78,.117,2.073);
  const tub=[[-2.281,.31,.781],[-1.292,.307,.709],[-1.037,.306,.826],
    [-.936,.328,.871],[-.804,.215,.871],[-.71,.189,.871],
    [.649,.189,.871],[.756,.201,.895],[.938,.378,.889],[.949,.784,.911],
    [1.008,.855,.91],[1.116,.903,.876]];
  surface(inside,tub,[-1,-.85,0,.85,1],([z,y,w],u)=>[w*u,y,z]);
  for(const x of [-.484,-.28,.28,.484]){
    plate(flange,x,.545,.902,.067,.334,.045);
    pad(recess,x,.617,.877,.027,.014,'z',8);
  }
  // Pressings and raised channels sit on the floor, with a dark return
  // down both sides of each channel to hold the occlusion at a distance.
  for(const z of [-.53,-.181,.199,.552]){
    plate(recess,0,.204,z,1.693,.039,.143);
    plate(flange,0,.23,z,1.661,.043,.099);
  }
  plate(inside,0,.235,-.011,.332,.101,1.681);
  plate(flange,0,.288,-.007,.243,.037,1.678);
  for(const x of [-.634,-.347,.347,.634]){
    plate(recess,x,.203,-.029,.124,.034,1.439);
    plate(flange,x,.228,-.032,.066,.025,1.42);
    for(const z of [-.53,.199,.552])pad(black,x,.257,z,.022,.013,'y',8);
  }
  for(const x of [-.498,.498])plate(inside,x,.19,.003,.209,.126,4.207);
  const seatback=[[.308,-.961],[.356,-.961],[.378,-.925],[.49,-.93],[.512,-.944],
    [.539,-.944],[.559,-.931],[.738,-.945],[.776,-.984],[.801,-.984],[.826,-.929]];
  surface(inside,seatback,[-.816,.816],([y,z],x)=>[x,y,z]);
  plate(flange,0,.809,-.938,1.643,.037,.129);
  plate(recess,0,.363,-.967,1.476,.042,.03);
  for(const x of [-.576,0,.576]){
    plate(recess,x,.588,-.961,.063,.326,.024);
    plate(flange,x+.013,.594,-.977,.013,.262,.01);
    for(const y of [.451,.661])pad(black,x-.082,y,-.951,.028,.026);
  }
  // Swaged ribs and pockets pressed into the load floor. Bevels reflect
  // overhead light from both sides rather than depending on a screen map.
  for(const x of [-.536,-.339,-.124,.124,.339,.536]){
    const runs=Math.abs(x)===.339 ? [[-2.164,-1.962],[-1.498,-1.06]] : [[-2.164,-1.06]];
    for(const [a,b] of runs){
      surface(flange,[a,a+.041,b-.05,b],[-.037,-.02,.02,.037],(z,dx)=>{
        const raised=Math.abs(dx)<.03&&z>a&&z<b;
        return [x+dx,raised?.326:.311,z];
      });
    }
  }
  for(const x of [-.331,.331]){
    const rectangle=[[-1,-.86],[-.86,-1],[.86,-1],[1,-.86],[1,.86],[.86,1],[-.86,1],[-1,.86],[-1,-.86]];
    surface(flange,rectangle,[[1,.31],[.933,.329],[.818,.329],[.762,.31]],
      ([u,v],[r,y])=>[x+u*r*.142,y,-1.736+v*r*.185]);
    // Drain plugs sit in the recesses of the two stamped access panels.
    pad(recess,x,.315,-1.736,.078,.009,'y',16);
    pad(flange,x,.321,-1.736,.058,.008,'y',16);
  }
  for(const z of [-2.127,-1.141]){
    plate(inside,0,.332,z,1.17,.021,.074);
    plate(flange,0,.345,z,1.17,.012,.041);
    for(const x of [-.441,-.233,0,.233,.441])pad(recess,x,.352,z,.015,.005,'y');
  }
  for(const s of sides) {
    // The returns inside the sills close the floor edges. The external
    // rocker shadow continues back to the two suspension towers.
    const rocker=[[.744,.067],[.744,.216],[.79,.246],[.835,.25],[.858,.213],
      [.921,.214],[.951,.194],[.963,.125],[.961,.091],[.93,.052],[.744,.052]];
    surface(paint,[-1.137,1.151],rocker,(z,[x,y])=>[x*s,y,z]);
    plate(recess,s*.728,.228,0,.051,.083,2.091);
    plate(inside,s*.956,.087,0,.022,.058,2.153);
    plate(bright,s*.928,.212,.014,.025,.019,1.981);
    for(const z of [-.787,-.519,-.252,.096,.403,.716]){
      pad(inside,s*.89,.214,z,.018,.009,'y',8);
    }
    const pillar=(points,mat=paint)=>{
      surface(mat,points,[[0,-.047],[0,0],[.13,.007],[.83,.007],[1,0],[1,-.047]],([z0,z1,y],[a,offset])=>{
        const z=mix(z0,z1,a);
        return [s*(edge(y,z)+offset),y,z];
      });
      surface(inside,points,[[0,-.043],[.039,-.09],[.137,-.098],[.799,-.098],[.962,-.089],[1,-.043]],([z0,z1,y],[a,offset])=>{
        const z=mix(z0,z1,a);
        return [s*(edge(y,z)+offset),y,z];
      });
      // Recessed reinforcement channel visible from the opposite door.
      surface(recess,points,[.29,.646],([z0,z1,y],a)=>{
        const z=mix(z0,z1,a);
        return [s*(edge(y,z)-.102),y,z];
      });
    };
    const a=[[.902,1.039,.176],[.943,1.044,.262],[.964,1.051,.612],[.921,1.034,.852],
      [.876,.99,.918],[.731,.843,1.067],[.464,.555,1.31],[.355,.464,1.403],[.241,.394,1.445]];
    const b=[[-.212,.018,.154],[-.166,-.011,.233],[-.147,-.037,.356],[-.137,-.034,.888],
      [-.149,-.045,1.287],[-.159,-.044,1.407],[-.207,.003,1.481]];
    const c=[[-1.022,-.863,.161],[-1.024,-.908,.268],[-1.091,-.955,.539],[-1.168,-1.034,.698],
      [-1.294,-1.131,.843],[-1.35,-1.206,.935],[-1.33,-1.208,1.152],[-1.316,-1.194,1.354],[-1.342,-1.162,1.459]];
    pillar(a);pillar(b,paint);pillar(c);
    pillar(rearPillar);
    if(s===1){
      const post=a.slice(5,8).map(([lo,hi,y])=>[lo,hi].map(z=>[edge(y,z),y,z]));
      gauges.finished[2]=gauge(post,post[1]);
      const lip=samples(8,-.22,.36).map(z=>[
        [roofWidth(z),top(z)-.063,z],[roofWidth(z)-.009,top(z)-.122,z]
      ]);
      gauges.finished[3]=gauge(lip,lip[4]);
    }
    surface(paint,samples(16,-1.659,.396),[[0,0],[.011,.011],[.046,.008],[.059,-.009],[.059,-.042]],(z,[drop,dx])=>
      [s*(roofWidth(z)+dx),top(z)-.063-drop,z]);
    for(const [points,which] of [[a,0],[b,0],[b,1],[c,1]]){
      seam(flange,points.map(p=>[s*edge(p[2],p[which]),p[2],p[which]]),.013);
    }
    // Inner panels are folded forward around the front and rear towers.
    // Keep the glass and door openings clear down to the rocker flanges.
    for(const [wall,anchor] of [[a,1.175],[c,-1.927]]) {
      surface(inside,wall.slice(0,5),[0,.119,1],([lo,hi,y],u)=>{
        const z=anchor>0 ? hi : lo;
        return [s*mix(edge(y,z)-.034,.68,u),y,mix(z,anchor,u)];
      });
    }
    for(const z of [-.086,.977]){
      for(const y of [.408,.771]){
        plate(flange,s*(edge(y,z)-.032),y,z,.104,.085,.093);
        plate(inside,s*(edge(y,z)+.024),y,z,.014,.049,.068);
      }
    }
    for(const z of [-.907,-.103,.929]) {
      plate(inside,s*.824,.273,z,.113,.149,.127);
      plate(flange,s*.846,.281,z,.103,.052,.15);
    }
    for(const z of [-.105,.991])for(const y of [.322,.424,.723,.813]){
      pad(inside,s*(edge(y,z)+.009),y,z,.018,.012,'x');
    }
    // Rear quarter glass is open on the stamped shell.
    surface(paint,[-2.135,-1.879,-1.272],[[.895,.944],[.949,.94],[.971,.917]],(z,[y,x])=>[s*x,y,z]);
    seam(flange,[...c.slice(5).map(([z,,y])=>[s*edge(y,z),y,z]),
      ...rearPillar.slice().reverse().map(([,z,y])=>[s*edge(y,z),y,z])],.01);
    seam(bright,[-1.87,-1.637,-1.361].map(z=>[s*.929,.958,z]),.01);

    for(const end of sides) {
      const front=end===1, axle=front?1.506:-1.487;
      const centerY=.258, r=.438;
      const around=(angle,radius,x)=>[s*x,centerY+Math.sin(angle)*radius,axle+Math.cos(angle)*radius];
      // Continuous fender lip, flared at the crown and returned into a
      // dark stamped wheel well. The arch is a real opening.
      const angles=samples(32,0,Math.PI);
      const bevel=paint;
      surface(bevel,angles,[[r,.785],[r,.986],[r+.013,1.014],[r+.038,1.018],[r+.071,.996]],
        (angle,[radius,x])=>around(angle,radius,x));
      surface(black,angles,[[.431,.977],[.445,1.024],[.481,1.026],[.508,1.008]],
        (angle,[radius,x])=>around(angle,radius,x));
      surface(recess,angles,[.685,.81],(angle,x)=>around(angle,r+.004,x));
      surface(recess,angles,[0,r+.011],(angle,radius)=>around(angle,radius,.703));
      plate(recess,s*.704,.159,axle,.033,.202,.887);
      surface(inside,angles,[[r-.052,.705],[r-.045,.733],[r-.013,.741],[r,.708]],
        (angle,[radius,x])=>around(angle,radius,x));
      plate(inside,s*.742,.33,axle,.113,.493,.129);
      plate(black,s*.798,.303,axle,.021,.441,.064);
      for(const sign of sides) {
        const z=axle+sign*(r-.008);
        plate(recess,s*.82,.166,z,.25,.213,.048);
        plate(inside,s*.806,.16,z,.067,.127,.057);
      }
      plate(inside,s*.806,.116,axle-.506,.273,.119,.153);
      plate(inside,s*.806,.116,axle+.506,.273,.119,.153);
      const edgeZ=front?2.127:-2.135;
      const base=angles.map(t=>around(t,r+.071,.996));
      const lo=front?1.001:edgeZ,hi=front?edgeZ:-.993;
      if(hi>base[0][2])base.unshift([s*.94,.258,hi]);
      if(lo<base.at(-1)[2])base.push([s*.94,.258,lo]);
      surface(paint,base,[0,.277,.56,.758,.876,.946,1],([x,y,z],t)=>{
        const a=front?(z-1.004)/1.123:0;
        const h=front ? .873-.025*a-.131*a*a : belt(z);
        const dz=!front ? -.302*t*t*Math.max(0,(z-axle)/.509) : 0;
        return [mix(x,s*.938,t)+s*.021*Math.sin(t*Math.PI),mix(y,h,t),z+dz];
      });
      for(const sign of sides){
        const z0=axle+sign*r,z1=sign===1?hi:lo;
        surface(bevel,[.058,.143,.258],[0,.273,1],(y,u)=>[s*mix(1.001,.943,u),y,mix(z0,z1,u)]);
        // Close the vertical edge of the wheel opening with a return, not
        // a flat outline floating in front of the pressed arch.
        surface(inside,[.056,.168,.258],[.707,.916,.992],(y,x)=>[s*x,y,z0-sign*.004]);
        surface(flange,[z0,z1],[.706,.944],(z,x)=>[s*x,.064,z]);
      }
      if(!front){
        seam(inside,[[.934,.928,-2.123],[.966,.857,-1.98],[.99,.783,-1.876],[1,.691,-1.781]],.005);
        surface(paint,[[.058,1],[.276,.995],[.47,.989],[.674,.968],[.724,.966]],
          [[-1.94,0],[-1.976,-.008],[-2.125,-.014],[-2.156,-.042]],([y,x],[z,dx])=>[s*(x+dx),y,z]);
        for(const y of [.164,.417]){
          const x=.995-.029*(y-.164);
          plate(inside,s*x,y,-2.048,.016,.158,.106);
          plate(recess,s*(x+.009),y,-2.044,.012,.124,.083);
        }
        for(const y of [.104,.277,.56])pad(inside,s*.999,y,-1.955,.012,.015,'x',8);
      }
      for(let i=1;i<=9;i++){
        const [x,y,z]=around(i*Math.PI/10,r+.042,1.017);
        pad(inside,x,y,z,.014,.01,'x',8);
      }
    }
  }

  // Open radiator support, missing lamp housings and perforated crash beam.
  const face=(mat,us,ys,dz=0)=>{
    surface(mat,us,ys,(u,y)=>[u*.938,y,nose(u)+dz]);
  };
  const lip=(u)=>.79-.073*u**4;
  surface(paint,cross,[0,1],(u,t)=>[.938*u,lip(u)-.04*t,nose(u)]);
  face(inside,cross,[.098,.716],-.168);
  face(flange,cross,[.084,.192],-.042);
  face(paint,cross,[.071,.09,.119],.002);
  face(paint,cross,[.141,.264],.001);
  face(bright,cross,[.124,.144]);
  face(paint,cross,[.262,.277]);
  for(let i=-3;i<=3;i++)pad(black,i*.124,.205,nose(i*.124/.938)+.001,.031,.009,'z',12);
  plate(black,0,.508,2.1,.897,.441,.126);
  for(const x of [-.388,-.201,.201,.388])plate(inside,x,.491,2.193,.043,.414,.054);
  plate(recess,0,.453,2.213,.861,.064,.053);
  plate(inside,0,.651,2.243,.889,.087,.074);
  plate(flange,0,.665,2.241,.883,.054,.088);
  plate(bright,0,.699,2.263,.886,.017,.062);
  plate(flange,0,.28,2.266,.927,.032,.112);
  for(const x of [-.407,.407]){
    plate(inside,x,.438,2.242,.058,.315,.057);
    plate(flange,x,.368,2.264,.069,.094,.037);
    pad(recess,x,.374,2.289,.016,.017);
  }
  for(let i=-3;i<=3;i++)pad(black,i*.114,.669,2.288,.014,.011);
  for(const s of sides){
    const corners=samples(9,.489,1).map(x=>x*s);
    // Empty lamp pockets, turned-over flanges and a swept bumper pressing.
    const lower=u=>.469+.147*((Math.abs(u)-.49)/.51)**2;
    const pocket=(u,t)=>mix(lower(u),lip(u)-.033,t);
    surface(paint,corners,[0,.19,.88,1],(u,t)=>
      [u*.938,mix(.272,lower(u),t),nose(u)+.019*Math.sin(Math.PI*t)]);
    surface(black,corners,[0,1],(u,t)=>[u*.938,pocket(u,t),nose(u)-.111]);
    surface(inside,corners,[[.054,-.107],[.088,-.014],[.102,-.004]],(u,[t,dz])=>
      [u*.938,pocket(u,t),nose(u)+dz]);
    surface(bright,corners,[[.0,0],[.068,.007],[.084,-.007]],(u,[t,dz])=>
      [u*.938,pocket(u,t),nose(u)+dz]);
    surface(inside,corners,[0,1],(u,t)=>[u*.938,lip(u)-.039,nose(u)-.121*t]);
    for(const u of [.516,.956]){
      const x=s*u*.938;
      plate(inside,x,.569,nose(u)-.069,.041,.284,.086);
      plate(flange,x,.503,nose(u)-.065,.036,.436,.06);
      pad(black,x,.579,nose(u)-.024,.012,.012);
    }
    for(const u of [.496,.988]){
      const h=lip(u)-.044;
      plate(paint,s*u*.938,(h+.238)/2,nose(u)-.042,.039,h-.238,.078);
    }
    for(const y of [.279,.429])pad(recess,s*.556,y,nose(.593)+.02,.015,.024);
    surface(flange,corners,[[.173,.005],[.188,.023],[.219,.022],[.241,.007]],(u,[y,dz])=>
      [u*.938,y,nose(u)+dz]);
    for(const u of [.594,.694,.898])pad(recess,s*.938*u,.204,nose(u)+.024,.016,.016);
    const duct=(mat,w,y0,y1,dz)=>surface(mat,[y0,y1],[-w,w],(y,dx)=>{
      const u=.873+dx-(y-.15)*.148;
      return [u*s*.938,y,nose(u)+dz];
    });
    duct(inside,.059,.167,.483,.033);
    duct(black,.038,.19,.465,.038);
  }
  buildLiftgate();

  function buildLiftgate() {
    // Aperture and outer hem are described together, starting at the centre
    // of the roof and following one D pillar down to the centre of the sill.
    const frame=[
      [0,1.387,-1.678,0,1.475,-1.62],
      [.307,1.38,-1.681,.321,1.473,-1.62],
      [.484,1.369,-1.693,.516,1.458,-1.62],
      [.544,1.344,-1.719,.601,1.439,-1.635],
      [.569,1.308,-1.752,.649,1.388,-1.679],
      [.617,1.189,-1.896,.693,1.222,-1.865],
      [.677,1.027,-2.107,.765,1.054,-2.084],
      [.696,.954,-2.197,.784,.967,-2.186],
      [.705,.878,-2.241,.799,.889,-2.238],
      [.712,.794,-2.262,.804,.8,-2.265],
      [.712,.486,-2.276,.804,.468,-2.273],
      [.704,.421,-2.28,.791,.378,-2.28],
      [.675,.369,-2.285,.744,.304,-2.289],
      [.632,.346,-2.291,.661,.255,-2.294],
      [.559,.336,-2.295,.571,.233,-2.297],
      [0,.336,-2.308,0,.233,-2.309]
    ];
    const along=(s,p,a,dz)=>[s*mix(p[0],p[3],a),mix(p[1],p[4],a),mix(p[2],p[5],a)+dz];
    // Chassis rail below the opening. Its upper fold is also the lower
    // return of the cargo sill.
    const beamZ=x=>-2.308+.043*(x/.86)**2;
    const sill=samples(6,.325,.782).map(x=>[[x,.074,beamZ(x)-.008],[x,.224,beamZ(x)-.004]]);
    const bores=[.128,.364,.573,.696].map(x=>[x,.157,beamZ(x)-.004]);
    gauges.shell[0]=gauge(sill,bores.slice(-2));
    const rim=frame.map(p=>[along(1,p,0,0),along(1,p,1,0)]);
    gauges.shell[2]=gauge(rim.slice(4,8),rim[5]);
    gauges.shell[3]=gauge(rim.slice(1,5),rim[3]);
    const beam=[[.06,.008],[.074,-.008],[.093,-.01],[.113,.01],[.191,.01],
      [.207,-.002],[.224,-.004],[.246,.009],[.274,.055],[.306,.116]];
    surface(paint,samples(12,-.839,.839),beam,(x,[y,z])=>[x,y,beamZ(x)+z]);
    surface(flange,[-.736,.736],[[.333,-2.299],[.334,-2.236],[.31,-2.199]],
      (x,[y,z])=>[x,y,z+.025*x*x]);

    for(const s of sides){
      surface(paint,frame,[[0,.03],[.014,0],[.093,-.009],[.687,-.009],
        [.846,0],[.938,.002],[1,.025]],(p,[a,dz])=>along(s,p,a,dz));
      surface(inside,frame,[[.004,.022],[.011,.078],[.207,.099]],
        (p,[a,dz])=>along(s,p,a,dz));
      // The inner flange is rolled into a bead around the hatch opening.
      // Its shadow and highlight stay continuous at the centre join.
      surface(flange,frame,[[.045,-.004],[.085,-.018],[.164,-.018],[.22,-.008]],
        (p,[a,dz])=>along(s,p,a,dz));
      for(const y of [.469,.56,.656]){
        plate(flange,s*.748,y,-2.291,.05,.046,.023);
        pad(recess,s*.748,y,-2.304,.014,.009);
      }
      plate(flange,s*.335,1.422,-1.696,.137,.055,.014);
      for(const dx of [-.041,.041])pad(recess,s*(.335+dx),1.422,-1.707,.011,.009);
      // Link the high-mounted header to the roof gutter and the curved
      // outer D pillar. The rear glass and tailgate are absent on the jig.
      const gutter=[roof(-1.62,.72),roof(-1.62,1),
        ...rearPillar.slice().reverse().map(([z,,y])=>[edge(y,z),y,z]),
        [.949,.918,-2.135]];
      surface(paint,gutter.map((point,i)=>[frame[i+2],point]),[0,.134,.688,1],([p,[x,y,z]],t)=>{
        return [s*mix(p[3],x,t),mix(p[4],y,t)+.013*Math.sin(t*Math.PI),mix(p[5]+.022,z,t)];
      });
      // Inner quarter-panel and rounded intrusion of each wheel tub.
      const wheel=samples(18,0,Math.PI);
      surface(flange,wheel,[[.467,.776],[.478,.682],[.456,.626],[.403,.591],[0,.591]],
        (a,[r,x])=>[s*x,.259+Math.sin(a)*r,-1.487+Math.cos(a)*r]);
      surface(inside,[[-2.205,.731],[-1.961,.766],[-1.46,.774],[-1.014,.809]],
        [[.293,0],[.713,0],[.753,.036],[.863,.026],[.929,.071]],
        ([z,x],[y,dx])=>[s*(x+dx),y,z]);
      for(const a of [1.97,2.49]){
        surface(flange,[a-.035,a,a+.035],[[.04,.589],[.404,.588],[.456,.623],[.488,.678]],
          (u,[r,x])=>[s*(x-(u===a?.006:0)),.258+Math.sin(u)*r,-1.487+Math.cos(u)*r]);
      }
      plate(flange,s*.811,.764,-1.52,.118,.054,1.076);
      for(const z of [-1.896,-1.596,-1.326])pad(recess,s*.751,.806,z,.029,.019,'x',8);
      // A shallow return below the lamp joins the quarter skin and rear
      // cross member. A true shadow pocket wraps around its outboard face.
      const flank=[[.771,-2.265],[.824,-2.271],[.895,-2.248],[.945,-2.197],[.953,-2.132]];
      surface(paint,flank,[[.054,.011],[.076,-.003],[.297,-.003],[.346,.013],
        [.4,.029],[.611,.021],[.672,0]],([x,z],[y,dz])=>[s*x,y,z+dz]);
      const lamp=flank.map(([x,z],i)=>[x,z,.664+.018*i,.92+.008*i]);
      if(s===1){
        const pocket=lamp.map(([x,z,lo,hi])=>[[x,lo,z],[x,hi,z]]);
        gauges.shell[1]=gauge(pocket,pocket[2]);
      }
      surface(recess,lamp,[[0,0],[.124,.058],[.857,.072],[1,0]],([x,z,lo,hi],[t,d])=>
        [s*(x-d*.44),mix(lo,hi,t),z+d]);
      for(const t of [0,1]){
        surface(paint,lamp,[0,.045,.102],([x,z,lo,hi],d)=>
          [s*(x-.2*d),mix(lo,hi,t)+(t?1:-1)*d*.23,z+d-.008]);
      }
      plate(flange,s*.808,.787,-2.203,.038,.209,.059);
      pad(black,s*.814,.821,-2.238,.024,.012);
      // Mounting bores along the header, pillars and loading edge.
      for(const i of [1,3,4,5,6,7,9,10,11,12,13,14]){
        const [x,y,z]=along(s,frame[i],.449,-.016);
        pad(recess,x,y,z,i===9?.018:.011,.017,'z',8);
      }
      for(const [x,y,z] of bores){
        pad(black,s*x,y,z,x===.573?.035:.012,.012);
        if(x<.5)plate(flange,s*x,.155,beamZ(x)+.008,.033,.113,.021);
        pad(inside,s*x,.218,beamZ(x)-.007,.009,.014,'z',8);
      }
      plate(inside,s*.241,.158,beamZ(.241)-.005,.127,.053,.018);
      plate(black,s*.241,.158,beamZ(.241)-.016,.094,.032,.008);
      for(const y of [.116,.281,.542])pad(black,s*.838,y,-2.274+(y>.3?.021:0),.021,.019);
      plate(flange,s*.854,.206,-2.265,.112,.159,.021).rotation.y=-s*.238;
      plate(black,s*.854,.206,-2.276,.081,.115,.016).rotation.y=-s*.238;
    }
  }
  // Individual assemblies are batched locally before they move. The base
  // and all fitted parts share one datum relative to the carrier deck.
  batchStatic(g);
  g.position.y=datum;
  const leather=metal(0x344251),piping=metal(0x9aabbe),tire=metal(0x121922);
  const smoked=metal(0x481424);
  function cabin(s){
    // Each side enters through the open doors. Bolsters, contrast welts
    // and exposed headrest pins give the two rows distinct silhouettes.
    const cushion=(x,y,z,w,h,d,m=leather)=>{
      // A few tapered sections keep the four seats light at aisle scale.
      const rings=[[-1,.08],[-.95,.83],[-.78,1],[.69,.98],[.94,.77],[1,.08]];
      const profile=samples(12,0,tau);
      const corner=a=>Math.sign(a)*Math.pow(Math.abs(a),.48);
      const part=surface(m,rings,profile,([t,k],a)=>
        [.5*w*corner(Math.cos(a))*k,.5*h*t,.5*d*corner(Math.sin(a))*k]);
      part.position.set(x*s,y,z);
      return part;
    };
    for(const z of [.415,-.53]){
      const front=z>0;
      const center=front?.43:.394;
      plate(black,s*center,.323,z,.465,.112,.396);
      cushion(center,.434,z,.542,.128,.455);
      const backZ=z-.212;
      cushion(center,.713,backZ,.531,.552,.142).rotation.x=-.142;
      for(const e of sides){
        const x=center+.224*e;
        cushion(x,.731,backZ+.008,.094,.488,.182,black).rotation.x=-.142;
        seam(piping,[[x*s,.528,backZ-.034],[x*s,.747,backZ-.084],[x*s,.95,backZ-.107]],.006);
        pad(flange,(center+e*.087)*s,1,backZ-.037,.012,.122,'y');
      }
      cushion(center,1.098,backZ-.059,.339,.208,.144);
      cushion(center,1.098,backZ-.134,.249,.104,.012,black);
    }
  }
  // The active strip crosses the tailgate. The outer lens wraps around
  // the pressed corner of the original shell, above the bumper return.
  function lamp(s){
    const contour=[[.762,-2.342],[.824,-2.326],[.903,-2.297],[.954,-2.253],
      [.971,-2.16],[.974,-2.068],[.973,-1.985]];
    for(const [mat,y,h,d] of [[smoked,.693,.213,0],[tail,.808,.047,.006],[tail,.742,.019,.005],
      [black,.889,.014,.004],[tail,.778,.009,.007]]){
      surface(mat,contour,[0,1],([x,z],t)=>
        [s*(x+d),y+.142*(z+2.342)+t*h,z-d]);
    }
    // Divider fins in the outer lens follow the wrap around the rear corner.
    for(let i=0;i<contour.length-1;i++){
      const [x,z]=contour[i],[x2,z2]=contour[i+1];
      for(const t of [.25,.75]){
        surface(smoked,[t-.048,t+.048],[.775,.868],(u,y)=>{
          const a=mix(x,x2,u),b=mix(z,z2,u);
          return [s*(a+.009),y+.142*(b+2.342),b-.009];
        });
      }
    }
    for(const y of [.693,.906])surface(black,contour,[0,1],([x,z],t)=>
      [s*(x-.048*t),y+.142*(z+2.342),z+.05*t]);
  }
  function frontLamp(s){
    const lens=samples(12,.484,1).map(u=>u*s);
    const edgeAt=(u,t)=>[u*.938,.467+.121*u*u+(.26-.154*u*u)*t,nose(u)+.019];
    const cores=[.55,.645,.74].map(x=>[x,.567,nose(x/.938)+.049]);
    surface(black,lens,[0,1],edgeAt);
    if(s===1){
      const housing=lens.map(u=>[edgeAt(u,0),edgeAt(u,1)]);
      gauges.finished[1]=gauge(housing,[cores[0],cores[2]]);
    }
    surface(headlamp,lens,[0,1],(u,t)=>[u*.938,.626+.029*u*u+t*.031,nose(u)+.026]);
    for(const [x,y,z] of cores){
      pad(inside,x*s,y,z-.017,.045,.028,'z',16);
      pad(headlamp,x*s,y,z,.029,.01,'z',16);
    }
  }
  function windscreen(){
    surface(glass,samples(11),samples(26,-.925,.925),windshield);
    for(const y of [.048,.986])seam(black,samples(18,-.93,.93).map(u=>windshield(y,u)),.017);
  }
  function panorama(){
    surface(glass,samples(14,-1.407,.117),samples(22,-.808,.808),roof);
    for(const z of [-1.393,-.365,.102])seam(black,samples(18,-.807,.807).map(u=>roof(z,u)),.013);
    for(const s of sides){
      seam(black,samples(16,-1.394,.107).map(z=>roof(z,s*.796)),.012);
      seam(bright,samples(16,-1.414,.117).map(z=>{
        const p=roof(z,s*.903);p[1]+=.033+.018*Math.cos((z+.655)*1.96);return p;
      }),.018);
    }
  }
  function doors(s){
    const side=(z,y)=>[s*(sideX(y,z)+.044),y,z];
    const rear=y=>-.975-.321*THREE.MathUtils.smoothstep(y,.219,.865);
    const front=y=>1.005+.025*Math.sin(y*3.45);
    const split=y=>-.084-.021*Math.sin(4.72*y);
    for(const [start,end] of [[rear,split],[split,front]]){
      const skin=(u,v)=>{
        const y=.182+.718*v;
        const z=mix(start(y),end(y),u);
        return side(z,mix(.168,belt(z),v));
      };
      surface(paint,samples(16),[0,.04,.077,.14,.32,.45,.581,.724,.787,.82,.84,.868,.913,1],skin);
      seam(black,samples(13).map(v=>skin(0,v)),.007);
      seam(inside,samples(10).map(u=>skin(u,.12)),.006);
      const [x,y,z]=skin(.19,.798);
      plate(inside,x+s*.012,y,z,.035,.039,.199);
      plate(bright,x+s*.034,y+.004,z,.017,.023,.164);
      pad(black,x+s*.046,y+.004,z-.057,.006,.005,'x');
    }
    seam(black,samples(10,.183,.871).map(y=>side(front(y),y)),.007);
    const rocker=plate(black,s*.977,.144,-.009,.061,.116,2.151);
    if(s===1){
      const {x,y,z}=rocker.position;
      const {width,height,depth}=rocker.geometry.parameters;
      const flange=[.56,.81,z+depth/2].map(at=>[[x+width/2,y-height/2,at],[x+width/2,y+height/2,at]]);
      gauges.finished[0]=gauge(flange,flange[1]);
    }
    plate(inside,s*1.009,.164,-.009,.008,.021,2.019);
    seam(black,samples(20,-1.29,.99).map(z=>side(z,belt(z))),.019);
  }
  const quarterWindow=[[-1.922,-1.316],[-1.539,-1.277]];
  function glassPoint([bottom,upper],u,t){
    const z=mix(mix(...bottom,u),mix(...upper,u),t);
    const y=mix(belt(z),top(z)-.112,t);
    return [edge(y,z)+.012+.021*t*(1-t),y,z];
  }
  function sidelights(s){
    // The upper rail follows the same roof equation as the press tool.
    for(const paneEdges of [
      quarterWindow,
      [[-1.246,-.126],[-1.227,-.151]],
      [[-.049,.954],[-.039,.348]]
    ]){
      const pane=(u,t)=>{
        const [x,y,z]=glassPoint(paneEdges,u,t);
        return [s*x,y,z];
      };
      surface(glass,samples(10),samples(7),pane);
      for(const end of [0,1])seam(black,samples(9).map(v=>pane(end,v)),.016);
      seam(black,samples(10).map(u=>pane(u,1)),.014);
    }
    // Piano-black B and C pillar trims cover the exposed stamped flanges.
    for(const edges of [[[-1.316,-1.246],[-1.277,-1.227]],[[-.126,-.049],[-.151,-.039]]]){
      surface(black,[0,1],samples(9),(u,t)=>{
        const [x,y,z]=glassPoint(edges,u,t);
        return [s*(x+.008),y,z];
      });
    }
    plate(black,s*.952,.959,.816,.142,.051,.082);
    kit.rounded(g,.193,.114,.178,paint,s*1.06,.987,.804,.048);
    kit.rounded(g,.188,.041,.155,black,s*1.061,.951,.808,.018);
    kit.rounded(g,.145,.085,.019,black,s*1.065,.987,.715,.02);
    plate(flange,s*1.067,.987,.702,.112,.052,.013);
  }
  function liftgate(){
    const rows=[[.737,.344,-2.353],[.771,.401,-2.369],[.779,.476,-2.374],
      [.783,.607,-2.37],[.784,.671,-2.376],[.786,.704,-2.373],[.781,.903,-2.367],
      [.777,.931,-2.35],[.74,.973,-2.307],[.716,1.013,-2.26]];
    const skin=([w,y,z],u)=>[w*u,y,z+.054*u**4];
    surface(paint,rows,cross,skin);
    for(const s of sides){
      seam(recess,rows.map(row=>skin(row,s)),.009);
      surface(paint,rows,[0,1],([w,y,z],t)=>[s*(w-.027*t),y,z+.054+.096*t]);
    }
    const rearGlass=[[.768,.966,-2.344],[.748,1.005,-2.301],[.72,1.088,-2.228],
      [.668,1.26,-2.013],[.625,1.373,-1.849],[.577,1.437,-1.736],[.536,1.479,-1.634]];
    const glazing=([w,y,z],u)=>[w*u,y-.028*u*u,z+.065*u*u];
    surface(glass,rearGlass,cross,glazing);
    // The liftgate brings the painted D-pillar caps. Roll them from the
    // hatch seal around the pierced flange to the quarter-window seal.
    const shoulder=[0,.1,.3,.7,1].map(t=>glassPoint(quarterWindow,0,t));
    shoulder.push([.731,1.416,-1.56],roof(-1.583,1));
    const pillar=rearGlass.map((row,i)=>[glazing(row,1),shoulder[i]]);
    for(const s of sides){
      seam(black,rearGlass.map(row=>glazing(row,s)),.022);
      surface(paint,pillar,samples(8),([[x,y,z],[a,b,c]],t)=>[
        s*(mix(x,a,1-(1-t)**3)+.08*t*(1-t)),mix(y,b,t),mix(z,c,t**3)
      ]);
    }
    seam(black,cross.map(u=>glazing(rearGlass[0],u)),.023);
    // The wiper pivot sits at the lower frit. Its blade follows the glazing.
    pad(black,.32,1.039,-2.274,.033,.038);
    seam(black,[[.32,1.039,-2.289],[.21,1.073,-2.275],[-.062,1.091,-2.254]],.017);
    seam(black,[[-.425,1.081,-2.24],[-.215,1.093,-2.244],[.023,1.093,-2.247],[.253,1.085,-2.238]],.011);
    for(const [mat,y,h,d] of [[smoked,.699,.207,0],[tail,.808,.047,.008],[tail,.742,.019,.009],
      [black,.889,.014,.004],[tail,.778,.009,.007]]){
      surface(mat,cross,[0,1],(u,t)=>[u*.763,y+t*h,-2.398+.056*u**4-d]);
    }
    for(const s of sides)for(let i=0;i<8;i++){
      const x=s*(.728-i*.049);
      plate(smoked,x,.82,-2.41+.056*(x/.763)**4,.006,.086,.004);
    }
    for(const y of [.699,.906])surface(black,cross,[0,1],(u,t)=>
      [u*.763,y,-2.398+.056*u**4+.055*t]);
    // Inset number plate surround beneath the liftgate grip.
    kit.rounded(g,.629,.177,.041,recess,0,.511,-2.381,.031);
    kit.rounded(g,.548,.127,.018,flange,0,.509,-2.408,.019);
    plate(black,0,.646,-2.382,.448,.031,.044);
    pad(flange,0,.643,-2.406,.022,.017);
    pad(black,0,.643,-2.418,.014,.012);
    for(const x of [-.181,.181])pad(inside,x,.508,-2.421,.012,.006);
    for(const x of [-.048,0,.048])plate(bright,x,.511,-2.421,.027,.055,.008).rotation.z=-.3;
    // Carry the visor with the top of the hatch, not the lower bumper.
    surface(paint,[[.608,1.478,-1.557],[.687,1.483,-1.718],[.69,1.461,-1.911],
      [.686,1.433,-1.921]],cross,([w,y,z],u)=>[w*u,y-.043*u*u,z+.059*u*u]);
    surface(black,[[.686,1.433,-1.921],[.683,1.417,-1.902],[.6,1.395,-1.696]],cross,
      ([w,y,z],u)=>[w*u,y-.043*u*u,z+.059*u*u]);
    plate(tail,0,1.433,-1.924,.594,.025,.012);
  }
  const wheels=[],radius=.384;
  function wheel(s,z){
    // The rolling radius reaches the .482 m deck at the original shell height.
    const y=.258;
    const profile=[[.232,-.122],[.314,-.125],[.349,-.111],[.379,-.08],
      [radius,-.06],[radius,-.032],[.376,-.026],[radius,-.022],[radius,.022],
      [.376,.026],[radius,.032],[radius,.06],[.379,.08],[.349,.111],[.314,.125],[.232,.122]];
    const rubber=geom('vehicle-tire',()=>new THREE.LatheGeometry(
      profile.map(p=>new THREE.Vector2(...p)),40));
    mesh(g,rubber,tire,s*.88,0,0).rotation.z=halfPi;
    pad(flange,s*.88,0,0,.246,.252,'x',48);
    pad(black,s*1.009,0,0,.225,.008,'x',48);
    // Dished rim, brake ring and diamond-cut split spokes. Construct them
    // in axle space so all highlights follow the same wheel rotation.
    const ring=(m,profile)=>surface(m,samples(44,0,tau),profile,
      (a,[r,x])=>[s*x,r*Math.cos(a),r*Math.sin(a)]);
    ring(tire,[[.251,1.003],[.263,1.011],[.271,1.008],[.279,1.004]]);
    ring(bright,[[.219,1.013],[.232,1.022],[.241,1.016],[.246,1.006]]);
    ring(inside,[[.112,1.013],[.182,1.014],[.186,1.013]]);
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      for(const skew of sides){
        surface(bright,[[.057,.116,1.031,.15],[.129,.124,1.026,.106],[.23,.24,1.022,.08]],
          [[-1,-.009],[-.66,0],[.76,0],[1,-.011]],([r,split,x,spread],[u,d])=>{
            const angle=a+skew*(split+spread*u);
            return [s*(x+d),r*Math.cos(angle),r*Math.sin(angle)];
          });
      }
    }
    pad(flange,s*1.026,0,0,.072,.016,'x',24);
    pad(black,s*1.036,0,0,.034,.011,'x',24);
    for(let i=0;i<5;i++){
      const a=i*tau/5;
      pad(black,s*1.036,.049*Math.cos(a),.049*Math.sin(a),.008,.01,'x',8);
    }
    // Batch in axle space so the tyre, rim and spokes turn as one.
    const hub=new THREE.Group();
    hub.name='Rolling wheel';
    hub.add(...g.children);
    batchStatic(hub);
    hub.position.set(0,y,z);
    wheels.push(hub);
    return hub;
  }
  function rearFascia(){
    const panel=([w,y,z],u)=>[w*u,y,z+.117*u**4];
    surface(paint,[[.963,.176,-2.358],[.977,.23,-2.399],[.981,.347,-2.4],
      [.975,.382,-2.387],[.963,.41,-2.362],[.948,.413,-2.302]],cross,panel);
    surface(black,[[.934,.028,-2.305],[.975,.066,-2.372],[.978,.198,-2.391],
      [.971,.248,-2.405]],cross,panel);
    surface(flange,[[.608,.045,-2.363],[.637,.077,-2.39],[.57,.099,-2.395]],cross,panel);
    for(const x of [-.443,-.221,0,.221,.443])plate(black,x,.08,-2.356,.025,.117,.092);
    for(const s of sides){
      surface(black,samples(10,.644,.98),[.269,.328],(u,y)=>[s*.978*u,y,-2.409+.117*u**4]);
      surface(tail,samples(10,.661,.961),[.284,.309],(u,y)=>[s*.978*u,y,-2.414+.117*u**4]);
      for(const u of [.305,.786]){
        pad(inside,s*.981*u,.347,-2.404+.117*u**4,.017,.012);
      }
      // Roll the bumper around the stamped corners and close the pockets
      // below the lamp lenses with a continuous painted quarter panel.
      const corner=[[1.028,-1.941],[1.025,-2.126],[1.017,-2.224],[.974,-2.286],[.931,-2.302]];
      surface(black,corner,[[.039,-.008],[.082,.004],[.239,.003],[.249,0]],
        ([x,z],[y,d])=>[s*(x+d),y,z]);
      surface(paint,corner,[[.246,.003],[.273,.005],[.392,-.001],[.409,-.014]],
        ([x,z],[y,d])=>[s*(x+d),y,z]);
      const wing=[[1.024,-1.944],[1.022,-2.081],[1.007,-2.192],[.982,-2.248],
        [.945,-2.276],[.843,-2.309],[.768,-2.316]];
      surface(paint,wing,[[.383,0],[.421,-.002],[.683,-.036],[.747,-.058]],
        ([x,z],[y,d])=>[s*(x+d*Math.max(0,(x-.87)*6.4)),y,z]);
      surface(inside,wing,[.388,.401],([x,z],y)=>[s*(x+.003),y,z-.008]);
    }
  }
  function frontFascia(){
    surface(paint,samples(14),cross,(t,u)=>{
      const [x,y,z]=hood(t,u,true);
      return [x,y+.004+.032*Math.sin(Math.PI*t)*(1-.65*u*u),z];
    });
    face(paint,cross,[.277,.365,.461],.053);
    face(black,cross,[.056,.158,.268,.277],.048);
    face(inside,samples(18,-.62,.62),[.123,.21],.053);
    for(const y of [.124,.155,.184])face(black,samples(18,-.612,.612),[y,y+.013],.057);
    face(black,samples(14,-.496,.496),[.461,.507,.695,.737],.018);
    face(headlamp,samples(14,-.49,.49),[.626,.657],.026);
    for(const s of sides){
      const edge=[[.933,2.187],[.964,2.167],[1.007,2.116],[1.024,2.077],[1.022,1.946]];
      surface(black,edge,[.054,.279],([x,z],y)=>[s*x,y,z]);
      surface(paint,edge,[.277,.399,.461],([x,z],y)=>[s*x,y,z]);
      // Recesses follow the swept fascia, including the corner sensors.
      for(const [m,w,y,d] of [[black,.083,.365,.064],[inside,.025,.371,.07]]){
        surface(m,[-1,1],[-1,1],(u,v)=>{
          const x=.856+w*u-.024*v;
          return [s*.938*x,y+.076*v,nose(x)+d];
        });
      }
    }
  }
  const sections=[
    [1,'Cabin',cabin],
    [2,'Rear lights',lamp],
    [2,'Headlights',frontLamp,-1],
    [3,'Windshield',windscreen],
    [4,'Panoramic roof',panorama],
    [5,'Doors',doors],
    [6,'Side glazing and mirrors',sidelights],
    [7,'Liftgate',liftgate],
    [8,'Front wheels',s=>wheel(s,1.506)],
    [9,'Rear wheels',s=>wheel(s,-1.487)],
    [10,'Rear bumper',rearFascia],
    [10,'Front bumper',frontFascia,-1]
  ];

  const installed=Object.create(null);
  const feeds=[];
  function prepareFeed(i,root,pitch){
    if(i>0&&i<fittings.length)feeds[i]=makeFeed(kit,root,i,pitch);
  }
  const raw=paint.color.clone(),pearl=new THREE.Color(0xf4f7ff);
  const ruby=new THREE.Color(0x9e0b19),litRed=new THREE.Color(0xff2c37);
  const unlit=new THREE.Color(0x45607b),litWhite=new THREE.Color(0xedfcff);
  function update(progress){
    const powered=THREE.MathUtils.smoothstep(progress,9.94,9.995);
    tail.color.lerpColors(ruby,litRed,powered);
    headlamp.color.lerpColors(unlit,litWhite,powered);
    paint.color.lerpColors(raw,pearl,insertion(5,progress));
    for(const feed of feeds)if(feed)feed.advance(progress);
    for(const [i,name,build,direction=1] of sections){
      const t=insertion(i,progress);
      const feed=feeds[i];
      let parts=installed[name];
      if(!parts&&(feed||t>0)){
        parts=installed[name]=[];
        for(const s of (fittings[i][1][0]?sides:[1])){
          g=new THREE.Group();
          g.name=name;
          g.userData.stage=i;
          const moving=build(s);
          batchStatic(g);
          if(moving)g.add(moving);
          // The moving load uses the same local contact shadows as the carrier.
          g.traverse(node=>{node.castShadow=false;});
          parts.push({s,node:g});
        }
      }
      if(!parts)continue;
      // The rack and car share the same axes. At handoff their origins
      // coincide, including on a reverse scroll. Never clone a flying part.
      const owner=t>0?car:feed?.nest;
      const [dx,dy,dz]=fittings[i][1];
      for(const {s,node} of parts){
        if(!owner){node.removeFromParent();continue;}
        if(node.parent!==owner)owner.add(node);
        const lift=direction===1&&feed?feed.lift:0;
        node.position.set(s*dx*(1-t),datum+dy*(1-t)+lift,direction*dz*(1-t));
      }
    }
  }
  function roll(distanceMetres){
    // The car faces local +Z. At the bottom of each tyre the tangential
    // motion along -Z cancels the car's forward motion, including rewind.
    for(const hub of wheels)hub.rotation.x=distanceMetres/radius;
  }
  update(0);
  return {car,update,roll,prepareFeed,feeds,gauges};
}

// Older cached scene entry points still request a fixed bare or finished car.
export function buildBody(kit,finished=false){
  const {car,update}=buildVehicle(kit);
  update(finished?10:0);
  car.name=finished?'Finished crossover':'Body in white';
  if(finished)car.position.y=.17;
  return car;
}

// In body-local axes the nose points along +Z. Every station has a pair
// of mirrored grip points and an approach vector in metres. Both the tool
// kinematics and the parts use the same absolute travel, including rewind.
const fittings=[
  [[.714,1.444,-.68],[0,0,0]],
  [[.699,.732,.171],[1.34,.058,0]],
  [[.907,.73,-2.294],[.84,.34,-.53]],
  [[.687,1.153,.72],[0,.98,.41]],
  [[.493,1.476,-.6],[0,1.15,0]],
  [[1.009,.551,-.3],[1.23,.17,0]],
  [[.871,1.028,.27],[1.11,.32,0]],
  [[.648,.74,-2.369],[0,.56,-1.06]],
  [[1.041,.206,1.506],[1.27,.09,0]],
  [[1.041,.206,-1.487],[1.27,.09,0]],
  [[.902,.29,-2.316],[0,.13,-.71]]
];
const handoff=.28,seated=.045;
const insertion=(i,p)=>THREE.MathUtils.smootherstep(p,i-handoff,i-seated);
export function vehicleContact(index,progress){
  const [grip,offset]=fittings[index];
  const remaining=1-insertion(index,progress);
  return grip.map((coordinate,i)=>coordinate+remaining*offset[i]);
}

// Stands are in station space, not on the moving carrier. The contact pads
// sit under the two seat tracks, the lens returns, door sills and tyre treads.
function buildRacks(kit,root,i){
  const {box,steel,trim,orange,black,batchEnamel}=kit;
  const rack=new THREE.Group();
  rack.name='Parts rack';
  const [x,z,y,depth,feet]={
    1:[1.75,.06,.933,1.46,[-.475,.47]],
    2:[1.71,2.719,1.641,.41,[.082]],
    5:[2.195,.117,.864,1.934,[-.759,.72]],
    6:[1.997,.414,1.746,2.28,[-.801,.785]],
    8:[2.15,-1.506,.572,.635,[0]],
    9:[2.15,1.487,.572,.635,[0]]
  }[i];
  const top=y-.115;
  for(const s of sides){
    box(rack,.461,.087,depth,trim,x*s,.052,z);
    box(rack,.326,.048,depth,orange,x*s,top-.092,z);
    box(rack,.364,.038,depth,steel,x*s,top-.055,z);
    for(const foot of feet){
      box(rack,.143,top-.19,.132,steel,x*s,top*.5,z+foot);
      box(rack,.219,.095,.22,trim,x*s,.143,z+foot);
      box(rack,.291,.036,.169,black,x*s,top-.018,z+foot);
    }
  }
  batchEnamel(rack,true);
  root.add(rack);
}

// The rail arms hold the rear modules. A second, short pair of telescoping
// forks installs the matching front set, then withdraws clear of the lane.
function buildFrontForks(kit,root,lamps){
  const {box,steel,trim,orange,black,batchEnamel}=kit;
  const rail=new THREE.Group(),fork=new THREE.Group();
  const y=lamps?1.102:.841;
  box(rail,.334,.088,5.08,trim,2.817,.058,-1.658);
  for(const x of [2.7,2.934])box(rail,.053,.045,4.954,steel,x,.124,-1.658);
  box(fork,.395,.155,.495,orange,2.817,.223,0);
  box(fork,.204,y-.244,.259,trim,2.817,(y+.244)*.5,0);
  box(fork,.606,.192,.327,steel,2.652,y,0);
  box(fork,.392,.151,.347,orange,2.798,y,0);
  batchEnamel(fork,true);batchEnamel(rail,true);
  const arms=sides.map(side=>{
    const slide=new THREE.Group();
    slide.name='Front transfer fork';
    const beam=box(slide,1,.082,.114,steel);
    const pad=box(slide,.119,.105,.199,black);
    pad.name='Front contact pad';
    const piston=box(slide,.087,1,.089,trim);
    const guide=rail.clone();
    guide.scale.x=slide.scale.x=side;
    slide.add(fork.clone());
    root.add(guide,slide);
    return {slide,beam,pad,piston};
  });
  return (travel,remaining,toolRelease)=>{
    // Release along the surface normal before pulling clear laterally.
    const release=lamps?-travel/1.24:toolRelease;
    const retreat=THREE.MathUtils.smootherstep(release,0,.32);
    const retract=THREE.MathUtils.smootherstep(release,.22,1);
    const x=mix(lamps?.592+.84*remaining:.54,2.167,retract);
    const tip=y+.116+(lamps?.34:.13)*remaining;
    const face=lamps?2.323+.53*remaining:2.359+.71*remaining;
    for(const {slide,pad,beam,piston} of arms){
      slide.position.z=Math.max(lamps?-1.24:0,travel)-face-.177-.145*retreat;
      pad.position.set(x,tip,.085);
      beam.position.set((x+2.57)*.5,y,0);
      beam.scale.x=2.57-x;
      piston.position.set(x,(y+tip)*.5,0);
      piston.scale.y=tip-y;
    }
  };
}

function makeFeed(kit,root,i,pitch){
  const ease=THREE.MathUtils.smootherstep;
  const nest=new THREE.Group();
  nest.name='Waiting modules';
  nest.rotation.y=Math.PI;
  root.add(nest);
  const side=!!fittings[i][1][0];
  if(side)buildRacks(kit,root,i);
  const front=(i===2||i===10)&&buildFrontForks(kit,root,i===2);
  const start=pitch*handoff;
  const feed={nest,advance(progress){
    const offset=(i-progress)*pitch;
    // Side tools reach the stand, lift off its rubber pads, then meet the
    // vehicle. Roof panels wait on vacuum yokes above the passing shell.
    const blend=1-ease(offset,start,start+.18);
    const approach=start+(offset-start)*blend;
    feed.travel=offset<=start?offset:side?approach*(1-ease(offset,start,6.84)):approach;
    // Both bumper tools let go just after seating. Stay parked as the
    // complete vehicle travels to inspection and back. Regrip only on
    // rewind towards the previous fitting, before the panels slide out.
    feed.release=i===10?ease(progress,i-seated,i-.004):side?ease(offset,7.85,10.36):0;
    if(side)feed.lift=-.115*ease(offset,6.84,7.85);
    else if(i===7||i===10){
      // Wait for the tail to clear the rack before lowering a full-width part.
      feed.lift=(i===7?1.57:2.1)*ease(offset,1.95,i===7?4.14:3.83);
    }else feed.lift=.65*ease(offset,start,6.65);
    nest.position.set(0,.66,feed.travel);
    if(front)front(feed.travel,1-insertion(i,progress),feed.release);
  }};
  return feed;
}
