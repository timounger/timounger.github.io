/**
 * The cars parked round the festival tent: which bought-in model stands in
 * which bay, in which paint (the models: Quaternius, "Realistic Car Pack",
 * CC0, made into the view's files by `scripts/convert-cars.mjs`). The bays
 * are read from the scene's own parts (the white lines of the car parks),
 * so the cars follow when a car park moves.
 *
 * @module
 */
import { partBounds, type Bounds } from "./box-model";
import { FESTIVAL_BANK } from "./festival-bank";
import { FESTIVAL_FAIR_PARTS } from "./festival-fair";
import { FESTIVAL_OUTSIDE_PARTS, type Placement, type TurnedParts } from "./festival-scene";
import { STREET_WIDTH, streetAt } from "./festival-survey";
import { turnedBounds } from "./festival-turned";
import { FESTIVAL_VEHICLES } from "./festival-vehicles";

/** The cars' models. */
export type CarModel = "saloon" | "hatchback" | "suv" | "coupe" | "sports";

/** The models' files (their front along +z, standing on the origin, in metres). */
export const CAR_FILES: Record<CarModel, string> = {
  saloon: "/pos-demo/cars/saloon.glb",
  hatchback: "/pos-demo/cars/hatchback.glb",
  suv: "/pos-demo/cars/suv.glb",
  coupe: "/pos-demo/cars/coupe.glb",
  sports: "/pos-demo/cars/sports.glb",
};

/** How much larger the scene's unit (centimetres) is than the files' (metres). */
export const CAR_SCALE = 100;

/** The models' sizes in the scene: `w` across, `h` high, `l` long (as `scripts/convert-cars.mjs` prints them). */
export const CAR_MODELS: Record<CarModel, { w: number; h: number; l: number }> = {
  saloon: { w: 181, h: 118, l: 422 },
  hatchback: { w: 164, h: 115, l: 331 },
  suv: { w: 211, h: 153, l: 421 },
  coupe: { w: 180, h: 116, l: 397 },
  sports: { w: 187, h: 120, l: 393 },
};

/**
 * How the cars are spread: of every bay `filled` are taken (by chance, but
 * the same on every visit: see `chance`; right before the tent only `few`,
 * and none where the fair stands); a car stands off its bay's middle
 * by up to `play` of the room it has, turned up to `aslant` (radians) off
 * the bay; `models` and `paints` are drawn from as often as they are named
 * (`often`).
 */
const PARKING = {
  filled: 0.72,
  few: 0.5,
  play: 0.6,
  aslant: 0.03,
  // a bay is the room between two lines at most this much further apart than the bays' own width
  slack: 1.2,
  // the gravel bays without lines: this wide each
  bay: 250,
  chance: { seed: 20261237, times: 1664525, plus: 1013904223, of: 4294967296 },
  models: [
    { model: "saloon", often: 3 },
    { model: "hatchback", often: 4 },
    { model: "suv", often: 2 },
    { model: "coupe", often: 2 },
    { model: "sports", often: 1 },
  ] as { model: CarModel; often: number }[],
  paints: [
    { paint: 0xb9bdc2, often: 4 },
    { paint: 0x23252a, often: 4 },
    { paint: 0xe9e9e6, often: 3 },
    { paint: 0x565a60, often: 3 },
    { paint: 0x2c4a78, often: 2 },
    { paint: 0x9a1f25, often: 2 },
    { paint: 0x8fb3d6, often: 1 },
    { paint: 0x2f4a3b, often: 1 },
    { paint: 0xc9742e, often: 1 },
  ],
};

/**
 * Where the bays are: the parts whose names match `lines` are a car park's
 * white lines across (a bay between each two neighbours), `rows` cars deep;
 * a part matching `ground` is a car park without lines, cut into bays;
 * `filled` of its bays are taken; `on` the turned parts it belongs to (those
 * straight along the tent when left out).
 */
const CAR_PARKS: { lines?: RegExp; ground?: RegExp; rows: number; filled: number; on?: TurnedParts }[] = [
  { lines: /^outside-bays-\d+-line-\d+$/, rows: 2, filled: PARKING.few },
  { lines: /^outside-car-park-line-\d+$/, rows: 1, filled: PARKING.filled },
  { lines: /^outside-bank-lot-line-\d+-\d+$/, rows: 1, filled: PARKING.filled, on: FESTIVAL_BANK },
  { ground: /^outside-petrol-bays$/, rows: 1, filled: PARKING.filled },
  { ground: /^outside-end-bays-\d+$/, rows: 1, filled: PARKING.filled },
];

