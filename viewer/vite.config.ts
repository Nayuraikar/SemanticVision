import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import type { Plugin } from "vite";
import { ALL_MANIFESTS } from "./src/library/index";

/** dev server only, read only: public/scenes/<id>.glb when it exists, else that scene's stand-in from the dataset */
const libraryGlbs = (): Plugin => ({
  name: "sv-library-glbs",
  configureServer(server) {
    const dataset = process.env.SV_GLB_DIR ?? path.join(os.homedir(), "Downloads/SemanticVision_glbs/named");
    const real = (id: string) => path.resolve(__dirname, "public/scenes", `${id}.glb`);
    server.middlewares.use("/library-glb", (req, res) => {
      const url = (req.url ?? "").split("?")[0];
      if (url === "/status") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(Object.fromEntries(ALL_MANIFESTS.map((m) => [m.id, { real: fs.existsSync(real(m.id)) }]))));
        return;
      }
      const found = ALL_MANIFESTS.find((m) => `/${m.id}.glb` === url);
      const own = found && fs.existsSync(real(found.id));
      const file = own ? real(found.id) : found?.standIn.kind === "glb" ? path.join(dataset, found.standIn.file) : null;
      if (!file || !fs.existsSync(file)) { res.statusCode = 404; res.end("not a library scene"); return; }
      res.setHeader("Content-Type", "model/gltf-binary");
      res.setHeader("X-SV-Source", own ? "real" : "stand-in");
      fs.createReadStream(file).pipe(res);
    });
  },
});

/** dev server only, read only: examples/<slug>/{scene.glb,labels.json,manifest.json} at the repo root; a slug is listed when it has scene.glb */
const exampleFiles = (): Plugin => ({
  name: "sv-examples",
  configureServer(server) {
    const root = path.resolve(__dirname, "../examples");
    const NAMES: Record<string, string> = { "scene.glb": "model/gltf-binary", "labels.json": "application/json", "manifest.json": "application/json" };
    server.middlewares.use("/examples-glb", (req, res) => {
      const parts = (req.url ?? "").split("?")[0].split("/").filter(Boolean).map(decodeURIComponent);
      if (parts.length === 1 && parts[0] === "index") {
        const slugs = fs.existsSync(root) ? fs.readdirSync(root).filter((d) => !d.startsWith("_") && /^[A-Za-z0-9][\w.-]*$/.test(d) && fs.existsSync(path.join(root, d, "scene.glb"))).sort() : [];
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(slugs.map((slug) => ({ slug, labels: fs.existsSync(path.join(root, slug, "labels.json")), manifest: fs.existsSync(path.join(root, slug, "manifest.json")) }))));
        return;
      }
      const [slug, name] = parts;
      const file = parts.length === 2 && /^[A-Za-z0-9][\w.-]*$/.test(slug) && !slug.startsWith("_") && NAMES[name] ? path.join(root, slug, name) : null;
      if (!file || !fs.existsSync(file)) { res.statusCode = 404; res.end("not an example file"); return; }
      res.setHeader("Content-Type", NAMES[name]);
      fs.createReadStream(file).pipe(res);
    });
  },
});

const nm = (p: string) => path.resolve(__dirname, "node_modules", p);

export default defineConfig({
  plugins: [react(), libraryGlbs(), exampleFiles()],
  // adapters/threejs lives outside viewer/, so its bare imports must resolve here
  resolve: {
    alias: {
      three: nm("three"), react: nm("react"), "react-dom": nm("react-dom"),
      "@dimforge/rapier3d-compat": nm("@dimforge/rapier3d-compat"),
    },
  },
  // the CLIP worker imports lazily, which the default iife worker format cannot bundle
  worker: { format: "es" },
  server: { port: 5173, fs: { allow: [".."] } },
  test: { include: ["../adapters/threejs/**/*.test.ts", "src/**/*.test.{ts,tsx}"], environment: "node" },
});
