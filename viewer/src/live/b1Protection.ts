// Phase 3D: the protection policy of the B1 variant (docs/PHASE3D_PROTECTION_POLICY_REPORT.md). Pure functions; the engine applies them.
// (Phase 3F: the integrity test is against a physical bracket, not a point prediction; see bracketAfter.)
// B1's objective is the preregistered maximin over near pairs under its own hard constraints. It has NO never-worse rule over every measured pair,
// so a lower separation of some pair is an objective matter, not a failure, and never triggers a rollback here. What does trigger one:
//   tier1:     a Tier-1 object whose own material was changed (the hard requirement of the Tier-1 lock), or whose rendered colour moved because of it;
//   integrity: an overridden object whose rendered colour is not the colour its own material change predicts (a wrong draw / wrong mapping).
import { deltaE, type Rgb } from "./colour";
import { THIN_PX, type Rendered, type Tier1Report } from "./tier1";

/** typical-vision dE00 between the rendered colour and the colour BRACKET (Phase 3F, below) above which a draw is called wrong. A priori, not tuned.
 *  Phase 3E measured the old point predictor on real WebGL: glossy / dark-albedo objects reached 13 dE, injected faults 16-34 dE */
export const INTEGRITY_DE = 6;
/** below this many eroded pixels a median is too noisy to judge a draw (same bound as the Tier-1 audit's "thin mask") */
export const INTEGRITY_MIN_PX = THIN_PX;

/** the rendered colour a material change predicts: the object's own before-colour scaled per channel by new/original palette colour
 *  (lighting is the same in both draws); additive for a channel the original does not have */
export function predictedAfter(before: Rgb, original: Rgb, shown: Rgb): Rgb {
  return before.map((b, i) => (original[i] > 1e-3 ? b * (shown[i] / original[i]) : b + (shown[i] - original[i]))).map((v) => Math.min(1, Math.max(0, v))) as Rgb;
}
/** Phase 3F: what a material change can physically produce, per channel. A real draw is  rendered = albedo*D + S  (D light, S = reflection / emission /
 *  see-through, S >= 0, the same in both draws of one frame). With before = a*D + S and after = a'*D + S:  after = before*r - S*(r-1), r = a'/a, 0 <= S <= before,
 *  so after lies between before and before*r - whatever D and S are (matte, glossy, metal, emissive, transparent). The old point predictor assumed S = 0
 *  (after = before*r) and over-reported for glossy / dark-albedo objects (docs/PHASE3F_CODE_AUDIT_REPORT.md). A channel whose original albedo is ~0 has no
 *  upper bound (D unknown): [before, 1]. Returns `after` clamped into the bracket. */
export function bracketAfter(before: Rgb, original: Rgb, shown: Rgb, after: Rgb): Rgb {
  return after.map((v, i) => {
    const b = before[i], o = original[i], s = shown[i];
    if (!(o > 1e-3)) return Math.min(1, Math.max(Math.min(b, 1), v));         // original lacks the channel: after >= before (S >= 0), no upper bound
    const e = Math.min(1, Math.max(0, b * (s / o)));
    return Math.min(Math.max(b, e), Math.max(Math.min(b, e), v));
  }) as Rgb;
}
export interface IntegrityFailure { id: string; de: number }
/** Phase 3F: what the integrity check can say about one object. `safe` = measured and within INTEGRITY_DE of the prediction; `failure` = measured and
 *  beyond it, or a measurement that is not a finite colour (a corrupt readback fails closed); `uncertain` = the check could not judge (reason says why).
 *  `uncertain` is NEVER evidence of safety: it is reported, not counted as verified. */
