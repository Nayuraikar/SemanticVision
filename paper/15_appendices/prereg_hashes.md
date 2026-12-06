# Appendix C: preregistration hashes

Hash files are the repository `.sha256` files (full sha256 copied). Verification run by `shasum -a 256 -c` in this build (documentation task, read-only).

| prereg file | sha256 (from .sha256 file) | `shasum -c` from its own folder | `shasum -c` from repo root |
|---|---|---|---|
| eval/PREREG_FROZEN.md | f6f24bfe38cc8a8538c40af758ddc06d99c4881fae3eaf8d9b1e8335069004fd | FAILED (sha file holds a root-relative path) | OK |
| eval_v2/PREREG_V2_FROZEN.md | daa08af88845af958bbe5ff5610ca10b3fea4eefa0cabffcca9b679a683bf1cd | FAILED (sha file holds a root-relative path) | OK |
| docs/final_eval_v3/PREREG_V3.md | 471ef0f7459dbf36107551aa29a6beda62e5cc25b0a41e0e8de1a1d0f088cc3b | OK | not run |
| docs/final_eval_v3/PREREG_V3_1.md | 05b82dadf8b834b1b8464390842f54a267771aa2877afe5adb3e65b025947c07 | OK | not run |
| docs/final_eval_v3/v3_2/PREREG_V3_2.md | 76ab208f53241a389ee255e89cc824e1016001118849420e54d5894c3de19ed6 | OK | not run |
| docs/final_eval_v3/PREREG_V3_3_EXT.md | ab5efee883ae7edf318c4289b92539354fd7f3f39a20dc56822f4b92b380ecf4 | OK | not run |
| docs/final_eval_v3/v3_3/PREREG_V3_3.md | 70eb2d3154505825cd3a5d6cb3d59ce9bb3f84972a07c7fb6e6bf1460a430493 | OK | not run |
| docs/final_eval_v4/PREREG_V4.md | 9962797dcf61c390029588e4f49ed8079f31904a64c7542f11dc1341f9e56a01 | OK | not run |

The two FAILED-from-own-folder results are path artefacts, not content changes: the same hashes verify OK from the repo root. Frozen-at timestamps: `docs/final_eval_v3/logs/prereg_frozen_at.txt` (two timestamps; which belongs to PREREG_V3 and which to V3_1 is an open question, Appendix F item 2; V4 timestamp has no time zone). Other dates (from deviations): V3_1 frozen 2026-12-05 after the conf run (D4); V3_2 frozen before scoring g22-g27 (D11); V3_3 frozen before g28-g33 scoring (D24). Per-prereg hypotheses, criteria and outcomes: `04_methodology/preregistration.md`.