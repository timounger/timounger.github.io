/**
 * The traffic light at the crossing by the bridge and the cars that keep to
 * it. The light runs as a German one at 30 km/h does: green for the cars as a
 * rule, now and then yellow, red, and green for the people on foot. The cars
 * drive at the limit, stop at the white bar when it is not green (unless they
 * are too close to it already), queue up behind each other and pull away one
 * after another. Who presses the button at a pole gets green soon. All in the scene's centimeters and in real seconds.
 *
 * @module
 */
import type { BoxMaterial } from "./box-model";
import {
  CAR_MODELS,
  drivingPlace,
  FESTIVAL_TRAFFIC,
  STREET_LENGTH,
  streetGone,
  TRAFFIC_SPEED,
  type DrivingCar,
  type DrivingPlace,
} from "./festival-cars";
import { STOP_BARS } from "./festival-survey";

/** The lamps of the traffic light: each a material of its own, all poles alike. */
export type SignalLamp = Extract<
  BoxMaterial,
  "signalCarsRed" | "signalCarsYellow" | "signalCarsGreen" | "signalWalkRed" | "signalWalkGreen" | "signalWaiting"
>;

/** One step of the light: which lamps are on, and for how many seconds. */
interface Phase {
  /** How long it lasts. */
  seconds: number;
  /** What is lit. */
  lit: readonly SignalLamp[];
}

/**
 * The light's round: yellow for 3 s as everywhere up to 50 km/h; the crossing
 * is clear of cars before people may go; those who went last have the time to
 * walk the 5.75 m across (at 1.2 m/s) before the cars get red with yellow for
 * 1 s and green again.
 */
export const SIGNAL_PHASES: readonly Phase[] = [
  { seconds: 55, lit: ["signalCarsGreen", "signalWalkRed"] },
  { seconds: 3, lit: ["signalCarsYellow", "signalWalkRed"] },
  { seconds: 2, lit: ["signalCarsRed", "signalWalkRed"] },
  { seconds: 20, lit: ["signalCarsRed", "signalWalkGreen"] },
  { seconds: 6, lit: ["signalCarsRed", "signalWalkRed"] },
  { seconds: 1, lit: ["signalCarsRed", "signalCarsYellow", "signalWalkRed"] },
];

/** How long the light's round takes. */
export const SIGNAL_ROUND = SIGNAL_PHASES.reduce((sum, { seconds }) => sum + seconds, 0);

/** How far into its round (seconds) the light is when the clock starts: the cars have had green for a while. */
const SIGNAL_START = 15;

/**
 * When someone presses the button (seconds): the cars' green ends `after`
 * this long, but not before it has lasted `green` (or the queue would never
 * get away).
 */
export const SIGNAL_PRESS = { after: 1, green: 5 };

/**
 * How far into its round the light is.
 *
 * @param seconds - the time
 * @returns the seconds since the cars got green
 */
function intoRound(seconds: number): number {
  return (((seconds + SIGNAL_START) % SIGNAL_ROUND) + SIGNAL_ROUND) % SIGNAL_ROUND;
}

/**
 * Which lamps of the traffic light are on while nobody presses the button.
 *
 * @param seconds - the time
 * @returns them
 */
export function signalAt(seconds: number): readonly SignalLamp[] {
  let left = intoRound(seconds);
  const phase = SIGNAL_PHASES.find((p) => {
    left -= p.seconds;
    return left < 0;
  });
  return (phase ?? SIGNAL_PHASES[0]).lit;
}

/**
 * How the cars are driven (cm and seconds): they pull away with `pull`, brake
 * gently with `brake`, at most with `hard`, react after `react`; standing they
 * keep `apart` from each other and `before` from the bar to stop at. The
 * clock goes on in steps of at most `step`; `warmUp` rounds of the light are
 * driven before it starts, so there is traffic right away.
 */
const DRIVE = { pull: 180, brake: 250, hard: 350, react: 1, apart: 180, before: 80, step: 0.05, warmUp: 2 };

/** A car and how it is doing. */
interface Driver {
  /** The car. */
  car: DrivingCar;
  /** How far its middle has come along the street, or null while it is away. */
  gone: number | null;
  /** How fast it drives. */
  speed: number;
  /** When it comes next. */
  due: number;
  /** Whether it was too close to the bar to stop when the light was last green. */
  runs: boolean;
}

/** The traffic, going on with the clock. */
export interface Traffic {
  /** Lets it go on up to a time (never back). */
  advance: (seconds: number) => void;
  /** Where a car is now, or null while it is not on the street. */
  placeOf: (car: DrivingCar) => DrivingPlace | null;
  /** How fast a car drives now (cm a second). */
  speedOf: (car: DrivingCar) => number;
  /** Which lamps of the traffic light are on now. */
  lit: () => readonly SignalLamp[];
  /** Presses the button at a pole. */
  press: () => void;
}

/**
 * How far along its way a car's front has to stop at the light.
 *
 * @param way - which way it drives
 * @returns the bar's edge towards it
 */
