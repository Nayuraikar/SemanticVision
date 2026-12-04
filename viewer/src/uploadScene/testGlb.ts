// Test helper: a GLB built in memory.

/** one triangle mesh per name, side by side, all sharing ONE material */
export function glb(names: string[], patch: Record<string, unknown> = {}, extra: number[] = []): File {
  const data = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, ...extra]);
  const json = {
    asset: { version: "2.0" }, scene: 0,
    scenes: [{ nodes: names.map((_, i) => i) }],
    nodes: names.map((name, i) => ({ name, mesh: 0, translation: [i * 1.5, 0, 0], extras: { sv: { id: "x" } } })),
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.5, 0.2, 0.1, 1] } }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] }],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    buffers: [{ byteLength: data.byteLength }],
    ...patch,
  };
  let text = JSON.stringify(json);
  text += " ".repeat((4 - (text.length % 4)) % 4);
  const body = new TextEncoder().encode(text);
  const total = 12 + 8 + body.length + 8 + data.byteLength;
  const out = new Uint8Array(total), v = new DataView(out.buffer);
  [0x46546c67, 2, total, body.length, 0x4e4f534a].forEach((x, i) => v.setUint32(i * 4, x, true));
  out.set(body, 20);
  v.setUint32(20 + body.length, data.byteLength, true);
  v.setUint32(24 + body.length, 0x004e4942, true);
  out.set(new Uint8Array(data.buffer), 28 + body.length);
  return new File([out], "test.glb");
}
