/**
 * The fair's two ticket booths, built after the aerial photos so that one
 * looks into them: the carousel's with its purple print, a counter open
 * towards the tent and a light inside, and the children's railway's white hut
 * with its windows all round and its glazed door standing open. Plain parts
 * like the tent's (centimeters).
 *
 * @module
 */
import type { BoxMaterial, BoxPart, Vec3 } from "./box-model";
import { block, FESTIVAL_FAIR_SPOTS, post } from "./festival-scene";
import { bar, beam, picture, sheetClip, type Spot } from "./festival-shapes";

/** What the picture of their prints is made of: where on it (units, each some pixels) each of them is. */
export const TICKET_SIGNS = {
  size: { w: 640, h: 440 },
  /** The carousel booth's wall, two units to the centimeter. */
  wall: { x: 0, y: 0, w: 300, h: 420 },
  /** The band round its top with "KASSE" on it. */
  band: { x: 310, y: 0, w: 324, h: 84 },
  /** The hut's sign. */
  sign: { x: 310, y: 94, w: 240, h: 64 },
  /** The notice about the ride's chips on the wall inside. */
  notice: { x: 310, y: 168, w: 168, h: 224 },
};

/** The ground they stand on. */
const { ground: GROUND } = FESTIVAL_FAIR_SPOTS;

/** Which way a wall looks. */
const WAYS = {
  tent: { x: -1, z: 0 },
  street: { x: 0, z: 1 },
  bank: { x: 1, z: 0 },
  stage: { x: 0, z: -1 },
};

/**
 * The carousel's ticket booth (cm, heights over the ground): `s` square, `h`
 * high, its walls `t` thick under the `band` (from `from` up, `out` beyond
 * them), the prints `off` before them; the `open` side towards the tent (`w`
 * wide) with its pane from `pane` up, the counter reaching out and in; the
 * roof inside the band, the `light` under it; the `door` on the side away from
 * the tent; the `notice` on the wall inside.
 */
const BOOTH = {
  s: 150,
  h: 250,
  t: 4,
  off: 0.4,
  floor: 6,
  band: { from: 208, out: 6, t: 3 },
  open: { w: 124, from: 98, to: 208, pane: 122 },
  counter: { t: 4, out: 20, in: 46 },
  roof: { from: 236, t: 4 },
  light: { w: 20, h: 3, d: 110 },
  door: { w: 76, h: 196, line: 1.2, handle: { up: 100, r: 1.3, l: 12 } },
  notice: { from: 128, w: 42, h: 56, at: 30 },
  shelf: { up: 172, t: 2, d: 24, l: 64, at: -32 },
  stool: { in: 76, h: 66 },
};

/**
 * The railway's ticket hut (cm, heights over the ground): `s` square, `h`
 * high to the roof, its posts and bars `t` thick, white boards up to the
 * `sill`, panes over it up to the `lintel`; so many panes (`panes`) towards
 * the tent (the middle one open) and towards the stage; towards the street a
 * `door` of its own width at the right, its leaf turned outward by `turn`, its
 * lower part dark; the counter `deep`; the roof.
 */
const HUT = {
  s: 165,
  h: 220,
  t: 6,
  board: 3,
  floor: 4,
  sill: 95,
  lintel: 208,
  glass: 0.6,
  panes: { tent: 3, stage: 2 },
  door: { w: 78, turn: 1.75, t: 4, frame: 9, middle: 92 },
  counter: { t: 4, out: 10, deep: 42 },
  roof: { h: 30, eave: 12 },
  sign: { from: 62, w: 75, h: 20 },
  notice: { from: 130, w: 42, h: 56, at: 36 },
  shelf: { up: 150, t: 2, d: 22, l: 70, at: -32 },
  stool: { in: 84, h: 62 },
  lamp: { cord: 24, r: 5, h: 9 },
};

