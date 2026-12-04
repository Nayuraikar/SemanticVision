// Compressed-geometry decoders, served locally (no CDN). public/draco/ is a committed copy of
// three/examples/jsm/libs/draco/gltf/ (meshes.test.tsx checks it matches the installed three).
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export const DRACO_PATH = "/draco/";

let draco: DRACOLoader | null = null; // shared: owns the decoder workers

export function configureDecoders(loader: GLTFLoader): GLTFLoader {
  draco ??= new DRACOLoader().setDecoderPath(DRACO_PATH);
  return loader.setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
}