export function stopAt(way: 1 | -1): number {
  const [{ ends, w }] = STOP_BARS.filter((bar) => bar.way === way);
  // the edge of the bar the car reaches first (it lies a little aslant)
  return Math.min(...ends.map(({ x }) => streetGone(x, way))) - w / 2;
}

/**
 * How fast a car may be, so that it can still stop behind what is before it.
 *
 * @param gap - how far that is
 * @param speed - how fast that drives itself
 * @returns the speed
 */
function safeSpeed(gap: number, speed: number): number {
  const { brake, react } = DRIVE;
  const delay = brake * react;
  return Math.sqrt(delay ** 2 + speed ** 2 + 2 * brake * Math.max(gap, 0)) - delay;
}

/**
 * Lets the cars drive for a moment.
 *
 * @param lane - the cars that drive one way
 * @param stop - how far along the bar to stop at is
 * @param green - whether the light is green for them
 * @param time - the time
 * @param step - how long the moment is
 */
function driveLane(lane: readonly Driver[], stop: number, green: boolean, time: number, step: number): void {
  const { pull, brake, hard, apart, before } = DRIVE;
  const half = (driver: Driver): number => CAR_MODELS[driver.car.model].l / 2;
  // from the foremost to the last, each after the one before it has moved
  const on = lane.filter((d) => d.gone !== null).sort((a, b) => (b.gone ?? 0) - (a.gone ?? 0));
  let ahead: { end: number; speed: number } | null = null;
  for (const driver of on) {
    const gone = driver.gone ?? 0;
    const front = gone + half(driver);
    const toBar = stop - before - front;
    if (green) driver.runs = toBar < driver.speed ** 2 / (2 * brake);
    const halts = !green && !driver.runs && front <= stop;
    const limits = [
      TRAFFIC_SPEED,
      driver.speed + pull * step,
      ...(halts ? [safeSpeed(toBar, 0)] : []),
      ...(ahead ? [safeSpeed(ahead.end - apart - front, ahead.speed)] : []),
    ];
    driver.speed = Math.max(Math.min(...limits), driver.speed - hard * step, 0);
    const now = gone + driver.speed * step;
    driver.gone = now > STREET_LENGTH ? null : now;
    ahead = { end: now - half(driver), speed: driver.speed };
  }
  // the next one comes when it is its turn, once there is room for it
  const next = lane.filter((d) => d.gone === null && d.due <= time).sort((a, b) => a.due - b.due);
  for (const driver of next.slice(0, 1)) {
    const room = ahead ? safeSpeed(ahead.end - apart - half(driver), ahead.speed) : TRAFFIC_SPEED;
    if (room >= TRAFFIC_SPEED) {
      Object.assign(driver, { gone: 0, speed: TRAFFIC_SPEED, runs: false, due: driver.due + driver.car.every });
    }
  }
}

/**
 * The traffic on the street, keeping to the light.
 *
 * @returns it, at the clock's start
 */
export function createTraffic(): Traffic {
  let time = -DRIVE.warmUp * SIGNAL_ROUND;
  const drivers = FESTIVAL_TRAFFIC.map((car): Driver => {
    const round = (((time + car.after) % car.every) + car.every) % car.every;
    return { car, gone: null, speed: 0, due: time - round + car.every, runs: false };
  });
  const lanes = ([1, -1] as const).map((way) => ({
    stop: stopAt(way),
    cars: drivers.filter(({ car }) => car.way === way),
  }));
  const byCar = new Map(drivers.map((driver) => [driver.car, driver]));
  // how far the light is ahead of its plan by now, and when the button was pressed (until the people get green)
  let ahead = 0;
  let pressed: number | null = null;
  const planned = (): readonly SignalLamp[] => signalAt(time + ahead);
  /** Ends the cars' green early if someone pressed the button. */
  const answer = (): void => {
    const [{ seconds: green }] = SIGNAL_PHASES;
    const into = intoRound(time + ahead);
    if (planned().includes("signalWalkGreen")) pressed = null;
    const due = pressed !== null && time - pressed >= SIGNAL_PRESS.after && into >= SIGNAL_PRESS.green;
    if (due && into < green) ahead += green - into;
  };
  const advance = (seconds: number): void => {
    while (time < seconds) {
      const step = Math.min(DRIVE.step, seconds - time);
      // (a rest too small to change the clock ends it)
      time = step < DRIVE.step ? seconds : time + step;
      answer();
      const green = planned().includes("signalCarsGreen");
      for (const { stop, cars } of lanes) driveLane(cars, stop, green, time, step);
    }
  };
  advance(0);
  return {
    advance,
    placeOf: (car) => {
      const gone = byCar.get(car)?.gone ?? null;
      return gone === null ? null : drivingPlace(car, gone);
    },
    speedOf: (car) => byCar.get(car)?.speed ?? 0,
    lit: () => (pressed === null ? planned() : [...planned(), "signalWaiting"]),
    press: () => {
      if (!planned().includes("signalWalkGreen")) pressed ??= time;
    },
  };
}
