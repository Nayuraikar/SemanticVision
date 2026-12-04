import { act, freeExplore, keys, need } from "./common";
import type { SceneManifest } from "./types";

const PLATFORM = keys("platform");
const NUMBERS = keys("platform sign|platform number|plate|arrow|sign");
const TRAINS = keys("train|carriage|coach|tram");
const SIGNALS = keys("signal|edge lamp|platform lamp|door|destination");
const DIRECTIONS = keys("sign|exit|wayfinding|route map|arrow|legend");
const BOARDS = keys("arrival board|departure board|arrival|departure|board|indicator");

export const railway: SceneManifest = {
  id: "railway", title: "Railway station",
  description: "Platforms with arriving trains, arrival boards, signs and status lamps.",
  standIn: { kind: "glb", file: "scene02_metro_station_named.glb", spawn: { position: [0.55, 1.7, -27.2], lookAt: [0.55, 2.3, -18] } },
  activities: [
    act("find_platform", "Find a platform", "walk", {
      primary: [NUMBERS],
      secondary: [{ roles: ["wayfinding"] }],
      needs: [need("platforms", PLATFORM), need("platform numbers, arrows or signs", NUMBERS)],
      objective: "Follow the platform numbers and arrows.",
    }),
    act("board_train", "Board a train", "walk", {
      primary: [TRAINS, SIGNALS],
      secondary: [{ roles: ["agent", "status_indicator", "interactive", "wayfinding"] }],
      needs: [need("a train", TRAINS)], movers: TRAINS,
      objective: "Check the destination and the platform signal, then go to a door.",
    }),
    act("navigate_station", "Navigate the station", "walk", {
      primary: [DIRECTIONS],
      secondary: [{ roles: ["wayfinding", "surface_path"] }],
      needs: [need("direction or exit signs", DIRECTIONS)],
      objective: "Use the direction and exit signs.",
    }),
    act("wait_train", "Wait for a train", "walk", {
      primary: [BOARDS, keys("platform edge|edge lamp")],
      secondary: [{ roles: ["status_indicator", "wayfinding"] }],
      needs: [need("arrival boards or platform indicators", BOARDS)], movers: TRAINS,
      objective: "Watch the arrival board and the platform indicators.",
    }),
    freeExplore(),
  ],
  interaction: { cycleLamps: keys("lamp"), demo: { warning: /^arrival_board_west_south_row\d+_status_lamp$/ } },
};
