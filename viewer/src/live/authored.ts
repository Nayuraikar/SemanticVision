// Authored labels for the demo scenes: node-name pattern -> noun (+ role from the vocabulary). Applied before the CLIP text
// fallback and the word matcher; first matching rule wins. Nouns must be in live/vocabulary.ts.
import { ROLE_OF_NOUN } from "./vocabulary";
import type { Role } from "../explore/context";

type Rule = readonly [RegExp, string];
const R = (re: string, noun: string): Rule => [new RegExp(re, "i"), noun];

const INDUSTRIAL: Rule[] = [
  R("annunciator_panel_\\d+_lamp|_lamp_", "lamp"),
  R("pressure_gauge_\\d+_needle|pressure_gauge_\\d+_green_zone|pressure_gauge_\\d+_housing", "pressure gauge"),
  R("valve_\\d+_handle", "valve"), R("valve_\\d+_indicator", "lamp"), R("valve_\\d+_body", "valve"),
  R("control_station_\\d+_screen", "display screen"), R("control_station_\\d+_console", "control panel"),
  R("^roller_", "conveyor belt"), R("chemical_conveyor", "conveyor belt"),
  R("chemical_crate", "crate"), R("^(branch|junction|manifold)", "pipe"),
  R("plant_floor|operator_walkway", "floor"),
];
const RAILWAY: Rule[] = [
  R("(status|door|bottom|top|exit_sign_[a-d]|platform_edge)_?lamp|_lamp$|headlamp|tail_lamp|fare_gate_.*_lamp|exit_sign_.*_lamp", "lamp"),
  R("_text_bar|ticker_bar", "display screen"), R("ticket_machine_\\d+_screen", "display screen"),
  R("departure_board|arrival_board|destination_board", "departure board"),
  R("ticket_machine_\\d+_btn", "push button"), R("ticket_machine", "vending machine"),
  R("platform_sign_.*_(board|pole|arrow)|mezz_sign_.*_(board|pole|arrow)|exit_sign|station_name_plate", "sign"),
  R("route_map", "map"), R("fare_gate|fare_line_barrier", "turnstile"), R("exit_door", "door"),
  R("train_line\\d+_(west|east)_(car|cab|destination|headlamp|tail)", "train"), R("^train_line", "train"),
  R("escalator", "escalator"), R("^(rail_|sleeper)", "rail"), R("tactile_strip|platform_island|track_bed|mezz_floor", "platform"),
  R("fire_extinguisher", "fire extinguisher"), R("bench", "bench"), R("^bin_", "bin"), R("column|wall|lintel|roof_slab", "wall"),
];
const HOSPITAL: Rule[] = [
  R("_(alarm|nurse_call|status|pump|door|level)_lamp|_lamp(_\\d+)?$|annunciator_bay\\d+_(red|amber|green)_lamp", "lamp"),
  R("monitor_screen|central_monitor.*screen|ventilator_screen", "display screen"),
  R("monitor_trace|monitor_body", "computer monitor"), R("exit_sign", "exit sign"),
  R("wayfinding_sign|triage_board", "sign"), R("wayfinding_line", "road marking"),
  R("gas_cylinder|gas_rack", "gas cylinder"), R("gas_outlet|gas_panel", "socket"),
  R("iv_pole|iv_bag|iv_pump|ventilator", "intravenous drip"),
  R("bed_frame|ward_bed_\\d+_frame|mattress|bed_rail|gurney", "bed"), R("crash_cart_defib", "computer monitor"),
  R("med_cart|crash_cart", "medical cart"), R("door_leaf", "door"), R("sanitiser", "tap"),
  R("floor", "floor"), R("wall|partition|ceiling", "wall"), R("^bin_", "bin"),
];

export const AUTHORED: Readonly<Record<string, readonly Rule[]>> = { industrial: INDUSTRIAL, railway: RAILWAY, hospital: HOSPITAL };

export interface AuthoredHit { noun: string; role: Role }
export function authoredLabel(sceneId: string | undefined, names: readonly string[]): AuthoredHit | null {
  const rules = sceneId ? AUTHORED[sceneId] : undefined;
  if (!rules) return null;
  for (const n of names) for (const [re, noun] of rules) {
    if (re.test(n)) { const role = ROLE_OF_NOUN.get(noun); return role ? { noun, role } : null; }
  }
  return null;
}
