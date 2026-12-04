// The uploaded scene handed from #/upload-scene to #/explore. In memory; persist.ts keeps the copy that survives a reload.
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";

let current: { scene: UploadedScene; labels: Labels } | null = null;
export const setExploreScene = (v: typeof current) => { current = v; };
export const getExploreScene = () => current;

/** why the user was sent back to the upload page */
let notice = "";
export const setUploadNotice = (v: string) => { notice = v; };
export const getUploadNotice = () => notice;
