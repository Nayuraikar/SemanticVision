import { LAMPS, PEOPLE, VEHICLES, act, freeExplore, keys, need } from "./common";
import type { SceneManifest } from "./types";

const SIGNALS = keys("signal|sig|traffic ?light|pedestrian signal");
const CROSSING = keys("crossing|crosswalk|zebra|cw");
const MARKINGS = keys("mark|marking|lane|stripe|dash|stop ?line");
const OBSTACLES = keys("cone|barrier|bollard|obstacle|post|bin|crate");
const BOARDS = keys("direction|board|signboard|sign|arrow|wayfinding");
const PARKING = keys("parking|park|bay|kerb|curb");
const INDICATORS = keys("indicator|ind|brake|blinker|tail ?light|tail ?lamp");
const DASH = keys("dashboard|speedometer|tachometer|warning lamp");

export const road: SceneManifest = {
  id: "road", title: "Road",
  description: "A signalised junction with crossings, moving cars and pedestrians.",
  standIn: { kind: "traffic" },
  drivable: { match: keys("car|vehicle|autorickshaw|van|truck|bus"), label: "vehicle" },
  activities: [
    act("cross_road", "Cross the road", "walk", {
      primary: [VEHICLES, SIGNALS, CROSSING],
      secondary: [MARKINGS, PEOPLE, OBSTACLES],
      needs: [need("vehicles or traffic signals", { keys: new RegExp(`${VEHICLES.keys!.source}|${SIGNALS.keys!.source}`) })],
      movers: { keys: new RegExp(`${VEHICLES.keys!.source}|${PEOPLE.keys!.source}`) },
      objective: "Reach the other side at the crossing when the signals and traffic allow it.",
    }),
    act("walk_pavement", "Walk along the pavement", "walk", {
      primary: [BOARDS, keys("pedestrian signal|walk signal"), OBSTACLES],
      secondary: [CROSSING, PEOPLE, keys("pavement|sidewalk")],
      needs: [need("direction boards, pedestrian signs or obstacles", { keys: new RegExp(`${BOARDS.keys!.source}|${OBSTACLES.keys!.source}`) })],
      objective: "Follow the pavement; avoid obstacles and read the signs.",
    }),
    act("drive_car", "Drive a car", "drive", {
      primary: [SIGNALS, VEHICLES, DASH],
      secondary: [MARKINGS, PEOPLE, OBSTACLES],
      needs: [need("road markings or traffic lights", { keys: new RegExp(`${MARKINGS.keys!.source}|${SIGNALS.keys!.source}`) })],
      movers: VEHICLES,
      objective: "Drive up to the junction, watching the lights, markings, cars and pedestrians.",
    }),
    act("park", "Park a vehicle", "drive", {
      primary: [PARKING],
      secondary: [OBSTACLES, INDICATORS, MARKINGS],
      needs: [need("parking boundaries or bays", PARKING)],
      objective: "Stop inside a parking boundary without touching an obstacle.",
    }),
    freeExplore(),
  ],
  interaction: { cycleLamps: LAMPS },
};
