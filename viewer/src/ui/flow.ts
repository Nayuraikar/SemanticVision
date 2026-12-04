// The product's six steps, one flow: the observer screen always leads to the scene library.
import { go } from "../appState";

export const FLOW_STEPS = ["Observer", "Scene library", "Original", "What was identified", "Activities", "Experience"] as const;
let inFlow = false;
export const startFlow = () => { inFlow = true; };
export const leaveFlow = () => { inFlow = false; };
export const isInFlow = () => inFlow;
export const afterObserver = () => go("#/scenes");
