// The two context views of docs/CUE_RULES.md (b: 2.5x crop, c: outlined target in a dimmed full view).
import * as THREE from "three";
import { CROP_SIZE, flipRows, frameBox, worldBox, type Crop, type CropSource } from "../CropRenderer";

export const CONTEXT = 2.5, DIM = 0.35, OUTLINE_PX = 2;
const OUTLINE = [255, 0, 255], BACKGROUND = 0x808080;

export function contextCamera(box: THREE.Box3, viewer: THREE.Vector3): THREE.PerspectiveCamera {
  const centre = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(CONTEXT / 2);
  const wide = new THREE.Box3(centre.clone().sub(half), centre.clone().add(half));
  const cam = frameBox(wide, viewer);
  const radius = Math.max(half.length(), 1e-6), dist = cam.position.distanceTo(centre);
  cam.near = Math.max(dist - radius, dist / 1000);
  cam.far = dist + radius;
  cam.updateProjectionMatrix();
  return cam;
}

/** inside the mask: the target's own pixels; outside: dimmed, with a magenta ring around the mask */
export function composite(all: Uint8ClampedArray, target: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && target[4 * (y * w + x) + 3] > 127;
  const out = new Uint8ClampedArray(all.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x), own = inside(x, y);
      let ring = false;
      for (let dy = -OUTLINE_PX; !own && !ring && dy <= OUTLINE_PX; dy++) {
        for (let dx = -OUTLINE_PX; !ring && dx <= OUTLINE_PX; dx++) ring = inside(x + dx, y + dy);
      }
      for (let k = 0; k < 3; k++) out[i + k] = own ? target[i + k] : ring ? OUTLINE[k] : all[i + k] * DIM;
      out[i + 3] = 255;
    }
  }
  return out;
}

export function createViews(meshes: THREE.Mesh[]): { context: CropSource; outlined: CropSource } {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  const target = new THREE.WebGLRenderTarget(CROP_SIZE, CROP_SIZE, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2), key, key.target);
  const standIns = new Map(meshes.map((m) => {
    m.updateWorldMatrix(true, false);
    const s = new THREE.Mesh(m.geometry, m.material);
    s.matrixAutoUpdate = false;
    s.matrix.copy(m.matrixWorld);
    scene.add(s);
    return [m, s] as const;
  }));
  const shoot = (camera: THREE.Camera, only: THREE.Mesh | null) => {
    for (const [m, s] of standIns) s.visible = !only || m === only;
    scene.background = only ? null : new THREE.Color(BACKGROUND);
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    const pixels = new Uint8Array(CROP_SIZE * CROP_SIZE * 4);
    renderer.readRenderTargetPixels(target, 0, 0, CROP_SIZE, CROP_SIZE, pixels);
    return flipRows(pixels, CROP_SIZE, CROP_SIZE);
  };
  const light = (mesh: THREE.Mesh, camera: THREE.Camera) => {
    key.position.copy(camera.position);
    key.target.position.copy(worldBox(mesh).getCenter(new THREE.Vector3()));
    key.target.updateMatrixWorld();
  };
  const crop = (data: Uint8ClampedArray): Crop => ({ width: CROP_SIZE, height: CROP_SIZE, data });
  let open = true;
  const dispose = () => {
    if (!open) return;
    open = false;
    target.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  return {
    context: {
      render(mesh, viewer) {
        const camera = contextCamera(worldBox(mesh), viewer);
        light(mesh, camera);
        return crop(shoot(camera, null));
      },
      dispose,
    },
    outlined: {
      render(mesh, viewer) {
        const camera = new THREE.PerspectiveCamera(60, 1, 0.01, 2000);
        camera.position.copy(viewer);
        camera.lookAt(worldBox(mesh).getCenter(new THREE.Vector3()));
        camera.updateMatrixWorld(true);
        light(mesh, camera);
        return crop(composite(shoot(camera, null), shoot(camera, mesh), CROP_SIZE, CROP_SIZE));
      },
      dispose,
    },
  };
}
