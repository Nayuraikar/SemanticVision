// Zero-shot CLIP off the main thread. The model files are fetched once and kept in the browser cache.
import { env, pipeline, RawImage, type ZeroShotImageClassificationPipeline } from "@huggingface/transformers";
import { classScores, PROMPTS } from "./classes";
import type { Crop } from "./CropRenderer";

env.allowLocalModels = false; // a dev server answers unknown paths with HTML
env.useBrowserCache = true;

let model: Promise<ZeroShotImageClassificationPipeline> | null = null;
const scope = self as unknown as {
  onmessage: (e: MessageEvent<{ id: number; crops: Crop[] }>) => void;
  postMessage(m: unknown): void;
};

scope.onmessage = async (e) => {
  const { id, crops } = e.data;
  try {
    model ??= pipeline("zero-shot-image-classification", PROMPTS.model, {
      dtype: "q8",
      progress_callback: (p: { status: string; progress?: number; file?: string }) => {
        if (p.status === "progress") scope.postMessage({ id, download: { fraction: (p.progress ?? 0) / 100, file: p.file ?? "" } });
      },
    });
    const run = await model;
    const images = crops.map((c) => new RawImage(c.data, c.width, c.height, 4).rgb());
    const out = await run(images, Object.values(PROMPTS.classes).flat(), { hypothesis_template: "{}" });
    scope.postMessage({ id, top: (out as { label: string; score: number }[][]).map((r) => classScores(r).slice(0, 3)) });
  } catch (err) {
    model = null; // a failed download may be retried
    scope.postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