/** What stands on a counter (cm): the cash box, the stacks of chips, the rolls of tickets, the switches. */
const TILL = {
  box: { at: -36, in: 17, w: 24, d: 30, h: 10, lid: { h: 20, t: 1.2 }, tray: 1 },
  chips: {
    r: 2.4,
    in: 9,
    stacks: [
      { at: -10, h: 9, look: "pennantYellow" },
      { at: -4, h: 6, look: "tagRed" },
      { at: 2, h: 11, look: "tagBlue" },
      { at: 8, h: 4, look: "plushLime" },
    ] as { at: number; h: number; look: BoxMaterial }[],
  },
  rolls: {
    r: 5.5,
    h: 4,
    in: 25,
    at: [
      { at: -8, look: "tagRed" },
      { at: 5, look: "pennantYellow" },
    ] as { at: number; look: BoxMaterial }[],
  },
  switches: {
    at: 36,
    in: 22,
    w: 26,
    d: 32,
    h: 8,
    r: 2,
    up: 1.6,
    buttons: [
      { at: -9, look: "bulbRed" },
      { at: 0, look: "bulbYellow" },
      { at: 9, look: "plushLime" },
    ] as { at: number; look: BoxMaterial }[],
  },
  microphone: { at: 20, in: 14, foot: { r: 5, h: 1.5 }, up: 26, reach: 9, r: 0.5, head: 2 },
};

/** What lies on a shelf (cm): boxes side by side, from its one end. */
const GOODS: readonly { at: number; w: number; h: number; d: number; look: BoxMaterial }[] = [
  { at: -22, w: 16, h: 14, d: 16, look: "containerBlue" },
  { at: -4, w: 14, h: 20, d: 15, look: "signWood" },
  { at: 13, w: 15, h: 10, d: 16, look: "tagRed" },
];

/** A stool (cm): its foot, its column, its seat. */
const STOOL = { foot: { r: 17, h: 2 }, column: 2.4, seat: { r: 17, h: 6 } };

/** One side of a booth: points and stretches on it as one looks at it from outside. */
interface Side {
  /** The point `along` to the right of its middle, so far `out` from the booth's middle. */
  at: (along: number, out: number) => Spot;
  /** The stretch between two such points, both as far out. */
  from: (left: number, right: number, out: number) => [Spot, Spot];
}

/**
 * A side of a booth.
 *
 * @param middle - the booth's middle
 * @param way - which way the side looks
 * @returns its points
 */
function sideOf(middle: Spot, way: Spot): Side {
  const at = (along: number, out: number): Spot => ({
    x: middle.x + way.x * out + way.z * along,
    z: middle.z + way.z * out - way.x * along,
  });
  return { at, from: (left, right, out) => [at(left, out), at(right, out)] };
}

/**
 * A point at a height.
 *
 * @param spot - where it is
 * @param up - how high over the ground
 * @returns the point
 */
function over(spot: Spot, up: number): Vec3 {
  return { ...spot, y: GROUND + up };
}

/**
 * A stool.
 *
 * @param name - the start of its parts' names
 * @param at - where it stands
 * @param floor - the floor's height
 * @param h - how high its seat is over the ground
 * @returns its parts
 */
function stool(name: string, at: Spot, floor: number, h: number): BoxPart[] {
  const { foot, column, seat } = STOOL;
  const base = GROUND + floor;
  const top = GROUND + h;
  return [
    post(`${name}-foot`, "metal", at, base, base + foot.h, foot.r),
    post(`${name}-column`, "metal", at, base + foot.h, top - seat.h, column),
    post(`${name}-seat`, "charcoal", at, top - seat.h, top, seat.r),
  ];
}

/**
 * A shelf on a wall with boxes on it.
 *
 * @param name - the start of its parts' names
 * @param side - the wall's side, seen from outside
 * @param wall - how far out the wall's inner face is
 * @param shelf - the shelf
 * @param shelf.up - how high it is
 * @param shelf.t - how thick
 * @param shelf.d - how deep
 * @param shelf.l - how long
 * @param shelf.at - where its middle is, along the side
 * @returns its parts
 */
