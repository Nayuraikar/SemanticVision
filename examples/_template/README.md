# Your own scene
1. Copy this folder to `examples/<name>/` and add your model there as `scene.glb` (a single binary glTF, Y up, metres).
2. Write `labels.json` (see `labels.example.json`): one entry per mesh name, each with a `class` and a `role` (hazard, status_indicator, wayfinding, interactive, surface_path, agent, structure_decor, neutral). `state` and `task_tags` are optional.
3. Optionally add `manifest.json` (see `manifest.example.json`); only `spawn` changes the scene.
4. Start the app with `scripts/start.sh`; a "Your scene" card appears in the library. CLIP is not run on it. Meshes without an entry are named from their mesh name, else shown as uncertain, and the card lists them.
5. A mistake in `labels.json` or `manifest.json` is reported with the file and the entry. Folders starting with `_` (this one) are ignored.