/** A parking bay: its middle on the ground, how `deep` (across the tent, the way the cars stand) and how `wide`. */
interface Bay {
  /** The middle, across the tent. */
  x: number;
  /** The ground's height. */
  y: number;
  /** The middle, along the tent. */
  z: number;
  /** The room for a car's length. */
  deep: number;
  /** The room for a car's width. */
  wide: number;
}

/** The frame of all that is straight along the tent. */
const STRAIGHT: Placement = { x: 0, y: 0, z: 0, turn: 0 };

/** A parked car. */
export interface ParkedCar {
  /** Which model. */
  model: CarModel;
  /** The body's paint (sRGB, 0xrrggbb). */
  paint: number;
  /** Where its footprint's middle stands and which way its front looks. */
  at: Placement;
}

/**
 * The bays between a car park's lines.
 *
 * @param lines - the boxes round the lines of one car park, all as long
 * @param rows - how many cars stand one behind the other
 * @returns the bays
 */
function baysBetween(lines: readonly Bounds[], rows: number): Bay[] {
  const sorted = [...lines].sort((a, b) => a.min.z - b.min.z);
  const apart = sorted.slice(1).map((line, k) => line.min.z - sorted[k].min.z);
  const usual = Math.min(...apart);
  return sorted.slice(1).flatMap((line, k): Bay[] => {
    const before = sorted[k];
    const deep = (line.max.x - line.min.x) / rows;
    const free = apart[k] <= usual * PARKING.slack;
    return Array.from({ length: free ? rows : 0 }, (_, row) => ({
      x: line.min.x + (row + 1 / 2) * deep,
      y: line.min.y,
      z: (before.max.z + line.min.z) / 2,
      deep,
      wide: line.min.z - before.max.z,
    }));
  });
}

/**
 * The bays of a car park without lines.
 *
 * @param ground - the box round the car park
 * @returns the bays
 */
function baysOn(ground: Bounds): Bay[] {
  const count = Math.floor((ground.max.z - ground.min.z) / PARKING.bay);
  return Array.from({ length: count }, (_, k) => ({
    x: (ground.min.x + ground.max.x) / 2,
    y: ground.max.y,
    z: ground.min.z + (k + 1 / 2) * PARKING.bay,
    deep: ground.max.x - ground.min.x,
    wide: PARKING.bay,
  }));
}

/**
 * All the parking bays round the tent.
 *
 * @returns the bays, each with how many of its car park's bays are taken and the frame it lies in
 */
function parkingBays(): (Bay & { filled: number; frame: Placement })[] {
  return CAR_PARKS.flatMap(({ lines, ground, rows, filled, on }) => {
    // (each car park's lines by their name without the last number)
    const parks = new Map<string, Bounds[]>();
    const grounds: Bounds[] = [];
    for (const part of on?.parts ?? FESTIVAL_OUTSIDE_PARTS) {
      if (lines?.test(part.name)) {
        const park = part.name.replace(/-\d+$/, "");
        parks.set(park, [...(parks.get(park) ?? []), partBounds(part)]);
      }
      if (ground?.test(part.name)) grounds.push(partBounds(part));
    }
    const bays = [...[...parks.values()].flatMap((own) => baysBetween(own, rows)), ...grounds.flatMap(baysOn)];
    return bays.map((bay) => ({ ...bay, filled, frame: on?.at ?? STRAIGHT }));
  });
}

/**
 * Numbers by chance, the same ones every time.
 *
 * @returns a function giving the next number, from 0 up to (not including) 1
 */
function chance(): () => number {
  const { seed, times, plus, of } = PARKING.chance;
  let state = seed;
  return () => {
    state = (state * times + plus) % of;
    return state / of;
  };
}

/**
 * Draws one of a list's entries, each as often as it says.
 *
 * @param entries - the entries with how `often` each is drawn
 * @param at - a number by chance, from 0 up to 1
 * @returns the entry drawn
 */
function drawn<T extends { often: number }>(entries: readonly T[], at: number): T {
  const sum = entries.reduce((all, entry) => all + entry.often, 0);
  let left = at * sum;
  let found: T | undefined;
  for (const entry of entries) {
    // (the first entry whose share holds the number)
    if (found === undefined && left < entry.often) found = entry;
    left -= entry.often;
  }
  return found ?? entries[entries.length - 1];
}

/** One more car, where it stands in the photos: the black one at the car park's bed. */
const ALONE: readonly ParkedCar[] = [
  { model: "suv", paint: 0x23252a, at: { x: 2290, y: -76.4, z: -3655, turn: Math.PI / 2 } },
];

/** Which word of a fair part's name says whose it is (`outside-fair-saloon-...`). */
const FAIR_RIDE = 2;

