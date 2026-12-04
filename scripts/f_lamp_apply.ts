// reads lamp colours (linear) + kind from stdin JSON [{kind, rgb}], writes split colours with the real viewer code
import { split, pulse } from "../viewer/src/live/lampAssist";
import { readFileSync } from "node:fs";
const rows = JSON.parse(readFileSync(0, "utf8")) as { kind: "red" | "amber" | "green"; rgb: number[] }[];
console.log(JSON.stringify(rows.map((r) => ({ split: split(r.rgb, r.kind), trough: pulse(r.kind, r.kind === "red" ? 0.25 : r.kind === "amber" ? 0.5 : 0) }))));
