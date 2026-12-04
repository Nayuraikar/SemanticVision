import os, pytest, torch
from extras.sceneact.sceneact import load_checkpoint

CK = os.path.join(os.path.dirname(__file__), "fixtures", "sceneact", "sceneact_checkpoint.pt")


def test_checkpoint_loads_and_runs():
    if not os.path.exists(CK):
        pytest.skip("checkpoint not present")
    m, ck = load_checkpoint(CK)
    n, N = 2, ck["nmax"]
    x = torch.randn(n, N, ck["fdim"]); mask = torch.zeros(n, N, dtype=torch.bool); mask[:, :10] = True
    b = torch.rand(n, N, 6) + 0.1; a = torch.randn(n, ck["emb"]["dim"])
    with torch.no_grad():
        app, role = m(x, mask, b, a)
        app2, _ = m(x, mask, b, a)
    assert app.shape == (n,) and role.shape == (n, N, 3) and torch.isfinite(app).all()
    assert torch.equal(app, app2) and len(ck["acts"]) == 70
