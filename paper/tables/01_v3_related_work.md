# 01_v3_related_work

Source: docs/final_eval_v3/tables/related_work.tex
Status label: NOT-A-RESULT (feature comparison)
Caption (copied): NOT-A-RESULT Related-work comparison. n/v = not verified in this study (RELATED_WORK.md lists what was read and what was not).

| method | simulation | optimiser | lighting | temporal | observer-aware | parallel | code available |
|---|---|---|---|---|---|---|---|
| Kuhn et al. 2008 | own dichromat plane (as read) | mass-spring | no | no | dichromat only | n/v | n/v |
| Machado  | Oliveira 2010 | dichromat plane | eigenvector projection | no | yes (sense continuity) | dichromat only | n/v (real-time in title) |
| Rasche et al. 2005 | n/v | constrained optimisation | no | no | dichromat | n/v | n/v |
| Huang et al. 2007 | Brettel | Lagrange / CIELAB | no | no | prot./deut. | n/v | n/v |
| Error-shift daltonise | LMS plane | closed form | no | no | prot./deut. | per-pixel (trivial) | many (not cited) |
| Swin 2023 (as found) | n/v | trained network | no | no | n/v | GPU | yes (no licence) |
| InnoColor (as found) | n/v | distilled network | no | n/v | n/v | on-device | yes (MIT) |
| Hue4U 2025 | Machado | daltonise matrix | no | no | severity-adaptive | GPU shader | not found |
| SemanticVision B1 + PAGP | Machado (+Brettel, Vienot held-out) | greedy + maximin palette | SH-L2, shadows, CAT16 | event-driven + EMA | kind + severity, calibrated | NEON, OpenMP, Metal | yes (this repository) |
