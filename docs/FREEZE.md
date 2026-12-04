# Freeze (2026-12-01)
rules frozen; evaluation only on unseen scenes 11-15 (development) and 16-22 (held-out)

Frozen: docs/CUE_RULES.md (rules + Addendum 1) and the files that implement or feed it. Scenes 11-22 were not opened
for this integration. Any change to a hash below ends the freeze.

| file | sha256 |
|---|---|
| docs/CUE_RULES.md | e4b5a431fc0e30a4aca3385b6fb7b31a5cd95b5412a98d80d3f906fc081beec1 |
| viewer/src/labeller/experiment/features.ts | fc350885bcc51c7c1d0d938d88b31d72f837e21194b52b2f68ab39299204177e |
| viewer/src/labeller/experiment/views.ts | 7700fb416aff7a757374cc2d767601bbd32de91cc829adff9f22248dbc7521e9 |
| viewer/src/uploadScene/analysis.ts | a81bce684cde7d3e106ac79771a2e6da95d05d26eede9ab628d4a23ff1b4091b |
| viewer/src/activities/priority.ts | ce9860b3ac51f52c1d38d40120a22e1729db4c99fa1e2399d6ca0caa316183b9 |
| viewer/src/activities/library.ts | fb94331fc1ce542f77364b01e265e60071ce9df8d5a977af9390c596436640a8 |
| viewer/src/labeller/names.ts | 628b9da71adcec69bb9a4b5e7b69baa0696b8ca2dc009ffe88bca9748b326a66 |
| viewer/src/labeller/classes.ts | c069d185b7aee6c023edd5dc58aa9799ea7717128597d33b54a1807fdca8cb58 |
| viewer/src/labeller/classifier.ts | 34532d9d6af47fc64ff3fb6390eebd8e745a7f2ca31e6e7065681fe82d9c102e |
| viewer/src/labeller/clip.worker.ts | fcb26ba1cf97974ddbf0dea8e3d94ff54c37d8d85e2d237c388c8bc77b212757 |
| viewer/src/labeller/prompts.json | d416a20d17d67204caa546501a6b271b8b73051e9a1966177220450eaf776fcc |
| viewer/src/labeller/truthMap.ts | 8b0d7bbf14396d4361d4f90b3de9d7d0a75fdea4bfa60d1c6792019d82091d71 |

docs/CUE_RULES.md before Addendum 1 (first 3015 bytes), unchanged:
46810cbc932c77ac5c8758629c5e82d8068593a52f4a9c40f8428250f3fb7ebb

Known limitation: a copied label is not checked; a wrong representative is wrong on its whole cluster
(viewer/src/uploadScene/clusterPipeline.test.ts).
