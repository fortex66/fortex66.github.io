import * as THREE from '../vendor/three.module.min.js';

// A single perimeter frame encloses the production line. Keep the front open
// and reserve the service strip behind the machines for overhead equipment.
export function buildStructure(g, kit) {
  const {box, mesh, geom, texture, standard, steel, graphite, black, aluminum} = kit;
  const beam = (...args) => box(g, ...args);
  const paint = standard(0x294760,.54,.31);
  const panel = standard(0x384e62,.38,.56);
  const enamel = standard(0xe6962d,.32,.34);
  const zinc = standard(0x61778b,.84,.32);
  const lamp = new THREE.MeshBasicMaterial({color:0xf3fbff,toneMapped:false});
  const glazing = new THREE.MeshBasicMaterial({map:texture(frostedGlass,512,128),toneMapped:false});
  const stock = geom('building-cylinder',()=>new THREE.CylinderGeometry(1,1,1,12));
  function pipe(r, length, material, x, y, z, axis='x') {
    const part=mesh(g,stock,material,x,y,z);
    part.scale.set(r,length,r);
    if(axis==='x')part.rotation.z=Math.PI/2;
    if(axis==='z')part.rotation.x=Math.PI/2;
  }

  // Insulated cladding, a concrete kick panel and a folded parapet cap.
  beam(37.43,5.25,.19,graphite,0,2.628,-8.365);
  beam(37.39,.53,.275,panel,0,.269,-8.181);
  beam(37.41,.067,.314,zinc,0,.566,-8.169);
  beam(37.55,.14,.544,paint,0,5.271,-8.218);
  beam(37.57,.046,.594,zinc,0,5.361,-8.196);
  const stations=[-14.5,-9.25,-4,1.25,6.5,11.75];
  const posts=[-18.5,...stations.map(x=>x+2.625),18.5];
  for (let i=1;i<posts.length;i++) {
    const span=posts[i]-posts[i-1];
    const cx=(posts[i]+posts[i-1])/2;
    const width=span-.31;
    beam(width,2.814,.06,panel,cx,1.981,-8.251);
    for (let n=-6;n<=6;n++) {
      beam(.059,2.77,.074,paint,cx+n*width/13,1.993,-8.192);
    }
    // Real mullions throw a shadow on the frosted polycarbonate.
    beam(width+.082,1.752,.122,black,cx,4.317,-8.231);
    mesh(g,geom('clerestory-'+width,()=>new THREE.PlaneGeometry(width,1.53)),
      glazing,cx,4.333,-8.152);
    for (let j=-2;j<=2;j++) beam(.046,1.58,.092,graphite,cx+j*width/6,4.331,-8.098);
    beam(width+.026,.052,.08,paint,cx,4.589,-8.074);
    for (const y of [3.497,5.131]) beam(width+.051,.098,.21,zinc,cx,y,-8.082);
  }
  for (const x of stations) {
    // Paired diffusers, with the front edge visible at a high camera angle.
    beam(3.18,.12,.336,black,x,4.388,-6.942);
    beam(3.08,.099,.327,lamp,x,4.315,-6.887);
    beam(.044,.105,.34,zinc,x,4.311,-6.888);
    for (const dx of [-1.26,1.26]) beam(.066,.219,.117,steel,x+dx,4.525,-6.94);
  }

  // I-section posts with cantilevered corbels carrying a continuous rail.
  for (const x of posts) {
    beam(.506,.124,.647,graphite,x,.066,-7.997);
    beam(.112,5.126,.385,paint,x,2.667,-8.051);
    for (const z of [-8.218,-7.84]) beam(.372,5.168,.078,paint,x,2.66,z);
    beam(.058,5.01,.025,zinc,x-.125,2.68,-7.795);
    beam(.286,.201,1.128,graphite,x,5.127,-7.355);
    beam(.172,.154,1.162,paint,x,4.784,-7.361).rotation.x=-.629;
    beam(.325,.277,.133,zinc,x,5.081,-6.817);
    beam(.15,1.15,.257,graphite,x,2.837,-7.699);
    for (const y of [2.35,2.91,3.337]) beam(.091,.072,.684,zinc,x,y,-7.493);
  }
  beam(37.31,.392,.146,paint,0,4.824,-6.934);
  for (const y of [4.605,5.011]) beam(37.335,.068,.45,zinc,0,y,-6.93);
  beam(37.305,.052,.031,enamel,0,4.706,-6.849);

  // Power bus above the compressed-air and coolant headers.
  beam(37.26,.193,.269,paint,0,3.163,-7.248);
  for (const y of [3.065,3.261]) beam(37.29,.035,.294,steel,0,y,-7.244);
  for (const x of posts) beam(.147,.255,.339,graphite,x,3.163,-7.244);
  for (const [y,r,material] of [[2.476,.074,enamel],[2.676,.051,aluminum],[2.807,.036,steel]]) {
    pipe(r,37.235,material,0,y,-7.417);
    for(const x of posts) pipe(r+.028,.105,graphite,x,y,-7.417);
  }
  // Three tap-off boxes feed paired switchgear cabinets. Dropped conduits
  // sit forward of the pipes so the pipe rack stays clear in elevation.
  for (const x of [-16.12,-5.62,4.88]) {
    beam(.579,.345,.321,zinc,x,3.151,-7.058);
    beam(.437,.235,.05,paint,x,3.155,-6.878);
    beam(.188,.04,.028,lamp,x,3.174,-6.843);
    beam(1.661,.156,.83,graphite,x,.081,-7.394);
    beam(1.614,1.925,.732,panel,x,1.103,-7.395);
    beam(1.647,.069,.776,zinc,x,2.084,-7.381);
    for (const sign of [-1,1]) {
      const cx=x+sign*.391;
      pipe(.044,.956,black,x+sign*.128,2.521,-7.065,'y');
      for (const y of [2.167,2.924]) pipe(.064,.117,steel,x+sign*.128,y,-7.065,'y');
      beam(.747,1.835,.053,aluminum,cx,1.11,-7.005);
      beam(.063,.311,.074,black,cx-sign*.276,1.158,-6.954);
      beam(.433,.181,.037,graphite,cx,1.781,-6.967);
      beam(.241,.045,.027,lamp,cx,1.786,-6.939);
      for(let j=0;j<5;j++)beam(.434,.028,.032,paint,cx,.397+.064*j,-6.967);
    }
  }

  for(const side of [-1,1]) {
    const x=side*10.87;
    pipe(.061,2.43,enamel,x,1.257,-7.417,'y');
    for (const y of [.116,1.674,2.463]) pipe(.091,.121,graphite,x,y,-7.417,'y');
    pipe(.041,.186,steel,x,1.674,-7.272,'z');
    beam(.286,.043,.049,enamel,x,1.674,-7.178);

    // Shortened returns stop well behind both ends of the conveyor.
    const end=side*18.5;
    beam(.15,1.105,3.225,panel,end,.561,-6.353);
    beam(.198,.064,3.31,zinc,end,1.126,-6.351);
    beam(.283,5.259,.316,paint,end,2.636,-4.783);
    beam(.476,.138,.434,graphite,end,.073,-4.783);
    beam(.328,.207,3.438,paint,end,5.222,-6.332);
    beam(.358,.057,3.456,zinc,end,5.35,-6.328);
    for(const sign of [-1,1]) {
      beam(.086,.148,3.81,zinc,end+sign*.044,3.211,-6.363).rotation.x=sign*.686;
    }
    for(const y of [1.966,4.458]) beam(.209,.147,3.105,graphite,end,y,-6.372);
    for(const dz of [-.725,.725]) {
      beam(.119,.103,1.253,lamp,end-side*.135,4.437,-6.369+dz);
    }
    for(let j=0;j<7;j++) beam(.105,.944,.057,paint,end-side*.102,.567,-5.191-.385*j);
  }

  // Park the hoist over the service end, clear of the station lights.
  const hoistX=15.38;
  for(const dx of [-.39,.39]) {
    pipe(.123,.197,black,hoistX+dx,4.761,-6.661,'z');
    pipe(.072,.062,steel,hoistX+dx,4.761,-6.548,'z');
    beam(.183,.507,.115,enamel,hoistX+dx,4.577,-6.711);
  }
  beam(1.172,.257,.498,enamel,hoistX,4.391,-6.825);
  pipe(.19,.799,graphite,hoistX,4.196,-6.822);
  for(const dx of [-.37,.37]) pipe(.208,.085,zinc,hoistX+dx,4.196,-6.822);
  for(const dx of [-.088,.088]) pipe(.017,1.204,black,hoistX+dx,3.457,-6.781,'y');
  beam(.292,.253,.194,enamel,hoistX,2.873,-6.781);
  pipe(.071,.061,graphite,hoistX,2.861,-6.67,'z');
  mesh(g,geom('gantry-hook',()=>new THREE.TorusGeometry(.121,.036,8,20,Math.PI*1.62)),
    steel,hoistX,2.643,-6.781).rotation.z=1.48;
}

function frostedGlass(c,w,h) {
  // Opaque light transmission baked into a small reusable map. This also
  // keeps the mobile view free of transparent sorting and blending passes.
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#557894');
  sky.addColorStop(.38,'#c1e1f8');
  sky.addColorStop(.83,'#87aac9');
  sky.addColorStop(1,'#496d8c');
  c.fillStyle=sky;
  c.fillRect(0,0,w,h);
  for(let i=0;i<6;i++) {
    const x=i*w/6;
    c.fillStyle=['#1d395232','#f0fbff14','#1d395222'][i%3];
    c.fillRect(x,0,w/6,h);
    c.fillStyle='#d4f1ff9e';
    c.fillRect(x+4,6,2,h-10);
  }
  for(let x=0;x<w;x+=6) {
    c.fillStyle='#c6e1fb2e';
    c.fillRect(x,0,2,h);
  }
}