/** The cars parked round the tent: across their bays, some nose first, some backed in. */
export const FESTIVAL_CARS: readonly ParkedCar[] = (() => {
  const next = chance();
  // the ground each of the fair's rides and booths takes
  const rides = new Map<string, Bounds[]>();
  for (const part of FESTIVAL_FAIR_PARTS) {
    const ride = part.name.split("-")[FAIR_RIDE];
    rides.set(ride, [...(rides.get(ride) ?? []), partBounds(part)]);
  }
  // and that of the lorry, its trailer and the vans
  const vehicles = FESTIVAL_VEHICLES.map((vehicle) => turnedBounds(vehicle));
  const fair = [...rides.values(), ...vehicles].map((boxes) => ({
    min: { x: Math.min(...boxes.map((b) => b.min.x)), z: Math.min(...boxes.map((b) => b.min.z)) },
    max: { x: Math.max(...boxes.map((b) => b.max.x)), z: Math.max(...boxes.map((b) => b.max.z)) },
  }));
  const free = (bay: Bay): boolean =>
    fair.every(
      ({ min, max }) =>
        bay.x + bay.deep / 2 <= min.x ||
        bay.x - bay.deep / 2 >= max.x ||
        bay.z + bay.wide / 2 <= min.z ||
        bay.z - bay.wide / 2 >= max.z,
    );
  const parked = parkingBays().flatMap((bay): ParkedCar[] => {
    // (the numbers are drawn for such a bay all the same: the other bays keep their cars)
    const taken = next() < bay.filled && free(bay);
    const { model } = drawn(PARKING.models, next());
    const { paint } = drawn(PARKING.paints, next());
    const size = CAR_MODELS[model];
    const play = (room: number): number => ((room * PARKING.play) / 2) * (2 * next() - 1);
    const x = bay.x + play(bay.deep - size.l);
    const z = bay.z + play(bay.wide - size.w);
    const turn = (next() < 1 / 2 ? 1 : -1) * (Math.PI / 2) + PARKING.aslant * (2 * next() - 1);
    const { frame } = bay;
    const round = frame.turn ?? 0;
    const car: ParkedCar = {
      model,
      paint,
      at: {
        x: frame.x + x * Math.cos(round) + z * Math.sin(round),
        y: frame.y + bay.y,
        z: frame.z - x * Math.sin(round) + z * Math.cos(round),
        turn: turn + round,
      },
    };
    return taken ? [car] : [];
  });
  return [...parked, ...ALONE];
})();

/**
 * The box round a parked car (for walking round it).
 *
 * @param car - the car
 * @returns the box
 */
export function carBounds(car: ParkedCar): Bounds {
  const { w, h, l } = CAR_MODELS[car.model];
  const turn = car.at.turn ?? 0;
  const x = (Math.abs(w * Math.cos(turn)) + Math.abs(l * Math.sin(turn))) / 2;
  const z = (Math.abs(w * Math.sin(turn)) + Math.abs(l * Math.cos(turn))) / 2;
  return {
    min: { x: car.at.x - x, y: car.at.y, z: car.at.z - z },
    max: { x: car.at.x + x, y: car.at.y + h, z: car.at.z + z },
  };
}

/** The speed limit on the street, and what makes centimetres a second of it. */
const LIMIT = { kmPerHour: 30, cmPerKm: 100_000, secondsPerHour: 3600 };

/** The traffic's speed: exactly that limit, in centimetres a second. */
export const TRAFFIC_SPEED = (LIMIT.kmPerHour * LIMIT.cmPerKm) / LIMIT.secondsPerHour;

/**
 * The traffic on the street past the tent's kitchen end: the cars keep to the
 * right, all as fast ({@link TRAFFIC_SPEED}) unless the traffic light stops
 * them (see `festival-traffic.ts`); a car comes every `every` seconds, `after`
 * this many ahead of the clock.
 */
const TRAFFIC = {
  street: "outside-street",
  lanes: [
    {
      way: 1,
      every: 51,
      cars: [
        { model: "hatchback", paint: 0x9a1f25, after: 3 },
        { model: "suv", paint: 0x23252a, after: 12 },
        { model: "saloon", paint: 0xb9bdc2, after: 24 },
        { model: "coupe", paint: 0x3d5a45, after: 38 },
      ],
    },
    {
      way: -1,
      every: 47,
      cars: [
        { model: "coupe", paint: 0x2c4a78, after: 7 },
        { model: "saloon", paint: 0xe9e9e6, after: 16 },
        { model: "sports", paint: 0xc9742e, after: 20 },
        { model: "hatchback", paint: 0x6b7f94, after: 35 },
      ],
    },
  ] as { way: 1 | -1; every: number; cars: { model: CarModel; paint: number; after: number }[] }[],
};

