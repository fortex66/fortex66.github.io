import * as THREE from '../vendor/three.module.min.js';

// Repeat 11 m structural bays. Keep all building services above the moving
// equipment and leave the full width of the centre aisle unobstructed.
export function buildWorks(root,kit,extra=0) {
  const more=extra*11,midpoint=-20-more/2;
  const {geom,mesh,texture,standard,steel,shell,trim,light,orange,black}=kit;
  const hall=new THREE.Group();
  hall.name='Assembly hall';
  root.add(hall);
  const cube=geom('hall-section',()=>new THREE.BoxGeometry(1,1,1));
  function beam(width,height,depth,material,x,y,z) {
    const p=mesh(hall,cube,material,x,y,z);
    p.scale.set(width,height,depth);
    return p;
  }
  const zinc=standard(0x9aaabc,.46,.33);
  const slate=standard(0x526779,.38,.4);
  const navy=standard(0x15324f,.42,.31);
  const rail=standard(0x1c5796,.47,.32);
  const safety=standard(0xf6b525,.21,.42);
  const rod=geom('hall-pipe',()=>new THREE.CylinderGeometry(1,1,1,10));
  function pipe(r,length,m,x,y,z) {
    const p=mesh(hall,rod,m,x,y,z);
    p.rotation.x=Math.PI/2;
    p.scale.set(r,length,r);
  }

  // Utility trolleys hang outside the moving tooling envelope. A festoon
  // carries the feed between the fixed stop and the sliding hose reel.
  function balancer(side,z) {
    const x=side*5.58;
    const loop=geom('hall-festoon',()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      [0,0,0],[0,-.52,.055],[0,-.65,.255],[0,-.52,.465],[0,0,.52]
    ].map(p=>new THREE.Vector3(...p))),12,.026,5));
    for(let i=0;i<4;i++){
      const stop=z+i*.52;
      beam(.23,.205,.162,trim,x,6.07,stop);
      if(i<3)mesh(hall,loop,black,x,6.016,stop);
    }
    beam(.31,.21,.56,safety,x,5.942,z);
    beam(.12,.83,.105,zinc,x,5.54,z);
    beam(.16,.24,.18,trim,x,5.085,z);
    // Flanged reel, rubber pendant and spring return line.
    for(const [dx,r,d,m] of [[0,.265,.26,black],[-.144,.313,.059,safety],
      [.144,.313,.059,safety],[-.182,.162,.044,trim],[-.21,.085,.034,zinc]]){
      const disk=mesh(hall,rod,m,x+side*dx,4.84,z);
      disk.rotation.z=Math.PI/2;disk.scale.set(r,d,r);
    }
    const coil=geom('hall-coil',()=>{
      const helix=[];
      for(let j=0;j<=54;j++)helix.push(new THREE.Vector3(.084*Math.sin(j*Math.PI/3),
        -j*.022,.084*Math.cos(j*Math.PI/3)));
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix),72,.019,5);
    });
    beam(.08,.65,.07,black,x,4.46,z+.22);
    mesh(hall,coil,rail,x,4.17,z+.136);
    beam(.044,1.69,.041,trim,x,3.661,z+.136);
    beam(.131,.414,.135,safety,x,2.765,z+.136);
    beam(.155,.114,.153,black,x,2.924,z+.136);
    beam(.067,.153,.052,trim,x-side*.063,2.751,z+.145);
    beam(.142,.077,.142,trim,x,2.552,z+.136);
  }

  // Bake fine seams and falloff into the large surfaces. The short-axis
  // ceiling ribs soften to a neutral grey as the roof recedes.
  function finish(draw,width,height,repeatX=1,repeatY=1) {
    const map=texture(draw,width,height);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(repeatX,repeatY);
    return new THREE.MeshBasicMaterial({map,toneMapped:false});
  }
  const panel=geom('hall-panel',()=>new THREE.PlaneGeometry());
  function sheet(w,h,m,x,y,z,yaw=0) {
    const p=mesh(hall,panel,m,x,y,z);
    p.rotation.y=yaw;
    p.scale.set(w,h,1);
    return p;
  }
  const cladding=finish(wallPanels,512,512,6+extra);
  const endWall=finish(wallPanels,512,512,4);
  // The underside repeats between trusses. Mirror a half span across the
  // centre line to register the light pools with both rows of fixtures.
  const ceiling=finish(decking,1024,256,2,(72+more)/5.5);
  ceiling.map.wrapS=THREE.MirroredRepeatWrapping;
  const webPanel=finish(runwayWeb,512,64);
  const lens=finish(diffuser,64,512);
  // Leave a physical opening under the lintel. The camera and the finished
  // vehicle pass through the same doorway into the yard.
  for(const s of [-1,1])sheet(19.3,10,endWall,s*13.35,5,-55.99-more);
  beam(7.41,4.5,.115,slate,0,7.75,-55.92-more);
  sheet(46,72+more,ceiling,0,9.995,midpoint).rotation.x=Math.PI/2;
  for (const side of [-1,1]) {
    sheet(72+more,10,cladding,side*22.99,5,midpoint,-side*Math.PI/2);
    for (const y of [1.04,4.57,8.07]) beam(.16,.143,71.92+more,slate,side*22.86,y,midpoint);
  }

  // A folded steel sectional door at the far end of the main aisle.
  for (const x of [-17.3,-9.8,9.8,17.3]) {
    const width=5.51;
    beam(width,5.9,.15,trim,x,2.952,-55.88-more);
    beam(width-.42,5.48,.123,slate,x,2.748,-55.741-more);
    for (let k=1;k<10;k++) beam(width-.46,.048,.032,trim,x,k*.544,-55.674-more);
    beam(width-.5,.58,.054,black,x,2.945,-55.653-more);
    for(let k=-2;k<=2;k++)beam(width*.151,.426,.039,zinc,x+k*width*.174,2.94,-55.61-more);
    beam(width-.1,.279,.411,navy,x,5.653,-55.508-more);
    beam(width*.45,.096,.118,light,x,5.64,-55.291-more);
    for (const s of [-1,1]) beam(.12,1.23,.126,safety,x+s*(width/2-.1),.619,-55.689-more);
  }

  // Open-web roof girders, alternating full portal frames and lighter
  // secondary trusses. The diagonal members meet at the two steel chords.
  const columns=Array.from({length:7+extra},(_,i)=>10.5-i*11);
  for (let i=0;i<13+extra*2;i++) {
    const z=10.5-i*5.5;
    const web=i%2?.073:.099;
    // Rolled flanges catch the edge light while the inset web stays dark.
    for (const y of [8.724,9.784]) {
      beam(45.7,.134,web*1.65,slate,0,y,z);
      for(const s of [-1,1])beam(45.7,.031,web*2.62,zinc,0,y+.079*s,z);
    }
    for(const x of [-4.5,-1.5,1.5,4.5]){
      beam(.478,.265,.037,slate,x,8.778,z+web*1.31+.014);
      for(const dx of [-.161,.161])beam(.048,.048,.025,steel,x+dx,8.733,z+web*1.31+.041);
    }
    const pitch=45/30;
    for (let n=0;n<30;n++) {
      const x=-22.5+(n+.5)*pitch;
      beam(Math.hypot(pitch,1.06),web,web,slate,x,9.253,z).rotation.z=(n%2?-1:1)*Math.atan2(1.06,pitch);
      if (n%2) beam(web,1.065,web*1.21,zinc,x-pitch/2,9.252,z);
    }
  }
  for(const side of [-1,1]) {
    // Rolled stanchions, base shoes, steel cap plates and pale enamel webs.
    // On ROAD, move the inner columns between the machines and support
    // the runway from the outside so neither line is hidden from the aisle.
    const inner=extra?8.38:6.15;
    for(const z of columns)for(const x of [inner,15,22]){
      const cx=x*side;
      beam(.732,.17,.778,trim,cx,.088,z);
      beam(.588,.501,.577,slate,cx,.391,z);
      beam(.452,8.33,.429,x===inner?shell:zinc,cx,4.634,z);
      for(const s of [-1,1])beam(.504,8.24,.034,zinc,cx,4.681,z+s*.224);
      beam(.654,.203,.633,slate,cx,8.551,z);
      beam(.053,7.82,.064,trim,cx-side*.231,4.565,z-.107);
      if(x===inner) {
        beam(.062,4.53,.064,steel,cx-side*.24,2.896,z+.063);
        beam(.071,.442,.288,trim,cx-side*.261,1.46,z);
        beam(.078,.108,.248,orange,cx-side*.267,1.53,z);
        if(extra){
          beam(2.01,.174,.394,slate,cx-side*.91,4.886,z);
          beam(1.74,.133,.157,zinc,cx-side*.88,4.548,z).rotation.z=-side*.41;
        }else{
          beam(1.10,.174,.394,slate,cx+side*.383,4.886,z);
          beam(.996,.133,.157,zinc,cx+side*.498,4.548,z).rotation.z=side*.645;
        }
      }
    }
    // Blue motor runway and pneumatic supply lines over the fenced cells.
    const runway=side*6.81;
    beam(.193,.377,71.22+more,rail,runway,5.214,midpoint);
    for(const y of [5.012,5.41])beam(.388,.078,71.31+more,navy,runway,y,midpoint);
    beam(.026,.022,71.31+more,zinc,runway-side*.188,5.025,midpoint);
    beam(.127,.073,71.32+more,steel,runway,5.474,midpoint);
    pipe(.079,71.29+more,zinc,side*7.2,5.065,midpoint);
    pipe(.053,71.29+more,black,side*7.2,5.264,midpoint);
    for(let j=0;j<26+extra*4;j++){
      const z=14.625-j*2.75;
      beam(.268,.367,.064,navy,runway,5.219,z);
      // Reuse one painted panel between stiffeners. Recessed fasteners and
      // contact shading stay legible without modelling thousands of bolts.
      if(j<25+extra*4)sheet(2.686,.32,webPanel,runway-side*.102,5.211,z-1.375,-side*Math.PI/2);
      beam(.366,.055,.111,zinc,side*7.132,4.999,z);
      beam(.059,.362,.073,trim,side*7.276,5.151,z);
    }

    if(side>0){
      for(const y of [5.635,5.923])beam(.051,.04,26.17+more,safety,runway-.12,y,-7.625-more/2);
      for(let i=0;i<=20+Math.floor(more/1.304);i++)beam(.048,.45,.048,safety,runway-.12,5.714,5.436-i*1.304);
    }
    // Service headers along the roof. Cable trays are suspended from alternate
    // crossbeams; white diffusers repeat in perspective down the whole hall.
    const spine=side*5.46;
    for(const y of [8.78,9.725])beam(.132,.099,71.84+more,slate,spine,y,midpoint);
    for(let j=0;j<39+extra*6;j++){
      const z=-55.53-more+(j+.5)*11/6;
      beam(.067,.073,2.04,zinc,spine,9.25,z).rotation.x=j%2?.476:-.476;
    }
    for (const [x,y,r,m] of [[4.52,8.361,.121,slate],[4.86,8.42,.072,steel],
      [8.04,8.298,.145,zinc],[8.411,8.347,.104,trim],[17.16,8.346,.115,slate]]) {
      pipe(r,71.74+more,m,x*side,y,midpoint);
    }
    for (const x of [1.58,5.82,10.36,18.42]) {
      const cx=side*x;
      beam(.13,.13,71.83+more,slate,cx,8.033,midpoint);
      for(let j=0;j<13+extra*2;j++){
        const z=10.5-j*5.5;
        beam(.051,.646,.06,zinc,cx,8.35,z);
        beam(.349,.104,3.074,trim,cx,7.926,z+1.52);
        beam(.32,.086,3.025,zinc,cx,7.833,z+1.52);
        beam(.279,.046,2.964,light,cx,7.786,z+1.52);
        sheet(.284,2.981,lens,cx,7.756,z+1.52).rotation.x=Math.PI/2;
      }
    }
    for(const z of columns)for(const x of [4.68,8.23,17.16]){
      beam(.942,.064,.069,slate,x*side,8.13,z);
      for(const dx of [-.428,.428])beam(.054,.544,.054,zinc,x*side+dx,8.403,z);
    }
    if(extra){
      // A busway, cable tray and lighter tool rail run underneath the
      // ceiling services, leaving the taller glass-handling bridges free.
      const length=71.6+more;
      const railX=side*5.58;
      beam(.104,.207,length,safety,railX,6.31,midpoint);
      for(const y of [6.187,6.433])beam(.293,.057,length,y===6.187?trim:safety,railX,y,midpoint);
      beam(.61,.064,length,slate,side*4.9,6.69,midpoint);
      for(const x of [4.61,5.19])beam(.047,.151,length,zinc,side*x,6.78,midpoint);
      for(const [x,m] of [[4.73,black],[4.9,rail],[5.07,trim]])pipe(.078,length,m,side*x,6.814,midpoint);
      for(let i=0;i<13+extra*2;i++){
        const z=10.5-i*5.5;
        for(const x of [4.32,5.58])beam(.055,2.04,.063,zinc,side*x,7.63,z);
        beam(1.49,.106,.145,slate,side*4.96,6.606,z);
        beam(.27,.164,.241,navy,railX,6.523,z);
      }
      for(let i=0;i<6+extra;i++){
        // Park the retractable cables between stops, clear of both displays.
        if(i<5+extra&&i%3===(side<0?0:1))balancer(side,8.1-i*11+4.96);
      }
    }
  }

  // Cantilevered control room over the right-hand line, set back from the
  // nearest column so the operator can see the glazing from the main aisle.
  const glass=finish(reflections,512,256,4);
  glass.transparent=true;
  glass.opacity=.34;
  glass.depthWrite=false;
  const monitor=finish(controlDisplay,256,128);
  const mid=-2.5;
  beam(9.56,.208,17.97,navy,17.10,4.738,mid);
  beam(.127,.436,18.01,navy,12.323,4.8,mid);
  beam(.142,.037,17.98,zinc,12.311,4.999,mid);
  beam(8.351,.286,17.976,navy,17.698,7.825,mid);
  beam(8.355,.122,17.981,slate,17.7,8.03,mid);
  beam(.157,2.937,17.961,slate,21.754,6.249,mid);
  beam(.156,.309,17.972,trim,13.63,4.961,mid);
  sheet(17.93,2.603,glass,13.59,6.382,mid,-Math.PI/2);
  for(let i=0;i<=15;i++){
    const z=mid-8.97+i*1.196;
    beam(.185,2.682,.073,navy,13.62,6.37,z);
    beam(.062,1.047,.053,safety,12.338,5.51,z);
  }
  for(const y of [5.424,5.999])beam(.054,.051,17.995,safety,12.327,y,mid);
  for(const z of [-6,5]){
    beam(.1,3.937,.093,zinc,12.524,6.754,z);
    for(const y of [5.023,8.541])beam(.174,.231,.144,navy,12.524,y,z);
  }
  for(const side of [-1,1]) {
    const z=mid+side*8.957;
    sheet(8.14,2.849,glass,17.707,6.263,z,side===1?0:Math.PI);
    beam(8.212,.294,.112,trim,17.694,4.97,z);
    for(let k=0;k<7;k++) beam(.079,2.701,.095,navy,14.782+1.144*k,6.347,z);
    for(const y of [5.424,5.999]) beam(1.326,.055,.06,safety,12.992,y,z);
  }

  // Real consoles behind the windows give a second layer of parallax. The
  // raster is shared by all screens, including the larger supervisory board.
  for(const x of [15.76,19.95]) {
    beam(1.043,.116,15.956,zinc,x,5.676,mid);
    beam(.487,.807,15.773,slate,x+.176,5.233,mid);
    for(let i=0;i<6;i++){
      const z=mid+(i-2.5)*2.698;
      beam(.144,.566,.131,trim,x+.02,5.996,z);
      beam(.118,.791,1.438,navy,x,6.317,z);
      sheet(1.327,.686,monitor,x-.068,6.32,z,-Math.PI/2);
      beam(.383,.064,1.865,light,x-.264,7.645,z);
    }
  }
  for(let j=-2;j<=2;j++) {
    const z=mid+j*3.2;
    beam(.163,1.356,2.555,black,21.612,6.462,z);
    sheet(2.456,1.258,monitor,21.519,6.462,z,-Math.PI/2);
  }
  for(let k=-2;k<=2;k++){
    beam(9.484,.086,.254,slate,17.083,4.604,mid+k*3.517);
    beam(.229,.058,2.073,light,13.046,4.597,mid+k*3.517+1.172);
  }
  // Overhead service lights are the light source. Never let the roof black
  // out the entire floor in the directional shadow capture.
  hall.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  kit.batchStatic(hall);
  return buildDoor(root,kit,-55.75-more,slate,zinc,safety);
}

