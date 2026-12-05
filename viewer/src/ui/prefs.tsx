// Per-viewer UI preferences: theme, reduced motion (OS setting always wins when on), performance mode.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ViewKey } from "../explore/modes";
import type { CorrectionScope } from "../explore/scope";
import type { CorrectMode } from "../activities/tiers";
import type { CorrectionPath } from "../live/pathChoice";
import type { CorrectionVariant } from "../live/paletteCorrectorEnhanced";
import type { CompareView, HighlightStyle } from "../activities/compare";

export const PREFS_KEY = "sv.prefs";
export interface Prefs {
  theme: "dark" | "light"; reduceMotion: boolean; performance: boolean;
  /** rendering only: soft shadows, procedural sky and ambient light, subtle surface noise (live/realistic.ts); on by default */
  realistic: boolean;
  /** lamp assist (live/lampAssist.ts): its own overlay dot on the corrected panels; ring pattern optional */
  lampAssist: boolean; lampRing: boolean;
  /** show the scenes as shipped, without the look pass (live/look.ts) */
  originalGeometry: boolean;
  /** Explore: view mode (keys 1-4) and the outline on changed objects (key H) */
  viewMode: ViewKey; highlight: boolean;
  /** Explore: which part of a correction is shown */
  scope: CorrectionScope;
  /** guided screen: which activity tiers /correct may change; the rest is sent as hold */
  /** null: the default rule of live/correctionMode.ts */
  correct: CorrectMode | null;
  /** which correction the live screen runs; the default is the one docs/CORRECTION.md's A/B rule chose */
  correctionPath: CorrectionPath;
  /** v2 palette corrector: Standard (v2) or Enhanced (two-tier, live/paletteCorrectorEnhanced.ts); default Standard (Enhanced fails Tier-1 preservation, docs/AUDIT_PHASE0.md) */
  correctionVariant: CorrectionVariant;
  /** EXPERIMENTAL (docs/AUDIT_PHASE0.md Phase 2): Enhanced keeps every Tier-1 object at its authored colour; default off, Enhanced otherwise unchanged */
  lockTier1: boolean;
  /** local Ollama naming of objects the rules cannot name; model name only, never images */
  ollamaModel: string;
  /** guided comparison view; simStrength 0..1 scales the colour-blind simulation on screen only */
  compareView: CompareView; highlightStyle: HighlightStyle; simStrength: number;
  /** guided screen: ask a local Ollama for extra activities. Off by default. */
  llmEnabled: boolean; llmModel: string;
}
export const DEFAULT_PREFS: Prefs = { theme: "dark", reduceMotion: false, performance: false, realistic: true, lampAssist: true, lampRing: false, originalGeometry: false, viewMode: 2, highlight: false, scope: "critical", correct: null, correctionPath: "v2", correctionVariant: "standard", lockTier1: false, ollamaModel: "qwen2.5:3b",
  compareView: "divider", highlightStyle: "box", simStrength: 1,
  llmEnabled: false, llmModel: "qwen2.5:3b" };

const STORED_VERSION = 4;

export function loadPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    return {
      theme: p.theme === "light" ? "light" : "dark", reduceMotion: p.reduceMotion === true, performance: p.performance === true, realistic: p.realistic !== false, lampAssist: p.lampAssist !== false, lampRing: p.lampRing === true, originalGeometry: p.originalGeometry === true,
      viewMode: [1, 2, 3, 4].includes(p.viewMode) ? p.viewMode : 2, highlight: p.highlight === true,
      scope: p.scope === "whole" ? "whole" : "critical",
      // before v 3 the stored mode was written whether or not it had been chosen ("top" in v 1, "medium" in v 2)
      correct: (p.v >= 3 && ["top", "medium", "whole"].includes(p.correct))
        || (p.v === 2 && (p.correct === "top" || p.correct === "whole")) ? p.correct : null,
      // before v 4 the v1 default "new" was written whether or not it had been chosen
      correctionPath: p.correctionPath === "old" ? "old" : p.v >= 4 && p.correctionPath === "new" ? "new" : "v2",
      correctionVariant: p.correctionVariant === "enhanced" ? "enhanced" : p.correctionVariant === "b1" ? "b1" : "standard",
      lockTier1: p.lockTier1 === true,
      ollamaModel: typeof p.ollamaModel === "string" && p.ollamaModel.trim() ? p.ollamaModel : DEFAULT_PREFS.ollamaModel,
      compareView: p.compareView === "three" ? "three" : "divider",
      highlightStyle: p.highlightStyle === "dot" || p.highlightStyle === "off" ? p.highlightStyle : "box",
      simStrength: typeof p.simStrength === "number" && p.simStrength >= 0 && p.simStrength <= 1 ? p.simStrength : 1,
      llmEnabled: p.llmEnabled === true, llmModel: typeof p.llmModel === "string" ? p.llmModel : DEFAULT_PREFS.llmModel,
    };
  } catch { return DEFAULT_PREFS; }
}

const QUERY = "(prefers-reduced-motion: reduce)";
const media = () => (typeof matchMedia === "function" ? matchMedia(QUERY) : null);

interface PrefsValue extends Prefs {
  /** effective: user toggle OR OS preference */
  still: boolean;
  set(p: Partial<Prefs>): void;
}

const Ctx = createContext<PrefsValue>({ ...DEFAULT_PREFS, still: false, set: () => {} });
export const usePrefs = () => useContext(Ctx);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [osStill, setOsStill] = useState(() => media()?.matches ?? false);
  useEffect(() => {
    const m = media();
    if (!m?.addEventListener) return;
    const f = () => setOsStill(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  const still = prefs.reduceMotion || osStill;
  useEffect(() => {
    const d = document.documentElement.dataset;
    d.theme = prefs.theme; d.motion = still ? "reduced" : "full"; d.perf = String(prefs.performance);
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, v: STORED_VERSION })); } catch { /* storage unavailable */ }
  }, [prefs, still]);
  const value = useMemo(() => ({ ...prefs, still, set: (p: Partial<Prefs>) => setPrefs((c) => ({ ...c, ...p })) }), [prefs, still]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