function shelfOn(
  name: string,
  side: Side,
  wall: number,
  shelf: { up: number; t: number; d: number; l: number; at: number },
): BoxPart[] {
  const { up, t, d, l, at } = shelf;
  const out = wall - d / 2;
  return [
    beam(name, "playWood", side.from(at - l / 2, at + l / 2, out), GROUND + up, t, d),
    ...GOODS.map((g, i) =>
      beam(
        `${name}-box-${i + 1}`,
        g.look,
        side.from(at + g.at - g.w / 2, at + g.at + g.w / 2, out),
        GROUND + up + t,
        g.h,
        g.d,
      ),
    ),
  ];
}

/**
 * What stands on the counter: the open cash box, chips, tickets, the switches
 * and the microphone.
 *
 * @param name - the start of its parts' names
 * @param side - the counter's side
 * @param edge - how far out the wall over the counter is
 * @param top - the counter's top over the ground
 * @returns its parts
 */
function tillOn(name: string, side: Side, edge: number, top: number): BoxPart[] {
  const { box, chips, rolls, switches, microphone: mic } = TILL;
  const y = GROUND + top;
  const boxOut = edge - box.in;
  const deskOut = edge - switches.in;
  const desk = top + switches.h;
  const micAt = side.at(mic.at, edge - mic.in);
  const head = over(side.at(mic.at, edge - mic.in - mic.reach), top + mic.up);
  return [
    // the cash box, its lid up towards the customers, the coins' tray in it
    beam(`${name}-cash`, "railingBlue", side.from(box.at - box.w / 2, box.at + box.w / 2, boxOut), y, box.h, box.d),
    beam(
      `${name}-cash-tray`,
      "brass",
      side.from(box.at - box.w / 2 + box.tray, box.at + box.w / 2 - box.tray, boxOut),
      y + box.h,
      box.tray / 2,
      box.d - 2 * box.tray,
    ),
    beam(
      `${name}-cash-lid`,
      "railingBlue",
      side.from(box.at - box.w / 2, box.at + box.w / 2, boxOut + box.d / 2),
      y + box.h,
      box.lid.h,
      box.lid.t,
    ),
    ...chips.stacks.map((s, i) =>
      post(`${name}-chips-${i + 1}`, s.look, side.at(s.at, edge - chips.in), y, y + s.h, chips.r),
    ),
    ...rolls.at.map((r, i) =>
      post(`${name}-roll-${i + 1}`, r.look, side.at(r.at, edge - rolls.in), y, y + rolls.h, rolls.r),
    ),
    // the ride's switches
    beam(
      `${name}-switches`,
      "crateGrey",
      side.from(switches.at - switches.w / 2, switches.at + switches.w / 2, deskOut),
      y,
      switches.h,
      switches.d,
    ),
    ...switches.buttons.map((b, i) =>
      post(
        `${name}-button-${i + 1}`,
        b.look,
        side.at(switches.at + b.at, deskOut - switches.r),
        GROUND + desk,
        GROUND + desk + switches.up,
        switches.r,
      ),
    ),
    post(`${name}-microphone-foot`, "charcoal", micAt, y, y + mic.foot.h, mic.foot.r),
    bar(`${name}-microphone`, "charcoal", over(micAt, top + mic.foot.h), head, mic.r),
    post(`${name}-microphone-head`, "black", head, head.y - mic.head, head.y + mic.head, mic.head),
  ];
}

/**
 * The carousel's ticket booth.
 *
 * @param name - the start of its parts' names
 * @param middle - where it stands
 * @returns its parts
 */
