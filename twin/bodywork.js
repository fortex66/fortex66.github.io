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
    const n=128, pixels=new Uint8ClampedArray(n*n*4);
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

export function buildBody(kit,finished=false) {
  const {geom,mesh,box,batchStatic}=kit;
  const root=new THREE.Group();
  root.name=finished?'Finished crossover':'Body in white';
  const g=new THREE.Group();
  root.add(g);
  const paint=metal(finished?0xfffcf5:0xdbe3ec);
  const flange=metal(0x929daa), inside=metal(0x53606d), recess=metal(0x303944);
  const bright=metal(0xffffff), black=metal(0x19232c), glass=metal(0x25415a);
  const headlamp=new THREE.MeshBasicMaterial({color:0xddfaff,side:THREE.DoubleSide});
  const tail=new THREE.MeshBasicMaterial({color:0xe6322d,side:THREE.DoubleSide});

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
  const nose=(u)=>2.322-.195*u**4;
  const hood=(t,u)=>{
    const z=mix(1.004+.107*(1-u*u),nose(u),t);
    const rib=Math.exp(-(((Math.abs(u)-.588)/.053)**2));
    const stamp=finished?0:.032*Math.sin(Math.PI*THREE.MathUtils.smoothstep(Math.abs(u),.284,.557))*
      Math.sin(Math.PI*THREE.MathUtils.smoothstep(t,.136,.821));
    const y=.946-.025*t-.131*t*t-.073*u**4+.026*rib*Math.sin(t*Math.PI)-stamp;
    return [.938*u,y,z];
  };

  // Roof aperture, headers and stamped bows over the passenger compartment.
  for(const [a,b] of [[-1.62,-1.401],[.115,.391]])surface(paint,samples(4,a,b),cross,roof);
  if(finished)surface(glass,samples(12,-1.401,.115),samples(20,-.804,.804),roof);
  else for(const z of [-1.066,-.641,-.201]){
    surface(flange,[z-.024,z+.024],samples(10,-.845,.845),(s,u)=>{
      const p=roof(s,u);p[1]-=.048;return p;
    });
  }
  for(const s of sides){
    surface(paint,samples(15,-1.401,.115),samples(5,.8,1),(z,u)=>roof(z,s*u));
    seam(bright,samples(14,-1.557,.322).map(z=>roof(z,s*.928)),.013);
    seam(flange,samples(12,-1.396,.113).map(z=>roof(z,s*.801)),.012);
  }
  surface(paint,samples(11),cross,hood);
  if(!finished){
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
  }
  for(const s of sides){
    seam(inside,samples(11).map(t=>hood(t,s*.787)),.005);
    seam(bright,samples(8,.096,.899).map(t=>hood(t,s*.588)),.009);
  }

  // Windshield and liftgate share the taper of their adjoining roof headers.
  for(const end of sides) {
    const front=end===1;
    const rz=front ? .391 : -1.62;
    const lower=front?1.004:-2.135;
    const ly=front ? .873 : .962;
    const windowPoint=(t,u)=>{
      const p=roof(rz,u);
      const y=mix(ly+.073*(1-u**4),p[1],t);
      const z=mix(lower+end*.107*(1-u*u),rz,t)+end*.025*Math.sin(Math.PI*t);
      return [mix(.938*u,p[0],t),y,z];
    };
    if(finished)surface(glass,samples(7),samples(20,-.923,.923),windowPoint);
    for(const s of sides) {
      surface(paint,samples(10),samples(4,.91,1),(t,u)=>windowPoint(t,s*u));
      seam(flange,samples(8).map(t=>windowPoint(t,s*.913)),.014);
    }
    seam(flange,cross.map(u=>windowPoint(0,u)),.014);
    seam(bright,cross.map(u=>windowPoint(1,u)),.016);
  }

  // A continuous stamped floor runs from the cargo tub through the seat
  // riser and footwells up to the cowl. Narrow it only between wheel wells.
  plate(recess,0,.105,0,1.395,.098,4.166);
  plate(inside,0,.127,.015,1.78,.117,2.073);
  if(!finished){
    const tub=[[-2.11,.369,.711],[-1.292,.346,.708],[-1.037,.342,.826],
      [-.936,.328,.871],[-.804,.215,.871],[-.71,.189,.871],
      [.649,.189,.871],[.756,.201,.895],[.938,.378,.889],[.949,.784,.911],
      [1.008,.855,.91],[1.116,.903,.876]];
    surface(inside,tub,[-1,-.85,0,.85,1],([z,y,w],u)=>[w*u,y,z]);
    for(const x of [-.484,-.28,.28,.484]){
      plate(flange,x,.367,-1.55,.055,.049,.829);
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
    plate(recess,0,.614,-1.991,1.694,.513,.076);
    for(let i=0;i<6;i++)plate(inside,-.66+i*.261,.605,-1.937,.114,.452,.052);
    for(const y of [.438,.748,.851]){
      plate(flange,0,y,-1.887,1.74,.052,.056);
      plate(black,0,y-.033,-1.901,1.704,.026,.048);
    }
  }
  for(const s of sides) {
    // The returns inside the sills close the floor edges. The external
    // rocker shadow continues back to the two suspension towers.
    const rocker=[[.744,.067],[.744,.216],[.79,.246],[.835,.25],[.858,.213],
      [.921,.214],[.951,.194],[.963,.125],[.961,.091],[.93,.052],[.744,.052]];
    surface(finished?black:paint,[-1.137,1.151],rocker,(z,[x,y])=>[x*s,y,z]);
    if(!finished) {
      plate(recess,s*.728,.228,0,.051,.083,2.091);
      plate(inside,s*.956,.087,0,.022,.058,2.153);
      plate(bright,s*.928,.212,.014,.025,.019,1.981);
      for(const z of [-.787,-.519,-.252,.096,.403,.716]){
        pad(inside,s*.89,.214,z,.018,.009,'y',8);
      }
    }
    const edge=(y,z)=>mix(sideX(Math.min(y,belt(z)),z),roofWidth(z),
      THREE.MathUtils.clamp((y-belt(z))/(top(z)-.066-belt(z)),0,1));
    const pillar=(points,mat=paint)=>{
      surface(mat,points,[[0,-.047],[0,0],[.13,.007],[.83,.007],[1,0],[1,-.047]],([z0,z1,y],[a,offset])=>{
        const z=mix(z0,z1,a);
        return [s*(edge(y,z)+offset),y,z];
      });
      if(!finished){
        surface(inside,points,[[0,-.043],[.039,-.09],[.137,-.098],[.799,-.098],[.962,-.089],[1,-.043]],([z0,z1,y],[a,offset])=>{
          const z=mix(z0,z1,a);
          return [s*(edge(y,z)+offset),y,z];
        });
        // Recessed reinforcement channel visible from the opposite door.
        surface(recess,points,[.29,.646],([z0,z1,y],a)=>{
          const z=mix(z0,z1,a);
          return [s*(edge(y,z)-.102),y,z];
        });
      }
    };
    const a=[[.902,1.039,.176],[.943,1.044,.262],[.964,1.051,.612],[.921,1.034,.852],
      [.876,.99,.918],[.731,.843,1.067],[.464,.555,1.31],[.355,.464,1.403],[.241,.394,1.445]];
    const b=[[-.212,.018,.154],[-.166,-.011,.233],[-.147,-.037,.356],[-.137,-.034,.888],
      [-.149,-.045,1.287],[-.159,-.044,1.407],[-.207,.003,1.481]];
    const c=[[-1.022,-.863,.161],[-1.036,-.934,.268],[-1.152,-1.032,.539],[-1.364,-1.226,.698],
      [-1.63,-1.379,.843],[-1.672,-1.411,.935],[-1.585,-1.386,1.152],[-1.448,-1.342,1.354],[-1.458,-1.249,1.459]];
    pillar(a);pillar(b,finished?black:paint);pillar(c);
    const d=[[-2.153,-1.893,.93],[-2.103,-1.888,1.027],[-1.829,-1.649,1.248],[-1.599,-1.407,1.427]];
    pillar(d);
    surface(paint,samples(16,-1.659,.396),[[0,0],[.011,.011],[.046,.008],[.059,-.009],[.059,-.042]],(z,[drop,dx])=>
      [s*(roofWidth(z)+dx),top(z)-.063-drop,z]);
    for(const [points,which] of [[a,0],[b,0],[b,1],[c,1]]){
      seam(flange,points.map(p=>[s*edge(p[2],p[which]),p[2],p[which]]),.013);
    }
    if(!finished){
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
    } else {
      // Flush door skins and separate dark glass panes.
      surface(paint,samples(17),[.187,.214,.247,.358,.567,.718,.769,.819,.85,.875,.901,.932],(u,y)=>{
        const left=-.898-.49*THREE.MathUtils.smoothstep(y,.247,.845);
        const z=mix(left,.985,u);
        return [s*(sideX(y,z)+.023),Math.min(y,belt(z)),z];
      });
      surface(glass,samples(7),samples(16),(t,u)=>{
        const z=mix(mix(-1.453,-1.374,t),mix(.992,.383,t),u);
        const y=mix(belt(z)-.001,top(z)-.112,t);
        return [s*(edge(y,z)-.011),y,z];
      });
      for(const z of [-.107,.927]){
        seam(black,samples(7,.211,.89).map(y=>[s*(sideX(y,z)+.025),y,z]),.006);
        plate(flange,s*.999,.754,z-.828,.027,.037,.157);
      }
      plate(black,s*.961,.947,.833,.129,.039,.06);
      plate(paint,s*1.008,.987,.829,.124,.075,.171);
    }
    // Rear quarter glass is open on the stamped shell.
    surface(paint,[-2.135,-1.879,-1.433],[[.895,.944],[.949,.94],[.971,.917]],(z,[y,x])=>[s*x,y,z]);
    if(finished){
      surface(glass,[0,1],samples(7),(u,t)=>{
        const z=mix(mix(-1.956,-1.563,t),mix(-1.362,-1.324,t),u);
        const y=mix(.93,1.376,t);
        return [s*(edge(y,z)-.028),y,z];
      });
    }

    for(const end of sides) {
      const front=end===1, axle=front?1.506:-1.487;
      const centerY=.258, r=.438;
      const around=(angle,radius,x)=>[s*x,centerY+Math.sin(angle)*radius,axle+Math.cos(angle)*radius];
      // Continuous fender lip, flared at the crown and returned into a
      // dark stamped wheel well. The arch is a real opening.
      const angles=samples(22,0,Math.PI);
      const bevel=finished?black:paint;
      surface(bevel,angles,[[r,.785],[r,.986],[r+.013,1.014],[r+.038,1.018],[r+.071,.996]],
        (angle,[radius,x])=>around(angle,radius,x));
      surface(recess,angles,[.685,.81],(angle,x)=>around(angle,r+.004,x));
      surface(recess,angles,[0,r+.011],(angle,radius)=>around(angle,radius,.703));
      plate(recess,s*.704,.159,axle,.033,.202,.887);
      if(!finished){
        surface(inside,angles,[[r-.052,.705],[r-.045,.733],[r-.013,.741],[r,.708]],
          (angle,[radius,x])=>around(angle,radius,x));
        plate(inside,s*.742,.33,axle,.113,.493,.129);
        plate(black,s*.798,.303,axle,.021,.441,.064);
        for(const sign of sides) {
          const z=axle+sign*(r-.008);
          plate(recess,s*.82,.166,z,.25,.213,.048);
          plate(inside,s*.806,.16,z,.067,.127,.057);
        }
      }
      plate(inside,s*.806,.116,axle-.506,.273,.119,.153);
      plate(inside,s*.806,.116,axle+.506,.273,.119,.153);
      const edgeZ=front?2.127:-2.135;
      const base=samples(24,0,Math.PI).map(t=>around(t,r+.071,.996));
      const lo=front?1.001:edgeZ,hi=front?edgeZ:-.993;
      if(hi>base[0][2])base.unshift([s*.94,.258,hi]);
      if(lo<base.at(-1)[2])base.push([s*.94,.258,lo]);
      surface(paint,base,[0,.277,.56,.758,.876,.946,1],([x,y,z],t)=>{
        const a=front?(z-1.004)/1.123:0;
        const h=front ? .873-.025*a-.131*a*a : belt(z);
        return [mix(x,s*.938,t)+s*.021*Math.sin(t*Math.PI),mix(y,h,t),z];
      });
      for(const sign of sides){
        const z0=axle+sign*r,z1=sign===1?hi:lo;
        surface(bevel,[.058,.143,.258],[0,.273,1],(y,u)=>[s*mix(1.001,.943,u),y,mix(z0,z1,u)]);
        if(!finished){
          // Close the vertical edge of the wheel opening with a return, not
          // a flat outline floating in front of the pressed arch.
          surface(inside,[.056,.168,.258],[.707,.916,.992],(y,x)=>[s*x,y,z0-sign*.004]);
          surface(flange,[z0,z1],[.706,.944],(z,x)=>[s*x,.064,z]);
        }
      }
      if(!finished){
        for(let i=1;i<=9;i++){
          const [x,y,z]=around(i*Math.PI/10,r+.042,1.017);
          pad(inside,x,y,z,.014,.01,'x',8);
        }
      }else{
        const tire=geom('crossover-tire',()=>new THREE.LatheGeometry([
          [.222,-.122],[.332,-.122],[.367,-.089],[.376,-.044],[.376,.044],
          [.367,.089],[.332,.122],[.222,.122]
        ].map(p=>new THREE.Vector2(...p)),30));
        mesh(g,tire,black,s*.873,centerY,axle).rotation.z=halfPi;
        pad(bright,s*.873,centerY,axle,.267,.247,'x',32);
        pad(black,s*.997,centerY,axle,.243,.009,'x',32);
        for(let i=0;i<7;i++){
          const a=i*tau/7;
          plate(bright,s*1.001,centerY+.14*Math.cos(a),axle+.14*Math.sin(a),.022,.216,.044).rotation.x=a;
        }
        pad(bright,s*1.014,centerY,axle,.071,.019,'x',20);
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
  face(finished?black:paint,cross,[.141,.264],.001);
  face(bright,cross,[.124,.144]);
  face(paint,cross,[.262,.277]);
  if(finished){
    face(black,cross,[.525,.737],-.018);
    face(paint,cross,[.268,.528]);
    face(headlamp,cross,[.637,.661]);
    face(black,samples(14,-.61,.61),[.201,.288],.002);
  }else{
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
  }
  for(const s of sides){
    const corners=samples(9,.489,1).map(x=>x*s);
    if(finished){
      face(paint,corners,[.278,.509]);
      face(flange,corners,[.514,.653],-.074);
      surface(paint,corners,[0,1],(u,t)=>[.938*u,.497+.059*u*u+.034*t,nose(u)-.013*t]);
      surface(headlamp,corners,[0,1],(u,t)=>[.938*u,.55+.076*u*u+t*.055,nose(u)-.023]);
      plate(black,s*.724,.369,2.258,.057,.156,.018).rotation.z=-s*.184;
    }else{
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
  }
  // Pressed rear wall and sill. The bare liftgate opening exposes the trunk.
  surface(paint,cross,[.056,.167,.51,.736,.957],(u,y)=>[u*.938,y,-2.322+.187*u**4]);
  surface(paint,cross,[0,1],(u,t)=>[u*.938,.957+t*.051*(1-u*u),mix(-2.322+.187*u**4,-2.135-.107*(1-u*u),t)]);
  surface(finished?tail:inside,cross,[.713,.781],(u,y)=>[u*.939,y,-2.332+.187*u**4]);
  if(!finished) {
    for(let i=-4;i<=4;i++)pad(inside,i*.15,.319,-2.318+.187*(i*.15/.938)**4,.025,.021);
  }
  g.position.y=finished ? .118 : -.052;
  batchStatic(root);
  return root;
}
