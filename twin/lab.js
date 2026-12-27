import * as THREE from '../vendor/three.module.min.js';

// University station. The plot and the charge matrix share the pack's 7 × 4 layout.
export function buildLab(g, kit) {
  const {box, rounded, mesh, geom, texture, standard, tube,
    steel, graphite, black, aluminum, white} = kit;
  const violet = standard(0x8660de, .32, .35);
  const lavender = standard(0xbb9efa, .24, .29);
  const copper = standard(0xef9351, .56, .33);
  const pcb = standard(0x157962, .25, .44);
  const led = new THREE.MeshBasicMaterial({color:0x5defff, toneMapped:false});
  const indicator=led.color.clone();
  const bar = (...args) => box(g, ...args);
  const barrel = geom('lab-barrel', () => new THREE.CylinderGeometry(1, 1, 1, 16));
  function round(r, h, material, x, y, z) {
    const fitting = mesh(g, barrel, material, x, y, z);
    fitting.scale.set(r,h,r);
    return fitting;
  }

  // Bench, inset drawers and aluminium display support.
  bar(5.64,.16,2.92,aluminum,-1.1,1.19,-1.29);
  bar(5.68,.09,2.96,white,-1.1,1.313,-1.29);
  for (const x of [-3.16, .98]) {
    bar(1.22,.13,2.42,black,x,.065,-1.3);
    bar(1.31,.98,2.58,graphite,x,.62,-1.3);
    for (let j=0; j<3; j++) {
      bar(1.22,.27,.062,aluminum,x,.315+j*.302,.02);
      bar(.63,.044,.064,black,x,.37+j*.302,.076);
    }
  }
  const display = new THREE.Group();
  display.position.set(-.55,2.93,-1.34);
  display.rotation.order='YXZ';
  display.rotation.set(-.16,.43,0);
  g.add(display);
  bar(1.32,.063,.84,graphite,-.64,1.39,-1.55).rotation.y=.43;
  bar(.41,1.18,.28,steel,-.64,1.97,-1.55).rotation.y=.43;
  rounded(display,4.63,2.31,.23,graphite,0,0,0,.074);
  rounded(display,4.52,2.20,.055,black,0,0,.123,.026);
  const glass = new THREE.MeshBasicMaterial({map:texture(drawScope,768,360),toneMapped:false});
  mesh(display,new THREE.PlaneGeometry(4.38,2.056),glass,0,0,.155);
  box(display,.3,.02,.02,led,1.86,-1.088,.16);
  // A light cursor scans the scope without redrawing its texture.
  const cursor=mesh(display,new THREE.PlaneGeometry(.022,1.8),
    new THREE.MeshBasicMaterial({color:0xcefbff,transparent:true,opacity:.85,depthWrite:false}),0,0,.16);
  cursor.castShadow=false;

  // Compact bench supply with two output leads to the test fixture.
  rounded(g,.92,.91,1.26,white,-3.35,1.815,-.58,.056);
  for (const y of [1.63,2]) {
    bar(.74,.316,.074,graphite,-3.35,y,.06);
    bar(.29,.096,.02,led,-3.48,y,.105);
    round(.087,.095,steel,-3.135,y,.135).rotation.x=Math.PI/2;
  }
  for (const [i,material] of [black,violet].entries()) {
    tube(g,[[-3.135,1.63+.37*i,.18],[-3.135,1.57+.38*i,.4],
      [-3.14,.69,1.2+.36*i],[-2.85,.53,1.65+.36*i],[-2.23,1,1.69+.36*i]],.045,material);
  }

  // Open test cart. The low front lip exposes the cylindrical sleeves.
  for (const x of [-1.93,1.99]) for (const z of [.68,2.45]) {
    round(.135,.11,black,x,.146,z).rotation.z=Math.PI/2;
    bar(.152,.29,.19,steel,x,.307,z);
  }
  bar(4.62,.19,2.27,graphite,.03,.456,1.566);
  bar(4.58,.097,2.21,aluminum,.03,.599,1.566);
  bar(4.44,.066,2.08,black,.03,.68,1.566);
  bar(4.58,.15,.079,white,.03,.739,2.655);
  bar(4.58,.61,.09,graphite,.03,.951,.492);
  for (const x of [-2.21,1.13,2.263]) bar(.105,.62,2.12,steel,x,.957,1.566);
  for (let i=0; i<7; i++) {
    const x = -1.902+i*.464;
    for (let j=0; j<4; j++) {
      const z = .849+j*.478;
      round(.212,.889,(i+j)%3 ? violet : lavender,x,1.159,z);
      round(.193,.039,aluminum,x,1.62,z);
      round(.116,.05,graphite,x,1.658,z);
      round(.079,.052,copper,x,1.702,z);
    }
    bar(.099,.033,1.474,copper,x,1.737,1.566);
    if (i<6) bar(.467,.033,.099,copper,x+.232,1.737,i%2 ? .849 : 2.283);
  }

  // Raised battery-management board, chip legs and balancing resistors.
  for (const x of [1.305,2.071]) for (const z of [.788,2.346]) round(.042,.716,copper,x,1.068,z);
  bar(.954,.082,1.862,pcb,1.689,1.462,1.566);
  for (const z of [1.141,1.919]) {
    bar(.376,.084,.42,black,1.686,1.548,z);
    for (let j=0; j<6; j++) bar(.478,.025,.03,steel,1.686,1.521,z-.17+.068*j);
  }
  for (let i=0; i<9; i++) {
    bar(.111,.044,.078,copper,1.314,1.536,.793+.19*i);
    bar(.124,.063,.094,white,2.054,1.543,.793+.19*i);
  }
  for (const [i,material] of [copper,black].entries()) {
    const z = .849+1.434*i;
    tube(g,[[.882,1.74,z],[1.11,1.807,z],[1.314,1.56,z]],.028,material);
  }

  // Stacked compute sleds with heat vents on the exposed side.
  bar(1.52,.18,1.78,black,3,.091,-1.446);
  bar(1.6,3.02,1.86,graphite,3,1.684,-1.446);
  bar(1.65,.092,1.91,aluminum,3,3.234,-1.446);
  for (const x of [2.263,3.737]) bar(.129,3.007,.095,steel,x,1.68,-.486);
  for (let i=0; i<8; i++) {
    const y = .419+.352*i;
    bar(1.28,.295,.156,black,3,y,-.452);
    bar(.78,.074,.054,steel,2.85,y,-.367);
    for (let j=0;j<3;j++) bar(.046,.077,.035,(i+j)%3 ? led : violet,3.346+.092*j,y,-.356);
    bar(.038,.152,1.24,black,3.813,y,-1.429);
  }
  bar(.062,2.86,.073,violet,3.806,1.671,-.627);
  tube(g,[[2.853,.407,-.442],[2.891,.315,-.13],[2.739,.133,.4],
    [2.665,.174,1.35],[2.396,.852,1.592],[2.232,1.042,1.592]],.069,black);
  return t=>{
    const phase=(t*.23)%1;
    cursor.position.x=-2.05+phase*2.72;
    cursor.material.opacity=Math.min(.9,phase*16,(1-phase)*16);
    led.color.copy(indicator).multiplyScalar(.72+Math.sin(t*3.3)*.26);
  };
}

