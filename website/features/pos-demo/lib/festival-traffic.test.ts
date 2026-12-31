/**
 * Unit tests for the traffic light at the crossing and the cars that keep to it.
 *
 * @module
 */
import { describe, expect, it } from "vitest";
import { partBounds } from "./box-model";
import { CAR_MODELS, FESTIVAL_TRAFFIC, STREET_LENGTH, TRAFFIC_SPEED, type DrivingCar } from "./festival-cars";
import { FESTIVAL_TRAFFIC_LIGHTS } from "./festival-roadside";
import { FESTIVAL_OUTSIDE_PARTS } from "./festival-scene";
import { STREET_WIDTH, streetAt } from "./festival-survey";
import {
  createTraffic,
  SIGNAL_PHASES,
  SIGNAL_PRESS,
  SIGNAL_ROUND,
  signalAt,
  stopAt,
  type SignalLamp,
} from "./festival-traffic";

/** The seconds between two looks at the traffic. */
const STEP = 0.1;
/** How a car was at a time. */
interface Seen {
  /** The time. */
  t: number;
  /** The car. */
  car: DrivingCar;
  /** How far it had come. */
  gone: number;
  /** Where it was. */
  x: number;
  /** Where it was along the tent. */
  z: number;
  /** Its height. */
  y: number;
  /** How it was turned. */
  turn: number;
  /** How fast it was. */
  speed: number;
}

/** Twenty minutes of traffic: at every time the cars on the street. */
const LOOKS: Seen[][] = (() => {
  const traffic = createTraffic();
  return Array.from({ length: 12_000 }, (_, k) => {
    const t = k * STEP;
    traffic.advance(t);
    return FESTIVAL_TRAFFIC.flatMap((car): Seen[] => {
      const at = traffic.placeOf(car);
      return at ? [{ t, car, ...at, turn: at.turn ?? 0, speed: traffic.speedOf(car) }] : [];
    });
  });
})();
const ALL = LOOKS.flat();
const front = ({ car, gone }: Seen): number => gone + CAR_MODELS[car.model].l / 2;
const lit = (t: number, lamp: SignalLamp): boolean => signalAt(t).includes(lamp);

describe("the traffic light", () => {
  /** The seconds of two rounds in small steps. */
  const times = Array.from({ length: 20 * SIGNAL_ROUND }, (_, k) => k / 10);

  it("is green for the cars as a rule, and red for the people then", () => {
    expect(signalAt(0)).toEqual(["signalCarsGreen", "signalWalkRed"]);
    const green = times.filter((t) => lit(t, "signalCarsGreen")).length;
    expect(green / times.length).toBeGreaterThan(0.6);
  });

  it("goes from green over yellow to red, and over red with yellow back to green", () => {
    const cars = SIGNAL_PHASES.map((p) =>
      p.lit
        .filter((l) => l.startsWith("signalCars"))
        .map((l) => l.replace("signalCars", ""))
        .join("+"),
    );
    expect(cars.filter((c, i) => c !== cars[i - 1])).toEqual(["Green", "Yellow", "Red", "Red+Yellow"]);
  });

  it("never lets people and cars go together, and gives both the time to clear the crossing", () => {
    for (const t of times) {
      expect(lit(t, "signalWalkRed")).not.toBe(lit(t, "signalWalkGreen"));
      if (lit(t, "signalWalkGreen")) expect(signalAt(t)).toEqual(["signalCarsRed", "signalWalkGreen"]);
    }
    const walk = SIGNAL_PHASES.findIndex((p) => p.lit.includes("signalWalkGreen"));
    // (the last to go walk across at 1.2 m a second)
    expect(SIGNAL_PHASES[walk + 1].seconds).toBeGreaterThan(STREET_WIDTH / 120);
    expect(SIGNAL_PHASES[walk].seconds).toBeGreaterThanOrEqual(15);
  });

  it("has every lamp on both poles, red on top", () => {
    for (const { parts } of FESTIVAL_TRAFFIC_LIGHTS) {
      const up = (lamp: SignalLamp): number[] =>
        parts.filter((p) => p.material === lamp).map((p) => partBounds(p).min.y);
      for (const [i, y] of up("signalCarsRed").entries()) {
        expect(y).toBeGreaterThan(up("signalCarsYellow")[i]);
        expect(up("signalCarsYellow")[i]).toBeGreaterThan(up("signalCarsGreen")[i]);
      }
      expect(up("signalCarsGreen")).toHaveLength(2);
      expect(up("signalWalkRed")[0]).toBeGreaterThan(up("signalWalkGreen")[0]);
    }
  });
});

