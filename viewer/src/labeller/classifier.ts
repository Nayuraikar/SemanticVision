// Main-thread side of the CLIP worker.
import type { Scored } from "./classes";
import type { Crop } from "./CropRenderer";

export interface Classifier {
  /** top 3 classes per crop, same order as the input */
  classify(crops: Crop[]): Promise<Scored[][]>;
  dispose(): void;
  /** model download progress, 0..1 for the file being fetched */
  onDownload?: (fraction: number, file: string) => void;
}

export function createClipClassifier(): Classifier {
  const worker = new Worker(new URL("./clip.worker.ts", import.meta.url), { type: "module" });
  const waiting = new Map<number, { resolve(v: Scored[][]): void; reject(e: Error): void }>();
  let next = 0;
  const failAll = (why: string) => {
    for (const w of waiting.values()) w.reject(new Error(why));
    waiting.clear();
  };
  let self: Classifier | null = null;
  worker.onmessage = (e: MessageEvent<{ id: number; top?: Scored[][]; error?: string; download?: { fraction: number; file: string } }>) => {
    if (e.data.download) { self?.onDownload?.(e.data.download.fraction, e.data.download.file); return; }
    const w = waiting.get(e.data.id);
    waiting.delete(e.data.id);
    if (e.data.top) w?.resolve(e.data.top);
    else w?.reject(new Error(`classifier failed: ${e.data.error}`));
  };
  worker.onerror = (e) => failAll(`classifier worker failed: ${e.message || "could not start"}`);
  return self = {
    classify: (crops) => new Promise((resolve, reject) => {
      const id = next++;
      waiting.set(id, { resolve, reject });
      worker.postMessage({ id, crops });
    }),
    dispose() { worker.terminate(); failAll("classifier closed"); },
  };
}