// Eleven half-metre insulated sections follow a curved track above the light
// booth. Sample the track by arc length so the joints stay together even on
// the quarter-turn and the door reverses cleanly on an interrupted departure.
function buildDoor(root,kit,z,slate,zinc,safety){
  const {box,steel,black,trim,light}=kit;
  const frame=new THREE.Group();
  root.add(frame);
  const height=5.5,radius=.94,bend=radius*Math.PI/2;
  for(const s of [-1,1]){
    box(frame,.24,5.64,.32,trim,s*3.773,2.82,z);
    box(frame,.09,5.51,.045,steel,s*3.677,2.76,z+.15);
    box(frame,.27,1.25,.37,safety,s*3.773,.628,z);
    for(const y of [.32,.88])box(frame,.276,.115,.38,black,s*3.773,y,z);
    for(let i=0;i<9;i++){
      const a=(i+.5)*Math.PI/18;
      box(frame,.135,bend/9+.01,.12,zinc,s*3.744,height+radius*Math.sin(a),
        z+radius*(1-Math.cos(a))).rotation.x=a;
    }
    box(frame,.127,.114,5.68,zinc,s*3.744,height+radius,z+radius+2.84);
    for(const d of [1.25,5.6])box(frame,.053,2.2,.053,steel,s*3.744,7.54,z+d);
  }
  box(frame,7.82,.418,.215,trim,0,5.71,z+.225);
  box(frame,4.96,.073,.07,light,0,5.725,z+.348);
  frame.traverse(o=>{o.castShadow=false;});
  kit.batchStatic(frame);
  const shutter=new THREE.Group();
  shutter.name='Dispatch shutter';
  shutter.position.z=z;root.add(shutter);
  const pane=new THREE.Group();
  box(pane,7.431,.503,.114,trim);
  box(pane,7.39,.473,.131,slate);
  for(const s of [-1,1]){
    box(pane,7.37,.022,.014,zinc,0,.227,s*.067);
    for(const x of [-3.421,-1.396,1.396,3.421])box(pane,.068,.093,.019,steel,x,-.192,s*.07);
  }
  const windowPane=pane.clone();
  for(const s of [-1,1]){
    box(windowPane,7.27,.412,.023,black,0,0,s*.079);
    for(let k=-2;k<=2;k++)box(windowPane,1.238,.313,.028,zinc,k*1.385,0,s*.095);
  }
  for(const piece of [pane,windowPane]){
    if(kit.batchEnamel)kit.batchEnamel(piece);
    else kit.batchStatic(piece);
  }
  for(let i=0;i<11;i++)shutter.add((i===5?windowPane:pane).clone());
  function door(open){
    const travel=THREE.MathUtils.clamp(open,0,1)*(height+bend);
    for(let i=0;i<shutter.children.length;i++){
      const part=shutter.children[i],distance=travel+(i+.5)*.5-height;
      const a=THREE.MathUtils.clamp(distance/radius,0,Math.PI/2);
      part.position.y=height+Math.min(0,distance)+radius*Math.sin(a);
      part.position.z=radius*(1-Math.cos(a))+Math.max(0,distance-bend);
      part.rotation.x=a;
    }
  }
  // The exterior elevation and apron use this same shutter datum.
  door.z=z;
  door(0);
  return door;
}

