1. Run: named/ 01-07 (01 = market); other/ does not exist; heldout/ not opened; held-out protan he-0-000 (vienot, 0.21); data generality.csv.
2. Non-market 02-07: all load, 0 meshes skipped, no crash in load, animation, ground, snapshot or /correct.
3. Textures: no textured material in any file, so the texture path is untested.
4. Animation: all use AnimationMixer + KHR_animation_pointer fallback, 0 unsupported channels (parsed and stepped once, not seen).
5. Labels: unknown ("object") 68-90% (market 77%); no pedestrian in 02-07; cars only in 02 and 06.
6. Labels: 04 and 05 yield only indicator/object; 07 only light/wall/object.
7. View: 04-07 have no mesh in view from fp_camera_spawn (cause unchecked); after Explore's re-aim, in view: 04=31, 05=248, 06=5, 07=11.
8. Pairs: 04-07 report 0 pairs from that view (unchecked: none present, or missed); 06 changes nothing.
9. Pairs <10 dE00 do not drop: 02 1720->1720, 03 706->706 (market 686->686).
10. Changed objects (same on both calls): 02=3, 03=0, 04=6, 05=126, 06=0, 07=3 (market 0).
11. 04, 05, 07 change colours with 0 reported pairs; lamp gate reverts 48 in 05 and 6 in 03; 02, 03, 05 flag infeasible_pairs.
12. Latency, 500 ms budget: first call 02=3.7 s, 03=2.9 s, 05=1.9 s (others <0.3 s; market 5.7 s).
13. Cached second call is still over budget: 02=1.5 s, 03=1.2 s, 05=0.75 s (market 2.3 s).
14. Snapshot build, first/second: 02=244/177 ms, 03=192/130 ms, 05=164/104 ms; 04, 06, 07 <35 ms.
15. Limits: one run per file, one standing viewpoint, jsdom without WebGL (no render or visual check); other observers not tried.
