import * as THREE from '../vendor/three.module.min.js';

// A shallow colour field gives the clarifier a deep rim, reflected skylight
// and ripples without an extra scene pass or a remotely loaded texture.
function settlingWater() {
  const size = 256, pixels = new Uint8Array(size * size * 4);
  const clamp = n => Math.min(1, Math.max(0, n));
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + .5) / (size / 2) - 1;
    const z = 1 - (Math.floor(i / size) + .5) / (size / 2);
    const r = Math.sqrt(x*x + z*z);
    const wave = .014 * Math.sin(24*x - 9*z) + .007 * Math.cos(44*z + 8*x);
    const ripples = Math.cos(94 * (r + wave)) + Math.sin(138*z + 73*x + 210*wave);
    const depth = clamp((1 - r) * 6) * clamp((r - .12) * 6);
    const light = clamp(.48 + .35*z - .18*x + .065*ripples);
    const glint = .7 * clamp(3.2 * (ripples - 1.58)) * clamp(1 - Math.abs(z - .34));
    // The service bridge is radial and faces the back right of the basin.
    const shade = x > 0 ? .60 + .40 * clamp((Math.abs(z + .7*x + .055) - .06) * 10) : 1;
    const k = (.53 + .47*depth) * shade;
    pixels[i*4] = Math.min(255, (4 + 25*light + 236*glint)*k);
    pixels[i*4+1] = Math.min(255, (97 + 122*light + 119*glint)*k);
    pixels[i*4+2] = Math.min(255, (188 + 57*light + 76*glint)*k);
    pixels[i*4+3] = 255;
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return new THREE.MeshBasicMaterial({map, toneMapped:false});
}

