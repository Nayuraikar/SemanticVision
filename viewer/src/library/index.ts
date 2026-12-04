import { airport } from "./airport";
import { hospital } from "./hospital";
import { industrial } from "./industrial";
import { PENDING } from "./pending";
import { railway } from "./railway";
import { road } from "./road";
import { supermarket } from "./supermarket";
import type { SceneManifest } from "./types";

export const MANIFESTS: readonly SceneManifest[] = [road, airport, supermarket, industrial, railway, hospital];
/** the live cards, then those awaiting a model */
export const ALL_MANIFESTS: readonly SceneManifest[] = [...MANIFESTS, ...PENDING];
export { PENDING };
/** manifests added at run time (the integration test asset): never cards, never part of ALL_MANIFESTS */
const EXTRA = new Map<string, SceneManifest>();
export const registerExtraManifest = (m: SceneManifest) => { EXTRA.set(m.id, m); };
export const manifestById = (id: string) => ALL_MANIFESTS.find((m) => m.id === id) ?? EXTRA.get(id) ?? null;
/** the library id of a scene opened from the library: its file name is "<id>.glb" */
export const manifestForFile = (name: string) => manifestById(name.replace(/\.glb$/, ""));
export type { SceneManifest } from "./types";
