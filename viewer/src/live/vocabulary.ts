// Open noun vocabulary, grouped by the role a noun gets. Add nouns freely; each noun appears once.
import type { Role } from "../explore/context";

const list = (s: string) => s.split(",").map((w) => w.trim()).filter(Boolean);

export const VOCAB_BY_ROLE: Record<Role, string[]> = {
  hazard: list(`fire, spill, traffic cone, obstacle, pit, flame, smoke, warning triangle, sharp blade, puddle,
    hole, chemical drum, gas cylinder, high voltage equipment, knife, saw, furnace, flammable tank, debris, rubble, barricade tape`),
  status_indicator: list(`lamp, traffic light, signal light, indicator light, warning light, beacon, brake light, headlight, tail light,
    status light, annunciator, siren, alarm, gauge, meter, dial, speedometer, thermometer, pressure gauge, display screen,
    computer monitor, television, instrument panel, control panel, dashboard, scoreboard, departure board, clock,
    traffic signal, pedestrian signal, readout, oscilloscope, radar, level indicator, battery indicator`),
  wayfinding: list(`sign, road sign, street sign, exit sign, signboard, arrow, direction marker, waypoint, billboard, poster, banner,
    map, label, nameplate, flag, bollard marker, milestone, menu board, notice board, price tag`),
  interactive: list(`button, push button, lever, switch, toggle switch, door, door handle, handle, valve, knob, keyboard,
    computer mouse, touchscreen, keypad, control stick, steering wheel, pedal, joystick, tap, faucet, drawer, gate, hatch,
    telephone, radio, remote control, socket, power outlet, card reader, turnstile, elevator button, fire extinguisher,
    intercom, padlock, zipper, crank, trigger, laptop computer, tablet computer, printer, vending machine, cash register`),
  surface_path: list(`floor, ground, road, street, sidewalk, pavement, crosswalk, path, lane, road marking, stairs, escalator, ramp,
    grass, platform, railway track, rail, bridge, tunnel, runway, parking space, curb, walkway, terrain, soil, sand,
    gravel, water surface, tile floor, deck, corridor, aisle, manhole cover`),
  agent: list(`car, vehicle, truck, bus, van, taxi, motorcycle, bicycle, scooter, train, tram, subway car, locomotive, airplane,
    helicopter, drone, boat, ship, spaceship, forklift, tractor, excavator, crane truck, trolley, cart, shopping cart, stroller,
    wheelchair, ambulance, fire engine, police car, trailer, pedestrian, person, worker, driver, child, robot, robot arm,
    animal, dog, cat, horse, bird, fish, giraffe, elephant, cow, alien, astronaut, conveyor belt, moving machine`),
  structure_decor: list(`wall, building, tower, skyscraper, house, roof, ceiling, ceiling light, chandelier, street lamp post,
    pillar, column, beam, pole, fence, barrier, railing, handrail, window, window pane, curtain, blind, mirror, frame,
    picture, painting, tree, bush, plant, flower, leaf, rock, sky, cloud, mountain, statue, fountain, bench, chair, seat,
    stool, sofa, couch, armchair, table, desk, counter, shelf, rack, cabinet, cupboard, wardrobe, locker, bed, pillow,
    blanket, cloth, towel, carpet, rug, mat, cushion, vase, pot, planter, bin, trash can, box, crate, carton, package,
    barrel, bucket, bag, basket, suitcase, container, tank, pipe, duct, vent, cable, wire, hose, chain, rope, fan,
    radiator, air conditioner, refrigerator, oven, stove, microwave, sink, bathtub, toilet, shower, washing machine,
    kitchen hood, extractor, pan, cooking pot, plate, bowl, cup, mug, bottle, jar, can, spoon, fork, tray, cutting board,
    food, fruit, vegetable, bread, cake, meat, cheese, egg, drink, cereal, book, magazine, paper, document, pen, pencil,
    notebook, whiteboard, blackboard, ball, toy, abacus, block, game, doll, teddy bear, drum, guitar, piano, camera,
    speaker, headphones, projector, server rack, computer, circuit board, battery, transformer, generator, motor, pump,
    engine, wheel, tire, axle, gear, spring, bolt, screw, nut, hammer, wrench, screwdriver, drill, ladder, scaffold,
    pallet, hook, bracket, hinge, panel, board, plank, brick, concrete block, metal sheet, tarp, net, tent,
    umbrella, hat, helmet, shoe, glove, jacket, shirt, uniform, glasses, watch, key, coin, money, trophy, candle,
    fireplace, chimney, antenna, satellite dish, solar panel, windmill, well, kiosk, booth, shed, garage, greenhouse,
    shop, stall, awning, canopy, gutter, drain, bed rail, intravenous drip, stretcher, syringe, medical cart,
    microscope, test tube, flask, beaker, easel, globe, balloon, kite`),
  neutral: [],
};

export const VOCABULARY: readonly string[] = Object.values(VOCAB_BY_ROLE).flat();
export const ROLE_OF_NOUN: ReadonlyMap<string, Role> = new Map(
  Object.entries(VOCAB_BY_ROLE).flatMap(([role, nouns]) => nouns.map((n) => [n, role as Role] as const)));

/** nouns that core's importance and safety-lamp features read under another word */
export const CORE_WORD: Readonly<Record<string, string>> = {
  lamp: "light", "traffic light": "light", "signal light": "light", "warning light": "light", beacon: "light",
  "brake light": "light", headlight: "light", "tail light": "light", "traffic signal": "light", "pedestrian signal": "light",
  "indicator light": "indicator", "status light": "indicator", annunciator: "indicator", "level indicator": "indicator",
  car: "car", vehicle: "car", truck: "car", bus: "car", van: "car", taxi: "car",
  pedestrian: "pedestrian", person: "pedestrian", worker: "pedestrian",
  sign: "sign", "road sign": "sign", "street sign": "sign", "exit sign": "sign",
  wall: "wall", fence: "wall", barrier: "wall",
};

/** nouns a person can drive or ride */
export const DRIVABLE = new Set(["car", "vehicle", "truck", "bus", "van", "taxi", "motorcycle", "bicycle", "scooter",
  "forklift", "tractor", "cart", "ambulance", "fire engine", "police car"]);