describe("the traffic light's button", () => {
  /**
   * How long a pressed button takes to work.
   *
   * @param at - when it is pressed
   * @returns the seconds until the cars get yellow and until the people get green, and the traffic then
   */
  const pressedAt = (at: number): { yellow: number; walk: number; traffic: ReturnType<typeof createTraffic> } => {
    const traffic = createTraffic();
    traffic.advance(at);
    traffic.press();
    const until = (lamp: SignalLamp, from: number): number => {
      let t = from;
      while (!traffic.lit().includes(lamp)) {
        t += STEP;
        traffic.advance(t);
      }
      return t;
    };
    const yellow = until("signalCarsYellow", at);
    return { yellow: yellow - at, walk: until("signalWalkGreen", yellow) - at, traffic };
  };

  it("ends the cars' green after a second, over yellow and red as ever", () => {
    for (const at of [0, 10, 30]) {
      const { yellow, walk } = pressedAt(at);
      expect(yellow).toBeGreaterThan(SIGNAL_PRESS.after - 0.01);
      expect(yellow).toBeLessThan(SIGNAL_PRESS.after + 0.3);
      expect(walk - yellow).toBeGreaterThan(4.8);
      expect(walk - yellow).toBeLessThan(5.3);
    }
  });

  it("shows that it was pressed until the people have green", () => {
    const traffic = createTraffic();
    expect(traffic.lit()).not.toContain("signalWaiting");
    traffic.press();
    expect(traffic.lit()).toContain("signalWaiting");
    expect(pressedAt(0).traffic.lit()).toEqual(["signalCarsRed", "signalWalkGreen"]);
  });

  it("does nothing while the people have green, and remembers a press after that", () => {
    const { walk, traffic } = pressedAt(0);
    traffic.press();
    expect(traffic.lit()).not.toContain("signalWaiting");
    const over = walk + SIGNAL_PHASES[3].seconds + 1;
    traffic.advance(over);
    expect(traffic.lit()).toEqual(["signalCarsRed", "signalWalkRed"]);
    traffic.press();
    // the cars get their least green before it is the people's turn again
    let green = 0;
    let t = over;
    for (; !traffic.lit().includes("signalCarsYellow") || traffic.lit().includes("signalCarsRed"); t += STEP) {
      if (traffic.lit().includes("signalCarsGreen")) green += STEP;
      traffic.advance(t);
    }
    expect(Math.abs(green - SIGNAL_PRESS.green)).toBeLessThan(0.3);
  });

  it("makes no car run the red light, however often it is pressed", () => {
    const traffic = createTraffic();
    const last = new Map<DrivingCar, number>();
    for (let t = 0; t < 900; t += STEP) {
      traffic.advance(t);
      if (Math.round(t / STEP) % 70 === 0) traffic.press();
      for (const car of FESTIVAL_TRAFFIC) {
        const at = (traffic.placeOf(car)?.gone ?? 0) + CAR_MODELS[car.model].l / 2;
        const stop = stopAt(car.way);
        if ((last.get(car) ?? at) <= stop && at > stop) expect(traffic.lit()).not.toContain("signalCarsRed");
        last.set(car, at);
      }
    }
  });
});