export type IntegrityReason = "no-readback" | "not-measured" | "thin-mask" | "ineligible-material" | "unchanged" | "non-finite";
/** `de` = dE00 of the rendered colour to the bracket (0 = inside; what the decision uses); `dePoint` = dE00 to the old point prediction (diagnostic only) */
export interface IntegrityVerdict { id: string; verdict: "safe" | "failure" | "uncertain"; reason?: IntegrityReason; de?: number; dePoint?: number; pixels?: number }
const finite3 = (c: readonly number[] | undefined) => !!c && c.length >= 3 && c.every((v) => Number.isFinite(v));
/** every shown (overridden) object gets a verdict. Unchanged objects (shown === authored) carry nothing to predict and are listed as uncertain/"unchanged"
 *  only if they were asked for; they never count as failures */
export function integrityAudit(
  objects: readonly { id: string; rgb: Rgb }[], shown: ReadonlyMap<string, Rgb>, rendered: Rendered | null, eligible: (id: string) => boolean = () => true,
): IntegrityVerdict[] {
  const out: IntegrityVerdict[] = [];
  for (const o of objects) {
    const s = shown.get(o.id);
    if (!s) continue;                                                           // not overridden: not this check's business
    if (!rendered) { out.push({ id: o.id, verdict: "uncertain", reason: "no-readback" }); continue; }
    const r = rendered.get(o.id);
    if (!r) { out.push({ id: o.id, verdict: "uncertain", reason: "not-measured" }); continue; }
    if (!eligible(o.id)) { out.push({ id: o.id, verdict: "uncertain", reason: "ineligible-material", pixels: r.pixels }); continue; }
    if (finite3(s) && s.every((v, i) => Math.abs(v - o.rgb[i]) < 1e-6)) { out.push({ id: o.id, verdict: "uncertain", reason: "unchanged", pixels: r.pixels }); continue; }
    if (!finite3(s) || !finite3(o.rgb)) { out.push({ id: o.id, verdict: "failure", reason: "non-finite", de: Infinity, pixels: r.pixels }); continue; }
    if (r.pixels < INTEGRITY_MIN_PX) { out.push({ id: o.id, verdict: "uncertain", reason: "thin-mask", pixels: r.pixels }); continue; }
    if (!finite3(r.before) || !finite3(r.after)) { out.push({ id: o.id, verdict: "failure", reason: "non-finite", de: Infinity, pixels: r.pixels }); continue; }
    const de = deltaE(r.after, bracketAfter(r.before, o.rgb, s, r.after)), dePoint = deltaE(r.after, predictedAfter(r.before, o.rgb, s));
    out.push({ id: o.id, verdict: de > INTEGRITY_DE ? "failure" : "safe", de, dePoint, pixels: r.pixels });
  }
  return out;
}
/** `objects`: id + original palette colour; `shown`: palette colour currently drawn per overridden object; `eligible`: objects whose material the
 *  prediction holds for (plain / shared colour, not textured or vertex-coloured). Failures only: same decisions as before Phase 3F for finite data;
 *  a non-finite measurement on a judged object is now a failure instead of being silently passed (NaN > 6 is false) */
export function renderIntegrity(
  objects: readonly { id: string; rgb: Rgb }[], shown: ReadonlyMap<string, Rgb>, rendered: Rendered | null, eligible: (id: string) => boolean = () => true,
): IntegrityFailure[] {
  return integrityAudit(objects, shown, rendered, eligible).filter((v) => v.verdict === "failure").map((v) => ({ id: v.id, de: v.de ?? Infinity }));
}
/** Tier-1 objects the audit found changed by their own material (the genuine violations; rendered `bleed` / `mask` stay reports) */
export function tier1Violations(audit: Tier1Report | null): string[] {
  if (!audit) return [];
  return [...new Set([...audit.materialChanged, ...audit.renderedChanged.filter((c) => c.cause === "material").map((c) => c.id)])];
}
/** what the B1 guard does about a check: ids by reason. Tier 1 wins over integrity for the same object */
export function b1Violations(audit: Tier1Report | null, failures: readonly IntegrityFailure[]): Map<string, "tier1" | "integrity"> {
  const out = new Map<string, "tier1" | "integrity">();
  for (const f of failures) out.set(f.id, "integrity");
  for (const id of tier1Violations(audit)) out.set(id, "tier1");
  return out;
}
