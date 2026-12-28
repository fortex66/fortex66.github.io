import * as THREE from '../vendor/three.module.min.js';

// Bake the static cell fittings in root-local space. Keep groups (including
// the cabinet and its PLC marker) intact so annotations can track them.
export function batchStatic(root) {
  const batches = new Map();
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  root.traverseVisible(node => {
    if (!node.isMesh || node.isInstancedMesh || node.children.length ||
        Array.isArray(node.material) || node.material.transparent) return;
    const key = node.material.id + '/' + node.castShadow + '/' + node.receiveShadow;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(node);
  });

  for (const group of batches.values()) {
    if (group.length === 1) continue;
    const first = group[0];
    const batch = new THREE.Mesh(combine(group, inverse), first.material);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    for (const mesh of group) mesh.removeFromParent();
    root.add(batch);
  }
  return root;
}

// Flatten a rigid group of solid-colour meshes into one draw. Carry the
// original paint tints as vertex colours so moving parts keep their detail
// without binding one material per bolt, housing and handle.
export function batchEnamel(root,paint,castShadow=false){
  if(!root.children.length)return;
  root.updateWorldMatrix(true,true);
  const geometry=combine(root.children,root.matrixWorld.clone().invert());
  const colors=new Float32Array(geometry.attributes.position.count*3);
  // Untextured enamel uses the UV pair for the original surface finish.
  const finish=geometry.attributes.uv;
  let i=0;
  for(const mesh of root.children){
    const c=mesh.material.color.clone().multiplyScalar(1/paint.color.r);
    const [metal,rough]=mesh.material.userData.finish||[.25,.42];
    for(let n=mesh.geometry.attributes.position.count;n>0;n--){
      finish.setXY(i,metal,rough);
      c.toArray(colors,3*i++);
    }
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const part=new THREE.Mesh(geometry,paint);
  part.castShadow=castShadow;
  part.receiveShadow=true;
  root.clear().add(part);
  return root;
}

function combine(group, inverse) {
  let vertices = 0, count = 0;
  for (const {geometry} of group) {
    vertices += geometry.attributes.position.count;
    count += geometry.index?.count ?? geometry.attributes.position.count;
  }
  const positions = new Float32Array(vertices * 3);
  const normals = new Float32Array(vertices * 3);
  const uvs = new Float32Array(vertices * 2);
  const indices = vertices < 65536 ? new Uint16Array(count) : new Uint32Array(count);
  const transform = new THREE.Matrix4();
  const normalMatrix = new THREE.Matrix3();
  const point = new THREE.Vector3();

  let base = 0, cursor = 0;
  for (const {geometry, matrixWorld} of group) {
    const {position, normal, uv} = geometry.attributes;
    transform.multiplyMatrices(inverse, matrixWorld);
    normalMatrix.getNormalMatrix(transform);
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(transform).toArray(positions, (base + i) * 3);
      point.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix).toArray(normals, (base + i) * 3);
    }
    // All fittings use non-interleaved UVs, including the tiled safety mesh.
    uvs.set(uv.array, base * 2);
    const source = geometry.index;
    const length = source?.count ?? position.count;
    for (let i = 0; i < length; i++) indices[cursor++] = base + (source ? source.getX(i) : i);
    base += position.count;
  }
  const result = new THREE.BufferGeometry();
  result.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  result.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  result.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  result.setIndex(new THREE.BufferAttribute(indices, 1));
  return result;
}
