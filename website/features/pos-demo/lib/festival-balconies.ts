/**
 * The senior citizens' home's long balconies and its windows, drawn after the
 * photos of its courtyard: a white slab, before it between dark posts two rows
 * of panels, grey and in places yellow, over them a row of glass under the
 * handrail; white-framed doors of three panes with a box for the blind on
 * top; grey screens between the flats; the ground floor's glass fronts in their
 * dark frames. In centimeters, heights from the ground.
 *
 * @module
 */
import type { BoxPart } from "./box-model";
import { onWall, windowIn, type Reach, type Wall } from "./festival-houses";

/**
 * A balcony's front and ends: how far it stands `out`, its `slab`; over the
 * floor (below it when negative) the `low` and the `mid` row of panels and the
 * row of `glass`, each `t` thick, the `rail` on top, a post `every` so far.
 */
export const RAILING = {
  out: 150,
  slab: 20,
  t: 3,
  low: { from: -24, to: 8 },
  mid: { from: 11, to: 41 },
  glass: { from: 46, to: 92 },
  rail: { from: 96, to: 102, w: 8 },
  bar: { h: 3, w: 5 },
  post: { w: 5, d: 7, every: 190 },
};

/** A glass front: how thick the grey `wall` before the white one is, how wide its `frame`, how far frame and panes stand `out`. */
const GLASS_FRONT = { wall: 4, frame: 8, out: 3 };

/** The doors to the balconies: three panes in a white frame, the blind's box over them. */
const DOOR = {
  look: { w: 290, h: 222, columns: 3, glass: "homeGlass" as const },
  blind: { h: 20, out: 16, over: 8 },
};

/** The screens between two flats: how high, how far out, how thick. */
const SCREEN = { h: 185, out: 120, t: 6 };

/** The yellow stretches of a balcony's two rows of panels, along the wall. */
export interface YellowPanels {
  /** In the lower row. */
  low: readonly Reach[];
  /** In the upper row. */
  mid: readonly Reach[];
}

/** A balcony along a wall. */
export interface LongBalcony {
  /** The wall it is on. */
  wall: Wall;
  /** From where to where along the wall. */
  side: Reach;
  /** How high its floor is. */
  at: number;
  /** Its yellow panels. */
  yellow: YellowPanels;
  /** Whether it is closed at its lower and at its upper end, and whether the panels there are yellow. */
  ends: readonly [End, End];
}

/** How a balcony ends: closed by panels (the lower ones yellow or not) or open, where it goes on round a corner. */
export type End = "yellow" | "grey" | "open";

/**
 * What is left of a stretch without others in it.
 *
 * @param whole - the stretch
 * @param taken - the others, in their order
 * @returns the gaps between them
 */
function gaps(whole: Reach, taken: readonly Reach[]): Reach[] {
  const starts = [whole.from, ...taken.map(({ to }) => to)];
  const ends = [...taken.map(({ from }) => from), whole.to];
  return starts.map((from, i) => ({ from, to: ends[i] })).filter(({ from, to }) => to > from);
}

/**
 * A long balcony: its slab, the panels and the glass before it and at its
 * closed ends, the posts and the handrail.
 *
 * @param name - the start of its parts' names
 * @param balcony - the balcony
 * @param balcony.wall - the wall it is on
 * @param balcony.side - from where to where along the wall
 * @param balcony.at - how high its floor is
 * @param balcony.yellow - its yellow panels
 * @param balcony.ends - how it ends
 * @returns its parts, the slab first
 */
