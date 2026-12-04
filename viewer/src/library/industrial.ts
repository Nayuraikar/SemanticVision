import { LAMPS, VEHICLES, act, freeExplore, keys, need } from "./common";
import type { SceneManifest } from "./types";

const WARN = keys("warning|alarm|annunciator|lamp|beacon|indicator");
const GAUGES = keys("gauge|needle|meter|dial|display|screen");
const CONTROLS = keys("control|console|switch|button|lever|valve|handle|panel");
const EMERGENCY = keys("emergency|estop|e stop|stop button|exit|evacuation|assembly");

export const industrial: SceneManifest = {
  id: "industrial", title: "Industrial plant",
  description: "Machines with warning lamps, gauges, control panels and a conveyor.",
  standIn: { kind: "glb", file: "scene05_chemical_plant_named.glb" },
  activities: [
    act("monitor", "Monitor machinery", "walk", {
      primary: [WARN, GAUGES],
      secondary: [CONTROLS],
      needs: [need("warning lamps, gauges or displays", { keys: new RegExp(`${WARN.keys!.source}|${GAUGES.keys!.source}`) })],
      objective: "Watch the lamps and gauges; a lamp that changes state rises in the list.",
    }),
    act("operate", "Operate equipment", "walk", {
      primary: [{ ...CONTROLS, not: /\b(?:indicator|lamp|screen)s?\b/ }],
      secondary: [GAUGES, WARN],
      needs: [need("control panels, switches or valves", CONTROLS)],
      objective: "Press E on a control panel or switch to toggle it.",
    }),
    act("inspect_fault", "Inspect a fault", "walk", {
      primary: [WARN],
      secondary: [GAUGES, CONTROLS],
      needs: [need("machine status lamps", WARN)],
      objective: "Find the machine whose lamp shows warning or critical and press E next to it.",
    }),
    act("emergency", "Emergency response", "walk", {
      primary: [EMERGENCY],
      secondary: [WARN, keys("walkway"), VEHICLES],
      needs: [need("emergency stop or exit indicators", EMERGENCY)], movers: VEHICLES,
      objective: "Reach the emergency stop, then the exit.",
    }),
    freeExplore(),
  ],
  interaction: { cycleLamps: LAMPS, demo: { critical: /^annunciator_panel_1_lamp_\d+_red$/, warning: /^annunciator_panel_2_lamp_\d+_amber$/ } },
};