function wallPanels(c,w,h) {
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#1a293a');
  shade.addColorStop(.31,'#53677a');
  shade.addColorStop(.83,'#354659');
  shade.addColorStop(1,'#1e2a39');
  c.fillStyle=shade;
  c.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=16){
    c.fillStyle=x%64?'#12233854':'#112236b0';
    c.fillRect(x,0,3,h);
    c.fillStyle='#e6f0ff35';
    c.fillRect(x+3,0,2,h);
  }
  c.fillStyle='#142439';
  c.fillRect(0,91,w,141);
  for(let j=0;j<12;j++){
    const glass=c.createLinearGradient(0,96,0,225);
    glass.addColorStop(0,'#6889a4');
    glass.addColorStop(.56,j%3?'#a5bdd1':'#90aec5');
    glass.addColorStop(1,'#4b6683');
    c.fillStyle=glass;
    c.fillRect(j*w/12+2,96,w/12-4,129);
  }
  c.fillStyle='#2d4157';
  c.fillRect(0,148,w,5);
  c.fillRect(0,188,w,5);
}

function decking(c,w,h) {
  // Coordinates in metres from the ridge and from the first cross truss.
  // The profile, lifted folds and fasteners all share a mipmapped surface.
  c.translate(w,h);c.scale(-w/23,-h/5.5);
  for(let i=0;i<92;i++){
    const x=i*.25;
    const rib=c.createLinearGradient(x,0,x+.25,0);
    rib.addColorStop(0,'#111e2e');rib.addColorStop(.13,'#1b2839');
    rib.addColorStop(.21,'#526377');rib.addColorStop(.32,'#36495e');
    rib.addColorStop(.83,'#2b3b50');rib.addColorStop(1,'#111e2e');
    c.fillStyle=rib;c.fillRect(x,0,.261,5.5);
  }
  for(const y of [.18,2.75,5.32]){
    c.fillStyle='#0c162664';c.fillRect(0,y-.034,23,.068);
    c.fillStyle='#adcae347';c.fillRect(0,y-.033,23,.016);
    for(let x=.145;x<23;x+=.5){
      c.fillStyle='#0b1528';c.fillRect(x-.026,y-.029,.062,.067);
      c.fillStyle='#9ab4d5';c.fillRect(x-.026,y-.029,.04,.038);
    }
  }
  // Soft reflected light above the luminaires and occlusion from roof
  // steel. Wrap the light tails at the truss so the tiling is seamless.
  for(const x of [1.58,5.82,10.36,18.42])for(const y of [-3.98,1.52,7.02]){
    const g=c.createRadialGradient(x,y,0,x,y,2.76);
    g.addColorStop(0,'#aad4ff45');g.addColorStop(.5,'#77a5d522');g.addColorStop(1,'#77a5d500');
    c.fillStyle=g;c.fillRect(0,0,23,5.5);
  }
  for(const x of [4.72,5.46,8.21,17.16]){
    const g=c.createLinearGradient(x-.53,0,x+.53,0);
    g.addColorStop(0,'#06122600');g.addColorStop(.5,'#06122687');g.addColorStop(1,'#06122600');
    c.fillStyle=g;c.fillRect(x-.53,0,1.06,5.5);
  }
  const shade=c.createLinearGradient(0,0,0,5.5);
  shade.addColorStop(0,'#030b19ec');shade.addColorStop(.11,'#030b1900');
  shade.addColorStop(.89,'#030b1900');shade.addColorStop(1,'#030b19ec');
  c.fillStyle=shade;c.fillRect(0,0,23,5.5);
}

