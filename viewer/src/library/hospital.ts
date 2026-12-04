import { act, freeExplore, keys, need } from "./common";
import type { SceneManifest } from "./types";

const ROOMS = keys("room number|room sign|department|ward sign|wayfinding");
const EQUIPMENT = keys("monitor|pump|ventilator|cart|equipment|oxygen|cylinder|defibrillator|iv pole");
const EXITS = keys("exit|arrow|evacuation");
const MONITORS = keys("monitor|screen|trace|display|annunciator|alarm");

export const hospital: SceneManifest = {
  id: "hospital", title: "Hospital",
  description: "A ward with equipment, monitors, alarm lamps, signs and doors.",
  standIn: { kind: "glb", file: "scene03_hospital_icu_named.glb" },
  drivable: { match: keys("gurney|wheelchair|trolley"), label: "gurney" },
  activities: [
    act("find_department", "Find a department", "walk", {
      primary: [ROOMS],
      secondary: [{ roles: ["wayfinding"] }],
      needs: [need("room numbers or department signs", ROOMS)],
      objective: "Read the room numbers and department signs.",
    }),
    act("find_equipment", "Find equipment", "walk", {
      primary: [EQUIPMENT],
      secondary: [{ roles: ["interactive"] }],
      needs: [need("medical equipment", EQUIPMENT)],
      objective: "Walk to a piece of equipment and press E next to it.",
    }),
    act("exit", "Navigate to exit", "walk", {
      primary: [EXITS],
      secondary: [{ roles: ["wayfinding", "surface_path", "hazard"] }],
      needs: [need("exit indicators or arrows", EXITS)],
      objective: "Follow the exit indicators.",
    }),
    act("inspect_equipment", "Inspect equipment", "walk", {
      primary: [MONITORS],
      secondary: [{ roles: ["status_indicator", "interactive"] }],
      needs: [need("monitors or warning indicators", MONITORS)],
      objective: "Check the monitors and warning indicators.",
      note: "Monitor values and alarm states are SIMULATED. Nothing here is clinical information.",
    }),
    freeExplore(),
  ],
  interaction: { cycleLamps: keys("lamp"), demo: { critical: /^icu_bay_3_monitor_alarm_lamp$/, warning: /^icu_bay_2_iv_pump_lamp$/ }, simulated: { match: MONITORS, text: "SIMULATED display, not a real reading and not clinical information" } },
};
