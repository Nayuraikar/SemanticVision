# Palette correction v2.1 amendment (written before any v2.1 code or run; docs/CORRECTION_V2.md stays unedited)

Constants of CORRECTION_V2.md are unchanged: target = min(25, max(12, normal DE00)), MARGIN 1.0, shift limits 30/20,
protection floor min(before, 12), update cap 6, 20 non-lamp key pairs. Simulated DE00 only, not human validation.

## 1. Rendered-confusable pairs are attempted (amends B)
- "Already clear" now means: Machado before >= target at the palette level AND, where both representatives are measured,
  at the rendered level (rendered "before" medians of E, through the same observer simulation).
- A non-lamp pair clear at palette level but below target at the rendered level is a key pair (it counts in the 20).
  Its rendered deficit = target - rendered before (> 0). A pair that fails at palette level keeps deficit 0.
- Solve constraint for such a pair: palette-level Machado DE00 >= target + deficit + MARGIN, within the existing shift
  limits, hue lock and protection. Not reachable: it is "needs cue" with the best achieved value, as before.
- Classification (I) is unchanged: judged on measured values.

## 2. "Update cap" never leaves a pair unsolved (amends D3)
- A capped update (no colour moves more than DE00 6) is continued at the next update, from the colours shown, until every
  attempted key pair is met or a further update changes nothing (then the pair is infeasible, as a cold solve would
  say). Per update the 6 cap holds: all colours move together by one fraction of their way to the solve (the largest
  whose biggest step is within 6). Protection is judged on the finished solve, not on capped steps (found by the first
  unit test: a protected pair can pass below its floor on the way to a solution that satisfies it, so testing every
  step stalled 2 of 6 colours; this was amended once, before any run). While a capped continuation is in progress,
  rendered rollbacks wait for its end. The solve after a capped update starts cold (no warm start from the mid-way
  colours: warm-started solves walked a shrinking fraction and never arrived); only the cap ties it to what is shown.
- A pair is never reported unresolved only because the cap stopped a solve; the status stays "update cap" until done.
- Test: a cold solve and the capped sequence reach the same met/not-met outcome per pair.

## 3. Smarter rollback (amends D2)
- When a rendered pair falls below its floor, the offending colour is reverted as before, then ONE retry per pair is made:
  a solve with that object pair as a hard constraint at palette level, DE00 >= (palette DE00 after the failed solve) +
  (rendered floor - rendered after), where the rendered floor is min(before, 12) - 1. A pair violated again after the
  retry is rolled back for good. Reported: retried and recovered counts (recovered: the pair is not worsened after the
  retry and the reverted colour is applied again).

## 4. Cue noise (amends G)
- Objects with role structure_decor, surface_path or neutral get no cue tag. Cues remain only for lamps of lamp-lamp pairs
  and the other objects of key pairs colour does not settle. A pair with an untagged object cannot be cue-assisted.
  The legend stays.

## 5. Reporting
- One table per scene, protan 1.0, v1 vs v2.1: robust, model-dependent, cue, unresolved, already clear, clear pairs
  worsened at the PALETTE level (clear pairs with after < min(before,12)), clear pairs worsened at the RENDERED level
  (same at rendered, slack 1), key pairs total. The protection-set worsened counts of earlier reports are separate.
- Gate: if v2.1 separates fewer pairs by colour (robust) than v2 did (road 2, industrial 4, railway 2), stop and report.
