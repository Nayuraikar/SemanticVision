"""SceneActV2 architecture, copied verbatim from the Kaggle notebook (cell 3) so the exported checkpoint loads outside it.
Inference needs per-object features (MiniLM text embeddings + geometry/material features) built by the notebook; this module only
loads the weights and runs the network. No engine imports."""
import math
import torch
import torch.nn as nn
import torch.nn.functional as F

EDIM, FDIM = 384, 404  # MiniLM dim; EDIM + 10 geometry + 8 material + 2 meta (checkpoint "fdim")

class RelBias(nn.Module):
    """Pairwise geometry (centre offsets, box gap, footprint overlap, vertical gap, support contact, size ratio) -> per-head attention bias."""
    def __init__(s, H, hid=32):
        super().__init__(); s.net = nn.Sequential(nn.Linear(8, hid), nn.GELU(), nn.Linear(hid, H))
    def forward(s, B):
        c, z = B[..., :3], B[..., 3:].clamp_min(1e-3); lo, hi = c - z / 2, c + z / 2
        d = c[:, :, None, :] - c[:, None, :, :]
        gap = torch.maximum(lo[:, :, None] - hi[:, None], lo[:, None] - hi[:, :, None]).clamp_min(0).norm(dim=-1, keepdim=True)
        ov = (torch.minimum(hi[:, :, None, :2], hi[:, None, :, :2]) - torch.maximum(lo[:, :, None, :2], lo[:, None, :, :2])).clamp_min(0).prod(-1)
        area = (z[..., 0] * z[..., 1]).clamp_min(1e-4)
        ovf = (ov / torch.minimum(area[:, :, None], area[:, None, :])).clamp(max=1)[..., None]
        vgap = (lo[:, :, None, 2] - hi[:, None, :, 2])[..., None]
        on = ((vgap.abs() < 0.08) & (ovf > 0.3)).float()
        ratio = torch.log(area[:, :, None] / area[:, None, :]).clamp(-5, 5)[..., None] / 5
        f = torch.cat([d / 5, gap / 2, ovf, vgap.clamp(-5, 5) / 2, on, ratio], -1)
        return s.net(f).permute(0, 3, 1, 2)

class BiasedLayer(nn.Module):
    def __init__(s, d, H, p):
        super().__init__(); s.H = H; s.n1 = nn.LayerNorm(d); s.qkv = nn.Linear(d, 3 * d); s.o = nn.Linear(d, d); s.n2 = nn.LayerNorm(d)
        s.ff = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Dropout(p), nn.Linear(4 * d, d)); s.dp = nn.Dropout(p)
    def forward(s, x, bias, keymask):
        n, L, d = x.shape; q, k, v = s.qkv(s.n1(x)).view(n, L, 3, s.H, d // s.H).permute(2, 0, 3, 1, 4)
        att = (q @ k.transpose(-1, -2)).float() / math.sqrt(d // s.H) + bias.float()
        att = att.masked_fill(~keymask[:, None, None, :], float('-inf')).softmax(-1).to(v.dtype)
        x = x + s.dp(s.o((s.dp(att) @ v).transpose(1, 2).reshape(n, L, d)))
        return x + s.dp(s.ff(s.n2(x)))

class SceneActV2(nn.Module):
    def __init__(s, fdim=FDIM, edim=EDIM, d=192, L=4, H=6, p=0.1):
        super().__init__()
        s.obj = nn.Sequential(nn.Linear(fdim, d), nn.GELU(), nn.Linear(d, d))
        s.act = nn.Sequential(nn.Linear(edim, d), nn.GELU(), nn.Linear(d, d)); s.film = nn.Linear(d, 2 * d)
        s.sim = nn.Linear(1, d)                                             # label-text/activity-text affinity -> zero-shot ability
        s.scene = nn.Parameter(torch.zeros(1, 1, d)); s.pool = nn.Linear(d, d)   # scene-level context token
        s.rel = RelBias(H); s.layers = nn.ModuleList([BiasedLayer(d, H, p) for _ in range(L)])
        s.norm = nn.LayerNorm(d); s.role = nn.Linear(d, 3); s.app = nn.Sequential(nn.Linear(2 * d, d), nn.GELU(), nn.Linear(d, 1))
    def forward(s, x, m, b, a):
        x = x.float(); n = x.shape[0]
        sim = (x[:, :, :EDIM] * a[:, None, :]).sum(-1, keepdim=True)
        ae = s.act(a); g, bt = s.film(ae).chunk(2, -1)
        o = s.obj(x) * (1 + g[:, None]) + bt[:, None] + s.sim(sim)
        mf = m.float()[..., None]; pooled = (o * mf).sum(1) / mf.sum(1).clamp_min(1)
        h = torch.cat([s.scene.expand(n, -1, -1) + s.pool(pooled)[:, None] + ae[:, None], o], 1)
        bias = F.pad(s.rel(b.float()), (1, 0, 1, 0))
        km = torch.cat([torch.ones(n, 1, dtype=torch.bool, device=x.device), m], 1)
        for l in s.layers: h = l(h, bias, km)
        h = s.norm(h)
        return s.app(torch.cat([h[:, 0], ae], -1)).squeeze(-1).float(), s.role(h[:, 1:]).float()


def load_checkpoint(path, device="cpu"):
    """-> (model in eval mode, checkpoint dict). Strict load: any architecture mismatch raises."""
    ck = torch.load(path, map_location=device, weights_only=False)
    hp = ck["hp"]
    model = SceneActV2(fdim=ck["fdim"], edim=ck["emb"]["dim"], d=hp["d"], L=hp["L"], H=hp["H"], p=hp["p"]).to(device)
    model.load_state_dict(ck["state"], strict=True)
    return model.eval(), ck