function runwayWeb(c,w,h) {
  const blue=c.createLinearGradient(0,0,0,h);
  blue.addColorStop(0,'#08203b');blue.addColorStop(.4,'#225383');
  blue.addColorStop(.87,'#2c669e');blue.addColorStop(1,'#173a61');
  c.fillStyle=blue;c.fillRect(0,0,w,h);
  for(const end of [0,w]){
    c.save();c.translate(end,0);if(end)c.scale(-1,1);
    const shadow=c.createLinearGradient(0,0,52,0);
    shadow.addColorStop(0,'#020913ad');shadow.addColorStop(1,'#02091300');
    c.fillStyle=shadow;c.fillRect(0,0,52,h);
    c.fillStyle='#5a81ac';c.fillRect(32,6,2,h-12);
    c.fillStyle='#0c2a4c';c.fillRect(34,6,2,h-12);
    for(const y of [16,h-16]){
      c.fillStyle='#07162b';c.fillRect(10,y-4,12,12);
      c.fillStyle='#577da2';c.fillRect(10,y-6,10,10);
      c.fillStyle='#adc9da';c.fillRect(10,y-6,10,3);
    }
    c.restore();
  }
}

function diffuser(c,w,h) {
  c.fillStyle='#273949';c.fillRect(0,0,w,h);
  const opal=c.createLinearGradient(0,0,w,0);
  opal.addColorStop(0,'#aac6dd');opal.addColorStop(.16,'#f0faff');
  opal.addColorStop(.5,'#ffffff');opal.addColorStop(.84,'#f0faff');
  opal.addColorStop(1,'#aac6dd');
  c.fillStyle=opal;c.fillRect(0,8,w,h-16);
  c.fillStyle='#aec9db';
  for(const y of [h/3,2*h/3])c.fillRect(0,y,w,3);
}

function reflections(c,w,h) {
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#152233');
  shade.addColorStop(.28,'#6989a7');
  shade.addColorStop(1,'#10283e');
  c.fillStyle=shade;
  c.fillRect(0,0,w,h);
  for(let i=-1;i<4;i++){
    c.fillStyle='#d8f5ffbb';
    c.fillRect(i*136+23,39,92,5);
    c.fillStyle='#afccdf88';
    c.fillRect(i*136+16,87,54,3);
  }
}

function controlDisplay(c,w,h) {
  c.fillStyle='#2968ad';
  c.fillRect(0,0,w,h);
  c.fillStyle='#bdeaff';
  c.fillRect(11,11,128,6);
  c.fillStyle='#69c8ff';
  for(let i=0;i<9;i++)c.fillRect(12+i*11,106-(i*23%58),7,9+i*23%58);
  c.strokeStyle='#b9fbfa';
  c.lineWidth=4;
  c.beginPath();
  for(let i=0;i<110;i++)c.lineTo(130+i,75+22*Math.sin(i*.08)+10*Math.cos(i*.24));
  c.stroke();
}
