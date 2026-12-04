"""PRODUCT gate on safety-lamp corrections, judged under the SELECTED observer (its model, severity and thresholds).

It runs only at the /correct API, on the colours about to be sent. core.server.solve and Corrector, which the benchmarks
call, never use it: accepting a candidate under an observer is optimising for that observer, so gated output must NOT be
reported as independent (held-out) evidence.

Definitions are the existing ones: pairs from solver.problem.lamp_pairs, distance D and threshold tau from the
observer's confusion graph (confusing: D < tau). A pair NEEDS correction if it is confusing and adjacent (weighted in the
graph). Guarantees over ALL informative pairs, adjacent or not, for the snapshot it is given:
  - a distinguishable pair stays distinguishable (D >= tau);
  - a confusing pair never gets closer;
  - if no needed pair is fixed or improved (> MIN_GAIN), no lamp changes (exact originals);
  - otherwise reverting any one kept entry would lose a fix or improvement, lose more than MIN_GAIN of separation on a
    needed pair, or break a guarantee above. Entries are tested one at a time, so a mutually dependent group beside a
    useful entry is not searched for.
Distinguishable pairs may still move closer while staying above tau, when a kept entry requires it.
The guarantees hold for the core colour model, not for rendered pixels.
Decisions are per palette entry (same class+state+colour share one correction, SPEC 5.5)."""
from __future__ import annotations
from dataclasses import dataclass, field

import numpy as np

from core.observers import Observer
from core.perception import color as C, distance as Dst
from core.solver.problem import LAMP_CLASSES, SAFETY_TAGS, Scene, lamp_pairs
from protocol.models import Overrides, PaletteOverride, Snapshot

MIN_GAIN = 0.5       # dE00 below this is "unchanged" (the tolerance the safety-lamp reports already use)
EPS = 1e-6


@dataclass
class GateReport:
    informative: int = 0                       # adjacent informative lamp pairs under this observer
    confusing: int = 0                         # ... of which D < tau on the original colours (these need correction)
    fixed: int = 0                             # needed pairs at D >= tau after the gate
    unmet: int = 0                             # needed pairs still below tau
    kept: list = field(default_factory=list)       # lamp ids that keep a changed colour
    reverted: list = field(default_factory=list)   # lamp ids whose proposed change was rejected


def _with_colours(snap: Snapshot, chosen: dict) -> Snapshot:
    return snap.model_copy(update={"objects": [
        o.model_copy(update={"albedo_rgb": chosen[o.id][0], "emissive_rgb": chosen[o.id][1]}) if o.id in chosen else o
        for o in snap.objects]})