function drawScope(c,w,h) {
  c.fillStyle='#0a1024';
  c.fillRect(0,0,w,h);
  c.fillStyle='#1c2b50';
  for (let x=24;x<506;x+=32) c.fillRect(x,20,2,h-40);
  for (let y=20;y<=340;y+=32) c.fillRect(24,y,482,2);
  c.lineJoin='round';
  for (const [i,color] of ['#be94ff','#4cdffb'].entries()) {
    c.strokeStyle=c.shadowColor=color;
    c.lineWidth=8;
    c.shadowBlur=17;
    c.beginPath();
    for (let x=0;x<=480;x++) {
      const wave= Math.sin(.041*x+i*1.42)*Math.cos(.009*x+.23)+.21*Math.sin(.185*x);
      c.lineTo(x+24,154+50*i+wave*91);
    }
    c.stroke();
  }
  c.shadowBlur=0;
  for (let i=0;i<7;i++) {
    const x=538+30*i;
    for (let j=0;j<4;j++) {
      c.fillStyle=(i+j)%3 ? '#7e67df' : '#c6a8ff';
      c.fillRect(x,21+j*33,21,24);
    }
    const charge=90+23*Math.cos(1.24*i)+i*6;
    c.fillStyle='#26395b';
    c.fillRect(x,168,21,169);
    c.fillStyle='#61ddfa';
    c.fillRect(x,337-charge,21,charge);
  }
}