/** A car driving along the street, again and again. */
export interface DrivingCar {
  /** Which model. */
  model: CarModel;
  /** The body's paint (sRGB, 0xrrggbb). */
  paint: number;
  /** Which way it drives across the tent: towards +x (1) or -x (-1). */
  way: 1 | -1;
  /** How often it comes (seconds) and how long after the start first. */
  every: number;
  /** Seconds it is ahead of the clock. */
  after: number;
  /** Where the street begins and ends (across the tent). */
  from: number;
  /** The street's other end. */
  to: number;
  /** The street's surface. */
  y: number;
  /** Its lane's middle: how far off the street's kerb on the tent's side. */
  off: number;
}

/** The cars driving along the street: on the right, both ways. */
export const FESTIVAL_TRAFFIC: readonly DrivingCar[] = (() => {
  const street = FESTIVAL_OUTSIDE_PARTS.filter((part) => part.name === TRAFFIC.street).map(partBounds);
  return street.flatMap((b) =>
    TRAFFIC.lanes.flatMap(({ way, every, cars }) =>
      cars.map((car) => ({
        ...car,
        way,
        every,
        from: b.min.x,
        to: b.max.x,
        y: b.max.y,
        // (driving towards +x, the right-hand side is towards +z)
        off: STREET_WIDTH / 2 + (way * STREET_WIDTH) / (2 * 2),
      })),
    ),
  );
})();

/** How far (cm) before and behind a driving car the street's bend is looked at. */
const BEND_AHEAD = 300;

/** Every so far (cm) across the tent the street's length up to there is worked out. */
const PATH_STEP = 10;

/** The street from its one end to the other: how long it is up to each place (its bend makes it longer than it is wide). */
const STREET_PATH: readonly { x: number; gone: number }[] = (() => {
  const path: { x: number; gone: number }[] = [];
  for (const { from, to } of FESTIVAL_TRAFFIC.slice(0, 1)) {
    const count = Math.ceil((to - from) / PATH_STEP);
    for (let i = 0; i <= count; i++) {
      const x = from + ((to - from) * i) / count;
      const last = path.at(-1);
      path.push({ x, gone: last ? last.gone + Math.hypot(x - last.x, streetAt(x) - streetAt(last.x)) : 0 });
    }
  }
  return path;
})();

/** How long the street is, along its bend (cm). */
export const STREET_LENGTH = STREET_PATH.at(-1)?.gone ?? 0;

/**
 * The place on the street so far along it.
 *
 * @param gone - how far from its first end, along its bend
 * @returns where across the tent that is
 */
function streetPlace(gone: number): number {
  const next = Math.max(
    1,
    STREET_PATH.findIndex((p) => p.gone >= gone),
  );
  const [a, b] = [STREET_PATH[next - 1], STREET_PATH[next]];
  return a.x + ((b.x - a.x) * (gone - a.gone)) / (b.gone - a.gone);
}

/** Where a driving car is. */
export interface DrivingPlace extends Placement {
  /** How far it has driven along the street (cm): its wheels have rolled as far. */
  gone: number;
}

/**
 * How far along the street a place is for who drives there.
 *
 * @param x - where across the tent
 * @param way - which way they drive: towards +x (1) or -x (-1)
 * @returns how far it is from the end they come from, along the street's bend
 */
export function streetGone(x: number, way: 1 | -1): number {
  const next = Math.max(
    1,
    STREET_PATH.findIndex((p) => p.x >= x),
  );
  const [a, b] = [STREET_PATH[next - 1], STREET_PATH[next]];
  const gone = a.gone + ((b.gone - a.gone) * (x - a.x)) / (b.x - a.x);
  return way > 0 ? gone : STREET_LENGTH - gone;
}

/**
 * Where a driving car is once it has come so far.
 *
 * @param car - the car
 * @param gone - how far it has driven along the street, from the end it comes from
 * @returns where it is and which way its front looks
 */
export function drivingPlace(car: DrivingCar, gone: number): DrivingPlace {
  const x = streetPlace(car.way > 0 ? gone : STREET_LENGTH - gone);
  // (it follows the street's bend, looking where that leads a little further on)
  const ahead = streetAt(x + BEND_AHEAD) - streetAt(x - BEND_AHEAD);
  const turn = Math.atan2(car.way * 2 * BEND_AHEAD, car.way * ahead);
  return { x, y: car.y, z: streetAt(x) + car.off, turn, gone };
}