export function carouselTill(name: string, middle: Spot): BoxPart[] {
  const { s, h, t, off, floor, band, open, counter, roof, light, door, notice } = BOOTH;
  const { size, wall } = TICKET_SIGNS;
  const half = s / 2;
  const front = sideOf(middle, WAYS.tent);
  const back = sideOf(middle, WAYS.bank);
  const perCm = wall.w / s;
  const inner = half - t;
  // a stretch of a wall: the board, white inside, and before it its share of the print
  const stretch = (
    part: string,
    side: Side,
    [left, right]: [number, number],
    [from, to]: [number, number],
    corner = 0,
  ): BoxPart[] => [
    beam(
      `${name}-${part}`,
      "sumupWhite",
      side.from(Math.max(left, corner - half), Math.min(right, half - corner), half - t / 2),
      GROUND + from,
      to - from,
      t,
    ),
    picture(
      `${name}-${part}-print`,
      "printGalaxyBooth",
      side.from(left, right, half + off),
      GROUND + from,
      to - from,
      sheetClip(size, {
        x: wall.x + (left + half) * perCm,
        y: wall.y + wall.h - to * perCm,
        w: (right - left) * perCm,
        h: (to - from) * perCm,
      }),
    ),
  ];
  const bandOut = half + band.out;
  const handle = door.w / 2 - door.handle.l;
  return [
    block(`${name}-floor`, "playWood", over(middle, floor / 2), { w: s - 2 * t, h: floor, d: s - 2 * t }),
    // the open side: below the counter, beside the opening
    ...stretch("front", front, [-half, half], [0, open.from]),
    ...stretch("pier-left", front, [-half, -open.w / 2], [open.from, band.from]),
    ...stretch("pier-right", front, [open.w / 2, half], [open.from, band.from]),
    ...stretch("back", back, [-half, half], [0, band.from]),
    ...stretch("side-street", sideOf(middle, WAYS.street), [-half, half], [0, band.from], t),
    ...stretch("side-stage", sideOf(middle, WAYS.stage), [-half, half], [0, band.from], t),
    beam(
      `${name}-pane`,
      "gateGlass",
      front.from(-open.w / 2, open.w / 2, half - t / 2),
      GROUND + open.pane,
      open.to - open.pane,
      off,
    ),
    beam(
      `${name}-pane-edge`,
      "metal",
      front.from(-open.w / 2, open.w / 2, half - t / 2),
      GROUND + open.pane - 1,
      1,
      t / 2,
    ),
    beam(
      `${name}-counter`,
      "playWood",
      front.from(-open.w / 2, open.w / 2, half + (counter.out - counter.in) / 2),
      GROUND + open.from,
      counter.t,
      counter.out + counter.in,
    ),
    // the band round the top, the roof lower inside it, the light under it
    ...Object.entries(WAYS).flatMap(([way, to]) => {
      const side = sideOf(middle, to);
      return [
        beam(
          `${name}-band-${way}`,
          "fairPurple",
          side.from(-bandOut, bandOut, bandOut - band.t / 2),
          GROUND + band.from,
          h - band.from,
          band.t,
        ),
        picture(
          `${name}-band-${way}-print`,
          "printGalaxyBooth",
          side.from(-bandOut, bandOut, bandOut + off),
          GROUND + band.from,
          h - band.from,
          sheetClip(size, TICKET_SIGNS.band),
        ),
      ];
    }),
    block(`${name}-roof`, "sumupWhite", over(middle, roof.from + roof.t / 2), {
      w: 2 * (bandOut - band.t),
      h: roof.t,
      d: 2 * (bandOut - band.t),
    }),
    block(`${name}-light`, "ledPanel", over(middle, roof.from - light.h / 2), light),
    // the door on the back: its joints and its handle
    ...[-door.w / 2, door.w / 2].map((edge, i) =>
      beam(
        `${name}-door-joint-${i + 1}`,
        "charcoal",
        back.from(edge - door.line / 2, edge + door.line / 2, half + off),
        GROUND + floor,
        door.h - floor,
        door.line,
      ),
    ),
    beam(
      `${name}-door-joint-top`,
      "charcoal",
      back.from(-door.w / 2, door.w / 2, half + off),
      GROUND + door.h,
      door.line,
      door.line,
    ),
    bar(
      `${name}-door-handle`,
      "metal",
      over(back.at(handle - door.handle.l / 2, half + 2 * door.handle.r), door.handle.up),
      over(back.at(handle + door.handle.l / 2, half + 2 * door.handle.r), door.handle.up),
      door.handle.r,
    ),
    // inside
    ...tillOn(`${name}-till`, front, inner, open.from + counter.t),
    ...stool(`${name}-stool`, front.at(0, half - BOOTH.stool.in), floor, BOOTH.stool.h),
    ...shelfOn(`${name}-shelf`, back, inner, BOOTH.shelf),
    picture(
      `${name}-notice`,
      "printGalaxyBooth",
      back.from(notice.at + notice.w / 2, notice.at - notice.w / 2, inner - off),
      GROUND + notice.from,
      notice.h,
      sheetClip(size, TICKET_SIGNS.notice),
    ),
  ];
}

