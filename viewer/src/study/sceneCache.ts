// Each study scene is opened once per page load (a GLB's first analysis is slow) and shared by the bank builder and the stage.
import { getExploreScene, setExploreScene } from "../explore/store";
import { manifestById } from "../library";
import { openCurated, type OpenStage } from "../library/open";
import type { Labels, UploadedScene } from "../uploadScene/uploadedScene";
import type { StudyScene } from "./types";

export interface Loaded { scene: UploadedScene; labels: Labels }
const cache = new Map<StudyScene, Promise<Loaded>>();

export function loadStudyScene(id: StudyScene, onStage: (s: OpenStage) => void = () => {}): Promise<Loaded> {
  let p = cache.get(id);
  if (!p) {
    p = (async () => {
      const m = manifestById(id);
      if (!m) throw new Error(`unknown scene ${id}`);
      setExploreScene(null);
      await openCurated(m, onStage);
      const got = getExploreScene();
      if (!got) throw new Error("scene did not load");
      return got;
    })();
    cache.set(id, p);
    p.catch(() => cache.delete(id)); // a failed load can be retried
  }
  return p;
}
export const forgetStudyScenes = () => cache.clear();
