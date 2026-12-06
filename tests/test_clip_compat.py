import glob, os
import numpy as np, pytest, torch
from extras.sceneact.clip_compat import clip_embed, image_features, text_features

SNAP = glob.glob(os.path.join(os.path.dirname(__file__), "..", "extras", "clip_check", "hf", "hub", "models--openai--clip-vit-base-patch32", "snapshots", "*"))


@pytest.fixture(scope="module")
def clip():
    if not SNAP or not os.path.exists(os.path.join(SNAP[0], "pytorch_model.bin")):
        pytest.skip("CLIP weights not cached")
    from transformers import CLIPModel, CLIPProcessor
    return CLIPModel.from_pretrained(SNAP[0]).eval(), CLIPProcessor.from_pretrained(SNAP[0])


def test_projected_normalised_and_old_path_fails(clip):
    m, p = clip
    img = np.zeros((224, 224, 3), np.uint8); img[..., 0] = 200
    with torch.no_grad():
        fi = image_features(m, p, [img, np.ascontiguousarray(img[::-1])]); ft = text_features(m, p, ["a red square", "a green square", "a stop sign"])
        raw = m.get_image_features(**p(images=[img], return_tensors="pt"))
    assert fi.shape == (2, 512) and ft.shape == (3, 512)
    assert torch.allclose(fi.norm(dim=-1), torch.ones(2), atol=1e-5) and torch.allclose(ft.norm(dim=-1), torch.ones(3), atol=1e-5)
    assert not torch.is_tensor(raw)  # this transformers returns ModelOutput: `.norm` on it is the logged failure
    assert not hasattr(raw, "norm")
    assert (100 * fi @ ft.T).softmax(-1).argmax(-1)[0] == 0  # red image -> "red square"


def test_unprojected_pooled_is_projected(clip):
    m, _ = clip
    class O:  # ModelOutput-like carrying only the 768-d pooled state
        pooler_output = torch.randn(2, 768)
    assert clip_embed(m, O(), "image").shape == (2, 512)
