import * as THREE from '../vendor/three.module.min.js';

// All dimensions are in metres, in the local frame of the workcell.
const tau = 2 * Math.PI;

// Keep each rigid link independently movable while submitting a single draw
// per material. The solids here are untextured; the hose remains deformable.
function assemble(link, mesh) {
  const groups = new Map();
  for (const child of link.children) {
    if (!child.isMesh) continue;
    if (!groups.has(child.material)) groups.set(child.material, []);
    groups.get(child.material).push(child);
  }
  for (const [material, pieces] of groups) {
    if (pieces.length < 2) continue;
    let vertices = 0, indices = 0;
    for (const { geometry: g } of pieces) {
      vertices += g.attributes.position.count;
      indices += g.index?.count ?? g.attributes.position.count;
    }
    const out = new THREE.BufferGeometry();
    const position = new THREE.BufferAttribute(new Float32Array(3 * vertices), 3);
    const normal = new THREE.BufferAttribute(new Float32Array(3 * vertices), 3);
    const index = new THREE.BufferAttribute(new Uint16Array(indices), 1);
    const v = new THREE.Vector3(), n = new THREE.Matrix3();
    let offset = 0, cursor = 0;
    for (const piece of pieces) {
      piece.updateMatrix();
      n.getNormalMatrix(piece.matrix);
      const g = piece.geometry, p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(piece.matrix);
        position.setXYZ(offset + i, v.x, v.y, v.z);
        v.fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(n);
        normal.setXYZ(offset + i, v.x, v.y, v.z);
      }
      const count = g.index?.count ?? p.count;
      for (let i = 0; i < count; i++) index.array[cursor++] = offset + (g.index ? g.index.getX(i) : i);
      offset += p.count;
      link.remove(piece);
    }
    out.setAttribute('position', position);
    out.setAttribute('normal', normal);
    out.setIndex(index);
    mesh(link, out, material);
  }
}

