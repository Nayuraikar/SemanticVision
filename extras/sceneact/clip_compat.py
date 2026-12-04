"""CLIP feature extraction compatible with transformers 4.x (tensor) and 5.x (ModelOutput). Same logic as notebook `_clip_embed`."""
import torch


def clip_embed(model, out, kind):
    if torch.is_tensor(out):
        return out
    for key in (f"{kind}_embeds", "embeds"):
        v = getattr(out, key, None)
        if torch.is_tensor(v):
            return v
    v = getattr(out, "pooler_output", None)
    if v is None and hasattr(out, "__getitem__"):
        v = out[1] if len(out) > 1 else out[0]
    proj = model.visual_projection if kind == "image" else model.text_projection
    return v if v.shape[-1] == proj.out_features else proj(v)


def image_features(model, proc, images):
    x = proc(images=images, return_tensors="pt").to(model.device)
    return torch.nn.functional.normalize(clip_embed(model, model.get_image_features(**x), "image").float(), dim=-1)


def text_features(model, proc, texts):
    t = proc(text=texts, return_tensors="pt", padding=True).to(model.device)
    return torch.nn.functional.normalize(clip_embed(model, model.get_text_features(**t), "text").float(), dim=-1)
