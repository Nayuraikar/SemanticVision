// Harness for scripts/scope_eval.py: runs the product's own viewer filters (darkness floor, then correction scope) on a
// saved reply. SV_SCOPE_IN=<json {sent, unsteered, reply}> SV_SCOPE_OUT=<json {critical, whole}>. Skipped otherwise.
import { readFileSync, writeFileSync } from "node:fs";
import { it } from "vitest";
import { darkFloor } from "./darkFloor";
import { applyScope } from "./scope";

const { SV_SCOPE_IN: IN, SV_SCOPE_OUT: OUT } = process.env;

it.skipIf(!IN || !OUT)("applies both scopes to saved replies", () => {
  const jobs = JSON.parse(readFileSync(IN!, "utf8")) as Record<string, any>;
  const out = Object.fromEntries(Object.entries(jobs).map(([key, { sent, unsteered, reply }]) => {
    const floored = darkFloor(sent, reply).overrides;
    return [key, {
      critical: applyScope(floored, unsteered.objects, "critical"), whole: applyScope(floored, unsteered.objects, "whole"),
    }];
  }));
  writeFileSync(OUT!, JSON.stringify(out));
});
