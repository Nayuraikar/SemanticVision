# Assets
No third-party assets are used. Every model, texture and colour in the scenes and in the look pass is generated in code:
- `scripts/make_city_street.py` (examples/city_street/scene.glb), `scripts/make_test_example.py` (examples/test): numpy + scipy.
- `viewer/src/live/look.ts`: three.js primitives and canvas-generated noise / tile textures (added background props only).
- `viewer/src/live/realistic.ts`: procedural sky and noise bump.

CC0 packs (Khronos glTF-Sample-Assets, Kenney, Quaternius, Poly Haven) were considered and not fetched: this pass stays procedural. If one is added later, record its licence file and source URL here first.