// Long vertical highlights on the rolled steel are softer than those on
// the polished pipework. A 512-byte strip supplies both tank reflections.
function stainless() {
  const strip = new Uint8ClampedArray(128 * 4);
  for (let i=0; i<128; i++) {
    const x = i/127;
    const band = (center, width) => Math.exp(-(((x-center)/width)**2));
    const v = 64 + 60*x + 70*band(.03,.028) + 142*band(.275,.14)
      + 33*band(.31,.03) + 118*band(.83,.053) + 32*band(.91,.034);
    strip.set([v*.927,v,v*1.08,255],i*4);
  }
  const map = new THREE.DataTexture(new Uint8Array(strip.buffer),128,1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return new THREE.MeshMatcapMaterial({matcap:map, toneMapped:false});
}

export function buildWaterworks(g, kit, moving) {
  const {mesh, geom, box, standard, steel, graphite, white, cobalt} = kit;
  const navy = standard(0x16334a,.46,.35);
  const bronze = standard(0xff7614,.24,.33);
  const safety = standard(0xffb914,.18,.31);
  const brushed = standard(0xc1d1db,.68,.36);
  const porcelain = standard(0xf0ecdf,.18,.48);
  const water = settlingWater();
  const vessel = stainless();

  // All pipes and fittings share a small set of cylinder meshes.
  function barrel(parent, mat, x, y, z, r, h, axis='y', n=16) {
    const shape = geom('water-cylinder-'+n, () => new THREE.CylinderGeometry(1,1,1,n));
    const part = mesh(parent,shape,mat,x,y,z);
    part.scale.set(r,h,r);
    if (axis === 'x') part.rotation.z = Math.PI/2;
    if (axis === 'z') part.rotation.x = Math.PI/2;
    return part;
  }
  function turned(mat,x,z,profile,segments=44) {
    const sections = profile.map(([r,y]) => new THREE.Vector2(r,y));
    return mesh(g,new THREE.LatheGeometry(sections,segments),mat,x,0,z);
  }
  function pipe(points,r,mat=steel) {
    // Use tangent elbows so long straight sections stay parallel to the floor.
    const nodes = points.map(point => new THREE.Vector3(...point));
    const path = new THREE.CurvePath();
    let from = nodes[0];
    for (let i=1; i<nodes.length-1; i++) {
      const joint = nodes[i], next = nodes[i+1];
      const radius = Math.min(r*2,from.distanceTo(joint)*.46,next.distanceTo(joint)*.46);
      const a = from.clone().sub(joint).setLength(radius).add(joint);
      const b = next.clone().sub(joint).setLength(radius).add(joint);
      path.add(new THREE.LineCurve3(from,a));
      path.add(new THREE.QuadraticBezierCurve3(a,joint,b));
      from = b;
    }
    path.add(new THREE.LineCurve3(from,nodes.at(-1)));
    mesh(g,new THREE.TubeGeometry(path,Math.ceil(path.getLength()*6),r,12,false),mat);
  }
  function wheel(x,y,z) {
    barrel(g,navy,x,y,z,.181,.31,'x');
    for(const sign of [-1,1]) barrel(g,steel,x+sign*.168,y,z,.199,.048,'x');
    barrel(g,steel,x,y+.225,z,.069,.25);
    barrel(g,bronze,x,y+.378,z,.065,.056);
    const rim = geom('valve-wheel',()=>new THREE.TorusGeometry(.183,.028,5,22));
    mesh(g,rim,bronze,x,y+.377,z).rotation.x = Math.PI/2;
    for(const angle of [0,Math.PI/2]) box(g,.35,.023,.023,bronze,x,y+.376,z).rotation.y=angle;
  }

  // A weir and annular trough surround the settling basin. Keep the near
  // side open to sightlines and place the radial bridge on the far quadrant.
  const cx=1.42, cz=.75;
  barrel(g,navy,cx,.11,cz,2.005,.22,'y',64);
  turned(porcelain,cx,cz,[[1.953,.179],[1.957,.227],[1.957,1.076],[1.954,1.102]],64);
  turned(cobalt,cx,cz,[[1.963,.274],[1.963,.419]],64);
  turned(steel,cx,cz,[[1.975,1.059],[1.975,1.138],[1.941,1.15],[1.805,1.15],[1.794,1.123],[1.794,.88]],64);
  turned(white,cx,cz,[[1.947,1.146],[1.947,1.176],[1.794,1.176],[1.794,1.137]],64);
  turned(navy,cx,cz,[[1.72,1.021],[1.72,1.091],[1.683,1.091],[1.683,1.012]],64);
  const surface=mesh(g,new THREE.CircleGeometry(1.805,72),water,cx,1.04,cz);
  surface.rotation.x=-Math.PI/2;
  surface.castShadow=false;
  for(let i=0;i<16;i++) {
    const angle=i*Math.PI/8;
    const sx=Math.sin(angle), sz=Math.cos(angle);
    box(g,.077,.838,.08,brushed,cx+sx*1.954,.636,cz+sz*1.954).rotation.y=angle;
    box(g,.081,.042,.081,graphite,cx+sx*1.869,1.187,cz+sz*1.869).rotation.y=angle;
  }

  // Centre feed drum and compact gearbox over the scraper shaft.
  barrel(g,cobalt,cx,1.07,cz,.38,.17,'y',36);
  barrel(g,white,cx,1.184,cz,.397,.065,'y',36);
  barrel(g,steel,cx,1.292,cz,.19,.17);
  barrel(g,graphite,cx,1.385,cz,.278,.087);
  barrel(g,white,cx,1.512,cz,.238,.198,'y',28);
  barrel(g,safety,cx,1.643,cz,.244,.086,'y',28);
  barrel(g,graphite,cx,1.718,cz,.131,.067);
  const bridge=new THREE.Group();
  bridge.position.set(cx,0,cz);
  bridge.rotation.y=.612;
  g.add(bridge);
  box(bridge,2.132,.073,.404,navy,1.232,1.334,0);
  for(let i=0;i<20;i++) box(bridge,.078,.036,.36,brushed,.256+i*.104,1.386,0);
  for(const z of [-.181,.181]) {
    for(const y of [1.565,1.728]) box(bridge,2.03,.039,.039,safety,1.255,y,z);
    for(let i=0;i<5;i++) box(bridge,.036,.422,.036,safety,.252+i*.50,1.53,z);
    box(bridge,.077,1.32,.078,navy,2.212,.66,z);
    box(bridge,.146,.063,.136,steel,2.212,.032,z);
  }
  // Access ladder at the outside end and a low skimmer on the opposite radius.
  for(let i=0;i<7;i++) box(bridge,.055,.054,.346,safety,2.247,.176+i*.168,0);
  // The skimmer turns below the fixed service bridge.
  const skimmer=new THREE.Group();
  skimmer.position.set(cx,0,cz);
  moving.add(skimmer);
  box(skimmer,1.369,.066,.077,steel,-1.017,1.107,0).castShadow=false;
  for(let i=0;i<5;i++) box(skimmer,.051,.101,.195,white,-.496-i*.264,1.079,0).castShadow=false;

  // Paired pressure vessels. Dished heads and separate steel ferrules keep
  // the silhouettes legible even when seen from the full map.
  function filter(x,z,r,h) {
    const roof=h-.428;
    barrel(g,navy,x,.115,z,r+.036,.23,'y',48);
    turned(vessel,x,z,[[r-.04,.202],[r,.269],[r,roof]],48);
    turned(steel,x,z,[[r,roof],[r*.98,roof+.089],[r*.90,roof+.157],
      [r*.73,roof+.224],[r*.43,roof+.284],[0,roof+.301]],48);
    for(const y of [.295,1.023,roof-.238,roof]) {
      turned(steel,x,z,[[r,y-.042],[r+.028,y-.032],[r+.028,y+.032],[r,y+.042]],48);
    }
    turned(navy,x,z,[[r+.009,roof-.205],[r+.009,roof-.031]],48);
    barrel(g,navy,x,roof+.316,z,.272,.077,'y',24);
    barrel(g,brushed,x,roof+.388,z,.238,.073,'y',24);
    const gauge=new THREE.Group();
    gauge.position.set(x,0,z);
    gauge.rotation.y=.53;
    g.add(gauge);
    box(gauge,.189,1.38,.088,navy,0,1.728,r+.019);
    box(gauge,.106,1.26,.045,white,0,1.729,r+.073);
    box(gauge,.078,.832,.032,cobalt,0,1.517,r+.111);
    for (const y of [1.098,2.357]) box(gauge,.178,.071,.084,safety,0,y,r+.083);
  }
  filter(-2.802,-1.534,1.013,3.862);
  filter(-2.734,.83,.91,3.222);
  pipe([[-2.802,3.814,-1.534],[-2.802,4.122,-1.534],
    [-2.734,4.122,.83],[-2.734,3.167,.83]],.114);
  for(const z of [-.87,.16])barrel(g,navy,-2.77,4.122,z,.154,.089,'z');

  // Steel access deck between the filters and basin with safety-yellow rails.
  box(g,.667,.109,4.696,navy,-1.327,2.012,-.371);
  for(let i=0;i<27;i++)box(g,.564,.026,.127,brushed,-1.326,2.083,-2.587+i*.17);
  for (const x of [-1.607,-1.048]) {
    for(let i=0;i<7;i++)box(g,.043,.591,.043,safety,x,2.368,-2.655+.76*i);
    for(const y of [2.349,2.648])box(g,.042,.043,4.633,safety,x,y,-.387);
    for(const z of [-2.598,-.439,1.814])box(g,.078,1.98,.078,graphite,x,.99,z);
    box(g,.059,2.132,.048,safety,x,1.076,1.957);
  }
  for(let i=0;i<10;i++)box(g,.56,.056,.066,steel,-1.327,.17+i*.191,1.955);

  // Return line and handwheels facing the visitor. A second header feeds a
  // small pair of finned pump motors on their own skid behind the basin.
  pipe([[-2.734,.688,1.62],[-2.734,.688,2.47],[-.47,.688,2.47],[-.47,.688,.887],[.058,.688,.887]],.131);
  wheel(-1.385,.688,2.47);
  for (const x of [-2.137,-.744]) box(g,.136,.56,.213,graphite,x,.28,2.47);
  box(g,3.737,.151,1.223,navy,1.051,.076,-2.121);
  box(g,3.686,.058,1.21,brushed,1.051,.18,-2.121);
  pipe([[-1.942,.728,-1.533],[-1.338,.728,-1.533],
    [-1.338,.728,-2.51],[3.516,.728,-2.51],[3.516,.728,-1.075],[2.388,.728,-1.075],[2.388,.728,-.744]],.114);
  wheel(1.012,.728,-2.51);
  for (const x of [.024,1.998]) {
    box(g,.732,.106,.779,graphite,x,.258,-1.981);
    barrel(g,white,x,.575,-1.981,.32,.546,'y',28);
    barrel(g,steel,x,.852,-1.981,.345,.106,'y',28);
    barrel(g,cobalt,x,1.225,-1.981,.259,.664,'y',24);
    for(let i=0;i<10;i++){
      const angle=i*Math.PI*.2;
      box(g,.041,.55,.073,cobalt,x+.254*Math.sin(angle),1.214,-1.981+.254*Math.cos(angle)).rotation.y=angle;
    }
    barrel(g,graphite,x,1.561,-1.981,.276,.091,'y',24);
    barrel(g,steel,x,.728,-2.327,.117,.387,'z');
    barrel(g,navy,x,.728,-2.527,.181,.257,'x');
  }
  return t=>{
    skimmer.rotation.y=.612+t*.22;
    water.map.offset.set(.006*Math.sin(t*1.2),.009*Math.sin(t*.65));
  };
}
