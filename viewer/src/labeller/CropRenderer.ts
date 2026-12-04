// One mesh alone on a neutral background under neutral light, framed on its bounding box.
import * as THREE from "three";

export const CROP_SIZE = 224;
const FOV = 35, MARGIN = 1.1, BACKGROUND = 0x808080;
/** a side that faces away from the viewer's side still gets this much of the view direction, for depth cues */
const MIN_AXIS = 0.3;

export interface Crop { width: number; height: number; data: Uint8ClampedArray } // RGBA, top row first, sRGB

export function worldBox(mesh: THREE.Mesh): THREE.Box3 {
  mesh.updateWorldMatrix(true, false);
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld);
}

/**
 * Looks mostly at the box's largest faces (so flat things are not seen edge on), from the side that `viewer` is on,
 * always somewhat from above. The whole bounding sphere fits in the frame.
 */
export function frameBox(box: THREE.Box3, viewer: THREE.Vector3): THREE.PerspectiveCamera {
  const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
  const radius = Math.max(size.length() / 2, 1e-6);
  const area = [size.y * size.z, size.x * size.z, size.x * size.y];
  const most = Math.max(...area, 1e-12);
  const toViewer = viewer.clone().sub(centre).toArray();
  const dir = new THREE.Vector3().fromArray(
    area.map((a, i) => Math.max(a / most, MIN_AXIS) * (i !== 1 && toViewer[i] < 0 ? -1 : 1)),
  ).normalize();
  const dist = (MARGIN * radius) / Math.sin(THREE.MathUtils.degToRad(FOV / 2));
  const cam = new THREE.PerspectiveCamera(FOV, 1, Math.max(dist - 2 * radius, dist / 1000), dist + 2 * radius);
  cam.position.copy(centre).addScaledVector(dir, dist);
  cam.lookAt(centre);
  cam.updateMatrixWorld(true);
  return cam;
}

/** a scene holding only a stand-in of `mesh` (shared geometry and material); the source scene is not touched */
export function isolate(mesh: THREE.Mesh, camera: THREE.Camera): THREE.Scene {
  mesh.updateWorldMatrix(true, false);
  const alone = new THREE.Mesh(mesh.geometry, mesh.material);
  alone.matrixAutoUpdate = false;
  alone.matrix.copy(mesh.matrixWorld);
  alone.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BACKGROUND);
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.copy(camera.position);
  key.target.position.copy(worldBox(mesh).getCenter(new THREE.Vector3()));
  scene.add(alone, new THREE.HemisphereLight(0xffffff, 0x777777, 2), key, key.target);
  return scene;
}

export function flipRows(data: Uint8Array, width: number, height: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data.length), row = width * 4;
  for (let y = 0; y < height; y++) out.set(data.subarray(y * row, (y + 1) * row), (height - 1 - y) * row);
  return out;
}

export interface CropSource { render(mesh: THREE.Mesh, viewer: THREE.Vector3): Crop; dispose(): void }

export function createCropRenderer(
  renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer({ antialias: false }),
): CropSource {
  const target = new THREE.WebGLRenderTarget(CROP_SIZE, CROP_SIZE, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  return {
    render(mesh, viewer) {
      const camera = frameBox(worldBox(mesh), viewer);
      const previous = renderer.getRenderTarget();
      const pixels = new Uint8Array(CROP_SIZE * CROP_SIZE * 4);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(isolate(mesh, camera), camera);
      renderer.readRenderTargetPixels(target, 0, 0, CROP_SIZE, CROP_SIZE, pixels);
      renderer.setRenderTarget(previous);
      return { width: CROP_SIZE, height: CROP_SIZE, data: flipRows(pixels, CROP_SIZE, CROP_SIZE) };
    },
    dispose() { target.dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