def gate_lamps(snap: Snapshot, ov: Overrides, obs: Observer, base=None) -> tuple[Overrides, GateReport]:
    """-> (new Overrides, report). Only safety-lamp palette entries are judged; `ov` is not modified.
    base: optional () -> Scene.from_snapshot(snap) with default arguments, shared within a request; only read."""
    objs = snap.objects
    proposed = {p.id: (p.albedo, p.emissive) for p in ov.palette_overrides}
    lamp = np.array([o.cls in LAMP_CLASSES and bool(set(SAFETY_TAGS) & set(o.task_tags)) for o in objs], bool)
    rep = GateReport()
    if not lamp.any():
        return ov, rep
    full = {o.id: (proposed[o.id][0], o.emissive_rgb if proposed[o.id][1] is None else proposed[o.id][1])
            for o in objs if o.id in proposed}
    changed = np.array([bool(lamp[k]) and o.id in full and (
        np.abs(np.subtract(full[o.id][0], o.albedo_rgb)).max() > EPS
        or np.abs(np.subtract(full[o.id][1], o.emissive_rgb)).max() > EPS) for k, o in enumerate(objs)])

    scene = base() if base else Scene.from_snapshot(snap)
    graph = scene.graph(obs)
    informative = lamp_pairs(objs)[0]
    ia, ib = np.nonzero(np.triu(informative))
    tau, d0 = graph.tau[ia, ib], graph.D[ia, ib]
    adjacent = graph.weight[ia, ib] > 1e-9
    confusing = d0 < tau
    need = confusing & adjacent
    rep.informative, rep.confusing = int(adjacent.sum()), int(need.sum())

    seen = lambda colours: C.linear_to_lab(Dst.perceived(colours, **scene.perceive_kw(obs)))
    lab0 = seen(scene.colors)
    lab1 = seen(Scene.from_snapshot(_with_colours(snap, {i: v for i, v in full.items()})).colors)

    def judge(units):
        use = changed & np.isin(scene.groups, list(units))
        lab = np.where(use[:, None], lab1, lab0)
        d = C.ciede2000(lab[ia], lab[ib]) if len(ia) else np.zeros(0)
        bad = (~confusing & (d < tau)) | (confusing & (d < d0 - EPS))
        return d, bad, need & (d >= tau), need & (d > d0 + MIN_GAIN)

    # candidates: changed entries that have a lamp on a pair needing correction
    wanted = {int(scene.groups[k]) for k in np.r_[ia[need], ib[need]]}
    units = {int(scene.groups[k]) for k in np.flatnonzero(changed)} & wanted
    # 1. remove the entries behind violations, keeping as many needed fixes as possible (none left = no violation)
    # Terminates: each pass breaks or removes one entry from the finite set. With none left the colours are the originals,
    # which cannot violate (an already confusing original is not a violation), so a bad pair always has a culprit.
    while True:
        _, bad, _, _ = judge(units)
        if not bad.any():
            break
        culprits = sorted({int(scene.groups[k]) for k in np.r_[ia[bad], ib[bad]] if changed[k]} & units)

        def rank(u):
            d, b, fixed, improved = judge(units - {u})
            return (-int(b.sum()), int(fixed.sum()), int(improved.sum()), float(np.minimum(d, tau)[need].sum()))
        units.remove(max(culprits, key=rank))
    # 2. minimal change: drop every entry whose removal breaks nothing and loses no needed fix, no improvement and no
    #    more than MIN_GAIN of separation on any needed pair (so a partner's small gain cannot discard a larger one)
    # Terminates: another pass runs only after an entry was removed, so at most len(units) + 1 passes.
    pruned = True
    while pruned:
        pruned = False
        for u in sorted(units):
            d, _, fixed, improved = judge(units)
            d2, bad, f2, i2 = judge(units - {u})
            adds = need & (d - d2 > MIN_GAIN)
            if not (bad.any() or (fixed & ~f2).any() or (improved & ~i2).any() or adds.any()):
                units.remove(u)
                pruned = True
    # entries can justify only each other (reverting one alone breaks a pair): with no benefit at all, keep none
    _, _, fixed, improved = judge(units)
    if not (fixed | improved).any():
        units = set()

    d, bad, fixed, _ = judge(units)
    assert not bad.any()
    keep = changed & np.isin(scene.groups, list(units))
    rep.fixed, rep.unmet = int(fixed.sum()), int((need & ~fixed).sum())
    rep.kept = sorted(o.id for k, o in enumerate(objs) if keep[k])
    rep.reverted = sorted(o.id for k, o in enumerate(objs) if changed[k] and not keep[k])

    authored = {o.id: (o.albedo_rgb, o.emissive_rgb) for k, o in enumerate(objs) if lamp[k] and not keep[k]}
    palette = [PaletteOverride(id=p.id, albedo=authored[p.id][0], emissive=authored[p.id][1]) if p.id in authored else p
               for p in ov.palette_overrides]
    # reported "after" values must describe the colours actually sent
    after = scene.graph(obs, Scene.from_snapshot(_with_colours(snap, {**full, **authored})).colors)
    at = {i: k for k, i in enumerate(scene.ids)}
    pairs = []
    for p in ov.confusion_pairs:
        a, b = at[p.ids[0]], at[p.ids[1]]
        pairs.append(p.model_copy(update={"de00_after": float(after.D[a, b]),
                                          "feasible": bool(after.D[a, b] >= after.tau[a, b])}))
    flag = (f"lamp_gate:confusing={rep.confusing},kept={len(rep.kept)},reverted={len(rep.reverted)},"
            f"unmet={rep.unmet}")
    diag = ov.diagnostics.model_copy(update={"fallback_flags": [*ov.diagnostics.fallback_flags, flag]})
    return ov.model_copy(update={"palette_overrides": palette, "confusion_pairs": pairs, "diagnostics": diag}), rep