/**
 * A side of the hut with boards below and panes over them.
 *
 * @param name - the start of its parts' names
 * @param side - the side
 * @param ends - where it begins and ends, along the side
 * @param count - how many panes
 * @param open - which of them has no glass (none when left out)
 * @returns its parts
 */
function glazed(name: string, side: Side, ends: [number, number], count: number, open = -1): BoxPart[] {
  const { s, t, board, sill, lintel, h, glass } = HUT;
  const [left, right] = ends;
  const out = s / 2 - t / 2;
  const every = (right - left) / count;
  return [
    beam(name, "sumupWhite", side.from(left, right, out), GROUND, sill, board),
    beam(`${name}-sill`, "sumupWhite", side.from(left, right, out), GROUND + sill, board, t),
    beam(`${name}-lintel`, "sumupWhite", side.from(left, right, out), GROUND + lintel, h - lintel, t),
    ...Array.from({ length: count - 1 }, (_, i) => left + (i + 1) * every).map((at, i) =>
      beam(
        `${name}-bar-${i + 1}`,
        "sumupWhite",
        side.from(at - board / 2, at + board / 2, out),
        GROUND + sill + board,
        lintel - sill - board,
        t,
      ),
    ),
    ...Array.from({ length: count }, (_, i) => i)
      .filter((i) => i !== open)
      .map((i) =>
        beam(
          `${name}-pane-${i + 1}`,
          "gateGlass",
          side.from(left + i * every + board / 2, left + (i + 1) * every - board / 2, out),
          GROUND + sill + board,
          lintel - sill - board,
          glass,
        ),
      ),
  ];
}

/**
 * The hut's door, standing open: a white frame, glazed above, dark below.
 *
 * @param name - the start of its parts' names
 * @param hinge - where it hangs
 * @param end - its other edge
 * @returns its parts
 */
function openDoor(name: string, hinge: Spot, end: Spot): BoxPart[] {
  const { floor, lintel, glass, door } = HUT;
  const { w, t, frame, middle } = door;
  const along = (from: number, to: number): [Spot, Spot] => [
    { x: hinge.x + ((end.x - hinge.x) * from) / w, z: hinge.z + ((end.z - hinge.z) * from) / w },
    { x: hinge.x + ((end.x - hinge.x) * to) / w, z: hinge.z + ((end.z - hinge.z) * to) / w },
  ];
  const low = GROUND + floor;
  const top = GROUND + lintel;
  const inside = along(frame, w - frame);
  return [
    beam(`${name}-hinge`, "sumupWhite", along(0, frame), low, top - low, t),
    beam(`${name}-edge`, "sumupWhite", along(w - frame, w), low, top - low, t),
    ...[low, GROUND + middle, top - frame].map((y, i) =>
      beam(`${name}-rail-${i + 1}`, "sumupWhite", inside, y, frame, t),
    ),
    beam(`${name}-panel`, "charcoal", inside, low + frame, GROUND + middle - low - frame, t / 2),
    beam(`${name}-pane`, "gateGlass", inside, GROUND + middle + frame, top - GROUND - middle - 2 * frame, glass),
  ];
}