describe("the traffic on the street", () => {
  const street = FESTIVAL_OUTSIDE_PARTS.filter((p) => p.name === "outside-street").map(partBounds)[0];

  it("drives both ways, every car on the right of the street's middle", () => {
    expect(new Set(FESTIVAL_TRAFFIC.map((car) => car.way)).size).toBe(2);
    for (const car of FESTIVAL_TRAFFIC) {
      const half = CAR_MODELS[car.model].w / 2;
      // (driving towards +x, the right-hand side is towards +z; seen towards +z, +x is on the left)
      if (car.way > 0) expect(car.off - half).toBeGreaterThan(STREET_WIDTH / 2);
      else expect(car.off + half).toBeLessThan(STREET_WIDTH / 2);
      expect(car.off - half).toBeGreaterThan(0);
      expect(car.off + half).toBeLessThan(STREET_WIDTH);
    }
  });

  it("lets every car cross the whole street on its surface, front first, and come again", () => {
    for (const car of FESTIVAL_TRAFFIC) {
      const on = ALL.filter((seen) => seen.car === car);
      expect(on.length).toBeLessThan(LOOKS.length);
      expect(Math.min(...on.map((at) => at.x))).toBeLessThan(street.min.x + 200);
      expect(Math.max(...on.map((at) => at.x))).toBeGreaterThan(street.max.x - 200);
      const comes = on.filter((at, i) => i > 0 && at.gone < on[i - 1].gone).length;
      expect(comes).toBeGreaterThan((0.9 * LOOKS.length * STEP) / car.every - 2);
      for (const at of on) {
        expect(at.y).toBeCloseTo(street.max.y);
        // (in its lane all through the street's bend, looking along it: a quarter turn puts the front, +z, to +x)
        expect(at.z - streetAt(at.x)).toBeCloseTo(car.off, 5);
        expect(Math.sin(at.turn) * car.way).toBeGreaterThan(0.85);
        const slope = (streetAt(at.x + 300) - streetAt(at.x - 300)) / 600;
        expect(Math.cos(at.turn) / Math.sin(at.turn)).toBeCloseTo(slope, 5);
      }
    }
  });

  it("drives at exactly 30 km/h where nothing is in the way, never faster", () => {
    // (30 km/h are 833.33 cm a second)
    expect(TRAFFIC_SPEED * 3600).toBeCloseTo(30 * 1000 * 100, 5);
    expect(Math.max(...ALL.map((at) => at.speed))).toBeCloseTo(TRAFFIC_SPEED, 5);
    const full = ALL.filter((at) => Math.abs(at.speed - TRAFFIC_SPEED) < 1e-6).length;
    expect(full / ALL.length).toBeGreaterThan(0.4);
    LOOKS.slice(1).forEach((look, k) => {
      for (const at of look) {
        const last = LOOKS[k].find((seen) => seen.car === at.car);
        if (!last || at.gone < last.gone) continue;
        expect(at.gone - last.gone).toBeLessThan(TRAFFIC_SPEED * STEP + 1e-6);
        // it pulls away and brakes as gently as one does
        expect(at.speed - last.speed).toBeLessThan(200 * STEP);
        expect(last.speed - at.speed).toBeLessThan(360 * STEP);
      }
    });
  });

  it("lets no car over the bar at red", () => {
    let over = 0;
    LOOKS.slice(1).forEach((look, k) => {
      for (const at of look) {
        const last = LOOKS[k].find((seen) => seen.car === at.car);
        const stop = stopAt(at.car.way);
        if (!last || front(last) > stop || front(at) <= stop) continue;
        over += 1;
        expect(lit(at.t, "signalCarsRed"), `at ${at.t}`).toBe(false);
      }
    });
    expect(over).toBeGreaterThan(100);
  });

  it("queues up before the bar at red, and leaves none waiting there at green for long", () => {
    const waiting = LOOKS.map((look) =>
      [1, -1].map((way) => look.filter((at) => at.car.way === way && at.speed < 1 && front(at) <= stopAt(at.car.way))),
    );
    expect(Math.max(...waiting.flat().map((queue) => queue.length))).toBeGreaterThan(2);
    // at most reds a second car comes up behind the first
    const reds = Math.floor((LOOKS.length * STEP) / SIGNAL_ROUND);
    const queues = Array.from({ length: reds }, (_, k) =>
      waiting.slice((k * SIGNAL_ROUND) / STEP, ((k + 1) * SIGNAL_ROUND) / STEP),
    )
      .slice(1)
      .flatMap((round) => [0, 1].map((lane) => Math.max(...round.map((queue) => queue[lane].length))));
    expect(queues.filter((n) => n > 1).length / queues.length).toBeGreaterThan(0.7);
    for (const queue of waiting.flat()) {
      for (const at of queue) expect(stopAt(at.car.way) - front(at)).toBeLessThan(2500);
      // ten seconds before the next yellow all are gone
      for (const { t } of queue) expect(lit(t, "signalCarsGreen") && lit(t + 10, "signalCarsYellow")).toBe(false);
    }
  });

  it("keeps the cars of a lane apart at all times", () => {
    for (const look of LOOKS) {
      for (const way of [1, -1]) {
        const lane = look.filter((at) => at.car.way === way).sort((a, b) => b.gone - a.gone);
        lane.slice(1).forEach((at, i) => {
          expect(lane[i].gone - CAR_MODELS[lane[i].car.model].l / 2 - front(at)).toBeGreaterThan(150);
        });
      }
    }
  });

  it("has cars on the street right away and mostly later on", () => {
    expect(LOOKS[0].length).toBeGreaterThan(0);
    expect(LOOKS.filter((look) => look.length > 0).length).toBeGreaterThan(LOOKS.length / 2);
    expect(ALL.every((at) => at.gone <= STREET_LENGTH)).toBe(true);
  });
});
