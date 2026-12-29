import * as THREE from '../vendor/three.module.min.js';

// Rear utilities sit in the service aisle beyond the safety mesh. Share the
// same small set of fittings across all cells for the static geometry pass.
export function buildServices(group, kit, {index,era}) {
  const {geom, mesh, box, graphite, black, steel, aluminum, cobalt, glow} = kit;
  const lab = era==='undergraduate';
  const pump = era==='automation';
  const top = lab ? 1.67 : 2.15;
  const railZ = -3.48;
  const branch = index % 2 ? -1.42 : .81;
  const cabinet = index % 2 ? 1.33 : -1.76;
  const block = (...args) => box(group, ...args);
  const cylinder = geom('service-cylinder', () => new THREE.CylinderGeometry(1, 1, 1, 12));
  function pipe(x, y, z, radius, length, axis, material) {
    const fitting = mesh(group, cylinder, material, x, y, z);
    fitting.scale.set(radius, length, radius);
    if (axis === 'x') fitting.rotation.z = Math.PI / 2;
    if (axis === 'z') fitting.rotation.x = Math.PI / 2;
  }

  // Cantilever supports, cable ladder and two longitudinal headers.
  for (const x of [-2.91, 0, 2.91]) {
    block(.32, .08, .51, graphite, x, .04, -3.68);
    block(.12, top + .13, .14, graphite, x, (top + .13) / 2, -3.68);
    block(.11, .09, .8, steel, x, top + .105, -3.72);
    block(.083, .43, .33, graphite, x, top - .11, -3.55);
  }
  for (const z of [-4.04, -3.6]) block(6.46, .14, .04, steel, 0, top + .22, z);
  for (let i = -6; i <= 6; i++) block(.055, .04, .42, graphite, i * .5, top + .17, -3.82);
  pipe(0, top + .231, -3.91, .062, 6.46, 'x', black);
  pipe(0, top + .214, -3.76, .04, 6.46, 'x', cobalt);
  pipe(0, top, railZ, .072, 6.46, 'x', steel);
  pipe(0, top - .21, railZ, .049, 6.46, 'x', lab ? graphite : cobalt);
  for (const x of [-3.15, 3.15, branch]) pipe(x, top, railZ, .096, .14, 'x', graphite);

  // One isolator enclosure per bay, with a louvred door and inspection light.
  const h = lab ? 1.14 : 1.75;
  block(1.19, .14, .86, black, cabinet, .07, -2.94);
  block(1.14, h, .77, graphite, cabinet, .14 + h / 2, -2.96);
  for (const side of [-1, 1]) {
    block(.55, h - .04, .04, aluminum, cabinet + side * .284, .14 + h / 2, -2.56);
    block(.03, .23, .053, black, cabinet + side * .055, .13 + h / 2, -2.523);
    for (let i = 0; i < 5; i++) {
      block(.34, .022, .021, graphite, cabinet + side * .285, .31 + i * .049, -2.534);
    }
  }
  block(1.19, .066, .88, steel, cabinet, h + .17, -2.95);
  block(.62, .026, .026, glow, cabinet, h + .142, -2.49);

  // A flanged take-off turns down into the local equipment.
  const elbow = geom('service-elbow', () => new THREE.TorusGeometry(.18, .057, 8, 6, Math.PI / 2));
  const dropZ = -2.79;
  const inlet = pump ? .58 : lab ? .82 : 1.16;
  pipe(branch, top, (railZ + dropZ - .18) / 2, .057, dropZ - .18 - railZ, 'z', steel);
  mesh(group, elbow, steel, branch, top - .18, dropZ - .18).rotation.y = -Math.PI / 2;
  pipe(branch, (top - .18 + inlet) / 2, dropZ, .057, top - .18 - inlet, 'y', steel);
  const valveY = inlet + .28;
  pipe(branch, valveY, dropZ, .086, .2, 'y', graphite);
  pipe(branch, valveY, dropZ + .11, .027, .22, 'z', steel);
  block(.32, .041, .052, cobalt, branch + .105, valveY, dropZ + .22);

  if (pump) {
    // End-suction pump, motor jacket and raised discharge flange.
    block(1.88, .13, .86, graphite, branch + .32, .065, dropZ);
    block(1.64, .11, .58, steel, branch + .35, .18, dropZ);
    pipe(branch, .42, dropZ, .27, .35, 'x', cobalt);
    pipe(branch, .69, dropZ, .13, .064, 'y', aluminum);
    pipe(branch - .31, .42, dropZ, .089, .39, 'x', steel);
    pipe(branch - .49, .42, dropZ, .145, .06, 'x', graphite);
    pipe(branch + .29, .42, dropZ, .14, .26, 'x', steel);
    pipe(branch + .765, .42, dropZ, .217, .72, 'x', graphite);
    for (let i = 0; i < 7; i++) pipe(branch + .45 + i * .09, .42, dropZ, .24, .044, 'x', cobalt);
    block(.25, .12, .23, graphite, branch + .8, .68, dropZ);
  } else {
    // Pneumatic preparation manifold or a low laboratory instrument shelf.
    for (const dx of [-.7, .7]) block(.08, inlet, .52, graphite, branch + dx, inlet / 2, dropZ);
    block(1.59, .08, .76, steel, branch, inlet, dropZ);
    if (lab) block(1.42, .07, .65, steel, branch, .275, dropZ);
    for (const dx of [-.38, 0, .38]) {
      const x = branch + dx;
      if (lab) {
        block(.34, .46, .54, aluminum, x, .54, dropZ);
        block(.27, .19, .024, black, x, .61, dropZ + .27);
        block(.15, .021, .018, glow, x, .61, dropZ + .29);
      } else {
        block(.325, .22, .35, graphite, x, .995, dropZ);
        pipe(x, .625, dropZ, .125, .54, 'y', aluminum);
        pipe(x, .36, dropZ, .13, .083, 'y', cobalt);
        pipe(x, 1, dropZ + .196, .093, .07, 'z', black);
        pipe(x, 1, dropZ + .234, .072, .01, 'z', steel);
      }
    }
  }
}