// Tapered, rounded castings built from filleted rectangular cross sections.
// The part's Y axis follows the line between the two rotary bearings.
function casting(profile) {
  const positions = [], indices = [];
  const segments = 4, count = 4 * (segments + 1);
  for (const [y, width, depth, radius] of profile) {
    const start = positions.length / 3;
    for (let corner = 0; corner < 4; corner++) {
      const dx = (width / 2 - radius) * (corner === 0 || corner === 3 ? 1 : -1);
      const dz = (depth / 2 - radius) * (corner < 2 ? 1 : -1);
      for (let i = 0; i <= segments; i++) {
        const angle = (corner + i / segments) * Math.PI / 2;
        positions.push(dx + Math.cos(angle) * radius, y, dz + Math.sin(angle) * radius);
      }
    }
    if (start) {
      for (let i = 0; i < count; i++) {
        const a = start + i, b = start + (i + 1) % count;
        indices.push(a - count, a, b, a - count, b, b - count);
      }
    }
  }
  // Duplicate cap vertices to give machined shoulders a crisp edge.
  for (const end of [false, true]) {
    const row = (end ? profile.length - 1 : 0) * count;
    const start = positions.length / 3;
    positions.push(...positions.slice(3 * row, 3 * (row + count)));
    for (let i = 1; i < count - 1; i++) {
      if (end) indices.push(start, start + i + 1, start + i);
      else indices.push(start, start + i, start + i + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Flexible conduit anchored at the elbow, forearm and tool. Re-use one buffer
// and its frames, including during the full extension of the pick cycle.
function conduit(base, mesh, material) {
  const points = Array.from({length: 7}, () => new THREE.Vector3());
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', .48);
  const steps = 176, sides = 10;
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(3 * (steps + 1) * sides), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  const indices = [], circle = [];
  for (let j = 0; j < sides; j++) circle.push([Math.cos(tau * j / sides), Math.sin(tau * j / sides)]);
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + (j + 1) % sides;
      indices.push(a, b, a + sides, a + sides, b, b + sides);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position', position);
  const cable = mesh(base, geometry, material);
  cable.name = 'Tool conduit';
  const center = new THREE.Vector3(), tangent = new THREE.Vector3();
  const u = new THREE.Vector3(), v = new THREE.Vector3();
  return (ex, ey, wx, wy) => {
    points[0].set(ex + .16, ey + .02, -.08);
    points[1].set(ex + .045, ey + .32, -.04);
    points[2].set(ex - .25, ey + .33, .065);
    points[3].set((ex + wx) / 2, (ey + wy) / 2 + .28, .17);
    points[4].set(wx + .23, wy + .35, .22);
    points[5].set(wx, wy + .17, .24);
    points[6].set(wx, wy - .135, .24);
    v.set(0, 0, 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      curve.getPoint(t, center);
      curve.getTangent(t, tangent);
      u.crossVectors(v, tangent).normalize();
      v.crossVectors(tangent, u);
      const r = i % 2 ? .052 : .045;
      for (let j = 0; j < sides; j++) {
        const [x, y] = circle[j];
        position.setXYZ(i * sides + j,
          center.x + r * (x * u.x + y * v.x),
          center.y + r * (x * u.y + y * v.y),
          center.z + r * (x * u.z + y * v.z));
      }
    }
    geometry.computeVertexNormals();
    position.needsUpdate = true;
    geometry.computeBoundingSphere();
  };
}

export function buildArm(parent, kit) {
  const { mesh, geom, box, white, steel, black, graphite, aluminum, amber, texture } = kit;
  const baseX = .98, baseZ = -.46, padY = 1;
  const targetX = -.38, targetZ = .65, fixtureY = 1.22;
  const reach = Math.hypot(baseX - targetX, targetZ - baseZ);
  const linkA = 1.23, linkB = 1.49, shoulderY = .52;
  const makeGroup = (frame, name, x = 0, y = 0, z = 0) => {
    const group = new THREE.Group();
    group.name = name;
    group.position.set(x, y, z);
    frame.add(group);
    return group;
  };
  const axis = makeGroup(parent, 'Pick arm', baseX, padY, baseZ);
  axis.rotation.y = Math.atan2(targetZ - baseZ, baseX - targetX);
  const base = makeGroup(axis, 'Pedestal');
  const lower = makeGroup(axis, 'Shoulder', 0, shoulderY);
  const upper = makeGroup(axis, 'Forearm');
  const tool = makeGroup(axis, 'Gripper', -reach);
  const wrist = makeGroup(tool, 'Wrist signal', -.12, -.21, .12);
  const billet = makeGroup(parent, 'Housing', targetX, fixtureY, targetZ);
  const part = makeGroup(billet, 'Part sensor', -.13, .31, .1);

  function turned(node, material, radius, length, x, y, z, radial = 32, top = radius) {
    const g = geom(`turned:${radius}:${length}:${radial}:${top}`,
      () => new THREE.CylinderGeometry(top, radius, length, radial));
    return mesh(node, g, material, x, y, z);
  }
  function face(node, material, radius, length, x, y, z, radial) {
    const m = turned(node, material, radius, length, x, y, z, radial);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function block(node, material, w, h, d, r, x, y, z) {
    const profile = [[0, w-r, d-r, r/2], [r/2, w, d, r],
      [h-r/2, w, d, r], [h, w-r, d-r, r/2]];
    const g = geom(`tool-block:${w}:${h}:${d}:${r}`, () => casting(profile));
    return mesh(node, g, material, x, y - h/2, z);
  }
  function servo(node, x, y, z, r, depth) {
    face(node, white, r, depth, x, y, z, 44);
    const front = z + depth / 2;
    face(node, aluminum, r * .92, .032, x, y, front);
    face(node, black, r * .87, .044, x, y, front + .022);
    face(node, graphite, r * .83, .017, x, y, front + .045);
    face(node, black, r * .76, .015, x, y, front + .055);
    face(node, graphite, r * .89, .047, x, y, z - depth / 2);
    for (let i = 0; i < 6; i++) {
      const px = x + r * .78 * Math.sin(i * tau / 6);
      const py = y + r * .78 * Math.cos(i * tau / 6);
      face(node, steel, .013, .012, px, py, front + .056, 10);
      face(node, black, .007, .004, px, py, front + .063, 6);
    }
  }

  turned(base, black, .382, .055, 0, .028, 0, 48);
  turned(base, white, .37, .075, 0, .088, 0, 48, .36);
  turned(base, white, .275, .085, 0, .166, 0, 40, .23);
  turned(base, graphite, .232, .027, 0, .216, 0);
  for (let i = 0; i < 8; i++) {
    const x = Math.cos(i * tau / 8) * .317, z = Math.sin(i * tau / 8) * .317;
    turned(base, graphite, .026, .027, x, .132, z, 10);
    turned(base, black, .015, .005, x, .147, z, 6);
  }
  mesh(base, casting([[.225,.422,.428,.11],[.36,.38,.428,.075],
    [.46,.465,.428,.048],[shoulderY,.46,.428,.04]]), white);
  servo(base, 0, shoulderY, 0, .231, .49);

  mesh(lower, casting([[0,.334,.36,.034],[.19,.435,.36,.046],
    [.27,.425,.339,.055],[.36,.351,.31,.06],[.88,.31,.308,.055],
    [1,.365,.349,.04],[linkA,.39,.35,.033]]), white, 0, 0, -.054);
  for (const x of [-.142, .142]) {
    face(lower, graphite, .02, .018, x, .258, .121, 12);
    face(lower, graphite, .017, .014, x, 1.017, .126, 12);
  }
  servo(upper, 0, 0, .018, .228, .465);
  mesh(upper, casting([[0,.343,.296,.05],[.22,.377,.314,.067],
    [.36,.345,.303,.059],[.83,.30,.29,.057],[.88,.292,.284,.055],
    [1.27,.294,.28,.046],[linkB,.268,.28,.04]]), white, 0, 0, .059);
  // Service hatch and the rubber seam behind it follow the link angle.
  block(upper, graphite, .235, .68, .022, .019, 0, .667, .211);
  block(upper, white, .229, .67, .025, .019, 0, .667, .214);
  for (const x of [-.083,.083]) for (const y of [.37,.963]) {
    face(upper, graphite, .012, .01, x, y, .227, 10);
  }
  face(upper, white, .156, .383, 0, linkB, .02);
  face(upper, steel, .133, .022, 0, linkB, .216);
  face(upper, white, .121, .022, 0, linkB, .234);
  for (let i = 0; i < 5; i++) face(upper, graphite, .011, .008,
    .095 * Math.sin(i * tau / 5), linkB + .095 * Math.cos(i * tau / 5), .245, 8);

  // Parallel pneumatic gripper and rotary wrist.
  turned(tool, white, .133, .135, 0, -.123, 0);
  for (const [y, radius, height, material] of [
    [-.176,.143,.031,steel],[-.215,.139,.05,black],
    [-.243,.141,.011,steel],[-.273,.135,.052,graphite],
    [-.308,.13,.019,black],
  ]) turned(tool, material, radius, height, 0, y, 0);
  block(tool, aluminum, .114, .073, .185, .018, 0, -.162, .19);
  turned(tool, graphite, .058, .038, 0, -.123, .24, 12);
  block(tool, steel, .532, .078, .219, .018, 0, -.357, 0);
  block(tool, graphite, .486, .045, .18, .009, 0, -.413, 0);
  for (const sign of [-1,1]) {
    face(tool, black, .018, .013, sign * .196, -.361, .109, 12);
    face(tool, amber, .022, .032, sign * .058, -.413, .094, 6);
  }
  const fingers = [-1,1].map(sign => {
    const digit = makeGroup(tool, 'Finger');
    block(digit, aluminum, .082, .087, .115, .012, 0, -.47, 0);
    block(digit, steel, .054, .115, .079, .008, 0, -.567, 0);
    box(digit, .009, .063, .068, black, -sign*.027, -.59, 0);
    face(digit, graphite, .013, .006, 0, -.47, .058, 6);
    return digit;
  });

  // Machined workpiece. The bore and fixture holes pass through every layer.
  function plate(w, d, r, y, height, material) {
    const shape = new THREE.Shape();
    const a = w/2, b = d/2;
    shape.moveTo(-a+r,-b); shape.lineTo(a-r,-b);
    shape.quadraticCurveTo(a,-b,a,-b+r); shape.lineTo(a,b-r);
    shape.quadraticCurveTo(a,b,a-r,b); shape.lineTo(-a+r,b);
    shape.quadraticCurveTo(-a,b,-a,b-r); shape.lineTo(-a,-b+r);
    shape.quadraticCurveTo(-a,-b,-a+r,-b);
    const hole = (x,z,radius) => {
      const path = new THREE.Path();
      path.absarc(x,z,radius,0,tau,true);
      shape.holes.push(path);
    };
    hole(0,0,.145);
    for (const x of [-.232,.232]) for (const z of [-.193,.193]) hole(x,z,.026);
    const g = new THREE.ExtrudeGeometry(shape, {depth:height-.01, bevelSegments:2,
      bevelSize:.004, bevelThickness:.005, curveSegments:9});
    mesh(billet,g,material,0,y+.005,0).rotation.x = -Math.PI/2;
  }
  plate(.605,.531,.079,0,.049,steel);
  plate(.563,.49,.06,.049,.172,aluminum);
  plate(.596,.522,.069,.221,.028,steel);
  const boss = new THREE.LatheGeometry(
    [[.193,.246],[.187,.253],[.187,.324],[.181,.33],[.15,.33],[.145,.325],[.145,.246]]
      .map(([x,y])=>new THREE.Vector2(x,y)), 56);
  mesh(billet,boss,steel);
  for (const x of [-.203,.203]) block(billet, aluminum,.041,.196,.525,.008,x,.134,0);
  for (const sign of [-1,1]) {
    const side = sign * .282;
    for (const [r, depth, offset, material] of [[.093,.042,.001,steel],[.074,.006,.022,graphite],
      [.065,.003,.026,aluminum],[.059,.002,.028,black]]) {
      turned(billet,material,r,depth,side+sign*offset,.134,0).rotation.z=Math.PI/2;
    }
  }
  for (const group of [base, lower, upper, tool, billet, ...fingers]) assemble(group, mesh);
  const routeCable = conduit(axis, mesh, black);

  const occlusion = texture((ctx,w,h) => {
    const gradient = ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    gradient.addColorStop(0,'#000'); gradient.addColorStop(.63,'rgba(0,0,0,.86)');
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,w,h);
  },64,64);
  const shadow = mesh(parent,new THREE.PlaneGeometry(.98,.84),
    new THREE.MeshBasicMaterial({map:occlusion,transparent:true,depthWrite:false}),
    targetX,fixtureY+.002,targetZ);
  shadow.rotation.x = -Math.PI/2;
  shadow.castShadow = shadow.receiveShadow = false;

  const signals = ['Open','Detected','Run'];
  const ease = f => {
    const u = THREE.MathUtils.clamp(f,0,1);
    return u*u*u*(10 + u*(-15 + u*6));
  };
  let lastHeight;
  function update(t) {
    const phase = t % 7.4;
    const down = ease((phase-.65)/1.1) - ease((phase-5.7)/1.1);
    const close = ease((phase-1.75)/.32) - ease((phase-5.38)/.32);
    const lift = ease((phase-2.12)/1.3) - ease((phase-4.03)/1.3);
    const grip = .247 - .029 * close;
    fingers[0].position.x = -grip;
    fingers[1].position.x = grip;
    billet.position.y = fixtureY + .372 * lift;
    shadow.material.opacity = .83 - .68 * lift;
    signals[0] = close > .99 ? 'Closed' : 'Open';
    signals[1] = lift > .06 ? 'Clear' : 'Detected';

    // Solve the two-link chain in its vertical plane. The wrist compensates
    // the elbow angle so both jaws stay vertical through contact and lift.
    const wy = billet.position.y - padY + .89 + .169*(1-down);
    if (wy !== lastHeight) {
      const dy = wy - shoulderY, distance = Math.hypot(reach, dy);
      const angle = Math.atan2(dy, reach) +
        Math.acos((linkA*linkA + distance*distance - linkB*linkB)/(2*linkA*distance));
      const ex = -linkA*Math.cos(angle), ey = shoulderY + linkA*Math.sin(angle);
      lower.rotation.z = Math.PI/2 - angle;
      upper.position.set(ex, ey, 0);
      upper.rotation.z = Math.atan2(reach + ex, wy - ey);
      tool.position.y = wy;
      routeCable(ex, ey, -reach, wy);
      lastHeight = wy;
    }
    return signals;
  }
  update(0);
  return {wrist, part, update};
}
