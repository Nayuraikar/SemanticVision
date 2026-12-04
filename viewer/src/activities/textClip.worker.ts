// CLIP's text tower off the main thread: unit-length embeddings for activity descriptions and scene phrases.
import { AutoTokenizer, CLIPTextModelWithProjection, env } from "@huggingface/transformers";

env.allowLocalModels = false; // a dev server answers unknown paths with HTML
env.useBrowserCache = true;

const scope = self as unknown as {
  onmessage: (e: MessageEvent<{ texts: string[]; model: string }>) => void;
  postMessage(m: unknown): void;
};

scope.onmessage = async (e) => {
  try {
    const progress_callback = () => scope.postMessage({ download: true });
    const [tokenizer, model] = await Promise.all([
      AutoTokenizer.from_pretrained(e.data.model, { progress_callback }),
      CLIPTextModelWithProjection.from_pretrained(e.data.model, { dtype: "q8", progress_callback }),
    ]);
    const { text_embeds } = await model(tokenizer(e.data.texts, { padding: true, truncation: true }));
    const vectors = (text_embeds.tolist() as number[][]).map((v) => {
      const n = Math.hypot(...v) || 1;
      return v.map((x) => x / n);
    });
    scope.postMessage({ vectors });
  } catch (err) {
    scope.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