/**
 * The railway's ticket hut.
 *
 * @param name - the start of its parts' names
 * @param middle - where it stands
 * @returns its parts
 */
export function railwayTill(name: string, middle: Spot): BoxPart[] {
  const { s, h, t, board, floor, sill, lintel, panes, door, counter, roof, sign, notice, lamp } = HUT;
  const { size } = TICKET_SIGNS;
  const half = s / 2;
  const span = half - t;
  const front = sideOf(middle, WAYS.tent);
  const street = sideOf(middle, WAYS.street);
  const back = sideOf(middle, WAYS.bank);
  const inner = half - t;
  const jamb = span - door.w - t;
  const hinge = street.at(span, half);
  const end = {
    x: hinge.x - door.w * Math.cos(door.turn),
    z: hinge.z + door.w * Math.sin(door.turn),
  };
  return [
    block(`${name}-floor`, "playWood", over(middle, floor / 2), { w: s - 2 * t, h: floor, d: s - 2 * t }),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        block(
          `${name}-post-${sx < 0 ? "left" : "right"}-${sz < 0 ? "far" : "near"}`,
          "sumupWhite",
          over({ x: middle.x + sx * (half - t / 2), z: middle.z + sz * (half - t / 2) }, h / 2),
          { w: t, h, d: t },
        ),
      ),
    ),
    ...glazed(`${name}-front`, front, [-span, span], panes.tent, 1),
    ...glazed(`${name}-stage`, sideOf(middle, WAYS.stage), [-span, span], panes.stage),
    // towards the street: a pane, the door's post, the door standing open
    ...glazed(`${name}-street`, street, [-span, jamb], 1),
    beam(`${name}-jamb`, "sumupWhite", street.from(jamb, jamb + t, half - t / 2), GROUND, h, t),
    beam(
      `${name}-door-lintel`,
      "sumupWhite",
      street.from(jamb + t, span, half - t / 2),
      GROUND + lintel,
      h - lintel,
      t,
    ),
    ...openDoor(`${name}-door`, hinge, end),
    beam(`${name}-back`, "sumupWhite", back.from(-span, span, half - t / 2), GROUND, h, board),
    {
      kind: "section",
      name: `${name}-roof`,
      material: "charcoal",
      thickness: s + 2 * roof.eave,
      outline: [
        { x: -half - roof.eave, y: 0 },
        { x: half + roof.eave, y: 0 },
        { x: 0, y: roof.h },
      ],
      position: over(middle, h),
    },
    beam(
      `${name}-counter`,
      "playWood",
      front.from(-span, span, half + (counter.out - t - counter.deep) / 2),
      GROUND + sill + board,
      counter.t,
      counter.out + t + counter.deep,
    ),
    picture(
      `${name}-sign`,
      "printGalaxyBooth",
      front.from(-sign.w / 2, sign.w / 2, half),
      GROUND + sign.from,
      sign.h,
      sheetClip(size, TICKET_SIGNS.sign),
    ),
    // inside
    ...tillOn(`${name}-till`, front, inner, sill + board + counter.t),
    ...stool(`${name}-stool`, front.at(0, half - HUT.stool.in), floor, HUT.stool.h),
    ...shelfOn(`${name}-shelf`, back, half - t / 2 - board / 2, HUT.shelf),
    picture(
      `${name}-notice`,
      "printGalaxyBooth",
      back.from(notice.at + notice.w / 2, notice.at - notice.w / 2, inner),
      GROUND + notice.from,
      notice.h,
      sheetClip(size, TICKET_SIGNS.notice),
    ),
    bar(`${name}-lamp-cord`, "charcoal", over(middle, h), over(middle, h - lamp.cord), 1 / 2),
    post(`${name}-lamp`, "ledPanel", middle, GROUND + h - lamp.cord - lamp.h, GROUND + h - lamp.cord, lamp.r),
  ];
}