export function longBalcony(name: string, { wall, side, at, yellow, ends }: LongBalcony): BoxPart[] {
  const { out, slab, t, low, mid, glass, rail, bar, post } = RAILING;
  const up = ({ from, to }: Reach): Reach => ({ from: at + from, to: at + to });
  const face = { from: out, to: out + t };
  const edge = { from: out - post.d / 2, to: out + post.d / 2 };
  const rows = { low, mid };
  const cap = { from: out - rail.w / 2, to: out + rail.w / 2 };
  const count = Math.max(1, Math.round((side.to - side.from - post.w) / post.every));
  const bars = [mid.to, glass.to].map((from) => ({ from, to: from + bar.h }));
  const closed = ends
    .map((end, k) => ({ end, k, at: k === 0 ? side.from : side.to - t }))
    .filter((e) => e.end !== "open");
  return [
    onWall(name, "sumupWhite", wall, side, up({ from: -slab, to: 0 }), { from: 0, to: out }),
    ...(["low", "mid"] as const).flatMap((row) => [
      ...yellow[row].map((stretch, i) =>
        onWall(`${name}-yellow-${row}-${i + 1}`, "homeYellow", wall, stretch, up(rows[row]), face),
      ),
      ...gaps(side, yellow[row]).map((stretch, i) =>
        onWall(`${name}-grey-${row}-${i + 1}`, "homePanel", wall, stretch, up(rows[row]), face),
      ),
    ]),
    onWall(`${name}-glass`, "homeRailGlass", wall, side, up(glass), face),
    onWall(`${name}-rail`, "homeFrame", wall, side, up(rail), cap),
    ...bars.map((reach, i) =>
      onWall(`${name}-bar-${i + 1}`, "homeFrame", wall, side, up(reach), {
        from: out - bar.w / 2,
        to: out + bar.w / 2,
      }),
    ),
    ...Array.from({ length: count + 1 }, (_, i) => side.from + (i * (side.to - side.from - post.w)) / count).map(
      (from, i) =>
        onWall(
          `${name}-post-${i + 1}`,
          "homeFrame",
          wall,
          { from, to: from + post.w },
          up({ from: low.from, to: rail.from }),
          edge,
        ),
    ),
    ...closed.flatMap(({ end, k, at: place }) => {
      const across = { from: place, to: place + t };
      const within = { from: 0, to: out };
      const part = `${name}-end-${k + 1}`;
      return [
        onWall(`${part}-low`, end === "yellow" ? "homeYellow" : "homePanel", wall, across, up(low), within),
        onWall(`${part}-mid`, "homePanel", wall, across, up(mid), within),
        onWall(`${part}-glass`, "homeRailGlass", wall, across, up(glass), within),
        ...[rail, ...bars].map((reach, i) =>
          onWall(
            `${part}-rail-${i + 1}`,
            "homeFrame",
            wall,
            { from: place - 1, to: place + bar.w - 1 },
            up(reach),
            within,
          ),
        ),
      ];
    }),
  ];
}

/**
 * A balcony's door of three panes, the blind's box over it.
 *
 * @param name - the start of its parts' names
 * @param wall - the wall it is in
 * @param side - its middle along the wall
 * @param up - how high the floor is
 * @returns its parts, the frame first
 */
export function balconyDoor(name: string, wall: Wall, side: number, up: number): BoxPart[] {
  const { look, blind } = DOOR;
  const top = up + look.h;
  return [
    ...windowIn(name, wall, { side, up }, look),
    onWall(
      `${name}-blind`,
      "sumupWhite",
      wall,
      { from: side - look.w / 2 - blind.over, to: side + look.w / 2 + blind.over },
      { from: top, to: top + blind.h },
      { from: 0, to: blind.out },
    ),
  ];
}

/**
 * A glass front in the grey ground floor: a dark frame, its panes side by side.
 *
 * @param name - the start of its parts' names, and its frame's
 * @param wall - the wall it is in
 * @param side - from where to where along the wall
 * @param up - from where to where up
 * @param panes - how many panes side by side
 * @returns its parts, the frame first
 */
export function glassFront(name: string, wall: Wall, side: Reach, up: Reach, panes: number): BoxPart[] {
  const { wall: t, frame, out } = GLASS_FRONT;
  const every = (side.to - side.from - frame) / panes;
  return [
    onWall(name, "charcoal", wall, side, up, { from: t, to: t + out }),
    ...Array.from({ length: panes }, (_, i) => {
      const from = side.from + frame + i * every;
      return onWall(
        `${name}-pane-${i + 1}`,
        "homeGlass",
        wall,
        { from, to: from + every - frame },
        { from: up.from + frame, to: up.to - frame },
        { from: t + out, to: t + 2 * out },
      );
    }),
  ];
}

/**
 * A grey screen between two flats' balconies.
 *
 * @param name - its name
 * @param wall - the wall it stands out of
 * @param side - where along the wall
 * @param up - how high the floor is
 * @returns the part
 */
export function screen(name: string, wall: Wall, side: number, up: number): BoxPart {
  const { h, out, t } = SCREEN;
  return onWall(
    name,
    "homePanel",
    wall,
    { from: side - t / 2, to: side + t / 2 },
    { from: up, to: up + h },
    { from: 0, to: out },
  );
}
