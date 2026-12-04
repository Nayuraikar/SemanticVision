import { VEHICLES, act, freeExplore, keys, need } from "./common";
import type { SceneManifest } from "./types";

const GATES = keys("gate|gate number");
const BOARDS = keys("board|screen|display|fids");
const CAROUSEL = keys("carousel|slat|belt");
const LUGGAGE = keys("suitcase|luggage|baggage|bag|trolley case");
const ARROWS = keys("arrow|wayfinding|direction|sign|signboard");

export const airport: SceneManifest = {
  id: "airport", title: "Airport",
  description: "Gates, status lamps, a baggage carousel and service vehicles.",
  standIn: { kind: "glb", file: "scene06_airport_apron_named.glb" },
  drivable: { match: keys("service vehicle|vehicle|cart|buggy|tug"), label: "service vehicle" },
  activities: [
    act("find_gate", "Find departure gate", "walk", {
      primary: [ARROWS, BOARDS, keys("gate number")],
      secondary: [GATES, keys("walkway|terminal")],
      needs: [need("gate numbers or gate signs", GATES)],
      objective: "Find a gate: follow gate numbers, arrows and information boards.",
    }),
    act("collect_baggage", "Collect baggage", "walk", {
      primary: [CAROUSEL, LUGGAGE],
      secondary: [ARROWS, BOARDS],
      needs: [need("a baggage carousel", CAROUSEL), need("luggage", LUGGAGE)],
      objective: "Go to the carousel and press E on your suitcase to follow it.",
    }),
    act("navigate", "Navigate terminal", "walk", {
      primary: [ARROWS, keys("walkway|terminal|exit|zone|cone")],
      secondary: [VEHICLES, GATES],
      needs: [need("signs, walkways or arrows", { keys: new RegExp(`${ARROWS.keys!.source}|\\bwalkways?\\b`) })],
      movers: VEHICLES, objective: "Walk through using the walkways and signs.",
    }),
    act("board_flight", "Board a flight", "walk", {
      primary: [keys("boarding|jet ?bridge|door|gate lamp|status lamp")],
      secondary: [GATES, ARROWS, keys("aircraft")],
      needs: [need("a boarding point", keys("boarding|jet ?bridge"))],
      objective: "Reach the boarding point and check the gate lamp.",
    }),
    freeExplore(),
  ],
  interaction: { items: { match: keys("suitcase|luggage"), effect: "select", counter: "suitcase selected" }, cycleLamps: keys("status lamp|gate lamp|status light") },
};
