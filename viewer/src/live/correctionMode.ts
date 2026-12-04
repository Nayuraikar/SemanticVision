// The correction mode that applies until the user picks one.
import type { CorrectMode } from "../activities/tiers";

export const WHOLE_SEVERITY = 0.7, WHOLE_MAX_OBJECTS = 600;
export const defaultMode = (severity: number, objects: number): CorrectMode =>
  (severity >= WHOLE_SEVERITY && objects <= WHOLE_MAX_OBJECTS ? "whole" : "medium");
