// Rewrites a loaded model into the adapter's shape: one plain Mesh with one material per exported object.
import * as THREE from "three";

export type SkipCounts = Record<string, number>;
export const skip = (s: SkipCounts, reason: string, n = 1) => { s[reason] = (s[reason] ?? 0) + n; };

export function loadSummary(loaded: number, skipped: SkipCounts): string {
  const total = Object.values(skipped).reduce((a, b) => a + b, 0);
  const why = Object.entries(skipped).map(([r, n]) => `${n} × ${r}`).join("; ");
  return `${loaded} meshes loaded, ${total} skipped${total ? ` (${why})` : ""}`;
}

export const isRenderable = (o: THREE.Object3D) =>
  !!((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine);

/** a Group that takes the place of `m`, keeping its name, transform and children */
function replaceWithGroup(m: THREE.Mesh, parts: THREE.Mesh[]): void {
  const g = new THREE.Group();
  g.name = m.name;
  g.uuid = m.uuid; // animation tracks of unnamed nodes bind by uuid
  g.position.copy(m.position);
  g.quaternion.copy(m.quaternion);
  g.scale.copy(m.scale);
  g.visible = m.visible;
  g.userData = { ...m.userData, svWrapper: true };
  const parent = m.parent!;
  parent.children[parent.children.indexOf(m)] = g; // same slot, so traversal order (and ids) stay put
  g.parent = parent;
  m.parent = null;
  for (const c of [...m.children]) g.add(c);
  if (parts.length) g.add(...parts);
}

function expandInstances(m: THREE.InstancedMesh, skipped: SkipCounts): THREE.Mesh[] {
  if (!m.count) skip(skipped, "instanced mesh with no instances");
  const parts: THREE.Mesh[] = [];
  const matrix = new THREE.Matrix4(), tint = new THREE.Color();
  for (let i = 0; i < m.count; i++) {
    const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => {
      const c = x.clone() as THREE.MeshStandardMaterial;
      if (m.instanceColor && c.color) { m.getColorAt(i, tint); c.color.multiply(tint); }
      return c;
    });
    const part = new THREE.Mesh(m.geometry, Array.isArray(m.material) ? mats : mats[0]);
    part.name = `${m.name || "mesh"}#${i}`;
    m.getMatrixAt(i, matrix);
    matrix.decompose(part.position, part.quaternion, part.scale);
    parts.push(part);
  }
  return parts;
}

/** compact copy of one draw range: unused vertices must not widen the exported bbox */
function slice(geo: THREE.BufferGeometry, start: number, count: number): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  const verts = Array.from({ length: count }, (_, i) => (geo.index ? geo.index.getX(start + i) : start + i));
  for (const [name, a] of Object.entries(geo.attributes)) {
    const data = new Float32Array(count * a.itemSize);
    verts.forEach((v, i) => {
      for (let k = 0; k < a.itemSize; k++) data[i * a.itemSize + k] = a.getComponent(v, k);
    });
    out.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize));
  }
  return out;
}

function splitGroups(m: THREE.Mesh, materials: THREE.Material[], skipped: SkipCounts): THREE.Mesh[] {
  const geo = m.geometry;
  const total = geo.index?.count ?? geo.getAttribute("position")?.count ?? 0;
  if (!geo.groups.length) skip(skipped, "multi-material mesh without material groups");
  const parts: THREE.Mesh[] = [];
  geo.groups.forEach((g, k) => {
    const material = materials[g.materialIndex ?? 0];
    const count = Math.min(g.count, total - g.start);
    if (!material) return skip(skipped, "material group without a material");
    if (!(count > 0)) return skip(skipped, "empty material group");
    const part = new THREE.Mesh(slice(geo, g.start, count), material);
    part.name = `${m.name || "mesh"}/${k}`;
    parts.push(part);
  });
  return parts;
}

/** Expands instanced meshes, then splits multi-material meshes per material group. Skinned meshes are left alone. */
export function prepareMeshes(model: THREE.Object3D, skipped: SkipCounts): void {
  const collect = (test: (m: THREE.Mesh) => boolean) => {
    const out: THREE.Mesh[] = [];
    model.traverse((o) => { if (o !== model && (o as THREE.Mesh).isMesh && test(o as THREE.Mesh)) out.push(o as THREE.Mesh); });
    return out;
  };
  for (const m of collect((x) => !!(x as THREE.InstancedMesh).isInstancedMesh)) {
    replaceWithGroup(m, expandInstances(m as THREE.InstancedMesh, skipped));
  }
  for (const m of collect((x) => Array.isArray(x.material) && !(x as THREE.SkinnedMesh).isSkinnedMesh)) {
    replaceWithGroup(m, splitGroups(m, m.material as THREE.Material[], skipped));
  }
}
