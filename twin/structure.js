import * as THREE from '../vendor/three.module.min.js';

// A single perimeter frame encloses the three bays. Keep the front open and
// all overhead structure in the service strip behind the machines.
export function buildStructure(g, kit) {
  const {box, mesh, geom, texture, standard, steel, graphite, black, aluminum} = kit;
  const beam = (...args) => box(g, ...args);
  const paint = standard(0x253d52,.54,.31);
  const panel = standard(0x344859,.38,.56);
  const enamel = standard(0xe6962d,.32,.34);
  const zinc = standard(0x61778b,.84,.32);
  const lamp = new THREE.MeshBasicMaterial({color:0xe2f4ff,toneMapped:false});
  const glazing = new THREE.MeshBasicMaterial({map:texture(frostedGlass,512,128),toneMapped:false});
  const stock = geom('building-cylinder',()=>new THREE.CylinderGeometry(1,1,1,12));
  function pipe(r, length, material, x, y, z, axis='x') {
    const part=mesh(g,stock,material,x,y,z);
    part.scale.set(r,length,r);
    if(axis==='x')part.rotation.z=Math.PI/2;
    if(axis==='z')part.rotation.x=Math.PI/2;
  }

  // Insulated cladding, a concrete kick panel and a folded parapet cap.
  beam(32.23,5.25,.19,graphite,0,2.628,-7.065);
  beam(32.19,.53,.275,panel,0,.269,-6.881);
  beam(32.21,.067,.314,zinc,0,.566,-6.869);
  beam(32.35,.14,.544,paint,0,5.271,-6.918);
  beam(32.37,.046,.594,zinc,0,5.361,-6.896);
  const posts=[-15.91,-10.4,-5.2,0,5.2,10.4,15.91];
  for (let i=1;i<posts.length;i++) {
    const span=posts[i]-posts[i-1];
    const cx=(posts[i]+posts[i-1])/2;
    const width=span-.31;
    beam(width,2.814,.06,panel,cx,1.981,-6.951);
    for (let n=-6;n<=6;n++) {
      beam(.059,2.77,.074,paint,cx+n*width/13,1.993,-6.892);
    }
    // Real mullions throw a shadow on the frosted polycarbonate.
    beam(width+.082,1.752,.122,black,cx,4.317,-6.931);
    mesh(g,geom('clerestory-'+width,()=>new THREE.PlaneGeometry(width,1.53)),
      glazing,cx,4.333,-6.852);
    for (let j=-2;j<=2;j++) beam(.046,1.58,.092,graphite,cx+j*width/6,4.331,-6.798);
    beam(width+.026,.052,.08,paint,cx,4.589,-6.774);
    for (const y of [3.497,5.131]) beam(width+.051,.098,.21,zinc,cx,y,-6.782);

    // Subtle pools of task lighting below the steel runway.
    const x=cx+(i%2?.42:-.42);
    beam(2.28,.12,.316,black,x,4.388,-5.642);
    beam(2.17,.072,.264,lamp,x,4.315,-5.598);
    for (const dx of [-.89,.89]) beam(.066,.219,.117,steel,x+dx,4.525,-5.64);
  }

  // I-section posts with cantilevered corbels carrying a continuous rail.
  for (const x of posts) {
    beam(.506,.124,.647,graphite,x,.066,-6.697);
    beam(.112,5.126,.385,paint,x,2.667,-6.751);
    for (const z of [-6.918,-6.54]) beam(.372,5.168,.078,paint,x,2.66,z);
    beam(.058,5.01,.025,zinc,x-.125,2.68,-6.495);
    beam(.286,.201,1.128,graphite,x,5.127,-6.055);
    beam(.172,.154,1.162,paint,x,4.784,-6.061).rotation.x=-.629;
    beam(.325,.277,.133,zinc,x,5.081,-5.517);
    beam(.15,.74,.257,graphite,x,2.64,-6.399);
    for (const y of [2.35,2.91]) beam(.091,.072,.566,zinc,x,y,-6.261);
  }
  beam(32.11,.392,.146,paint,0,4.824,-5.634);
  for (const y of [4.605,5.011]) beam(32.135,.068,.45,zinc,0,y,-5.63);
  beam(32.105,.052,.031,enamel,0,4.706,-5.549);

  // Supply and return headers, clamp collars, and a pair of downcomers.
  for (const [y,r,material] of [[2.476,.074,enamel],[2.676,.051,aluminum],[2.807,.036,steel]]) {
    pipe(r,32.035,material,0,y,-6.117);
    for(const x of posts) pipe(r+.028,.105,graphite,x,y,-6.117);
  }
  for(const side of [-1,1]) {
    const x=side*5.73;
    pipe(.061,2.43,enamel,x,1.257,-6.117,'y');
    for (const y of [.116,1.674,2.463]) pipe(.091,.121,graphite,x,y,-6.117,'y');
    pipe(.041,.186,steel,x,1.674,-5.972,'z');
    beam(.286,.043,.049,enamel,x,1.674,-5.878);

    // Short side returns. The lower wall stops at the cut, leaving an open
    // triangular steel frame in silhouette above it.
    const end=side*15.923;
    beam(.15,1.105,4.381,panel,end,.561,-4.407);
    beam(.198,.064,4.465,zinc,end,1.126,-4.411);
    beam(.283,5.259,.316,paint,end,2.636,-2.334);
    beam(.476,.138,.434,graphite,end,.073,-2.334);
    beam(.328,.207,4.504,paint,end,5.222,-4.402);
    beam(.358,.057,4.523,zinc,end,5.35,-4.405);
    for(const sign of [-1,1]) {
      beam(.086,.148,3.175,zinc,end+sign*.044,3.158,-4.427).rotation.x=sign*.69;
    }
    for(const y of [1.966,4.458]) beam(.209,.147,4.219,graphite,end,y,-4.44);
    for(const dz of [-.952,.952]) {
      beam(.119,.094,1.435,lamp,end-side*.135,4.437,-4.39+dz);
    }
    for(let j=0;j<9;j++) beam(.105,.944,.057,paint,end-side*.102,.567,-2.806-.415*j);
  }

  // Chain hoist parked at one end of the centre bay.
  const hoistX=3.31;
  for(const dx of [-.39,.39]) {
    pipe(.123,.197,black,hoistX+dx,4.761,-5.361,'z');
    pipe(.072,.062,steel,hoistX+dx,4.761,-5.248,'z');
    beam(.183,.507,.115,enamel,hoistX+dx,4.577,-5.411);
  }
  beam(1.172,.257,.498,enamel,hoistX,4.391,-5.525);
  pipe(.19,.799,graphite,hoistX,4.196,-5.522);
  for(const dx of [-.37,.37]) pipe(.208,.085,zinc,hoistX+dx,4.196,-5.522);
  for(const dx of [-.088,.088]) pipe(.017,1.204,black,hoistX+dx,3.457,-5.481,'y');
  beam(.292,.253,.194,enamel,hoistX,2.873,-5.481);
  pipe(.071,.061,graphite,hoistX,2.861,-5.37,'z');
  mesh(g,geom('gantry-hook',()=>new THREE.TorusGeometry(.121,.036,8,20,Math.PI*1.62)),
    steel,hoistX,2.643,-5.481).rotation.z=1.48;
}

function frostedGlass(c,w,h) {
  // Opaque light transmission baked into a small reusable map. This also
  // keeps the mobile view free of transparent sorting and blending passes.
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#47657d');
  sky.addColorStop(.38,'#9cbcd2');
  sky.addColorStop(.83,'#6a8ba7');
  sky.addColorStop(1,'#3b586f');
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
