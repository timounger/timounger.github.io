/**
 * Part list of the BonPrinter Box for the 3D view, built to the measured board
 * sizes. Most parts are cuboids (size, position, optional backward tilt); the
 * side walls are profiles (outline with holes, extruded to the board thickness)
 * because of their sloped front and the three cut-outs. Units are centimeters,
 * the floor is y = 0, the box is centred on x = 0 / z = 0 and its front faces +z.
 *
 * Kept free of three.js so the geometry can be unit-tested; the 3D component
 * only turns these entries into meshes.
 *
 * @module
 */

import {
  PRINTER_BODY,
  PRINTER_HINGE,
  PRINTER_LEVER,
  PRINTER_PAPER_COVER,
  PRINTER_PAPER_GUIDE,
  PRINTER_SKIN,
  type PrinterPoint,
  type PrinterStrip,
} from "./printer-outline";
import { shapesBounds, type SmoothShape } from "./smooth-mesh";

/** Surface look of a part, mapped to a three.js material by the 3D view. */
export type BoxMaterial =
  | "wood"
  | "black"
  | "charcoal"
  | "metal"
  | "paper"
  | "screen"
  | "led"
  | "nfcMark"
  | "safescanLabel"
  | "felt"
  | "feltGrey"
  | "capBrown"
  | "stainless"
  | "steelSheet"
  | "ledOrange"
  | "epsonLabel"
  | "epsonLabelLight"
  | "braid"
  | "chrome"
  | "rubber"
  | "sumupWhite"
  | "sumupScreen"
  | "sumupLogo"
  | "leverGrey"
  | "leverMark"
  | "iconFeed"
  | "iconPaper"
  | "iconError"
  | "iconPower"
  | "tagRed"
  | "tagGreen"
  | "tagBlue"
  | "varnished"
  | "sheet"
  | "customerDisplay"
  | "bixolonLabel"
  | "kitchenLabel"
  | "cashSign"
  | "rentalSign"
  | "acsLogo"
  | "tseFront"
  | "tseBack"
  | "tseSide"
  | "tseLed"
  | "ledWindow"
  | "ledGreen"
  | "spruce"
  | "powerSymbol"
  | "standbyMark"
  | "boxIdSign"
  | "laminate"
  | "usbBlue"
  | "coverFabric"
  | "routerSilver"
  | "fritzRed"
  | "fritzLogo"
  | "fritzLedNames"
  | "fritzKeyNames"
  | "fritzSocketNames"
  | "fritzLabel"
  | "phoneGlass"
  | "wristbandMark"
  | "exoneLogo"
  | "routerWindow"
  | "routerLedsTop"
  | "routerLedsBottom"
  | "portYellow"
  | "audioPink"
  | "audioGreen"
  // the festival tent around the box (festival-scene.ts)
  | "skin"
  | "hair"
  | "shirt"
  | "trousers"
  | "beechWood"
  | "tentCanvas"
  | "tentStripe"
  | "tentStripeFaint"
  | "floorBoards"
  | "gravel"
  | "beer"
  | "foam"
  | "bulb"
  | "pennantYellow"
  | "stageBoard"
  | "stageSkirt"
  | "washerNavy"
  | "wineRed"
  | "crateGrey"
  | "crateLattice"
  | "lips"
  | "tentWindow"
  | "fridgeGlass"
  | "tableWhite"
  | "tarpGreen"
  | "drapeGreen"
  | "clothLime"
  | "tableWood"
  | "chickenBrown"
  | "sausage"
  | "fries"
  | "signChicken"
  | "signFood"
  | "signRegister"
  | "signDishes"
  | "signDrinks"
  | "signBeer"
  | "signGlasses"
  | "signToilets"
  | "signWood"
  | "ledPanel"
  | "gableClear"
  | "mugGlass"
  | "barkBrown"
  | "lindenLeaves"
  | "brass"
  | "uniform"
  | "vestRed"
  | "grass"
  | "water"
  | "concrete"
  | "paving"
  | "walkTarmac"
  | "setts"
  | "signBusStop"
  | "signParking"
  | "manholeCover"
  | "cableBridge"
  | "streetDrain"
  | "repairGreen"
  | "repairSigns"
  // the charging station's name and stickers, clear round them (festival-charging-station.ts)
  | "chargerSigns"
  | "guideStuds"
  | "guideRibs"
  | "guideSlab"
  | "kerbStone"
  | "signalCarsRed"
  | "signalCarsYellow"
  | "signalCarsGreen"
  | "signalWalkRed"
  | "signalWalkGreen"
  | "signalWaiting"
  | "roughConcrete"
  | "tableNet"
  | "printBoardAd"
  | "printSolar"
  | "hedge"
  | "cord"
  | "asphalt"
  | "wagonBrown"
  | "signBar"
  | "exitSign"
  | "fireSign"
  | "plaster"
  | "signFireStation"
  | "signFireEngine"
  | "gateGlass"
  | "homeGrey"
  | "homePanel"
  | "homeYellow"
  | "homeFrame"
  | "homeRailGlass"
  | "homeGlass"
  | "stairGlass"
  | "signFireAddress"
  | "signZone"
  | "signMeadowLane"
  | "signDepot"
  | "signDepotRight"
  | "signResidence"
  | "stationOrange"
  | "signCarWash"
  | "signStation"
  | "signMill"
  | "houseGrey"
  | "houseBlue"
  | "wallCream"
  | "roofTiles"
  | "fairPurple"
  | "printGalaxy"
  | "printGalaxyBooth"
  | "printSaloonSign"
  | "printSaloonInside"
  | "printDice"
  | "printBankFlag"
  | "printPump"
  | "pumpHousing"
  | "plushPink"
  | "plushLime"
  | "carpetMottled"
  | "bulbRed"
  | "bulbYellow"
  | "printSnack"
  | "printSnackHeader"
  | "snackSigns"
  | "printPopcorn"
  | "printFences"
  | "fenceMesh"
  | "ballMesh"
  | "containerBlue"
  | "leavesDark"
  | "leavesCopper"
  | "printBeerSide"
  | "printBeerRear"
  | "printSmallTrailer"
  | "printCoolTrailer"
  | "printVan"
  | "washTilesPier"
  | "washTilesLintel"
  | "washFloor"
  | "railingBlue"
  | "terracotta"
  | "playWood"
  | "signFuelPrices"
  | "shirtRed"
  | "shirtGreen"
  | "lederhose"
  | "hairBlond"
  | "hairGrey"
  | "cola"
  | "spezi"
  | "appleSpritzer"
  | "hairAuburn"
  | "browAuburn"
  | "freckles"
  | "eyesBlue"
  | "denimGrey"
  | "leather"
  | "hairLightBrown"
  | "hairBrown"
  | "browBrown"
  | "sneakerGrey"
  | "lensBlue"
  | "hairDarkBlond"
  | "hairDarkBrown"
  | "hairCopper"
  | "hairAshBlond"
  | "hairGreyBrown"
  | "hairWhite"
  // the guests' clothes and skin (festival-people.ts)
  | "shirtPink"
  | "shirtYellow"
  | "shirtTeal"
  | "jeansBlue"
  | "trousersBeige"
  | "skinTan"
  | "skinBrown";

/** A point or size along the three axes. */
export interface Vec3 {
  /** Horizontal, to the right. */
  x: number;
  /** Vertical, upwards. */
  y: number;
  /** Depth, towards the viewer. */
  z: number;
}

/** A point in the side view (depth and height), used for profile outlines. */
export interface SidePoint {
  /** Depth, towards the viewer. */
  z: number;
  /** Height above the floor. */
  y: number;
}

/** A cuboid part. */
export interface CuboidPart {
  /** Cuboid is the default kind. */
  kind?: "cuboid";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Width (x), height (y) and depth (z) before tilting. */
  size: { w: number; h: number; d: number };
  /** Centre of the part. */
  position: Vec3;
  /** Rotation around the x axis in radians; negative leans the top backwards. */
  tilt?: number;
  /** Radius of the rounded edges round its two largest faces (a board's; keeps the size). */
  rounding?: number;
  /** Radius of the rounded corners of those faces (with `rounding`). */
  corner?: number;
  /** Quarter turns, anticlockwise as one looks at a face, by which the picture on its faces is turned. */
  pictureTurns?: number;
}

/** A flat part cut to an outline in the side view and extruded along x. */
export interface ProfilePart {
  /** Marks the part as a profile. */
  kind: "profile";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Board thickness along x. */
  thickness: number;
  /** Offset of the outline; x is the centre of the board. */
  position: Vec3;
  /** Outer edge in the side view. */
  outline: SidePoint[];
  /** Cut-outs in the side view. */
  holes?: SidePoint[][];
  /** Radius of the rounded edges at both faces (keeps the outline size). */
  rounding?: number;
  /** Radius of the outline's rounded corners (a board's corners, seen on its face; inner corners stay sharp). */
  corner?: number;
  /**
   * Drawn as a thin skin instead of a solid, seen from both sides, without the faces looking down along its
   * lower edge (a hood, open below).
   */
  open?: "below";
}

/** A round part: lying along z facing the front (the drawer lock), upright (the felt gliders), or across (the paper roll). */
interface CylinderPart {
  /** Marks the part as a cylinder. */
  kind: "cylinder";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Axis of the cylinder: along z facing the front (default), upright along y, or across along x. */
  axis?: "x" | "y" | "z";
  /** Radius of the round face. */
  radius: number;
  /** Length along its axis. */
  length: number;
  /** Centre of the part. */
  position: Vec3;
}

/** A part of a picture, in shares of it: from the lower left (0, 0) to the upper right (1, 1). */
export interface PictureClip {
  /** Its left edge. */
  left: number;
  /** Its right edge. */
  right: number;
  /** Its lower edge. */
  bottom: number;
  /** Its upper edge. */
  top: number;
}

/** A flat four-cornered face between any four points, seen from both sides (a housing's sloping side, a slot on it). */
interface QuadPart {
  /** Marks the part as a four-cornered face. */
  kind: "quad";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Its four corners in turn round it, relative to `position`. */
  points: Vec3[];
  /** Shows its material's whole picture, its corners from the picture's lower left on anticlockwise. */
  picture?: boolean;
  /** Shows only this part of the picture. */
  clip?: PictureClip;
  /** Offset of the corners. */
  position: Vec3;
}

/** A flat plate facing the front with rounded corners (e.g. the drawer's inner front). */
export interface RoundedPlatePart {
  /** Marks the part as a rounded plate. */
  kind: "roundedPlate";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Width (x), height (y) and thickness (z). */
  size: { w: number; h: number; d: number };
  /** Radius of the four rounded corners. */
  radius: number;
  /** Centre of the part. */
  position: Vec3;
  /** Rotation around the x axis in radians (top towards the front), like a cuboid's. */
  tilt?: number;
}

/** A round hose along a smooth path through the given points (the cable sleeve). */
interface TubePart {
  /** Marks the part as a tube. */
  kind: "tube";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Radius of the hose. */
  radius: number;
  /** Points the hose runs through, relative to `position`. */
  points: Vec3[];
  /** Offset of the points. */
  position: Vec3;
  /** Its radius at each of the points instead (an instrument's widening tube, its bell). */
  radii?: number[];
  /** Drawn hollow with this wall (an open bell, seen into). */
  wall?: number;
  /** Segments along its path and round it (fewer for the many small tubes of the band's instruments). */
  segments?: { along: number; round: number };
}

/** A turned part: a side profile revolved round an axis along z, x or upright along y (the mains plug, a head). */
interface LathePart {
  /** Marks the part as turned. */
  kind: "lathe";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Direction of the axis: along z (default), across along x, or upright along y. */
  axis?: "x" | "y" | "z";
  /** Radius at each distance along the axis, from `position` towards +z (or +x, +y); starts and ends at radius 0. */
  profile: { r: number; along: number }[];
  /** Centre of the profile's start on the axis. */
  position: Vec3;
}

/** A flat-lying part: an outline seen from above (x/z), standing up along y (the mains plug's hood). */
export interface FlatPart {
  /** Marks the part as a flat-lying outline. */
  kind: "flat";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Height along y. */
  thickness: number;
  /** Outline seen from above, relative to `position`. */
  outline: { x: number; z: number }[];
  /** Offset of the outline; y is the part's middle height. */
  position: Vec3;
  /** Radius of the rounded edges at top and bottom (keeps the outline size). */
  rounding?: number;
  /** Radius of the outline's rounded corners (a board's corners, seen on its face; inner corners stay sharp). */
  corner?: number;
  /** Holes all the way through, outlines relative to `position`. */
  holes?: { x: number; z: number }[][];
  /** Rotation around the x axis through `position` in radians (its top towards the front), like a cuboid's. */
  tilt?: number;
}

/**
 * A solid standing on a flat underside: its outline seen from above (x/z)
 * stands straight up to a top that follows a line in the side view (the card
 * terminal's cradle). Only its upright edges are rounded, by the outline.
 */
export interface ReliefPart {
  /** Marks the part as a solid under a top line. */
  kind: "relief";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Outline seen from above (convex), relative to `position`. */
  outline: { x: number; z: number }[];
  /** The top's line in the side view, relative to `position`: one height at each place from back to front. */
  top: SidePoint[];
  /** Height of the flat underside, relative to `position`. */
  from: number;
  /** Offset of the outline and the top's line. */
  position: Vec3;
}

/** A cross-section across the box (x/y outline) drawn out from back to front along z (a board's rounded edge). */
export interface SectionPart {
  /** Marks the part as a cross-section drawn out along z. */
  kind: "section";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** Length along z. */
  thickness: number;
  /** Outline across (x) and up (y), relative to `position`. */
  outline: { x: number; y: number }[];
  /** Offset of the outline; z is the part's middle along its length. */
  position: Vec3;
  /**
   * Round holes bored in from the top, down to `floor` (a screw head sunk
   * there): middle across (x, like the outline) and along (z, from the middle),
   * all relative to `position`.
   */
  bores?: { x: number; z: number; radius: number; floor: number }[];
  /** Radius of the rounded edges at both faces (keeps the outline size; not with `bores`). */
  rounding?: number;
  /** Radius of the outline's rounded corners (with `rounding`; inner corners stay sharp). */
  corner?: number;
  /** Openings all the way through, outlines (x, y) relative to `position`. */
  holes?: { x: number; y: number }[][];
}

/**
 * A smooth surface blended from simple shapes (the person's body): limbs and
 * joints flow into each other without seams. The shapes are placed absolutely
 * (`position` stays at the origin).
 */
interface SmoothPart {
  /** Marks the part as a smooth surface. */
  kind: "smooth";
  /** Unique name (used by tests and for debugging). */
  name: string;
  /** Surface look. */
  material: BoxMaterial;
  /** The shapes it is blended from. */
  shapes: SmoothShape[];
  /** How wide the fillets between the shapes are. */
  blend: number;
  /** Size of the grid it is meshed on: smaller is finer. */
  cell: number;
  /** Offset of the shapes (the origin). */
  position: Vec3;
}

/** State of the printer's paper cover, switchable in the 3D view. */
export type PrinterState = "closed" | "open";

/**
 * The devices that open and close in the 3D view; the power cable and the
 * printer's holder count as open while they are stowed in the box, the dust
 * cover while it is pulled over the box, the kitchen printer's mains cable
 * while it is taken out of its box.
 */
export type Openable =
  | "printer"
  | "drawer"
  | "lid"
  | "cable"
  | "holder"
  | "terminal"
  | "printerTerminal"
  | "kitchenLid"
  | "kitchenPrinter"
  | "antenna"
  | "kitchenAntenna"
  | "kitchenCorner"
  | "kitchenCable"
  | "tse"
  | "panelPc"
  | "dustCover";

/** One part of the box. */
export type BoxPart = (
  | CuboidPart
  | ProfilePart
  | CylinderPart
  | RoundedPlatePart
  | QuadPart
  | TubePart
  | LathePart
  | FlatPart
  | SectionPart
  | SmoothPart
  | ReliefPart
) & {
  /** Shown only while the printer is in this state; always shown when missing. */
  printer?: PrinterState;
  /**
   * Clicking or tapping this part opens or closes a device: the printer by its
   * lever (or the opened cover), the drawer by its front or the frame round it (or, `whenOpen`, by any
   * part of the opened drawer); with `needs`, only while that device is open (or all of several),
   * with `blockedBy`, not while that device is open (or any of several).
   */
  toggles?: {
    device: Openable;
    whenOpen?: boolean;
    needs?: Openable | readonly Openable[];
    blockedBy?: Openable | readonly Openable[];
  };
  /**
   * Which way the wood's grain runs (across, up, or from back to front); when
   * missing it runs up a standing board and from back to front on a lying one.
   */
  grain?: "x" | "y" | "z";
  /** Part of the printer's holder (printer, boards, NFC reader): the 3D view moves it by {@link HOLDER_STOW} when it is stowed. */
  movesWithHolder?: boolean;
  /** Shown only while the printer's holder hangs on the box, or only while it is stowed in it; always when missing. */
  holder?: "mounted" | "stowed";
  /** Shown only while the power cable is out, or only while it is stowed in the box; always when missing. */
  cable?: "out" | "stowed";
  /** The kitchen printer's mains cable: shown only while it lies stowed in its box, or only while it is taken out. */
  kitchenCable?: "stowed" | "out";
  /** The kitchen printer's mains plug, drawn lying outside: the 3D view moves and tilts it by {@link kitchenCableAt}. */
  movesWithKitchenPlug?: boolean;
  /** Part of the dust cover: folded (the 3D view moves it out of the box and onto the lid), or pulled over the box. */
  dustCover?: "folded" | "on";
  /**
   * How far (cm) its round surfaces may be off their true shape, instead of a hair: more for what is only seen
   * from some steps away, which the 3D view then draws with fewer faces.
   */
  off?: number;
  /**
   * One board drawn as several parts: their grain is laid out from the box's
   * origin, not from each part's own, so it runs on from one into the other.
   */
  sharesGrain?: boolean;
  /**
   * A router's antenna, drawn folded down: the 3D view swings it about its `position` (its joint) by `turn`
   * (radians round the axis from back to front) when that device is open.
   */
  swingsWithAntenna?: { device: Openable; turn: number };
  /** The kitchen printer's loose lid (its large piece): the 3D view moves it by {@link kitchenLidPose} when it is taken off. */
  movesWithKitchenLid?: boolean;
  /** The lid's small corner piece: moved likewise when it is taken off, with the large piece or alone. */
  movesWithKitchenCorner?: boolean;
  /**
   * Which monitor the part belongs to: the plain touch monitor with the mini PC beside it, or the monitor with
   * the PC built in (the 3D view's debug tools switch between the two; always shown when missing).
   */
  monitorKind?: "plain" | "panelPc";
  /** Part of the card terminal: the 3D view moves it by {@link terminalPose} when it is taken out of its cradle. */
  movesWithTerminal?: boolean;
  /** Part of the card terminal in the printer station: moved by {@link printerTerminalPose} when it is taken out. */
  movesWithPrinterTerminal?: boolean;
  /** Part of the printer station's printer: folded back by {@link soloPrinterFold} round {@link SOLO_PRINTER_HINGE}. */
  foldsWithSoloPrinter?: boolean;
  /** The TSE stick: the 3D view moves and turns it by {@link tseStickPose} when it is pulled out of the mini PC. */
  movesWithTse?: boolean;
  /** Part of the sliding drawer: the 3D view moves it out by {@link DRAWER_TRAVEL} when the drawer opens. */
  slidesWithDrawer?: boolean;
  /** Shown only while the lid is open (or opening); always when missing. */
  lid?: "open";
  /**
   * Part of the customer display on the lid or inside the box: the 3D view
   * shows one of them, by the lid and the printer's holder.
   */
  display?: "lid" | "inside";
  /** Link of the lid's chain (its index from the top): the 3D view moves it to {@link lidChainPoses} as the lid swings. */
  chainLink?: number;
  /** Part of the lid: the 3D view swings it about {@link LID_HINGE} when the lid opens. */
  swingsWithLid?: boolean;
  /** Part of the opened cover: the 3D view swings it about {@link COVER_HINGE} when opening or closing. */
  swingsWithCover?: boolean;
};

/** Axis-aligned bounding box. */
export interface Bounds {
  /** Smallest corner. */
  min: Vec3;
  /** Largest corner. */
  max: Vec3;
}

// --- Measured wooden boards ---
/** Thickness of every board (18 mm). */
const BOARD = 1.8;
/**
 * The boards' edges are rounded: `radius` round both faces of every wooden
 * part at least `least` thick (thinner strips keep their sharp edges), and
 * their corners as much.
 */
const BOARD_ROUNDING = { radius: 0.3, least: 1.2 };
/** The looks of the wooden parts. */
const WOODEN: readonly BoxMaterial[] = ["wood", "spruce", "varnished"];

/**
 * Rounds a wooden board's edges and corners (see {@link BOARD_ROUNDING});
 * parts of other looks, round ones and bored ones stay as they are.
 *
 * @param part - the part
 * @returns the part, a board with rounded edges and corners
 */
function roundedBoard(part: BoxPart): BoxPart {
  const { radius, least } = BOARD_ROUNDING;
  let rounded = part;
  if (WOODEN.includes(part.material)) {
    if (part.kind === undefined || part.kind === "cuboid") {
      if (Math.min(part.size.w, part.size.h, part.size.d) >= least) {
        rounded = { ...part, rounding: radius, corner: radius };
      }
    } else if (part.kind === "profile" || part.kind === "flat" || part.kind === "section") {
      const bored = part.kind === "section" && Boolean(part.bores?.length);
      if (!bored && part.thickness >= least) rounded = { ...part, rounding: part.rounding ?? radius, corner: radius };
    }
  }
  return rounded;
}
/** Clear width between the side walls: the measured back wall and middle board (41 cm). */
const INNER_WIDTH = 41;
/** Outer width of the box across the side walls. */
const BOX_WIDTH = INNER_WIDTH + 2 * BOARD;
/** Width of the lid: as wide as the box, flush with the side walls' outsides. */
const LID_WIDTH = BOX_WIDTH;
/** Depth of the side walls. */
const BOX_DEPTH = 45;
/** Height of the side walls at the back. */
const SIDE_HEIGHT = 33;
/** Length of the flat top edge of the side walls, from the back. */
const SIDE_FLAT_TOP = 27;
/** Height of the side walls at the front, where the 45Â° slope ends. */
const SIDE_FRONT_HEIGHT = 15;
/** Height of the two feet battens under the box (the same 18 mm wood). */
const FOOT_HEIGHT = BOARD;
/** Depth of each foot batten. */
const FOOT_DEPTH = 5;
/** How far the feet are set in from the front and back edge. */
const FOOT_INSET = 4;
/** White felt gliders under the foot battens: four per batten, at these distances from the middle. */
const GLIDER = { radius: 2, h: 0.3, inner: 7, outer: 18.5 };
/** Positions of the four gliders across each batten. */
const GLIDER_X = [-GLIDER.outer, -GLIDER.inner, GLIDER.inner, GLIDER.outer];
/**
 * The countersunk wood screws holding the box together (universal screws
 * 4 x 40 mm, stainless steel A2, Torx; only their heads are drawn, 8 mm
 * across, so their length does not show): a stainless steel head
 * (`radius`, `h` thick, `proud` out of the wood where it sits on it) with a
 * six-lobed Torx recess (`lobe`/`waist`: its outer and inner radius, `print`
 * thick, drawn through `samples` points).
 */
const SCREW = {
  radius: 0.4,
  h: 0.05,
  proud: 0.005,
  torx: { lobes: 6, lobe: 0.2, waist: 0.13, print: 0.01, samples: 48 },
};
/**
 * The screws holding the foot battens to the side walls, from below (photo of
 * the underside): two at each end of each batten, side by side across it
 * (`apart` from its middle), under the middle of the wall; their heads sunk
 * `sink` into the wood, in a hole just as wide (`samples` points round).
 */
const FOOT_SCREW = { sink: 0.15, apart: 1.2, samples: 32 };
/**
 * The screws holding the side walls to the boards between them, from outside
 * into their edges: the first and the last `fromEdge` from a board's bottom
 * and top, the others evenly between; four into the back wall, two into the
 * board towards the monitor (and one into the narrow middle board, in its middle).
 */
const SIDE_SCREW = { fromEdge: 5, back: 4, innerFront: 2 };

/** Back edge of the box. */
const BACK = -BOX_DEPTH / 2;
/** How far the removable printer holder sits in front of the back of the box (95 mm). */
const HOLDER_FORWARD = 9.5;
/** Back edge of the printer holder. */
const HOLDER_BACK = BACK + HOLDER_FORWARD;
/** Front edge of the box (the side walls). */
const FRONT = BOX_DEPTH / 2;
/** Centres of the two foot battens along z. */
const FOOT_Z = { front: FRONT - FOOT_INSET - FOOT_DEPTH / 2, back: BACK + FOOT_INSET + FOOT_DEPTH / 2 };
/** How deep the Safescan cash drawer is: its housing (`body`) and the drawer front before it (`front`). */
const DRAWER_DEPTH = { body: 40.7, front: 0.8 };
/** Front of the cash drawer: its back stands against the back wall, so its front comes behind the side walls'. */
const INNER_FRONT = BACK + BOARD + DRAWER_DEPTH.body + DRAWER_DEPTH.front;
/** How far the middle board's front lies behind the side walls' (cm). */
const MIDDLE_INSET = 2;
/** Front of the middle board. */
const MIDDLE_FRONT = FRONT - MIDDLE_INSET;
/** Bottom of the side walls (they stand on the foot battens, which stand on the gliders). */
const WALL_BOTTOM = GLIDER.h + FOOT_HEIGHT;
/** Top of the side walls, where the lid lies. */
const WALL_TOP = WALL_BOTTOM + SIDE_HEIGHT;
/** Centre of a side wall board, measured from the middle of the box. */
const SIDE_X = BOX_WIDTH / 2 - BOARD / 2;
/** Where the slope of the side walls starts at the front. */
const SLOPE_FOOT: SidePoint = { z: FRONT, y: WALL_BOTTOM + SIDE_FRONT_HEIGHT };

/** Height of the side wall cut-outs above the bottom edge of the wall. */
const SLOT_HEIGHT = { top: 8, bottom: 3 };

/** One cut-out from the board plan; all values measured from the back of the wall. */
interface SlotPlan {
  /** Start of the top edge. */
  topFrom: number;
  /** End of the top edge. */
  topTo: number;
  /** Start of the bottom edge. */
  bottomFrom: number;
  /** End of the bottom edge. */
  bottomTo: number;
}

/**
 * One slanted cut-out in the side wall, as drawn in the board plan: a
 * parallelogram 5 cm high whose top edge is shifted 5 cm towards the back.
 *
 * @param plan - the edge positions from the board plan
 * @returns the cut-out outline
 */
function sideSlot(plan: SlotPlan): SidePoint[] {
  const slotTop = WALL_BOTTOM + SLOT_HEIGHT.top;
  const slotBottom = WALL_BOTTOM + SLOT_HEIGHT.bottom;
  return [
    { z: BACK + plan.topFrom, y: slotTop },
    { z: BACK + plan.topTo, y: slotTop },
    { z: BACK + plan.bottomTo, y: slotBottom },
    { z: BACK + plan.bottomFrom, y: slotBottom },
  ];
}

/** Side wall outline: straight back, flat top, 45Â° slope down to the front. */
const SIDE_OUTLINE: SidePoint[] = [
  { z: BACK, y: WALL_BOTTOM },
  { z: FRONT, y: WALL_BOTTOM },
  SLOPE_FOOT,
  { z: BACK + SIDE_FLAT_TOP, y: WALL_TOP },
  { z: BACK, y: WALL_TOP },
];
/**
 * Half-round opening in the top edge of the right side wall, where the cable
 * sleeve from the printer enters the box under the lid. It ends at the front
 * exactly where the printer holder starts.
 */
const CABLE_OPENING = { radius: 1.5, segments: 12 };
/** Centre of the cable opening along the depth. */
const CABLE_OPENING_Z = HOLDER_BACK - CABLE_OPENING.radius;

/**
 * The two flat metal brackets the printer holder hooks over the right side
 * wall with (cm, as measured): `w` wide, of `sheet` steel, set flush into seats
 * as deep as the sheet in the tops of the wall and of the holder's side board,
 * across both, flush with the board's outer face (screwed on there, `screw.at`
 * from its inner face), and bent down inside the wall: both legs as long. They begin at `start` along the
 * holder's side board from its back end (the first just in front of the cable
 * opening). The inner front board has two notches just like the seats, at the
 * same distances from the divider, for the brackets when the holder is stowed
 * in the box turned a quarter turn: its board then lies flush on it.
 */
const HOLDER_BRACKET = {
  w: 2,
  sheet: 0.2,
  start: { first: 2.5, second: 12.5 },
  screw: { radius: 0.3, h: 0.05, at: 0.9, proud: 0.01 },
};
/** Middle (z) of each of the holder's brackets. */
const HOLDER_BRACKET_Z = Object.values(HOLDER_BRACKET.start).map((start) => HOLDER_BACK + start + HOLDER_BRACKET.w / 2);

/**
 * The brackets' seats in the top edge of a board: a step down by the sheet's
 * thickness, as wide as a bracket, for each bracket.
 *
 * @param top - height of the board's top edge
 * @param towardsFront - whether the outline runs along the edge towards the front (+z)
 * @returns the outline points of the seats, in the outline's direction
 */
function bracketSeats(top: number, towardsFront: boolean): SidePoint[] {
  const { w, sheet } = HOLDER_BRACKET;
  const zs = towardsFront ? HOLDER_BRACKET_Z : [...HOLDER_BRACKET_Z].reverse();
  const step = towardsFront ? w / 2 : -w / 2;
  return zs.flatMap((z) => [
    { z: z - step, y: top },
    { z: z - step, y: top - sheet },
    { z: z + step, y: top - sheet },
    { z: z + step, y: top },
  ]);
}

/** Right side wall outline: like {@link SIDE_OUTLINE}, with the brackets' seats and the cable opening in the flat top. */
const SIDE_OUTLINE_RIGHT: SidePoint[] = [
  ...SIDE_OUTLINE.slice(0, -1),
  ...bracketSeats(WALL_TOP, false),
  // From the front end of the opening over its lowest point to the back end
  ...Array.from({ length: CABLE_OPENING.segments + 1 }, (_, i) => {
    const angle = (i / CABLE_OPENING.segments) * Math.PI;
    return {
      z: CABLE_OPENING_Z + CABLE_OPENING.radius * Math.cos(angle),
      y: WALL_TOP - CABLE_OPENING.radius * Math.sin(angle),
    };
  }),
  ...SIDE_OUTLINE.slice(-1),
];
/** The three cut-outs near the bottom of each side wall. */
const SIDE_HOLES: SidePoint[][] = [
  { topFrom: 4, topTo: 11.9, bottomFrom: 9, bottomTo: 16.9 },
  { topFrom: 15, topTo: 25.2, bottomFrom: 20, bottomTo: 29.7 },
  { topFrom: 28, topTo: 36, bottomFrom: 33, bottomTo: 41 },
].map(sideSlot);
/** Height of the back wall: flush with the side walls from top to bottom. */
const BACK_WALL_HEIGHT = SIDE_HEIGHT;
/** Depth of the wooden strip (the "middle board") lying on the drawer at the front; behind it the drawer shows. */
const MIDDLE_DEPTH = 4;

// --- Devices ---
/** How far the cash drawer's top lies below the top of the walls (measured, cm). */
const DRAWER_BELOW_TOP = 22.7;
/** Safescan cash drawer between the side walls: its height follows from where its top lies (measured). */
const DRAWER = { h: SIDE_HEIGHT - DRAWER_BELOW_TOP, d: DRAWER_DEPTH.body, front: DRAWER_DEPTH.front };
/**
 * Front of the Safescan LD-4141 (from the product sheet and photos): the drawer
 * front frame reaching up to its top (the wood lies directly above it), the raised inner front with
 * rounded corners (the part that slides out), on it a long note slot left of centre, the
 * round lock lower right and the "Safescan" label upper right. `x` is the
 * position across from the left edge and `fromTop` the height from the top
 * edge, both as fractions of the inner front.
 */
const DRAWER_FRONT = {
  face: { side: 0.9, top: 0.9, bottom: 1.3, out: 0.4, radius: 0.8, arcSteps: 6 },
  slot: { from: 0.15, to: 0.64, fromTop: 0.58, h: 0.35, d: 0.06 },
  lock: { x: 0.76, fromTop: 0.72, ring: 0.85, core: 0.55, out: 0.35, keyway: { w: 0.14, h: 0.6 } },
  label: { from: 0.84, to: 0.95, fromTop: 0.28, h: 1.05, d: 0.06 },
};
/**
 * Two small blocks (12 mm, thinner than the other wood) on the middle board
 * that carry the monitor: each half over the notch the monitor stand's foot
 * reaches into, reaching `over` past the board's back face, so the foot
 * cannot lift out.
 */
const MONITOR_BLOCK = { w: 4, h: 1.2, d: 3, over: 0.5 };
/** Thickness of thin faces (labels, signs, paper) laid onto a surface. */
const FACE_DEPTH = 0.1;
/** The clear laminate the paper signs are sealed in (like the Box ID card): `thick`, a `margin` round the paper. */
const LAMINATE = { thick: 0.04, margin: 0.5 };
/** How far a laminated sign stands out from the board it is stuck to: the laminate and the print on it. */
const LAMINATED_DEPTH = LAMINATE.thick + FACE_DEPTH;
/** The "KASSE" sign on the back of the box: an A4 sheet in landscape, its top this far below the wall top (cm). */
const CASH_SIGN = { w: 29.7, h: 21, top: 2 };
/** Top of the middle board lying on the drawer. */
const MIDDLE_TOP = WALL_BOTTOM + DRAWER.h + BOARD;
/**
 * Half the width of the notch in the narrow board on the drawer where it meets
 * the board's back face: the monitor stand's foot there, with its clearance.
 *
 * @returns the half width
 */
function middleNotchHalf(): number {
  const { d, front, back } = MONITOR_STAND.base;
  const entering = back + (front - back) * ((MIDDLE_FRONT - MIDDLE_DEPTH - (MONITOR_FOOT_Z - d / 2)) / d);
  return entering / 2 + INNER_FRONT_NOTCH.clearance;
}

/**
 * Outline of the narrow board on the drawer seen from above (across and along
 * from its middle): the notch through it from top to bottom that the monitor
 * stand's foot reaches into from behind, only as deep as the foot reaches in,
 * its sides slanting with the foot's (a long, flat trapezoid), `clearance`
 * wider than the foot on each side (see {@link INNER_FRONT_NOTCH}).
 *
 * @returns the outline
 */
function middleBoardOutline(): { x: number; z: number }[] {
  const { clearance } = INNER_FRONT_NOTCH;
  const { d, front } = MONITOR_STAND.base;
  const middle = MIDDLE_FRONT - MIDDLE_DEPTH / 2;
  const boardBack = -MIDDLE_DEPTH / 2;
  const tip = MONITOR_FOOT_Z + d / 2 - middle;
  const entering = middleNotchHalf();
  return [
    { x: -INNER_WIDTH / 2, z: boardBack },
    { x: -entering, z: boardBack },
    { x: -front / 2 - clearance, z: tip },
    { x: front / 2 + clearance, z: tip },
    { x: entering, z: boardBack },
    { x: INNER_WIDTH / 2, z: boardBack },
    { x: INNER_WIDTH / 2, z: MIDDLE_DEPTH / 2 },
    { x: -INNER_WIDTH / 2, z: MIDDLE_DEPTH / 2 },
  ];
}

/**
 * Raised inner front of the drawer (the part that slides out when it opens):
 * a rounded rectangle set into the frame, carrying slot, lock and label.
 */
const DRAWER_PANEL = {
  w: INNER_WIDTH - 2 * DRAWER_FRONT.face.side,
  h: DRAWER.h - DRAWER_FRONT.face.top - DRAWER_FRONT.face.bottom,
  y: WALL_BOTTOM + DRAWER_FRONT.face.bottom + (DRAWER.h - DRAWER_FRONT.face.top - DRAWER_FRONT.face.bottom) / 2,
};
/** Width of the black edge around the drawer's metal bottom. */
const DRAWER_BOTTOM_EDGE = 1;
/** Front surface of the inner front: flush with the frame around it. */
const DRAWER_FACE_FRONT = INNER_FRONT;

/**
 * Position across the drawer front panel.
 *
 * @param share - fraction of the panel width from its left edge
 * @returns x in box coordinates
 */
function acrossDrawerFront(share: number): number {
  return -DRAWER_PANEL.w / 2 + share * DRAWER_PANEL.w;
}

/**
 * Height on the drawer front panel.
 *
 * @param fromTop - fraction of the panel height from its top edge
 * @returns y in box coordinates
 */
function onDrawerFront(fromTop: number): number {
  return DRAWER_PANEL.y + DRAWER_PANEL.h / 2 - fromTop * DRAWER_PANEL.h;
}

/** Note slot: its width and centre across the drawer front. */
const DRAWER_SLOT = {
  w: (DRAWER_FRONT.slot.to - DRAWER_FRONT.slot.from) * DRAWER_PANEL.w,
  x: acrossDrawerFront((DRAWER_FRONT.slot.from + DRAWER_FRONT.slot.to) / 2),
};
/** How far the drawer slides out when it opens (cm; estimated from the photo of the opened drawer). */
export const DRAWER_TRAVEL = 27;
/**
 * Till tray in the drawer, behind its inner front (cm, from the product sheet
 * and a photo of the opened drawer). At the front lies a coin insert, its rim
 * flush with the top of the tray: 8 cups in 2 rows of 4, each going straight
 * down at the back and rising in a quarter circle to the front; it rests in the
 * tray, so its cups stay clear of the tray bottom. Behind it are 4 note
 * compartments with low dividers, each with a spring clip: a metal
 * bracket with two cheeks and a spring on a rail across the back, a wide upper
 * arm, a narrower lower arm with a grey patch, and a tip bent down onto the
 * notes; the coin insert's size sets the tray's width.
 */
const DRAWER_TRAY = {
  wall: 0.3,
  depth: 33,
  belowTop: 0.5,
  notes: 4,
  noteDividerH: 6,
  // the coin insert as measured: 35.5 cm across, 13 cm from front to back with its back wall
  coin: { w: 35.5, depth: 12.7, cupDepth: 5, base: 0.5, columns: 4, arcSteps: 8 },
  clip: {
    rail: { h: 0.6, d: 0.8 },
    head: { w: 3.6, h: 0.15, d: 2.5 },
    cheek: { w: 0.15, h: 1.4 },
    spring: { radius: 0.3, length: 1.6, below: 0.5 },
    arm: { w: 3.6, h: 0.3, length: 4.5, degrees: 32 },
    lower: { w: 2.4, length: 5 },
    tip: { w: 2.8, length: 1.5, bendDegrees: 40 },
    patch: { w: 1.6, h: 0.05, length: 3 },
  },
};
/** Width of the "Safescan" label on the drawer front. */
const DRAWER_LABEL_WIDTH = (DRAWER_FRONT.label.to - DRAWER_FRONT.label.from) * DRAWER_PANEL.w;
/** Width inside the tray's side walls: the coin insert fills it. */
const TRAY_INSIDE = DRAWER_TRAY.coin.w;
/** Outer width of the till tray. */
const TRAY_WIDTH = TRAY_INSIDE + 2 * DRAWER_TRAY.wall;
/** Height of the tray's outer walls and note dividers. */
const TRAY_HEIGHT = DRAWER_PANEL.h - DRAWER_TRAY.belowTop;
/** Underside of the tray: level with the lower edge of the inner front. */
const TRAY_BOTTOM = DRAWER_PANEL.y - DRAWER_PANEL.h / 2;
/** Front of the till tray: right behind the inner front, which is set flush into the frame. */
const TRAY_FRONT = INNER_FRONT - DRAWER_FRONT.face.out;
/** Back of the coin insert: where the cross wall stands. */
const TRAY_COIN_BACK = TRAY_FRONT - DRAWER_TRAY.coin.depth;
/** Length of the note compartments, between the back wall and the cross wall. */
const TRAY_NOTE_DEPTH = DRAWER_TRAY.depth - DRAWER_TRAY.coin.depth - 2 * DRAWER_TRAY.wall;
/** Rim of the coin insert (top of its walls and cups): flush with the top of the tray. */
const COIN_TOP = TRAY_BOTTOM + TRAY_HEIGHT;
/** Underside of the coin insert, resting in the tray above its bottom. */
const COIN_BASE = COIN_TOP - DRAWER_TRAY.coin.cupDepth - DRAWER_TRAY.coin.base;

/**
 * One coin cup of the insert, seen from the side: straight down at the back (the
 * wall behind it), a flat floor, and a quarter circle rising to the rim at the
 * front.
 *
 * @param back - back end of the cup (z)
 * @param front - front end of the cup (z)
 * @returns the side outline, cup surface on top of the insert's solid base
 */
function coinCupOutline(back: number, front: number): SidePoint[] {
  const { cupDepth, arcSteps } = DRAWER_TRAY.coin;
  const centre = { z: front - cupDepth, y: COIN_TOP };
  // From the bottom of the quarter circle (pointing down) round to its front end (at the rim)
  const rise = Array.from({ length: arcSteps + 1 }, (_, i) => {
    const angle = -Math.PI / 2 + ((Math.PI / 2) * i) / arcSteps;
    return { z: centre.z + cupDepth * Math.cos(angle), y: centre.y + cupDepth * Math.sin(angle) };
  });
  return [{ z: back, y: COIN_TOP - cupDepth }, ...rise, { z: front, y: COIN_BASE }, { z: back, y: COIN_BASE }];
}

/**
 * Marks a part as belonging to the sliding drawer.
 *
 * @param part - the part, at its closed position
 * @param whenOpen - true if clicking it only closes the opened drawer; false for its front (face, slot, label,
 * lock), which opens it as well
 * @returns the part, sliding with the drawer
 */
function onDrawer(part: BoxPart, whenOpen = true): BoxPart {
  return { ...part, slidesWithDrawer: true, toggles: { device: "drawer", whenOpen } };
}

/**
 * One spring clip of a note compartment, built like the real one: metal
 * bracket with two cheeks and a spring at the rail, a wide upper arm, a
 * narrower lower arm with a grey patch, and a tip bent further down.
 *
 * @param n - number of the clip (1 to 4, from the left)
 * @param x - middle of its note compartment
 * @returns the clip's parts
 */
function noteClip(n: number, x: number): BoxPart[] {
  const { clip, wall, depth } = DRAWER_TRAY;
  const backInside = TRAY_FRONT - depth + wall;
  const top = TRAY_BOTTOM + TRAY_HEIGHT;
  const hinge = { y: top - clip.rail.h, z: backInside + clip.head.d };
  const toRadians = (degrees: number): number => (degrees / DEGREES_PER_HALF_TURN) * Math.PI;
  const angle = toRadians(clip.arm.degrees);
  const tipAngle = angle + toRadians(clip.tip.bendDegrees);
  /**
   * A point along a straight piece of the clip.
   *
   * @param from - where the piece starts
   * @param slope - its angle below the horizontal, towards the front
   * @param distance - how far along it
   * @returns the point
   */
  const along = (from: SidePoint, slope: number, distance: number): SidePoint => ({
    y: from.y - distance * Math.sin(slope),
    z: from.z + distance * Math.cos(slope),
  });
  const armEnd = along(hinge, angle, clip.arm.length);
  const lowerEnd = along(armEnd, angle, clip.lower.length);
  const lowerMiddle = along(armEnd, angle, clip.lower.length / 2);
  const headZ = backInside + clip.head.d / 2;
  /**
   * A sloping piece of the clip as a tilted plate.
   *
   * @param name - part name
   * @param middle - centre of the piece
   * @param w - width across
   * @param h - thickness
   * @param length - length along the slope
   * @param slope - its angle below the horizontal
   * @param material - surface look
   * @returns the part
   */
  const plate = (
    name: string,
    middle: SidePoint,
    w: number,
    h: number,
    length: number,
    slope: number,
    material: BoxMaterial,
  ): BoxPart => ({ name, material, size: { w, h, d: length }, position: { x, ...middle }, tilt: slope });
  return [
    {
      name: `drawer-tray-clip-head-${n}`,
      material: "metal",
      size: { w: clip.head.w, h: clip.head.h, d: clip.head.d },
      position: { x, y: hinge.y - clip.head.h / 2, z: headZ },
    },
    ...[-1, 1].map((side): BoxPart => ({
      name: `drawer-tray-clip-cheek-${side < 0 ? "left" : "right"}-${n}`,
      material: "metal",
      size: { w: clip.cheek.w, h: clip.cheek.h, d: clip.head.d },
      position: { x: x + side * (clip.head.w / 2 - clip.cheek.w / 2), y: hinge.y - clip.cheek.h / 2, z: headZ },
    })),
    {
      kind: "cylinder",
      name: `drawer-tray-clip-spring-${n}`,
      material: "metal",
      radius: clip.spring.radius,
      length: clip.spring.length,
      position: { x, y: hinge.y - clip.spring.below, z: headZ },
    },
    plate(
      `drawer-tray-clip-arm-${n}`,
      along(hinge, angle, clip.arm.length / 2),
      clip.arm.w,
      clip.arm.h,
      clip.arm.length,
      angle,
      "black",
    ),
    plate(`drawer-tray-clip-arm-lower-${n}`, lowerMiddle, clip.lower.w, clip.arm.h, clip.lower.length, angle, "black"),
    plate(
      `drawer-tray-clip-patch-${n}`,
      {
        y: lowerMiddle.y + (clip.arm.h / 2 + clip.patch.h / 2) * Math.cos(angle),
        z: lowerMiddle.z + (clip.arm.h / 2 + clip.patch.h / 2) * Math.sin(angle),
      },
      clip.patch.w,
      clip.patch.h,
      clip.patch.length,
      angle,
      "metal",
    ),
    plate(
      `drawer-tray-clip-tip-${n}`,
      along(lowerEnd, tipAngle, clip.tip.length / 2),
      clip.tip.w,
      clip.arm.h,
      clip.tip.length,
      tipAngle,
      "black",
    ),
  ];
}

/**
 * The till tray behind the drawer's inner front: bottom and outer walls, the
 * coin insert (rounded cups, cross wall, wall between its two rows, column
 * dividers), the note dividers, and the spring clips on their rail.
 *
 * @returns the tray parts, at the closed position
 */
function drawerTray(): BoxPart[] {
  const { wall, depth, notes, coin, clip } = DRAWER_TRAY;
  const noteMiddle = TRAY_COIN_BACK - wall - TRAY_NOTE_DEPTH / 2;
  const across = (count: number, i: number): number => -TRAY_INSIDE / 2 + (i * TRAY_INSIDE) / count;
  const backInside = TRAY_FRONT - depth + wall;
  const top = TRAY_BOTTOM + TRAY_HEIGHT;
  const coinWallH = COIN_TOP - COIN_BASE;
  const coinWallY = (COIN_TOP + COIN_BASE) / 2;
  const rowWall = TRAY_FRONT - coin.depth / 2;
  // The two coin rows: from the cross wall to the row wall, and from there to the inner front
  const rows = [
    { back: TRAY_COIN_BACK, front: rowWall - wall / 2 },
    { back: rowWall + wall / 2, front: TRAY_FRONT },
  ];
  const parts: BoxPart[] = [
    {
      name: "drawer-tray-bottom",
      material: "charcoal",
      size: { w: TRAY_WIDTH, h: wall, d: depth },
      position: { x: 0, y: TRAY_BOTTOM + wall / 2, z: TRAY_FRONT - depth / 2 },
    },
    ...[-1, 1].map((side) => ({
      name: `drawer-tray-side-${side < 0 ? "left" : "right"}`,
      material: "charcoal" as const,
      size: { w: wall, h: TRAY_HEIGHT, d: depth },
      position: { x: side * (TRAY_WIDTH / 2 - wall / 2), y: TRAY_BOTTOM + TRAY_HEIGHT / 2, z: TRAY_FRONT - depth / 2 },
    })),
    {
      name: "drawer-tray-back",
      material: "charcoal",
      size: { w: TRAY_WIDTH, h: TRAY_HEIGHT, d: wall },
      position: { x: 0, y: TRAY_BOTTOM + TRAY_HEIGHT / 2, z: TRAY_FRONT - depth + wall / 2 },
    },
    // Coin insert: rounded cups, back wall (towards the notes), wall between its rows, column dividers
    ...rows.flatMap((row, r) =>
      Array.from({ length: coin.columns }, (_, c): BoxPart => ({
        kind: "profile",
        name: `drawer-tray-coin-cup-${r * coin.columns + c + 1}`,
        material: "charcoal",
        thickness: TRAY_INSIDE / coin.columns - wall,
        position: { x: across(coin.columns, c + 1 / 2), y: 0, z: 0 },
        outline: coinCupOutline(row.back, row.front),
      })),
    ),
    {
      name: "drawer-tray-cross",
      material: "charcoal",
      size: { w: TRAY_INSIDE, h: coinWallH, d: wall },
      position: { x: 0, y: coinWallY, z: TRAY_COIN_BACK - wall / 2 },
    },
    {
      name: "drawer-tray-coin-row",
      material: "charcoal",
      size: { w: TRAY_INSIDE, h: coinWallH, d: wall },
      position: { x: 0, y: coinWallY, z: rowWall },
    },
    ...Array.from({ length: coin.columns - 1 }, (_, i) => ({
      name: `drawer-tray-coin-divider-${i + 1}`,
      material: "charcoal" as const,
      size: { w: wall, h: coinWallH, d: coin.depth },
      position: { x: across(coin.columns, i + 1), y: coinWallY, z: TRAY_FRONT - coin.depth / 2 },
    })),
    ...Array.from({ length: notes - 1 }, (_, i) => ({
      name: `drawer-tray-note-divider-${i + 1}`,
      material: "charcoal" as const,
      size: { w: wall, h: DRAWER_TRAY.noteDividerH, d: TRAY_NOTE_DEPTH },
      position: { x: across(notes, i + 1), y: TRAY_BOTTOM + DRAWER_TRAY.noteDividerH / 2, z: noteMiddle },
    })),
    // Spring clips on a rail across the back, one per note compartment
    {
      name: "drawer-tray-clip-rail",
      material: "metal",
      size: { w: TRAY_INSIDE, h: clip.rail.h, d: clip.rail.d },
      position: { x: 0, y: top - clip.rail.h / 2, z: backInside + clip.rail.d / 2 },
    },
    ...Array.from({ length: notes }, (_, i) => noteClip(i + 1, across(notes, i + 1 / 2))).flat(),
  ];
  return parts.map((part) => onDrawer(part));
}

/** Top of the blocks the monitor rests on. */
const MONITOR_BLOCK_TOP = MIDDLE_TOP + MONITOR_BLOCK.h;
/** Middle of the blocks along the box: reaching `over` past the middle board's back face. */
const MONITOR_BLOCK_Z = MIDDLE_FRONT - MIDDLE_DEPTH - MONITOR_BLOCK.over + MONITOR_BLOCK.d / 2;
/** The side walls slope at 45Â°. */
const SLOPE_DEGREES = 45;
/** Degrees in half a turn (Ï€ radians). */
const DEGREES_PER_HALF_TURN = 180;
/** Slope of the side walls in radians. */
const SLOPE_ANGLE = (SLOPE_DEGREES / DEGREES_PER_HALF_TURN) * Math.PI;
/**
 * iiyama T1634MC touch monitor (from the manufacturer's drawing): the front
 * frame, 381 x 230.5 mm, lies on the slope; the rear housing with the VESA
 * mount sits behind it (46 mm deep in total).
 */
const MONITOR = { w: 38.1, h: 23.05, d: 2.2, tilt: -SLOPE_ANGLE };
/** Rear housing of the monitor, behind the middle of the front frame. */
const MONITOR_BACK = { w: 22.25, h: 13, d: 2.4 };
/** Visible area of the 15.6" 16:9 panel. */
const MONITOR_PANEL = { w: 34.4, h: 19.35 };
/** Width / height of the monitor's visible area, which the app screen fills. */
export const SCREEN_ASPECT = MONITOR_PANEL.w / MONITOR_PANEL.h;
/**
 * Sizes the framed app view draws the box with, seen from the front (cm): the
 * boards' thickness (side walls, lid, middle board, foot battens), the clear
 * width between the side walls, the monitor's and its visible area's width,
 * the cash drawer's height, how high the side walls' upright front edge is
 * (above it they slope back), how round the boards' edges are, and the felt
 * gliders under the foot battens (their height, radius and places across from
 * the middle).
 */
export const FRONT_VIEW = {
  board: BOARD,
  innerWidth: INNER_WIDTH,
  monitorWidth: MONITOR.w,
  panelWidth: MONITOR_PANEL.w,
  drawerHeight: DRAWER.h,
  wallFront: SIDE_FRONT_HEIGHT,
  rounding: BOARD_ROUNDING.radius,
  glider: { h: GLIDER.h, radius: GLIDER.radius, x: GLIDER_X },
};
/** The monitor's border round the visible area, each side, as a share of the visible width (x) and height (y). */
export const MONITOR_BORDER = {
  x: (MONITOR.w - MONITOR_PANEL.w) / 2 / MONITOR_PANEL.w,
  y: (MONITOR.h - MONITOR_PANEL.h) / 2 / MONITOR_PANEL.h,
};
/** Own monitor stand inside the box: VESA plate, leg and base plate on the drawer. */
/**
 * The monitor's folding stand (photo of the stand, in black; cm): the VESA
 * `plate` on the monitor's back, `sheet` thick, a `bracket` below it on its
 * back reaching down to the upper hinge; the arm (`leg`: `w` across, `thick`,
 * straight) between the upper and the lower hinge (pins `pin` round, the
 * lower one in a block `block` on the foot, `gap` in front of the spare rolls);
 * the foot (`base`) lying on the drawer.
 */
const MONITOR_STAND = {
  plate: 10.5,
  sheet: 0.4,
  bracket: { w: 4.6, below: 1.2, over: 1, out: 0.6 },
  leg: { w: 4.2, thick: 1.4 },
  pin: { radius: 0.7, w: 4.8 },
  block: { w: 5.4, d: 2.6 },
  // the lower hinge right in front of the spare rolls, `gap` off them
  gap: 0.3,
  // the foot (measured): a trapezoid 1.5 cm high and 20.5 cm deep, 16.5 cm wide in front and 21.5 cm
  // behind, reaching from the board towards the room (under the spare rolls) into the narrow board in front
  base: { h: 1.5, d: 20.5, front: 16.5, back: 21.5, rounding: 0.15 },
};
/** Gap between a housing and the face laid onto it, so both do not flicker. */
const FACE_GAP = 0.06;
/** Outside of the right side wall, where the printer holder is mounted. */
const RIGHT_OUTSIDE = BOX_WIDTH / 2;
/**
 * Removable printer holder beside the box: a side board resting against the box
 * wall, joined at the back to the back board (with the rental sign) the printer is
 * fastened to. The printer lies directly against the side board, and the back
 * board is exactly as wide as the printer. Both boards reach a little below the
 * printer and up to the top of the NFC reader. The side board's lower back
 * corner is cut off along the printer's slanted rear edge, `overhang` outside it.
 */
const HOLDER = { sideDepth: 15, overhang: 0.5, signW: 12, signTop: 1 };
/** Pixel size of the rental advert image, so the sign keeps its proportions. */
const RENTAL_SIGN_IMAGE = { w: 830, h: 1147 };
/** Width / height of the rental advert. */
const RENTAL_SIGN_ASPECT = RENTAL_SIGN_IMAGE.w / RENTAL_SIGN_IMAGE.h;
/** Height of the rental advert on the back board. */
const RENTAL_SIGN_HEIGHT = HOLDER.signW / RENTAL_SIGN_ASPECT;
/** Housing width of the printer (140 mm), and so of the holder's back board. */
const PRINTER_WIDTH = 14;
/** Inner face of the side board, where the printer starts. */
const HOLDER_INSIDE = RIGHT_OUTSIDE + BOARD;
/** Centre of the printer (and of the back board) along x, directly next to the side board. */
const HOLDER_X = HOLDER_INSIDE + PRINTER_WIDTH / 2;

// --- Epson TM-T20III, mounted upright ---
// The printer is fastened upright to the holder's back board, its underside against the
// board: the paper cover faces the operator, the paper exit points up.
// Housing parts and controls are traced from the manufacturer's 3D model.
/** The printer's underside (its feet) leans against the holder's back board. */
const PRINTER_BACK = HOLDER_BACK + BOARD;
/** The printer is described in millimeters, like the manufacturer's drawing. */
const MM_PER_CM = 10;
/** Rounding of the cover-open lever's edges, like the moulded plastic. */
const PRINTER_ROUNDING = 0.15;

/** Upper end of the printer's front face (it faces up once mounted). */
const PRINTER_FACE_TOP: PrinterPoint = { fromRear: 198.5, fromBottom: 106.6 };
/** Lower end of the slightly slanted front face. */
const PRINTER_FACE_BOTTOM: PrinterPoint = { fromRear: 190.5, fromBottom: 9.7 };

/** A small control or foot on the printer, in millimeters. */
interface PrinterControl {
  /** Position across the printer from its centre; positive is its right side, which faces the box. */
  x: number;
  /** Size across the printer. */
  w: number;
  /** Size along the printer's depth (upwards once mounted). */
  h: number;
  /** How far it stands out of the surface. */
  rise: number;
  /** Where it sits on the surface. */
  at: PrinterPoint;
  /** Round (its corners half its smaller size): a round button or LED, an oblong LED. */
  round?: boolean;
  /** How much more it is turned than the printer's lean, lying on a slanted surface (radians). */
  slant?: number;
}

/**
 * Feed button and status LEDs on the paper cover, which faces the operator,
 * one below the other below the cover-open lever (feed button, power and
 * error LED from the manufacturer's model; the paper LED, the shapes and the
 * symbols from the photo of the printer): a round feed button, the paper LED
 * an oblong across, the error and power LEDs round.
 */
const PRINTER_COVER = {
  feedButton: { x: 59.5, w: 9, h: 9, rise: 1.5, at: { fromRear: 83.7, fromBottom: 138.3 }, round: true },
  paperLed: { x: 59.5, w: 6, h: 2.4, rise: 1, at: { fromRear: 72.1, fromBottom: 139.8 }, round: true },
  errorLed: { x: 59.5, w: 2.6, h: 2.6, rise: 1, at: { fromRear: 64, fromBottom: 140.9 }, round: true },
  powerLed: { x: 59.5, w: 2.6, h: 2.6, rise: 1, at: { fromRear: 56, fromBottom: 142 }, round: true },
};
/**
 * Slope of the paper cover beside the controls, where their symbols are
 * printed (from the manufacturer's model: it falls 9.9 mm over 71 mm upwards).
 */
const PRINTER_COVER_FALL = { fall: 9.9, over: 71 };
/** How far the printed symbols lie off the cover's surface (mm). */
const PRINTER_ICON_LIFT = 0.3;
/** Angle of that slope against the printer's lean. */
const PRINTER_COVER_SLANT = -Math.atan2(PRINTER_COVER_FALL.fall, PRINTER_COVER_FALL.over);
/**
 * The white symbols printed beside the feed button and the LEDs, towards the
 * printer's middle (photo): `x` across, `size` square, lying on the cover.
 */
const PRINTER_ICONS = [
  {
    name: "feed",
    material: "iconFeed" as const,
    control: { x: 49.1, w: 4.5, h: 4.5, rise: 0.1, at: { fromRear: 83.7, fromBottom: 138.4 } },
  },
  {
    name: "paper",
    material: "iconPaper" as const,
    control: { x: 51.8, w: 3.8, h: 3.8, rise: 0.1, at: { fromRear: 72.1, fromBottom: 140 } },
  },
  {
    name: "error",
    material: "iconError" as const,
    control: { x: 51.8, w: 3.6, h: 3.6, rise: 0.1, at: { fromRear: 64, fromBottom: 141.1 } },
  },
  {
    name: "power",
    material: "iconPower" as const,
    control: { x: 51.8, w: 3.6, h: 3.6, rise: 0.1, at: { fromRear: 56, fromBottom: 142.2 } },
  },
].map((icon) => ({
  ...icon,
  // printed on the cover: lifted a hair off its slanted surface, so none of the symbol sinks into it
  control: {
    ...icon.control,
    at: { ...icon.control.at, fromBottom: icon.control.at.fromBottom + PRINTER_ICON_LIFT },
    slant: PRINTER_COVER_SLANT,
  },
}));
/**
 * The triangle on top of the cover-open lever (photo), pointing down towards
 * the controls: in the middle of the lever's top face, which falls 3.6 mm
 * over its 20 mm upwards.
 */
const PRINTER_LEVER_TOP = { fall: 3.6, over: 20 };
/** The lever's triangle, lying on its top face. */
const PRINTER_LEVER_MARK: PrinterControl = {
  x: 59.1,
  w: 5.2,
  h: 4.5,
  rise: 0.1,
  at: { fromRear: 127.5, fromBottom: 139.1 },
  slant: -Math.atan2(PRINTER_LEVER_TOP.fall, PRINTER_LEVER_TOP.over),
};
/**
 * Everything on the paper cover beside the lever, with its look with the
 * printer closed and open: the power LED lit blue; the error LED dark, lit
 * orange while the printer is open (only with power: the 3D view darkens all
 * LEDs without it); the paper LED dark; the feed button, the symbols and the
 * lever's triangle.
 */
/**
 * A control lying flush in the slanted paper cover (like the symbols beside it).
 *
 * @param control - the control
 * @returns the same control, turned with the cover's slope
 */
function flush(control: PrinterControl): PrinterControl {
  return { ...control, slant: PRINTER_COVER_SLANT };
}

const COVER_CONTROLS: { name: string; closed: BoxMaterial; open: BoxMaterial; control: PrinterControl }[] = [
  { name: "printer-feed-button", closed: "charcoal", open: "charcoal", control: flush(PRINTER_COVER.feedButton) },
  { name: "printer-led-paper", closed: "charcoal", open: "charcoal", control: flush(PRINTER_COVER.paperLed) },
  { name: "printer-led-error", closed: "charcoal", open: "ledOrange", control: flush(PRINTER_COVER.errorLed) },
  { name: "printer-led-power", closed: "led", open: "led", control: flush(PRINTER_COVER.powerLed) },
  ...PRINTER_ICONS.map(({ name, material, control }) => ({
    name: `printer-icon-${name}`,
    closed: material,
    open: material,
    control,
  })),
  { name: "printer-lever-mark", closed: "leverMark", open: "leverMark", control: PRINTER_LEVER_MARK },
];
/** Rubber feet on the printer's underside, which rest against the back board. */
const PRINTER_FEET: PrinterControl[] = [
  { x: 57.5, w: 12, h: 12, rise: 3, at: { fromRear: 41, fromBottom: 0 } },
  { x: -57.5, w: 12, h: 12, rise: 3, at: { fromRear: 41, fromBottom: 0 } },
  { x: 57.5, w: 12, h: 12, rise: 3, at: { fromRear: 164.5, fromBottom: 0 } },
  { x: -57.5, w: 12, h: 12, rise: 3, at: { fromRear: 164.5, fromBottom: 0 } },
];
/**
 * Paper in the 80 mm compartment, in printer millimeters: the paper width guide
 * (shape in {@link PRINTER_PAPER_GUIDE}) set in for 58 mm paper, and a full
 * 58 mm x 80 m roll (80 mm across, 12 mm core) right-aligned against the
 * compartment's side away from the box (where the operator's right is). The printer stands on its rear, so the roll lies on
 * the compartment's rear end and leans against its back. `right` is the
 * compartment's side wall (printer x), `low` its rear end and `back` its back
 * (traced from the manufacturer's model).
 */
const PRINTER_PAPER = {
  compartment: { right: -42.5, low: 35.5, back: 43.2 },
  space: 58,
  roll: { width: 57, radius: 40, hole: 12 },
  guide: { thick: 6 },
};
/**
 * The "EPSON" lettering printed on the printer's front face, which faces up
 * once mounted (photo of the box from the front; not in the manufacturer's
 * model): beside the NFC reader, away from the box (`x` across), near the
 * front (`fromBottom`), `w` x `h` mm, `print` thick, lying `lift` off the
 * face (so it does not flicker in it); it reads from behind the box.
 */
const PRINTER_EPSON_LABEL = { x: -49, w: 36, h: 6.5, print: 0.1, lift: 0.2, fromBottom: 99 };
/** Power switch on the printer's front face, which faces up once mounted. */
const PRINTER_POWER_SWITCH = { x: 49, w: 21, d: 15, rise: 2, fromBottom: 25.3 };
/**
 * ACS ACR1252U NFC reader lying lengthwise on the printer (cm, from the data
 * sheet): matte black body 98 x 65 x 12.8 mm with rounded edges, a slightly
 * raised top panel, and the cable leaving its back end directly (no plug)
 * towards the back board. `x` shifts it towards the box (negative);
 * `backStart` is where its back end lies on the printer, in printer
 * millimeters from the printer's underside.
 *
 * Its top as in the data sheet's photo: the panel leaves a wider margin at the
 * cable end (`cableEnd`), where the LED slot sits on the right; the NFC mark
 * (tile `w` x `d`, the TM beside it in `tm`) a little right of the middle and
 * towards the cable end (`fromCable`, its centre); the acs logo near the far
 * right corner (its centre `fromRight` and `fromEnd` in from the edges).
 */
const NFC_READER = {
  length: 9.8,
  width: 6.5,
  h: 1.28,
  x: -1,
  backStart: 12,
  topRadius: 0.4,
  bottomRadius: 0.15,
  rounding: 0.3,
  panel: { w: 5.63, d: 8.77, h: 0.04, cableEnd: 0.65 },
  mark: { w: 2.4, d: 2.9, h: 0.02, tm: 0.5, x: 0.2, fromCable: 4.3 },
  logo: { w: 1.05, d: 0.7, h: 0.02, fromRight: 1.1, fromEnd: 1.2 },
  led: { w: 0.75, d: 0.2, h: 0.03, fromRight: 1.05, fromCable: 0.45 },
};
/** Steps per rounded corner of a side outline. */
const ARC_STEPS = 4;
/** Points on each round end of the reader's LED slot. */
const LED_ARC_STEPS = 6;

/**
 * Side outline of a bar with rounded corners: larger radius at the top edges,
 * smaller at the bottom edges.
 *
 * @param center - centre of the outline
 * @param depth - size along z
 * @param height - size along y
 * @param top - radius of the two upper corners
 * @param bottom - radius of the two lower corners
 * @returns the outline points
 */
function roundedSection(center: SidePoint, depth: number, height: number, top: number, bottom: number): SidePoint[] {
  const front = center.z + depth / 2;
  const back = center.z - depth / 2;
  const high = center.y + height / 2;
  const low = center.y - height / 2;
  const corners = [
    { z: front - bottom, y: low + bottom, r: bottom, start: -Math.PI / 2 },
    { z: front - top, y: high - top, r: top, start: 0 },
    { z: back + top, y: high - top, r: top, start: Math.PI / 2 },
    { z: back + bottom, y: low + bottom, r: bottom, start: Math.PI },
  ];
  return corners.flatMap((c) =>
    Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
      const angle = c.start + (i / ARC_STEPS) * (Math.PI / 2);
      return { z: c.z + c.r * Math.cos(angle), y: c.y + c.r * Math.sin(angle) };
    }),
  );
}

/**
 * Offset of a printer point from the printer's rear-bottom edge once it leans
 * forward by {@link PRINTER_LEAN} (in cm: up and towards the operator).
 *
 * @param p - the point on the printer, in millimeters
 * @returns the offset in cm
 */
function leaned(p: PrinterPoint): { up: number; out: number } {
  const along = p.fromRear / MM_PER_CM;
  const across = p.fromBottom / MM_PER_CM;
  return {
    up: along * Math.cos(PRINTER_LEAN) - across * Math.sin(PRINTER_LEAN),
    out: along * Math.sin(PRINTER_LEAN) + across * Math.cos(PRINTER_LEAN),
  };
}

/**
 * Places a point of the leaning printer in the side view of the box: its lowest
 * point at {@link PRINTER_BOTTOM}, its feet against the back board.
 *
 * @param p - the point on the printer, in millimeters
 * @returns the point in box coordinates (cm)
 */
function printerPoint(p: PrinterPoint): SidePoint {
  const offset = leaned(p);
  return { z: PRINTER_BACK + offset.out - PRINTER_SPAN.back, y: PRINTER_BOTTOM + offset.up - PRINTER_SPAN.low };
}

/**
 * Places a point of the upright printer in the box, including its position across.
 *
 * @param x - millimeters from the printer's centre; positive is its right side, which faces the box
 * @param p - the point in the printer's side view, in millimeters
 * @returns the point in box coordinates (cm)
 */
function onPrinter(x: number, p: PrinterPoint): Vec3 {
  const side = printerPoint(p);
  return { x: HOLDER_X - x / MM_PER_CM, y: side.y, z: side.z };
}

/**
 * Turns a traced strip of the printer into a profile part of the box.
 *
 * @param strip - the strip, in millimeters
 * @param name - part name
 * @param material - surface look
 * @param rounding - radius of the rounded edges (0 for skin strips, which join their neighbors)
 * @returns the part
 */
function printerStrip(strip: PrinterStrip, name: string, material: BoxMaterial, rounding: number): ProfilePart {
  return {
    kind: "profile",
    name,
    material,
    thickness: (strip.x.to - strip.x.from) / MM_PER_CM,
    position: { x: HOLDER_X - (strip.x.from + strip.x.to) / 2 / MM_PER_CM, y: 0, z: 0 },
    outline: strip.outline.map(printerPoint),
    rounding,
  };
}

/** Angle the paper cover opens by, in radians (around the x axis, like a part's tilt). */
export const COVER_OPEN_ANGLE = (PRINTER_HINGE.openDegrees / DEGREES_PER_HALF_TURN) * Math.PI;

/**
 * Turns a point of the paper cover (or of a part on it) about the cover's
 * hinge into the open position.
 *
 * @param p - the point on the closed cover, in printer millimeters
 * @returns the point on the open cover
 */
function openCover(p: PrinterPoint): PrinterPoint {
  const cos = Math.cos(COVER_OPEN_ANGLE);
  const sin = Math.sin(COVER_OPEN_ANGLE);
  const rear = p.fromRear - PRINTER_HINGE.at.fromRear;
  const bottom = p.fromBottom - PRINTER_HINGE.at.fromBottom;
  return {
    fromRear: PRINTER_HINGE.at.fromRear + cos * rear - sin * bottom,
    fromBottom: PRINTER_HINGE.at.fromBottom + sin * rear + cos * bottom,
  };
}

/**
 * A traced strip of the paper cover (or the lever on it) in the open position.
 *
 * @param strip - the strip of the closed cover
 * @returns the strip turned open about the hinge
 */
function openStrip(strip: PrinterStrip): PrinterStrip {
  return { x: strip.x, outline: strip.outline.map(openCover) };
}

/**
 * A control or foot of the printer: a small block that starts at `at` and
 * reaches `rise` millimeters towards the operator (out of the paper cover, or
 * for the feet from the underside into the case).
 *
 * @param name - part name
 * @param material - surface look
 * @param control - position and size, in millimeters
 * @param onOpenCover - true for a control on the opened paper cover: it turns with the cover
 * @returns the part
 */
function printerControl(
  name: string,
  material: BoxMaterial,
  control: PrinterControl,
  onOpenCover = false,
): CuboidPart | RoundedPlatePart {
  const centre = { ...control.at, fromBottom: control.at.fromBottom + control.rise / 2 };
  const size = { w: control.w / MM_PER_CM, h: control.h / MM_PER_CM, d: control.rise / MM_PER_CM };
  const placed = {
    name,
    material,
    size,
    position: onPrinter(control.x, onOpenCover ? openCover(centre) : centre),
    tilt: PRINTER_LEAN + (control.slant ?? 0) + (onOpenCover ? COVER_OPEN_ANGLE : 0),
  };
  return control.round ? { ...placed, kind: "roundedPlate", radius: Math.min(size.w, size.h) / 2 } : placed;
}

/**
 * The paper in the compartment: the 58 mm roll with its core, and the paper
 * width guide beside it. Lying across the printer, the roll is not affected by
 * the printer's lean.
 *
 * @returns the parts
 */
function printerPaper(): BoxPart[] {
  const { compartment, space, roll, guide } = PRINTER_PAPER;
  const rollCentre = onPrinter(compartment.right + roll.width / 2, {
    fromRear: compartment.low + roll.radius,
    fromBottom: compartment.back + roll.radius,
  });
  return [
    {
      kind: "cylinder",
      name: "printer-paper-roll",
      material: "paper",
      axis: "x",
      radius: roll.radius / MM_PER_CM,
      length: roll.width / MM_PER_CM,
      position: rollCentre,
    },
    {
      kind: "cylinder",
      name: "printer-paper-core",
      material: "black",
      axis: "x",
      radius: roll.hole / 2 / MM_PER_CM,
      length: (roll.width + 1) / MM_PER_CM,
      position: rollCentre,
    },
    {
      kind: "profile",
      name: "printer-paper-guide",
      material: "charcoal",
      thickness: guide.thick / MM_PER_CM,
      position: { x: HOLDER_X - (compartment.right + space + guide.thick / 2) / MM_PER_CM, y: 0, z: 0 },
      outline: PRINTER_PAPER_GUIDE.map(printerPoint),
    },
  ];
}

/** Slant of the printer's front face (it rises slightly towards the operator). */
const PRINTER_FACE_SLANT = Math.atan2(
  PRINTER_FACE_TOP.fromRear - PRINTER_FACE_BOTTOM.fromRear,
  PRINTER_FACE_TOP.fromBottom - PRINTER_FACE_BOTTOM.fromBottom,
);

/**
 * The metal rail behind the printer's upper end pushes it forward: it leans by
 * the slant of its front face, so that face (the shelf for the NFC reader) is level.
 */
const PRINTER_LEAN = PRINTER_FACE_SLANT;

/**
 * Epson wall bracket near the printer's upper end (from the photos, in printer
 * millimeters): a base sheet screwed to the printer's underside, and an offset
 * plate with two keyholes that hangs on screws in the back board. Two flanges
 * join them, so the bracket is a U-shaped rail.
 */
const PRINTER_BRACKET = {
  sheet: 1.5,
  plate: { w: 105, h: 29, fromRear: 174.5 },
  base: { w: 135, h: 12 },
};

/**
 * Extent of the leaning printer relative to its rear-bottom edge: lowest point
 * of the housing, and how far its feet reach back (they touch the board).
 */
const PRINTER_SPAN = (() => {
  const housing = [...PRINTER_SKIN, PRINTER_LEVER].flatMap((strip) => strip.outline).map(leaned);
  const feet = PRINTER_FEET.flatMap((foot) => [
    leaned({ fromRear: foot.at.fromRear - foot.h / 2, fromBottom: foot.at.fromBottom }),
    leaned({ fromRear: foot.at.fromRear + foot.h / 2, fromBottom: foot.at.fromBottom }),
  ]);
  return {
    low: Math.min(...housing.map((p) => p.up)),
    back: Math.min(...[...housing, ...feet].map((p) => p.out)),
  };
})();
/** Thickness of the bracket's sheet metal, in cm. */
const BRACKET_SHEET = PRINTER_BRACKET.sheet / MM_PER_CM;

/**
 * One flange of the wall bracket: a strip at the upper or lower edge of the
 * keyhole plate, reaching from the plate to the printer's underside.
 *
 * @param name - part name
 * @param edge - +1 for the upper edge, -1 for the lower edge
 * @returns the part
 */
function bracketFlange(name: string, edge: number): CuboidPart {
  const underside = printerPoint({
    fromRear: PRINTER_BRACKET.plate.fromRear + (edge * PRINTER_BRACKET.plate.h) / 2,
    fromBottom: 0,
  });
  const from = PRINTER_BACK + BRACKET_SHEET;
  return {
    name,
    material: "metal",
    size: { w: PRINTER_BRACKET.plate.w / MM_PER_CM, h: BRACKET_SHEET, d: underside.z - from },
    position: { x: HOLDER_X, y: underside.y, z: (from + underside.z) / 2 },
  };
}

/**
 * Centre of the NFC reader on the printer (printer millimeters): the point of
 * the front face below its middle, moved out along the face normal by half the
 * reader's height.
 */
const NFC_ON_PRINTER: PrinterPoint = (() => {
  const face = {
    fromBottom: PRINTER_FACE_TOP.fromBottom - PRINTER_FACE_BOTTOM.fromBottom,
    fromRear: PRINTER_FACE_TOP.fromRear - PRINTER_FACE_BOTTOM.fromRear,
  };
  const length = Math.hypot(face.fromBottom, face.fromRear);
  const middle = NFC_READER.backStart + (NFC_READER.length * MM_PER_CM) / 2;
  const share = (middle - PRINTER_FACE_BOTTOM.fromBottom) / face.fromBottom;
  const out = (NFC_READER.h / 2) * MM_PER_CM;
  return {
    fromBottom: middle - (face.fromRear / length) * out,
    fromRear: PRINTER_FACE_BOTTOM.fromRear + share * face.fromRear + (face.fromBottom / length) * out,
  };
})();

/** Top of the lid. */
const LID_TOP = WALL_TOP + BOARD;
/** Upper end of the holder boards and of the NFC reader: one board thickness (18 mm) below the top of the lid. */
const HOLDER_BOARD_TOP = LID_TOP - BOARD;
/**
 * Height of the printer's lowest point above the floor, chosen so the NFC
 * reader lying on the (level) printer ends at {@link HOLDER_BOARD_TOP}.
 */
const PRINTER_BOTTOM = HOLDER_BOARD_TOP - NFC_READER.h / 2 - (leaned(NFC_ON_PRINTER).up - PRINTER_SPAN.low);
/** Centre of the NFC reader in the box. */
const NFC_CENTER: Vec3 = onPrinter(-NFC_READER.x * MM_PER_CM, NFC_ON_PRINTER);

/** Lower end of the holder boards: the printer's lowest point reaches this little further down (photo). */
const HOLDER_BOARD_ABOVE_PRINTER = 0.1;
/** Lower end of the holder boards. */
const HOLDER_BOARD_BOTTOM = PRINTER_BOTTOM + HOLDER_BOARD_ABOVE_PRINTER;
/** Front end of the holder's side board. */
const HOLDER_SIDE_FRONT = HOLDER_BACK + BOARD + HOLDER.sideDepth;

/**
 * The printer's slanted edge at the back, between its feet (against the back
 * board) and its rear face (pointing down): two points of the outer skin outline.
 */
const PRINTER_REAR_SLANT = ((): [SidePoint, SidePoint] => {
  const outline = PRINTER_SKIN[0].outline;
  const SLANT_FROM_END = { upper: 4, lower: 3 };
  return [
    printerPoint(outline[outline.length - SLANT_FROM_END.upper]),
    printerPoint(outline[outline.length - SLANT_FROM_END.lower]),
  ];
})();

/**
 * Cut of the side board's lower back corner: parallel to the printer's slanted
 * rear edge, moved {@link HOLDER.overhang} outwards; ends on the board's back
 * edge and on its lower edge.
 */
const HOLDER_SIDE_CUT = ((): [SidePoint, SidePoint] => {
  const [upper, lower] = PRINTER_REAR_SLANT;
  const length = Math.hypot(lower.z - upper.z, lower.y - upper.y);
  const along = { z: (lower.z - upper.z) / length, y: (lower.y - upper.y) / length };
  // Outwards is away from the printer: backwards and down
  const start = { z: upper.z + along.y * HOLDER.overhang, y: upper.y - along.z * HOLDER.overhang };
  const atZ = (z: number): SidePoint => ({ z, y: start.y + ((z - start.z) / along.z) * along.y });
  const atY = (y: number): SidePoint => ({ z: start.z + ((y - start.y) / along.y) * along.z, y });
  return [atZ(HOLDER_BACK), atY(HOLDER_BOARD_BOTTOM)];
})();

/** Radius of the black braided cable sleeve (about 14 mm thick). */
const CABLE_SLEEVE_RADIUS = 0.7;
/** Middle of the holder's side board across, where the sleeve passes its cut corner. */
const CABLE_SLEEVE_X = RIGHT_OUTSIDE + BOARD / 2;
/** Height of the sleeve lying in the cable opening, on its lowest point. */
const CABLE_SLEEVE_TOP_Y = WALL_TOP - CABLE_OPENING.radius + CABLE_SLEEVE_RADIUS;
/**
 * Path of the cable sleeve: out of the printer's connectors, which sit at the far
 * end (away from the box) of the hollow at the back of its rear face (pointing down) close to the back board,
 * down in the hollow and across towards the box, under the printer's solid
 * edge and out through the side board's cut corner, then straight up right
 * along the holder's back edge and through the opening in the right side wall
 * into the box.
 */
const CABLE_SLEEVE_PATH: Vec3[] = (() => {
  // Distances (cm) of the path points from the printer, the holder, the opening and the wall
  const route = {
    plug: { x: 11, y: 4.6, z: 1.4 },
    hollowY: 1.3,
    edge: { x: 1.1, y: 1.1, z: 1.2 },
    cut: { y: 1, z: 1.4 },
    riseFrom: 3,
    riseBelowTop: 5,
    bend: 0.3,
    inside: 2,
  };
  const plug = { x: HOLDER_INSIDE + route.plug.x, z: PRINTER_BACK + route.plug.z };
  // Lying against the holder's back edge
  const alongHolder = HOLDER_BACK - CABLE_SLEEVE_RADIUS;
  return [
    { x: plug.x, y: PRINTER_BOTTOM + route.plug.y, z: plug.z },
    { x: plug.x, y: PRINTER_BOTTOM + route.hollowY, z: plug.z },
    { x: HOLDER_INSIDE + route.edge.x, y: PRINTER_BOTTOM + route.edge.y, z: PRINTER_BACK + route.edge.z },
    { x: CABLE_SLEEVE_X, y: PRINTER_BOTTOM + route.cut.y, z: HOLDER_BACK + route.cut.z },
    { x: CABLE_SLEEVE_X, y: HOLDER_BOARD_BOTTOM + route.riseFrom, z: alongHolder },
    { x: CABLE_SLEEVE_X, y: WALL_TOP - route.riseBelowTop, z: alongHolder },
    { x: CABLE_SLEEVE_X + route.bend, y: CABLE_SLEEVE_TOP_Y - route.bend, z: CABLE_OPENING_Z },
    { x: SIDE_X - BOARD / 2 - route.inside, y: CABLE_SLEEVE_TOP_Y, z: CABLE_OPENING_Z },
  ];
})();
/** Height of the holder boards. */
const HOLDER_BOARD_HEIGHT = HOLDER_BOARD_TOP - HOLDER_BOARD_BOTTOM;
/** Vertical centre of the holder boards. */
const HOLDER_BOARD_MIDDLE = (HOLDER_BOARD_TOP + HOLDER_BOARD_BOTTOM) / 2;
/**
 * Bixolon BCD-3000 customer display on the lid (measured and from photos of
 * the real one, cm; data sheet: 110.3 mm deep and
 * 68.5 mm high in all, visible area 99 x 24 mm, head turned back by 35 degrees),
 * facing the customer at the back. Its `base` stands on the lid (`back`: how
 * far its middle lies in front of the head's, `rounding` of its top edges);
 * at the foot of its customer side a small wedge (`toe`: as wide as the
 * badge, standing `out`, `h` high at the base, sloping down to a blunt `nose`).
 * On the base the `neck`: a flat `plate` (`fromBack` the base's back edge)
 * that rises in a curve (`rise` long, drawn in `steps`) into a `hump` under
 * the head (`fromFront` the base's customer edge, its flat top `d` long). The
 * `head` swivels on it (`lift`: its middle above the base, `rounding` of its
 * edges, `hinge`: the block on its back the neck holds it by, `up` along the
 * head). Its customer side has a `bezel`: an opening sunk in by `recess`,
 * its sides slanting in to the blue `face` on its floor (`margin` round it;
 * the face a thin `sheet`). Below it the `label` (the BIXOLON badge) in a
 * `pocket` of its own (`margin` round it). `up` moves along the tilted head
 * (towards its top edge). The `wheel` in the base's side (seen from the
 * customer: left) tilts the head: its `radius`, `length`, how far it stands
 * `out`, `above` the lid and `fromMiddle` towards the head, in a `recess`.
 */
const DISPLAY_TILT_DEGREES = 35;
const DISPLAY = {
  tilt: (DISPLAY_TILT_DEGREES / DEGREES_PER_HALF_TURN) * Math.PI,
  x: 12,
  z: -16.5,
  base: { w: 10.5, h: 2, d: 8.8, back: 4.1, rounding: 0.4, toe: { out: 1, h: 1.3, nose: 0.3 } },
  neck: {
    w: 5.6,
    plate: { h: 0.35, fromBack: 0.4 },
    hump: { h: 1.1, d: 1.8, fromFront: 0.2, rise: 1.6, steps: 12 },
  },
  head: { w: 12, h: 5.6, d: 2.2, lift: 1.9, rounding: 0.3, hinge: { w: 3.4, h: 2.4, d: 0.5, up: -1.1 } },
  bezel: { w: 11, h: 3.5, up: 0.5, recess: 0.45, margin: 0.05, sheet: 0.02 },
  face: { w: 9.9, h: 2.4, up: 0.5 },
  label: { w: 3.6, h: 0.6, up: -1.8, pocket: 0.15, margin: 0.08 },
  wheel: { radius: 0.5, length: 0.3, out: 0.05, above: 1.05, fromMiddle: 0.6, recess: { h: 0.9, d: 2.6 } },
};

/**
 * The NFC reader's top, as in the data sheet's photo: the panel, the NFC mark
 * with its TM, the acs logo and the LED slot (the cable leaves the back end).
 *
 * @returns the parts lying on the reader
 */
function nfcReaderTop(): BoxPart[] {
  const { panel, mark, logo, led } = NFC_READER;
  const back = NFC_CENTER.z - NFC_READER.length / 2;
  const front = NFC_CENTER.z + NFC_READER.length / 2;
  const right = NFC_CENTER.x + NFC_READER.width / 2;
  const onPanel = HOLDER_BOARD_TOP + panel.h;
  // the LED slot: a stadium, its round ends half its depth; round the right end from its back
  // to its front, then round the left end from its front to its back (one unbroken outline)
  const r = led.d / 2;
  const straight = led.w / 2 - r;
  const end = (side: number): { x: number; z: number }[] =>
    Array.from({ length: LED_ARC_STEPS + 1 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.PI * i) / LED_ARC_STEPS + (side < 0 ? Math.PI : 0);
      return { x: side * straight + r * Math.cos(a), z: r * Math.sin(a) };
    });
  return [
    {
      name: "nfc-panel",
      material: "charcoal",
      size: { w: panel.w, h: panel.h, d: panel.d },
      position: { x: NFC_CENTER.x, y: HOLDER_BOARD_TOP + panel.h / 2, z: back + panel.cableEnd + panel.d / 2 },
    },
    // The image's top is at the cable end, as in the photo; the TM sits right of the tile
    {
      name: "nfc-mark",
      material: "nfcMark",
      size: { w: mark.w + mark.tm, h: mark.h, d: mark.d },
      position: { x: NFC_CENTER.x + mark.x + mark.tm / 2, y: onPanel + mark.h / 2, z: back + mark.fromCable },
    },
    {
      name: "nfc-logo",
      material: "acsLogo",
      size: { w: logo.w, h: logo.h, d: logo.d },
      position: { x: right - logo.fromRight, y: onPanel + logo.h / 2, z: front - logo.fromEnd },
    },
    {
      kind: "flat",
      name: "nfc-led",
      material: "ledGreen",
      thickness: led.h,
      outline: [...end(1), ...end(-1)],
      position: { x: right - led.fromRight, y: HOLDER_BOARD_TOP + led.h / 2, z: back + led.fromCable },
    },
  ];
}

/** Radius of the NFC reader's cable (4 mm thick). */
const NFC_CABLE_RADIUS = 0.2;
/**
 * Path of the NFC reader's cable: straight out of the middle of the reader's
 * back end into the gap behind the leaning printer, round the corner towards
 * the box (past the wall bracket), down in that gap, and at the bottom into the
 * printer's hollow, to its connectors where the thick cable sleeve leaves it.
 */
const NFC_CABLE_PATH: Vec3[] = (() => {
  // Distances (cm) from the reader, the back board, the bracket and the connectors
  const route = {
    inReader: 0.3,
    drop: 0.3,
    turn: 0.8,
    gap: 0.35,
    besideBracket: 0.4,
    lowAbove: 6,
    under: 3.5,
    inward: 0.6,
  };
  const readerBack = NFC_CENTER.z - NFC_READER.length / 2;
  // In the gap between back board and printer, just clear of the board
  const gapZ = PRINTER_BACK + route.gap;
  // Down beside the wall bracket, on the side towards the box
  const downX = HOLDER_X - PRINTER_BRACKET.plate.w / MM_PER_CM / 2 - route.besideBracket;
  const plug = CABLE_SLEEVE_PATH[0];
  const plugGap = CABLE_SLEEVE_RADIUS + NFC_CABLE_RADIUS;
  return [
    { x: NFC_CENTER.x, y: NFC_CENTER.y, z: readerBack + route.inReader },
    { x: NFC_CENTER.x, y: NFC_CENTER.y - route.drop, z: gapZ },
    { x: downX, y: NFC_CENTER.y - route.turn, z: gapZ },
    { x: downX, y: PRINTER_BOTTOM + route.lowAbove, z: gapZ },
    { x: downX + 1, y: PRINTER_BOTTOM + route.under, z: gapZ + route.inward },
    { x: plug.x - plugGap - 1, y: plug.y - 1, z: plug.z },
    { x: plug.x - plugGap, y: plug.y, z: plug.z },
  ];
})();

/** Radius of the customer display's thin cable (5 mm thick). */
const DISPLAY_CABLE_RADIUS = 0.25;
/**
 * Path of the customer display's cable: out of the right side of its base,
 * straight across the lid to its edge, down over the edge and through the
 * cable opening (behind the sleeve) into the box. The base stands at the depth
 * of the opening, so the cable runs straight.
 */
const DISPLAY_CABLE_PATH: Vec3[] = (() => {
  // Distances (cm) of the path points from the base, the lid edge and the wall
  const route = { inBase: 0.5, onBase: 0.6, overEdge: 0.6, round: 0.5, inside: 2 };
  // In the opening behind the sleeve (which lies on the opening's lowest point), just below the lid
  const opening = { besideSleeve: 1, belowLid: 0.5 };
  const z = CABLE_OPENING_Z - opening.besideSleeve;
  const onLid = LID_TOP + DISPLAY_CABLE_RADIUS;
  const lidEdge = LID_WIDTH / 2;
  const inOpening = WALL_TOP - opening.belowLid;
  return [
    { x: DISPLAY.x + DISPLAY.base.w / 2 - route.inBase, y: LID_TOP + route.onBase, z },
    { x: DISPLAY.x + DISPLAY.base.w / 2 + 1, y: onLid, z },
    { x: lidEdge - route.round, y: onLid, z },
    { x: lidEdge + route.overEdge, y: LID_TOP - route.round, z },
    { x: lidEdge + route.overEdge, y: WALL_TOP - route.round, z },
    { x: RIGHT_OUTSIDE, y: inOpening, z },
    { x: SIDE_X - BOARD / 2 - route.inside, y: inOpening, z },
  ];
})();

/**
 * Moves a point along the front normal of a part tilted by `tilt`, so a face
 * (screen, display) can be laid exactly onto the tilted side of its housing.
 * A negative distance moves to the back side.
 *
 * @param center - centre of the housing
 * @param tilt - the housing's rotation around the x axis
 * @param distance - how far to move along the tilted normal
 * @returns the moved point
 */
function alongNormal(center: Vec3, tilt: number, distance: number): Vec3 {
  return {
    x: center.x,
    y: center.y - Math.sin(tilt) * distance,
    z: center.z + Math.cos(tilt) * distance,
  };
}

/** How far the monitor's front lies behind the sloped wall edges: set back 1 cm, parallel to the slope. */
const MONITOR_RECESS = 1;
/** Height of the monitor's lower edge: it rests on the blocks. */
const MONITOR_BOTTOM = MONITOR_BLOCK_TOP;
/** Offset of the monitor frame's centre from the plane of the sloped wall edges (negative = into the box). */
const MONITOR_OUT = -(MONITOR_RECESS + MONITOR.d / 2);
/**
 * Distance of the frame's centre up the slope from the slope's foot, chosen so
 * its lowest edge lies at {@link MONITOR_BOTTOM} (a lower edge slides it down the slope).
 */
const MONITOR_ALONG = MONITOR.h / 2 + MONITOR.d / 2 - MONITOR_OUT + (MONITOR_BOTTOM - SLOPE_FOOT.y) / Math.SQRT1_2;
/**
 * Centre of the monitor frame, set back into the box by {@link MONITOR_RECESS}:
 * up the slope by {@link MONITOR_ALONG} and out of it by {@link MONITOR_OUT}.
 */
const MONITOR_CENTER: Vec3 = {
  x: 0,
  y: SLOPE_FOOT.y + (MONITOR_ALONG + MONITOR_OUT) * Math.SQRT1_2,
  z: SLOPE_FOOT.z + (MONITOR_OUT - MONITOR_ALONG) * Math.SQRT1_2,
};
/** Centre of the VESA plate of the monitor stand, on the back of the rear housing. */
const MONITOR_STAND_PLATE = alongNormal(
  MONITOR_CENTER,
  MONITOR.tilt,
  -(MONITOR.d / 2 + MONITOR_BACK.d + MONITOR_STAND.sheet / 2),
);
/**
 * How far the screen's surface stands out of the monitor front: the panel is
 * flush with the frame; this tiny step (0.1 mm) only keeps the two faces from
 * flickering into each other.
 */
const SCREEN_PROUD = 0.01;
/** Distance of the app screen's centre from the frame's centre: set into the front, flush. */
const MONITOR_SCREEN_OUT = MONITOR.d / 2 + SCREEN_PROUD - FACE_DEPTH / 2;
/** Top of the drawer, behind the wooden strip, where the stand's base plate lies. */
const DRAWER_TOP = WALL_BOTTOM + DRAWER.h;
/**
 * The SumUp Solo card terminal in its white charging cradle, on the floor left
 * of the box (cm), as in the photos and measured on the real one: two things
 * of their own (the device can be taken out). Everything of the cradle that
 * rises does so at the device's angle (`lean` from upright: 25 degrees up).
 * The cradle (`cradle`: `w` wide, `d` deep) has a front `lip`: its top rising
 * from the rounded `nose` of the front, `d` deep, the SumUp logo printed on it
 * (`logo`); behind it a pocket, square to the bed, down to the foot of the
 * bed, which rises to the `back` (this high; its upper edge is sharp, not
 * rounded - only seen from above the back's corners are round). The front's
 * height follows from that: the lip's top lies the device's thickness and
 * `cover` over the bed. A USB-C `plug` stands
 * at its foot. Either side a wall `wall` thick beside the device: its top
 * rises on from the lip's to the `peak` (this far from the front), comes down
 * to the `notch` (likewise) on the bed's line and rises with that to the
 * back - the device's sides are free from there. Along their rising front
 * part the walls are wider at the top (`rail`: `w` instead of the wall's
 * thickness) and reach over the device's face there, `clear` above it; the
 * lip's and the walls' top stands only `cover` over the device's face: so
 * the device is guided and only slides out up its own slope. Where the lip
 * meets the walls the opening is rounded like the device's lower corners:
 * the rails run into the lip in a fillet that covers the device's corners
 * there. It is cast in
 * one piece: its body as wide as all of it, standing on a completely flat
 * underside with sharp edges; only its upright edges are rounded, as much as
 * the device's corners (in `cornerSteps` steps). Of the walls only what
 * stands over the body is drawn, `bury` deep into it, so they meet without a
 * seam. Underneath (as in the photo) one plate with rounded corners (`base`:
 * `in` from the edges, its corners `r`, `t` proud) and on it two black rubber
 * strips to stand on (`feet`: `w` long, `d` wide, `h` thick - next to
 * nothing, it lies flat -, `in` from the front and from the back). The device (`device`, its
 * corners rounded) lies on the bed, its lower end in the pocket; the touch
 * screen in the middle of its face (`screen`), the power `button` on its
 * right side (`s` square, `t` proud, `up` from the device's middle) and the
 * USB-C `port` in its lower end; in its upper end the `slot` for a card
 * (`w` long, `h` wide, `t` deep in the picture). The cradle's white `cable`
 * (1 m long, `r` its radius, lying `lift` over the floor) comes out of a
 * half-round white `outlet` at the foot of its back (as in the photo from
 * behind: `r` its radius, `t` proud), runs straight back and into its `coil`
 * lying on the floor behind the cradle (`gap` behind it, `r` its radius,
 * `turns` turns on top of each other, a point every `stepDegrees`); the top
 * turn's end runs `tail` on to the side down to the floor and
 * ends in a USB-C plug lying there: a white `housing` and its metal `tip`. A click takes it out
 * (`taken`): pushed `slide` up its slope until its lower end is past the
 * walls' rails, lifted `lift` off the bed, then laid flat on the floor `gap`
 * before it, on its way in an arc `arc` high (`steps`: the share of the way's
 * time by which each of the three is done). `gap` from the box's side, `z` from back to
 * front.
 */
const SUMUP = {
  gap: 4,
  z: 9,
  cradle: {
    w: 9.1,
    d: 9.5,
    wall: 0.3,
    lip: { d: 1 },
    peak: 3.4,
    notch: 6,
    back: 4.2,
    nose: 0.3,
    cover: 0.1,
    arcSteps: 4,
    cornerSteps: 8,
    rail: { w: 0.5, clear: 0.01 },
    logo: { w: 2.6, h: 0.6 },
    bury: 0.3,
    feet: { w: 7, d: 0.75, h: 0.04, in: 0.8 },
    base: { in: 0.35, r: 0.8, t: 0.02 },
    plug: { w: 0.85, h: 0.6, d: 0.25 },
    cable: {
      r: 0.15,
      lift: 0.01,
      outlet: { r: 0.45, t: 0.03, steps: 12 },
      coil: { gap: 0.8, r: 2.7, turns: 5.25, stepDegrees: 20 },
      tail: 4.5,
      housing: { w: 1.1, h: 0.6, d: 2 },
      tip: { w: 0.83, h: 0.25, d: 0.65 },
    },
  },
  device: { w: 8.2, h: 8.2, d: 1.7, corner: 1.1 },
  lean: 1.1345,
  screen: { w: 6.5, h: 6.5, print: 0.02 },
  button: { s: 0.9, t: 0.06, up: 1.6 },
  port: { w: 0.9, h: 0.3, t: 0.04 },
  slot: { w: 5.6, h: 0.14, t: 0.04 },
  taken: { slide: 3.2, lift: 3, gap: 1.2, arc: 2, steps: [{ until: 0.3 }, { until: 0.5 }, { until: 1 }] },
};

/** Up the SumUp device's face (and the cradle's bed): z towards the viewer. */
const SUMUP_UP = { y: Math.cos(SUMUP.lean), z: -Math.sin(SUMUP.lean) };
/** Out of the SumUp device's screen. */
const SUMUP_OUT = { y: Math.sin(SUMUP.lean), z: Math.cos(SUMUP.lean) };
/** How deep the pocket is, square to the bed: the device's thickness and what the lip's top stands over its face. */
const SUMUP_POCKET = SUMUP.device.d + SUMUP.cradle.cover;
/** The back's upper edge, not rounded: the bed's line ends there, at the back's height. */
const SUMUP_BACK = { z: -SUMUP.cradle.d / 2, y: SUMUP.cradle.back };
/**
 * The middle of the lip's rounded nose: the lip's top touches it and lies the
 * pocket's depth over the bed's line, so the front's height follows from that.
 */
const SUMUP_NOSE = {
  z: SUMUP.cradle.d / 2 - SUMUP.cradle.nose,
  y:
    (SUMUP_BACK.y * SUMUP_OUT.y +
      SUMUP_BACK.z * SUMUP_OUT.z +
      SUMUP_POCKET -
      SUMUP.cradle.nose -
      (SUMUP.cradle.d / 2 - SUMUP.cradle.nose) * SUMUP_OUT.z) /
    SUMUP_OUT.y,
};

/**
 * A point of one of the cradle's two rising lines, where it is this far from
 * the front: the lip's top (running on as the walls' tops up to the peak) or
 * the bed (running up to the back).
 *
 * @param line - which line
 * @param fromFront - how far from the cradle's front
 * @returns the point (z round the cradle's middle)
 */
function sumupRising(line: "lip" | "bed", fromFront: number): SidePoint {
  // (the lip's line touches the nose's rounding where that looks out of the device's screen, the bed's ends in the back's edge)
  const nose = SUMUP.cradle.nose;
  const touch =
    line === "lip" ? { z: SUMUP_NOSE.z + nose * SUMUP_OUT.z, y: SUMUP_NOSE.y + nose * SUMUP_OUT.y } : SUMUP_BACK;
  const z = SUMUP.cradle.d / 2 - fromFront;
  return { z, y: touch.y + ((z - touch.z) / SUMUP_UP.z) * SUMUP_UP.y };
}

/** The lip's inner edge, where the opening for the device begins. */
const SUMUP_LIP = sumupRising("lip", SUMUP.cradle.lip.d);
/** Foot of the cradle's bed at the pocket's bottom, where the device's lower back edge rests. */
const SUMUP_FOOT = {
  z: SUMUP_LIP.z - SUMUP_OUT.z * SUMUP_POCKET,
  y: SUMUP_LIP.y - SUMUP_OUT.y * SUMUP_POCKET,
};

/**
 * The line the top of the SumUp cradle's body follows in the side view, around
 * z = 0 from the front to the back: the lip's rounded nose and its rising top,
 * the pocket behind it, the bed up along the device to the back's sharp edge.
 *
 * @returns the line's points
 */
function sumupCradleTop(): SidePoint[] {
  const { nose, arcSteps } = SUMUP.cradle;
  const { lean } = SUMUP;
  const arc = Array.from({ length: arcSteps + 1 }, (_, i) => {
    const angle = (i / arcSteps) * lean;
    return { z: SUMUP_NOSE.z + nose * Math.cos(angle), y: SUMUP_NOSE.y + nose * Math.sin(angle) };
  });
  return [...arc, SUMUP_LIP, SUMUP_FOOT, SUMUP_BACK];
}

/**
 * Side outline of what stands over the cradle's body of a side wall: from the
 * lip's inner edge on up in the lip's line to the peak, down to the notch on
 * the bed's line (from there to the back the wall is no higher than the bed),
 * and under the pocket and the bed a little into the body.
 *
 * @returns the outline points
 */
function sumupWallOutline(): SidePoint[] {
  const { peak, notch, bury } = SUMUP.cradle;
  const buried = (p: SidePoint): SidePoint => ({ z: p.z - SUMUP_OUT.z * bury, y: p.y - SUMUP_OUT.y * bury });
  const low = sumupRising("bed", notch);
  return [buried(SUMUP_LIP), SUMUP_LIP, sumupRising("lip", peak), low, buried(low), buried(SUMUP_FOOT)];
}

/** How thick the walls' rails over the device's face are: from just above the face up to the walls' top line. */
const SUMUP_RAIL = SUMUP.cradle.cover - SUMUP.cradle.rail.clear;

/**
 * Outline of the fillet between a wall's rail and the lip, seen square onto
 * the device's face (x across from the rail's inner edge, z down the face from
 * the fillet's upper end): the opening's lower corner, rounded like the
 * device's.
 *
 * @param side - -1 for the left wall, 1 for the right
 * @returns the outline points
 */
function sumupFilletOutline(side: number): { x: number; z: number }[] {
  const r = SUMUP.device.corner;
  const steps = SUMUP.cradle.cornerSteps;
  const arc = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((i / steps) * Math.PI) / 2;
    return { x: -side * r * (1 - Math.cos(angle)), z: r * Math.sin(angle) };
  });
  return [{ x: 0, z: r }, ...arc];
}

/**
 * Side outline of the rail a side wall carries along its rising front part:
 * under the wall's top from the lip's inner edge to the peak, down to just
 * above the device's face, its end cut in the line the wall comes down in.
 *
 * @returns the outline points
 */
function sumupRailOutline(): SidePoint[] {
  const { peak, notch } = SUMUP.cradle;
  const thick = SUMUP_RAIL;
  const [high, low] = [sumupRising("lip", peak), sumupRising("bed", notch)];
  // (how far down the wall's falling line the rail's underside is reached)
  const along = thick / ((high.z - low.z) * SUMUP_OUT.z + (high.y - low.y) * SUMUP_OUT.y);
  return [
    SUMUP_LIP,
    high,
    { z: high.z + (low.z - high.z) * along, y: high.y + (low.y - high.y) * along },
    { z: SUMUP_LIP.z - SUMUP_OUT.z * thick, y: SUMUP_LIP.y - SUMUP_OUT.y * thick },
  ];
}

/**
 * The cradle's cable: the half-round outlet at the foot of its back it comes
 * out of, the white cable (1 m) coiled up on the floor behind the cradle and
 * the USB-C plug at its end, lying beside the coil.
 *
 * @param x - the cradle's middle across
 * @param back - where the cradle's back is
 * @param prefix - what the parts' names begin with
 * @param lead - the way the cable comes first (from the middle of the back's foot), if it does not come out of an
 * outlet there: the coil then lies behind where this way ends
 * @returns the parts
 */
function sumupCable(x: number, back = SUMUP.z - SUMUP.cradle.d / 2, prefix = "sumup", lead: Vec3[] = []): BoxPart[] {
  const { outlet, coil, tail, housing, tip, r, lift } = SUMUP.cradle.cable;
  const from = lead.length > 0 ? lead : [{ x: 0, y: 0, z: 0 }];
  // the coil's middle, from the outlet: the cable runs straight back and into the coil's right side
  const middle = { x: from[from.length - 1].x - coil.r, z: -(coil.gap + coil.r) };
  const step = (coil.stepDegrees / DEGREES_PER_HALF_TURN) * Math.PI;
  const steps = Math.round((coil.turns * 2 * Math.PI) / step);
  // round the coil, each turn the cable's thickness higher; it ends at the coil's back, heading to the side
  const turns = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / steps) * coil.turns * 2 * Math.PI;
    return {
      x: middle.x + coil.r * Math.cos(angle),
      y: (angle / Math.PI) * r,
      z: middle.z - coil.r * Math.sin(angle),
    };
  });
  const top = turns[turns.length - 1];
  const end = { x: top.x - tail, y: 0, z: top.z };
  const points = [...from, ...turns, { x: top.x - tail / 2, y: top.y / 2, z: top.z }, end];
  const parts: BoxPart[] = [
    // (where the cable comes out: half-round, white like the cradle)
    {
      kind: "section",
      name: `${prefix}-cradle-outlet`,
      material: "sumupWhite",
      thickness: outlet.t,
      outline: Array.from({ length: outlet.steps + 1 }, (_, i) => {
        const angle = (i / outlet.steps) * Math.PI;
        return { x: outlet.r * Math.cos(angle), y: outlet.r * Math.sin(angle) };
      }),
      position: { x, y: 0, z: back - outlet.t / 2 },
    },
    {
      kind: "tube",
      name: `${prefix}-cable`,
      material: "sumupWhite",
      radius: r,
      points,
      position: { x, y: r + lift, z: back },
    },
    // (the plug lying across, in the cable's line)
    {
      name: `${prefix}-cable-plug`,
      material: "sumupWhite",
      size: { w: housing.d, h: housing.h, d: housing.w },
      position: { x: x + end.x - housing.d / 2, y: housing.h / 2, z: back + end.z },
    },
    {
      name: `${prefix}-cable-plug-tip`,
      material: "metal",
      size: { w: tip.d, h: tip.h, d: tip.w },
      position: { x: x + end.x - housing.d - tip.d / 2, y: housing.h / 2, z: back + end.z },
    },
  ];
  return parts.filter((part) => lead.length === 0 || part.kind !== "section");
}

/**
 * The SumUp Solo's charging cradle: the bed between its two side walls, the
 * logo on its front lip and the plug the device sits on.
 *
 * @param x - its middle across
 * @returns the cradle's parts
 */
function sumupCradle(x: number): BoxPart[] {
  const { z, cradle, lean, screen } = SUMUP;
  const { plug, feet, base, rail } = cradle;
  // where the lip's top begins behind its rounded nose
  const lipFrom = {
    z: SUMUP_NOSE.z + cradle.nose * SUMUP_OUT.z,
    y: SUMUP_NOSE.y + cradle.nose * SUMUP_OUT.y,
  };
  return [
    {
      kind: "relief",
      name: "sumup-cradle",
      material: "sumupWhite",
      // (its upright edges rounded like the device's corners, its underside flat on the rubber strips)
      outline: roundedRectangle(cradle.w, cradle.d, SUMUP.device.corner, cradle.cornerSteps),
      top: sumupCradleTop(),
      from: feet.h,
      position: { x, y: 0, z },
    },
    ...[-1, 1].map((side, k): BoxPart => ({
      kind: "profile",
      name: `sumup-cradle-wall-${k + 1}`,
      material: "sumupWhite",
      thickness: cradle.wall,
      // (no rounded edges: its outer face runs on from the body's side without a seam)
      outline: sumupWallOutline(),
      position: { x: x + side * (cradle.w / 2 - cradle.wall / 2), y: 0, z },
    })),
    // (the walls' wider tops over the device's face, inside of the walls themselves)
    ...[-1, 1].map((side, k): BoxPart => ({
      kind: "profile",
      name: `sumup-cradle-rail-${k + 1}`,
      material: "sumupWhite",
      thickness: rail.w - cradle.wall,
      outline: sumupRailOutline(),
      position: { x: x + side * (cradle.w / 2 - (cradle.wall + rail.w) / 2), y: 0, z },
    })),
    // (and where the rails meet the lip the opening's corners, rounded like the device's and lying over them)
    ...[-1, 1].map((side, k): BoxPart => {
      const up = SUMUP.device.corner;
      const out = SUMUP.device.d + rail.clear + SUMUP_RAIL / 2;
      return {
        kind: "flat",
        name: `sumup-cradle-corner-${k + 1}`,
        material: "sumupWhite",
        thickness: SUMUP_RAIL,
        outline: sumupFilletOutline(side),
        position: {
          x: x + side * (cradle.w / 2 - rail.w),
          y: SUMUP_FOOT.y + SUMUP_UP.y * up + SUMUP_OUT.y * out,
          z: z + SUMUP_FOOT.z + SUMUP_UP.z * up + SUMUP_OUT.z * out,
        },
        tilt: Math.PI / 2 - lean,
      };
    }),
    // (lying on the lip's rising top, in its middle between the rounded nose and the pocket)
    {
      name: "sumup-logo",
      material: "sumupLogo",
      size: { w: cradle.logo.w, h: cradle.logo.h, d: screen.print },
      position: {
        x,
        y: (lipFrom.y + SUMUP_LIP.y) / 2 + (SUMUP_OUT.y * screen.print) / 2,
        z: z + (lipFrom.z + SUMUP_LIP.z) / 2 + (SUMUP_OUT.z * screen.print) / 2,
      },
      tilt: -lean,
    },
    {
      name: "sumup-cradle-plug",
      material: "metal",
      size: { w: plug.w, h: plug.h, d: plug.d },
      position: {
        x,
        y: SUMUP_FOOT.y + SUMUP_UP.y * (plug.h / 2) + SUMUP_OUT.y * (SUMUP.device.d / 2),
        z: z + SUMUP_FOOT.z + SUMUP_UP.z * (plug.h / 2) + SUMUP_OUT.z * (SUMUP.device.d / 2),
      },
      tilt: -lean,
    },
    // underneath: the plate with its rounded corners and on it the two rubber strips it stands on (their ends round)
    ...[cradle.d / 2 - feet.in - feet.d / 2, -cradle.d / 2 + feet.in + feet.d / 2].map((at, k): BoxPart => ({
      kind: "flat",
      name: `sumup-cradle-foot-${k + 1}`,
      material: "rubber",
      thickness: feet.h,
      outline: roundedRectangle(feet.w, feet.d, feet.d / 2, cradle.arcSteps),
      position: { x, y: feet.h / 2, z: z + at },
    })),
    {
      kind: "flat",
      name: "sumup-cradle-base",
      material: "sumupWhite",
      thickness: base.t,
      outline: roundedRectangle(cradle.w - 2 * base.in, cradle.d - 2 * base.in, base.r, cradle.arcSteps),
      position: { x, y: feet.h - base.t / 2, z },
    },
    ...sumupCable(x),
  ];
}

/**
 * The SumUp Solo itself, lying on the cradle's bed: its body, the touch
 * screen, the power button on its right side, the port in its lower end and
 * the card's slot in its upper one.
 *
 * @param x - its middle across
 * @param prefix - what its parts' names begin with ("sumup" for the one in the cradle)
 * @param foot - where its lower back edge rests (in the cradle's pocket if not given)
 * @param foot.y - that edge's height
 * @param foot.z - that edge's place from back to front
 * @returns the device's parts: each moves with it when it is taken out, and a click on it does that
 */
function sumupDevice(
  x: number,
  prefix = "sumup",
  foot: { y: number; z: number } = { y: SUMUP_FOOT.y, z: SUMUP.z + SUMUP_FOOT.z },
): BoxPart[] {
  const { device, lean, screen, button, port, slot } = SUMUP;
  const tilt = -lean;
  // a place on the device: `up` its face from the lower end, `out` from its back
  const at = (up: number, out: number): { y: number; z: number } => ({
    y: foot.y + SUMUP_UP.y * up + SUMUP_OUT.y * out,
    z: foot.z + SUMUP_UP.z * up + SUMUP_OUT.z * out,
  });
  return [
    {
      kind: "roundedPlate",
      name: `${prefix}-device`,
      material: "sumupWhite",
      size: { w: device.w, h: device.h, d: device.d },
      radius: device.corner,
      position: { x, ...at(device.h / 2, device.d / 2) },
      tilt,
    },
    {
      name: `${prefix}-screen`,
      material: "sumupScreen",
      size: { w: screen.w, h: screen.h, d: screen.print },
      position: { x, ...at(device.h / 2, device.d + screen.print / 2) },
      tilt,
    },
    {
      name: `${prefix}-device-button`,
      material: "sumupWhite",
      size: { w: button.t, h: button.s, d: button.s },
      position: { x: x + device.w / 2 + button.t / 2, ...at(device.h / 2 + button.up, device.d / 2) },
      tilt,
    },
    {
      name: `${prefix}-device-port`,
      material: "black",
      size: { w: port.w, h: port.t, d: port.h },
      position: { x, ...at(-port.t / 2, device.d / 2) },
      tilt,
    },
    // (the card's slot along its upper end, as in the photo from behind)
    {
      name: `${prefix}-device-slot`,
      material: "black",
      size: { w: slot.w, h: slot.t, d: slot.h },
      position: { x, ...at(device.h + slot.t / 2, device.d / 2) },
      tilt,
    },
  ];
}

/**
 * The SumUp Solo in its cradle.
 *
 * @returns the cradle's parts (`sumup-cradle...`, `sumup-logo`) and the device's (`sumup-device...`, `sumup-screen`)
 */
function sumupSolo(): BoxPart[] {
  const x = -BOX_WIDTH / 2 - SUMUP.gap - SUMUP.cradle.w / 2;
  return [
    ...sumupCradle(x),
    ...sumupDevice(x).map((part): BoxPart => ({ ...part, movesWithTerminal: true, toggles: { device: "terminal" } })),
  ];
}

/** The middle of the SumUp device as it lies in its cradle: the 3D view turns it about this when it is taken out. */
export const TERMINAL_MIDDLE: Vec3 = {
  x: -BOX_WIDTH / 2 - SUMUP.gap - SUMUP.cradle.w / 2,
  y: SUMUP_FOOT.y + (SUMUP_UP.y * SUMUP.device.h) / 2 + (SUMUP_OUT.y * SUMUP.device.d) / 2,
  z: SUMUP.z + SUMUP_FOOT.z + (SUMUP_UP.z * SUMUP.device.h) / 2 + (SUMUP_OUT.z * SUMUP.device.d) / 2,
};

/**
 * Where the SumUp device is on its way out of its cradle, as the 3D view's
 * group (round {@link TERMINAL_MIDDLE}) places it: the cradle guides it, so it
 * is first pushed up its own slope until it is out, then lifted off the bed,
 * then carried in an arc before the cradle and laid flat on the floor, its
 * screen up. Each step starts and ends gently.
 *
 * @param progress - 0 in the cradle, 1 lying before it
 * @returns how far it is tilted on (radians, about the axis across) and where its middle is
 */
export function terminalPose(progress: number): { tilt: number; middle: Vec3 } {
  const { device, cradle, taken } = SUMUP;
  return soloPose(progress, TERMINAL_MIDDLE, taken.slide, {
    x: TERMINAL_MIDDLE.x,
    y: device.d / 2,
    z: SUMUP.z + cradle.d / 2 + taken.gap + device.h / 2,
  });
}

/**
 * Where a SumUp device is on its way out of what it lies in: pushed up its
 * own slope, lifted off the bed, then carried in an arc to where it is laid
 * flat, its screen up. Each step starts and ends gently.
 *
 * @param progress - 0 lying in, 1 laid out
 * @param from - its middle while it lies in
 * @param slide - how far it is pushed up its slope first
 * @param rest - its middle when it is laid out
 * @param timing - when its steps are done (as out of the cradle if not given)
 * @param timing.from - the share of the way's time at which the first step begins
 * @param timing.steps - the share by which each of the three steps is done
 * @returns how far it is tilted on (radians, about the axis across) and where its middle is
 */
function soloPose(
  progress: number,
  from: Vec3,
  slide: number,
  rest: Vec3,
  timing: { from: number; steps: { until: number }[] } = { from: 0, steps: SUMUP.taken.steps },
): { tilt: number; middle: Vec3 } {
  const { taken, lean } = SUMUP;
  const [slid, out, over] = timing.steps.map(({ until }, n) => {
    const since = n > 0 ? timing.steps[n - 1].until : timing.from;
    const s = Math.min(1, Math.max(0, (progress - since) / (until - since)));
    return s * s * (HOLDER_MOVE.ease - 2 * s);
  });
  const lifted = {
    y: from.y + SUMUP_UP.y * slide + SUMUP_OUT.y * taken.lift,
    z: from.z + SUMUP_UP.z * slide + SUMUP_OUT.z * taken.lift,
  };
  return {
    tilt: -(Math.PI / 2 - lean) * over,
    middle: {
      x: from.x + (rest.x - from.x) * over,
      y:
        from.y +
        SUMUP_UP.y * slide * slid +
        SUMUP_OUT.y * taken.lift * out +
        (rest.y - lifted.y) * over +
        taken.arc * Math.sin(Math.PI * over),
      z: from.z + SUMUP_UP.z * slide * slid + SUMUP_OUT.z * taken.lift * out + (rest.z - lifted.z) * over,
    },
  };
}

/**
 * A second SumUp Solo, in its printer station (photos of the real one from
 * all sides, its sizes as measured on it): the same device, but lying
 * in a white station with a receipt printer in its high back. It stands
 * behind the first one's cable, `gap` from the plug lying there, `w` wide and
 * `d` deep. Its side view (z round its middle, towards the viewer): the
 * sloping top begins at `top` and rises as steeply as the device lies; behind
 * it the round `back` with the paper roll (the points with a `horn` stand that
 * much higher at the two sides), the back's `foot`, then the hollow `under`
 * side from the `knee` to the front's foot, and the `front` end. The corners
 * of those lines are cut `passes` times by `cut`. The device lies in a pocket
 * in the top, `lip` from its ends, `proud` of it (less than nothing: the rim stands a millimetre over it, so the joint shows), its lower end on
 * the plug in the pocket; its lower corners in the pocket are rounded like the
 * device's. The pocket's upper corners, on the printer, are rounded and closed
 * likewise. Seen from above the station's upright corners are round: the
 * front ones round the pocket's, the rim as wide all the way, the back ones
 * as much as the rim is wide (each drawn in `cornerSteps` flat faces, none
 * narrower than `least`); it is one piece, only the printer inside its two sides is apart. The
 * printer - all behind the pocket's upper end, down to the knee - holds the
 * device's upper end; so that a card can still be pushed into the device's
 * slot there, the printer has a `notch` in its middle (`w` wide, its floor
 * `clear` under the slot, a short flat running up the device's slope only as
 * far as the back's rounding begins, into which it runs). To let the
 * device out the printer folds back between the station's two sides, which
 * stay (`fold`: by `angle` round the `hinge` at
 * its back's foot, done `until` this share of the way's time, folded up again
 * from `backFrom`); then the device is pushed up its slope, lifted off and
 * laid flat `taken.gap` left of the station (`taken`: the first step `from`
 * this share of the time, each of the three `steps` done by its own). On the
 * back the paper's `slot` (`w` long, `h` high, `y` over the floor) and the
 * logo (`logo`: `x` beside the middle); on the right side the power `button`
 * (`t` proud, sloping by `tilt`, a standby symbol `mark` across engraved in
 * it). It stands on white rubber `pads` (`h` thick): a wide one across the
 * front's foot and two small ones under the back's (`x` beside the middle).
 * Underneath, as in the photo: between the back's pads the grip of the
 * printer's catch (`ribs`: each `w` long, `d` wide, `t` proud, `at` these
 * shares of the way from the back's foot to the knee), before the knee a
 * small dark window (`eye`), and under the hollow the cable's angled plug
 * (`socket`: its white housing). Its `cable`, as long as the cradle's, leaves
 * that plug (`from`) to the left, runs back `out` beside the station, turning
 * within `bend`, and lies coiled behind it.
 */
const SOLO_PRINTER = {
  gap: 2,
  w: 9.3,
  d: 13.2,
  top: { z: 6.35, y: 2.2 },
  lip: 0.2,
  proud: -0.1,
  back: [
    { z: -2.7, y: 5.65, horn: 0.35 },
    { z: -4.2, y: 5.3, horn: 0.35 },
    { z: -5.7, y: 3.9, horn: 0 },
    { z: -6.7, y: 2.3, horn: 0 },
    { z: -6.5, y: 1.2, horn: 0 },
    { z: -5.9, y: 0.4, horn: 0 },
    { z: -5.2, y: 0, horn: 0 },
  ],
  foot: { z: -3.8, y: 0 },
  knee: { z: -2.6, y: 1 },
  under: [
    { z: -1, y: 1.2 },
    { z: 0.8, y: 1.2 },
    { z: 2.4, y: 0.8 },
    { z: 3.8, y: 0.25 },
    { z: 4.4, y: 0 },
  ],
  front: [
    { z: 5.9, y: 0 },
    { z: 6.5, y: 0.45 },
    { z: 6.6, y: 1.6 },
  ],
  cut: 0.25,
  passes: 2,
  cornerSteps: 8,
  least: 0.01,
  notch: { w: 5.7, clear: 0.25 },
  fold: { angle: 1, hinge: { z: -4.9, y: 0.4 }, until: 0.2, backFrom: 0.8 },
  slot: { w: 6.2, h: 0.14, y: 4.7 },
  logo: { w: 2.3, h: 0.9, y: 3.5, x: 1.3 },
  button: { w: 1.2, h: 0.6, t: 0.05, z: -0.4, y: 2.5, tilt: 0.17, mark: 0.36 },
  pads: {
    h: 0.04,
    front: { w: 7.6, d: 0.8, z: 5 },
    back: { w: 1.7, d: 0.9, z: -4.4, x: 3.2 },
  },
  ribs: { w: 2.6, d: 0.12, t: 0.05, at: [{ share: 0.35 }, { share: 0.5 }, { share: 0.65 }] },
  eye: { w: 1, d: 0.3, t: 0.02, at: 0.5 },
  socket: { w: 1.1, h: 0.5, d: 1.8 },
  cable: { from: { y: 0.7, z: -0.5 }, out: 0.6, bend: 1.5 },
  taken: { gap: 1.5, from: 0.2, steps: [{ until: 0.45 }, { until: 0.6 }, { until: 1 }] },
};

/** Where the printer station stands: behind the first SumUp cradle's cable and plug, in line with the cradle. */
const SOLO_PRINTER_AT = {
  x: -BOX_WIDTH / 2 - SUMUP.gap - SUMUP.cradle.w / 2,
  z:
    SUMUP.z -
    SUMUP.cradle.d / 2 -
    SUMUP.cradle.cable.coil.gap -
    2 * SUMUP.cradle.cable.coil.r -
    SUMUP.cradle.cable.housing.w / 2 -
    SOLO_PRINTER.gap -
    SOLO_PRINTER.d / 2,
};

/** Foot of the pocket in the printer station (round the station's middle), where the device's lower back edge rests. */
const SOLO_PRINTER_FOOT = {
  z: SOLO_PRINTER.top.z + SUMUP_UP.z * SOLO_PRINTER.lip - SUMUP_OUT.z * (SUMUP.device.d - SOLO_PRINTER.proud),
  y:
    SOLO_PRINTER.pads.h +
    SOLO_PRINTER.top.y +
    SUMUP_UP.y * SOLO_PRINTER.lip -
    SUMUP_OUT.y * (SUMUP.device.d - SOLO_PRINTER.proud),
};

/**
 * Cuts the corners of a line (its ends stay): each corner is replaced by two
 * points, `cut` of the way along the lines meeting in it.
 *
 * @param points - the line
 * @param passes - how often its corners are cut
 * @returns the smoother line
 */
function cutCorners(points: SidePoint[], passes: number): SidePoint[] {
  const { cut } = SOLO_PRINTER;
  let line = points;
  for (let pass = 0; pass < passes; pass++) {
    const between = (a: SidePoint, b: SidePoint): SidePoint => ({
      z: a.z + (b.z - a.z) * cut,
      y: a.y + (b.y - a.y) * cut,
    });
    const inner = line.slice(1, -1).flatMap((p, i) => [between(p, line[i]), between(p, line[i + 2])]);
    line = [line[0], ...inner, line[line.length - 1]];
  }
  return line;
}

/** A strip of the printer station across: one of its two sides, the pocket's shoulders beside the notch, or its middle. */
type SoloPrinterStrip = "side" | "shoulder" | "centre";

/**
 * Cuts a side outline off before and behind two places.
 *
 * @param outline - the outline
 * @param from - the place behind which it is cut off
 * @param to - the place before which it is cut off
 * @returns what is left between them
 */
function clipAlong(outline: SidePoint[], from: number, to: number): SidePoint[] {
  const clip = (points: SidePoint[], limit: number, way: number): SidePoint[] =>
    points.flatMap((p, i) => {
      const q = points[(i + 1) % points.length];
      const [keepP, keepQ] = [way * (p.z - limit) <= 0, way * (q.z - limit) <= 0];
      const crossing = keepP === keepQ ? [] : [{ z: limit, y: p.y + ((q.y - p.y) * (limit - p.z)) / (q.z - p.z) }];
      return [...(keepP ? [p] : []), ...crossing];
    });
  return clip(clip(outline, to, 1), from, -1);
}

/**
 * Side outline of the printer station: all of it (a side), or one half of
 * what lies between the sides - its base (the sloping top with the pocket,
 * down to the knee, and the front end) or its printer (all behind the
 * pocket's upper end, which folds back).
 *
 * @param strip - which strip across: a side (no pocket; the horns at the back), a shoulder (the pocket) or the
 * middle (the pocket, and the notch before the device's card slot)
 * @param half - the base, the printer or both in one
 * @returns the outline's points (from the station's underside, which stands on its pads)
 */
function soloPrinterOutline(strip: SoloPrinterStrip, half: "base" | "printer" | "whole"): SidePoint[] {
  const { top, lip, proud, back, foot, knee, under, front, passes, notch } = SOLO_PRINTER;
  const { device } = SUMUP;
  const up = (along: number): SidePoint => ({ z: top.z + SUMUP_UP.z * along, y: top.y + SUMUP_UP.y * along });
  const sunk = (p: SidePoint, by: number): SidePoint => ({ z: p.z - SUMUP_OUT.z * by, y: p.y - SUMUP_OUT.y * by });
  const depth = device.d - proud;
  const pocketEnd = up(lip + device.h);
  // where the two halves part at the top: at the pocket's upper end, on its floor where there is a pocket
  const parting = strip === "side" ? pocketEnd : sunk(pocketEnd, depth);
  const hump = back.map((p) => ({ z: p.z, y: p.y + (strip === "side" ? p.horn : 0) }));
  let outline: SidePoint[];
  if (half === "whole") {
    const round = [up(lip + device.h + lip), ...hump, foot, knee, ...under, ...front, top];
    outline = [top, ...cutCorners(round, passes).slice(0, -1)];
  } else if (half === "base") {
    const pocket = strip === "side" ? [] : [up(lip), sunk(up(lip), depth)];
    outline = [top, ...pocket, parting, ...cutCorners([knee, ...under, ...front, top], passes).slice(0, -1)];
  } else if (strip === "centre") {
    // the notch: its floor under the card slot in the middle of the device's end, on up the slope to the back
    const floor = sunk(pocketEnd, depth - device.d / 2 + notch.clear);
    // (only as far as the back's rounding begins: from there the notch's floor is the back itself, nothing stands out)
    const along = (floor.z - back[0].z) / -SUMUP_UP.z;
    const out = { z: floor.z + SUMUP_UP.z * along, y: floor.y + SUMUP_UP.y * along };
    outline = [parting, floor, ...cutCorners([out, ...back.slice(1), foot, knee], passes)];
  } else {
    const wall = strip === "side" ? [] : [parting];
    const round = [pocketEnd, up(lip + device.h + lip), ...hump, foot, knee];
    outline = [...wall, round[0], ...cutCorners(round.slice(1), passes)];
  }
  return outline;
}

/**
 * A spot on the printer station's back, at a height: where it is, how a flat
 * thing lying on it is tilted, and which way is out of it.
 *
 * @param y - the height over the floor
 * @returns the spot (z round the station's middle), the tilt and the way out
 */
function soloPrinterBack(y: number): { at: SidePoint; tilt: number; out: SidePoint } {
  const { back } = SOLO_PRINTER;
  const i = Math.max(
    1,
    back.findIndex((p) => p.y <= y),
  );
  const [high, low] = [back[i - 1], back[i]];
  const share = (y - low.y) / (high.y - low.y);
  const length = Math.hypot(high.z - low.z, high.y - low.y);
  const along = { z: (high.z - low.z) / length, y: (high.y - low.y) / length };
  return {
    at: { z: low.z + (high.z - low.z) * share, y },
    tilt: Math.atan2(along.z, along.y),
    out: { z: -along.y, y: along.z },
  };
}

/**
 * The SumUp Solo's printer station with its cable (without the device).
 *
 * @returns its parts: the printer's fold back between the station's sides when the device is taken out
 */
function soloPrinterStation(): BoxPart[] {
  const { w, d, cornerSteps, least, notch, slot, logo, button, cable, pads, ribs, eye, socket, foot, knee } =
    SOLO_PRINTER;
  const { x, z } = SOLO_PRINTER_AT;
  const { device, screen, lean } = SUMUP;
  const { plug, arcSteps } = SUMUP.cradle;
  // a thin thing lying under the station, a `share` of the way from one point of its underside to the next
  const below = (a: SidePoint, b: SidePoint, share: number, thick: number): { position: Vec3; tilt: number } => {
    const length = Math.hypot(b.z - a.z, b.y - a.y);
    const along = { z: (b.z - a.z) / length, y: (b.y - a.y) / length };
    return {
      position: {
        x,
        y: pads.h + a.y + (b.y - a.y) * share - (along.z * thick) / 2,
        z: z + a.z + (b.z - a.z) * share + (along.y * thick) / 2,
      },
      tilt: -Math.atan2(along.y, along.z),
    };
  };
  const pad = (name: string, size: { w: number; d: number; z: number }, across: number): BoxPart => ({
    kind: "flat",
    name: `solo-printer-pad-${name}`,
    material: "sumupWhite",
    thickness: pads.h,
    outline: roundedRectangle(size.w, size.d, size.d / 2, arcSteps),
    position: { x: x + across, y: pads.h / 2, z: z + size.z },
  });
  // a thin thing lying on the back at a height, `across` beside the middle
  const onBack = (y: number, across: number, thick: number): { position: Vec3; tilt: number } => {
    const spot = soloPrinterBack(y);
    return {
      position: {
        x: x + across,
        y: pads.h + spot.at.y + (spot.out.y * thick) / 2,
        z: z + spot.at.z + (spot.out.z * thick) / 2,
      },
      tilt: spot.tilt,
    };
  };
  // seen from above the corners are round: the front ones round the pocket's, the back ones as much as the rim
  const rim = (w - device.w) / 2;
  const ends = [
    { way: 1, radius: rim + device.corner },
    { way: -1, radius: rim },
  ];
  // how far before an end the station's skin is, this far in from its side
  const setBack = (radius: number, fromSide: number): number =>
    fromSide < radius ? radius - Math.sqrt(radius ** 2 - (radius - fromSide) ** 2) : 0;
  // the strips across: slices between the notch's, the pocket's and the round corners' edges, each cut off before
  // and behind where the corners' rounding is at its outer edge
  const edges = [
    notch.w / 2,
    device.w / 2,
    ...ends.flatMap(({ radius }) =>
      Array.from(
        { length: cornerSteps + 1 },
        (_, k) => w / 2 - radius * (1 - Math.cos(((k / cornerSteps) * Math.PI) / 2)),
      ),
    ),
  ]
    .sort((a, b) => a - b)
    .filter((edge, i, all) => i === 0 || edge - all[i - 1] > least);
  const slices = [
    { from: -notch.w / 2, to: notch.w / 2, side: 0 },
    ...edges.slice(1).flatMap((to, i) => [
      { from: -to, to: -edges[i], side: -1 },
      { from: edges[i], to, side: 1 },
    ]),
  ];
  /** A strip across the station: from where to where, and on which side of the middle (0 astride it). */
  type Slice = (typeof slices)[number];
  const reach = (slice: Slice): { inner: number; outer: number } => ({
    inner: Math.min(Math.abs(slice.from), Math.abs(slice.to)),
    outer: Math.max(Math.abs(slice.from), Math.abs(slice.to)),
  });
  // where the skin is at an end, `across` from the middle
  const skin = (end: (typeof ends)[number], across: number): number =>
    end.way * (d / 2 - setBack(end.radius, w / 2 - across));
  const strip = (name: string, slice: Slice, half: "base" | "printer" | "whole"): BoxPart => {
    const { inner, outer } = reach(slice);
    const middle = (inner + outer) / 2;
    const kind = slice.side === 0 || middle < notch.w / 2 ? "centre" : middle < device.w / 2 ? "shoulder" : "side";
    const across = slice.side === 0 ? 0 : outer;
    return {
      kind: "profile",
      name: `solo-printer-${name}`,
      material: "sumupWhite",
      thickness: slice.to - slice.from,
      outline: clipAlong(soloPrinterOutline(kind, half), skin(ends[1], across), skin(ends[0], across)),
      position: { x: x + (slice.from + slice.to) / 2, y: pads.h, z },
    };
  };
  const sides = slices.filter((slice) => reach(slice).inner >= device.w / 2 - least);
  const inner = slices.filter((slice) => !sides.includes(slice));
  // the round corners' skin: where a slice is cut off the corner runs on aslant to the next slice's end - a face
  // from the underside to the top, and the two three-cornered gaps in the top and the underside closed
  const whole = soloPrinterOutline("side", "whole");
  const [first, last] = [Math.min(...whole.map((p) => p.z)), Math.max(...whole.map((p) => p.z))];
  const cut = (at: number): { z: number; top: number; bottom: number } => {
    const place = Math.min(last - least, Math.max(first + least, at));
    const heights = whole.flatMap((p, i) => {
      const q = whole[(i + 1) % whole.length];
      return p.z < place === q.z < place ? [] : [p.y + ((q.y - p.y) * (place - p.z)) / (q.z - p.z)];
    });
    return { z: place, top: Math.max(...heights), bottom: Math.min(...heights) };
  };
  const rounds = slices
    .filter((slice) => slice.side !== 0)
    .flatMap((slice) =>
      ends.flatMap((end): Vec3[][] => {
        const { inner: near, outer: far } = reach(slice);
        const [a, b] = [cut(skin(end, near)), cut(skin(end, far))];
        const [xa, xb] = [slice.side * near, slice.side * far];
        const faces = [
          [
            { x: xa, y: a.bottom, z: a.z },
            { x: xa, y: a.top, z: a.z },
            { x: xb, y: b.top, z: b.z },
            { x: xb, y: b.bottom, z: b.z },
          ],
          ...[cut(b.z).top, cut(b.z).bottom].map((height, n) => [
            { x: xa, y: height, z: b.z },
            { x: xa, y: n === 0 ? a.top : a.bottom, z: a.z },
            { x: xb, y: height, z: b.z },
            { x: xb, y: height, z: b.z },
          ]),
        ];
        return Math.abs(a.z - b.z) > least ? faces : [];
      }),
    )
    .map((points, n): BoxPart => ({
      kind: "quad",
      name: `solo-printer-round-${n + 1}`,
      material: "sumupWhite",
      points,
      position: { x, y: pads.h, z },
    }));
  // a corner of the pocket, rounded like the device's and closed up to the rim's top: at its lower end (`end` 1)
  // or at its upper one (-1)
  const depth = device.d - SOLO_PRINTER.proud;
  const pocketCorner = (name: string, side: number, end: number): BoxPart => {
    const up = end > 0 ? device.corner : device.h - device.corner;
    return {
      kind: "flat",
      name: `solo-printer-${name}`,
      material: "sumupWhite",
      thickness: depth,
      outline: sumupFilletOutline(side).map((p) => ({ x: p.x, z: end * p.z })),
      position: {
        x: x + (side * device.w) / 2,
        y: SOLO_PRINTER_FOOT.y + SUMUP_UP.y * up + SUMUP_OUT.y * (depth / 2),
        z: z + SOLO_PRINTER_FOOT.z + SUMUP_UP.z * up + SUMUP_OUT.z * (depth / 2),
      },
      tilt: Math.PI / 2 - lean,
    };
  };
  const beside = -(w / 2 + cable.out);
  const under = d / 2 + cable.from.z;
  const printer: BoxPart[] = [
    ...inner.map((slice, n) => strip(`top-${n + 1}`, slice, "printer")),
    // (it closes round the device's upper corners as the base does round its lower ones)
    ...[-1, 1].map((side, k) => pocketCorner(`top-corner-${k + 1}`, side, -1)),
    // (where the receipt comes out, across the back)
    {
      name: "solo-printer-slot",
      material: "black",
      size: { w: slot.w, h: slot.h, d: screen.print },
      ...onBack(slot.y, 0, screen.print),
    },
    // (seen from behind at the left)
    {
      name: "solo-printer-logo",
      material: "sumupLogo",
      size: { w: logo.w, h: logo.h, d: screen.print },
      ...onBack(logo.y, logo.x, screen.print),
    },
    // underneath, between the back's pads: the ribbed grip of the printer's catch
    ...ribs.at.map(({ share }, k): BoxPart => ({
      name: `solo-printer-rib-${k + 1}`,
      material: "sumupWhite",
      size: { w: ribs.w, h: ribs.t, d: ribs.d },
      ...below(foot, knee, share, ribs.t),
    })),
  ];
  return [
    // (one piece: the two sides from the front to the back, between them the base with the pocket)
    ...sides.map((slice, n) => strip(`side-${n + 1}`, slice, "whole")),
    ...inner.map((slice, n) => strip(`base-${n + 1}`, slice, "base")),
    ...rounds,
    // (the pocket's lower corners, rounded like the device's)
    ...[-1, 1].map((side, k) => pocketCorner(`corner-${k + 1}`, side, 1)),
    ...printer.map((part): BoxPart => ({ ...part, foldsWithSoloPrinter: true })),
    {
      name: "solo-printer-button",
      material: "sumupWhite",
      size: { w: button.t, h: button.h, d: button.w },
      position: { x: x + w / 2 + button.t / 2, y: pads.h + button.y, z: z + button.z },
      tilt: button.tilt,
    },
    // (the standby symbol engraved in it)
    {
      name: "solo-printer-button-mark",
      material: "standbyMark",
      size: { w: screen.print, h: button.mark, d: button.mark },
      position: { x: x + w / 2 + button.t + screen.print / 2, y: pads.h + button.y, z: z + button.z },
      tilt: button.tilt,
    },
    // underneath: the wide pad under the front and the two small ones under the back, the small dark window
    // before the knee, the cable's angled plug
    pad("front", pads.front, 0),
    ...[-1, 1].map((side, k) => pad(`back-${k + 1}`, pads.back, side * pads.back.x)),
    {
      name: "solo-printer-eye",
      material: "black",
      size: { w: eye.w, h: eye.t, d: eye.d },
      ...below(knee, SOLO_PRINTER.under[0], eye.at, eye.t),
    },
    {
      name: "solo-printer-socket",
      material: "sumupWhite",
      size: { w: socket.w, h: socket.h, d: socket.d },
      position: { x, y: pads.h + cable.from.y + socket.h / 2, z: z + cable.from.z },
    },
    // (the plug in the pocket's lower end the device sits on)
    {
      name: "solo-printer-plug",
      material: "metal",
      size: { w: plug.w, h: plug.h, d: plug.d },
      position: {
        x,
        y: SOLO_PRINTER_FOOT.y + SUMUP_UP.y * (plug.h / 2) + SUMUP_OUT.y * (device.d / 2),
        z: z + SOLO_PRINTER_FOOT.z + SUMUP_UP.z * (plug.h / 2) + SUMUP_OUT.z * (device.d / 2),
      },
      tilt: -lean,
    },
    // its cable: out from under it to the left, back beside it, coiled behind it, the plug lying beside the coil
    ...sumupCable(x, z - d / 2, "solo-printer", [
      { x: 0, y: pads.h + cable.from.y + socket.h / 2, z: under },
      { x: beside + cable.bend, y: 0, z: under },
      { x: beside, y: 0, z: under - cable.bend },
      { x: beside, y: 0, z: 0 },
    ]),
  ];
}

/** Where the printer station's printer folds back: the axis across at its back's foot. */
export const SOLO_PRINTER_HINGE: Vec3 = {
  x: SOLO_PRINTER_AT.x,
  y: SOLO_PRINTER.pads.h + SOLO_PRINTER.fold.hinge.y,
  z: SOLO_PRINTER_AT.z + SOLO_PRINTER.fold.hinge.z,
};

/**
 * How far the station's printer is folded back while the device is taken
 * out: folded back first, to let the device slide up, and up again at the
 * end. Starts and ends gently.
 *
 * @param progress - 0 the device in the station, 1 lying beside it
 * @returns the angle about the axis across at {@link SOLO_PRINTER_HINGE} (radians, its top going back)
 */
export function soloPrinterFold(progress: number): number {
  const { angle, until, backFrom } = SOLO_PRINTER.fold;
  const s = Math.min(1, Math.max(0, progress / until)) * Math.min(1, Math.max(0, (1 - progress) / (1 - backFrom)));
  return -angle * s * s * (HOLDER_MOVE.ease - 2 * s);
}

/** The middle of the SumUp device as it lies in the printer station: the 3D view turns it about this when it is taken out. */
export const PRINTER_TERMINAL_MIDDLE: Vec3 = {
  x: SOLO_PRINTER_AT.x,
  y: SOLO_PRINTER_FOOT.y + (SUMUP_UP.y * SUMUP.device.h) / 2 + (SUMUP_OUT.y * SUMUP.device.d) / 2,
  z: SOLO_PRINTER_AT.z + SOLO_PRINTER_FOOT.z + (SUMUP_UP.z * SUMUP.device.h) / 2 + (SUMUP_OUT.z * SUMUP.device.d) / 2,
};

/**
 * Where the SumUp device is on its way out of the printer station, as the 3D
 * view's group (round {@link PRINTER_TERMINAL_MIDDLE}) places it: lifted out
 * station once its printer is folded back (see {@link soloPrinterFold}):
 * pushed up its slope, lifted off, then carried in an arc to the left and
 * laid flat on the floor beside the station, its screen up.
 *
 * @param progress - 0 in the station, 1 lying beside it
 * @returns how far it is tilted on (radians, about the axis across) and where its middle is
 */
export function printerTerminalPose(progress: number): { tilt: number; middle: Vec3 } {
  const { device, taken } = SUMUP;
  return soloPose(
    progress,
    PRINTER_TERMINAL_MIDDLE,
    taken.slide,
    {
      x: SOLO_PRINTER_AT.x - SOLO_PRINTER.w / 2 - SOLO_PRINTER.taken.gap - device.w / 2,
      y: device.d / 2,
      z: SOLO_PRINTER_AT.z,
    },
    SOLO_PRINTER.taken,
  );
}

/**
 * The second SumUp Solo in its printer station, behind the first one: the
 * station's parts (`solo-printer-...`) and the device's
 * (`solo-printer-device...`, `solo-printer-screen`), which a click takes out.
 * Kept apart from {@link BOX_PARTS}: the 3D view draws it only with the debug
 * tools.
 */
export const SOLO_PRINTER_PARTS: readonly BoxPart[] = [
  ...soloPrinterStation(),
  ...sumupDevice(SOLO_PRINTER_AT.x, "solo-printer", {
    y: SOLO_PRINTER_FOOT.y,
    z: SOLO_PRINTER_AT.z + SOLO_PRINTER_FOOT.z,
  }).map((part): BoxPart => ({ ...part, movesWithPrinterTerminal: true, toggles: { device: "printerTerminal" } })),
];

/**
 * The monitor's folding stand: base plate on the drawer, the lower hinge on
 * it, the arm up to the upper hinge, the bracket and the VESA plate on the
 * monitor's back.
 *
 * @param plateAt - the middle of the VESA plate on the monitor's back
 * @param prefix - what its parts' names begin with
 * @param kind - which monitor it holds: its upper parts are shown with that one only
 * @returns the parts; for the monitor with the PC built in only the upper ones (the foot is the same)
 */
function monitorStand(
  plateAt: Vec3 = MONITOR_STAND_PLATE,
  prefix = "monitor-stand",
  kind: NonNullable<BoxPart["monitorKind"]> = "plain",
): BoxPart[] {
  const { plate, sheet, bracket, leg, pin, block, gap, base } = MONITOR_STAND;
  const t = MONITOR.tilt;
  // the plate's directions: up along it, and out of its back
  const up = { y: Math.cos(t), z: Math.sin(t) };
  const out = { y: Math.sin(t), z: -Math.cos(t) };
  const at = (along: number, behind: number): { y: number; z: number } => ({
    y: plateAt.y + up.y * along + out.y * behind,
    z: plateAt.z + up.z * along + out.z * behind,
  });
  const upper = at(-(plate / 2 + bracket.below - pin.radius), sheet / 2 + bracket.out);
  const baseTop = DRAWER_TOP + base.h;
  const rollsFront = INNER_FRONT_WALL + BOARD + INTERIOR.rolls / 2 + SPARE_ROLLS.length / 2;
  const lower = { y: baseTop + pin.radius + sheet, z: rollsFront + gap + block.d / 2 };
  const bracketMid = at(-(plate / 2 + (bracket.below - bracket.over) / 2), sheet);
  // the arm: a straight strip from the lower pin to the upper one
  const d = { y: upper.y - lower.y, z: upper.z - lower.z };
  const len = Math.hypot(d.y, d.z);
  const side = { y: d.z / len, z: -d.y / len };
  const line = [lower, { y: upper.y, z: upper.z }];
  const half = leg.thick / 2;
  const outline = [
    ...line.map((p) => ({ z: p.z + side.z * half, y: p.y + side.y * half })),
    ...line.reverse().map((p) => ({ z: p.z - side.z * half, y: p.y - side.y * half })),
  ];
  const foot: BoxPart[] = [
    {
      kind: "flat",
      name: "monitor-stand-base",
      material: "black",
      thickness: base.h,
      outline: [
        { x: -base.back / 2, z: -base.d / 2 },
        { x: base.back / 2, z: -base.d / 2 },
        { x: base.front / 2, z: base.d / 2 },
        { x: -base.front / 2, z: base.d / 2 },
      ],
      rounding: base.rounding,
      position: { x: 0, y: DRAWER_TOP + base.h / 2, z: MONITOR_FOOT_Z },
    },
    {
      name: "monitor-stand-hinge-lower",
      material: "black",
      size: { w: block.w, h: lower.y - baseTop, d: block.d },
      position: { x: 0, y: (lower.y + baseTop) / 2, z: lower.z },
    },
    {
      kind: "cylinder",
      name: "monitor-stand-hinge-lower-pin",
      material: "charcoal",
      axis: "x",
      radius: pin.radius,
      length: pin.w,
      position: { x: 0, y: lower.y, z: lower.z },
    },
  ];
  const upperParts: BoxPart[] = [
    {
      kind: "profile",
      monitorKind: kind,
      name: `${prefix}-leg`,
      material: "black",
      thickness: leg.w,
      outline,
      position: { x: 0, y: 0, z: 0 },
    },
    {
      kind: "cylinder",
      monitorKind: kind,
      name: `${prefix}-hinge-upper`,
      material: "charcoal",
      axis: "x",
      radius: pin.radius,
      length: pin.w,
      position: { x: 0, ...upper },
    },
    {
      monitorKind: kind,
      name: `${prefix}-bracket`,
      material: "black",
      size: { w: bracket.w, h: bracket.below + bracket.over, d: sheet },
      position: { x: 0, ...bracketMid },
      tilt: t,
    },
    {
      monitorKind: kind,
      name: `${prefix}-plate`,
      material: "black",
      size: { w: plate, h: plate, d: sheet },
      position: plateAt,
      tilt: t,
    },
  ];
  return kind === "plain" ? [...foot, ...upperParts] : upperParts;
}
/** Centre of the customer display head. */
const DISPLAY_HEAD: Vec3 = { x: DISPLAY.x, y: WALL_TOP + BOARD + DISPLAY.base.h + DISPLAY.head.lift, z: DISPLAY.z };

/**
 * A point on the customer side of the tilted display head: moved along the
 * head towards its top edge, then out of its back face.
 *
 * @param up - distance along the head from its centre (positive = towards the top edge)
 * @param depth - thickness of the part laid onto the face
 * @param under - thickness of what already lies on the face below it (default none; negative: sunk into the head)
 * @returns the centre of that part
 */
function onDisplayFace(up: number, depth: number, under = 0): Vec3 {
  const centre = {
    x: DISPLAY_HEAD.x,
    y: DISPLAY_HEAD.y + up * Math.cos(DISPLAY.tilt),
    z: DISPLAY_HEAD.z + up * Math.sin(DISPLAY.tilt),
  };
  return alongNormal(centre, DISPLAY.tilt, -(DISPLAY.head.d / 2 + under + depth / 2 + FACE_GAP));
}

/**
 * Round hole in the right side wall where the power cable leaves the box
 * (about halfway along the wall, above the slots). The printer holder's side
 * board covers more than its upper half. `fromBack` is the distance of its
 * centre from the back, `aboveBoard` how far its centre lies above the side
 * board's lower edge.
 */
const POWER_HOLE_PLAN = { radius: 1.75, fromBack: 24, aboveBoard: 0.3, segments: 24 };
/** Centre of the power cable hole in the side view. */
const POWER_HOLE_CENTRE: SidePoint = {
  z: BACK + POWER_HOLE_PLAN.fromBack,
  y: HOLDER_BOARD_BOTTOM + POWER_HOLE_PLAN.aboveBoard,
};
/** Outline of the power cable hole in the side view. */
const POWER_HOLE: SidePoint[] = Array.from({ length: POWER_HOLE_PLAN.segments }, (_, i) => {
  const angle = (i / POWER_HOLE_PLAN.segments) * 2 * Math.PI;
  return {
    z: POWER_HOLE_CENTRE.z + POWER_HOLE_PLAN.radius * Math.cos(angle),
    y: POWER_HOLE_CENTRE.y + POWER_HOLE_PLAN.radius * Math.sin(angle),
  };
});

/**
 * The power cable (a normal black mains cable, 2.8 m long) and its plug: out of
 * the lower part of the hole (below the printer holder's board), down to the
 * floor beside the box, coiled up there in equal turns lying on top of each
 * other, the top end led down to an angled German mains plug (type F) lying on
 * its side on the floor. `coil` gives the coil's centre (x, z), radius and
 * number of turns; `plug` the angled plug (cm): round head, the hood
 * (outline in {@link PLUG_HOOD}), the cable exit (`u` back from the face, `v`
 * sideways), the ribbed strain relief, the pins and the earthing clips.
 */
const POWER_CABLE = {
  radius: 0.35,
  belowHole: 0.8,
  coil: { x: 37, z: 4, radius: 7.7, turns: 5, stepDegrees: 20 },
  plug: {
    x: 33.5,
    front: -16.25,
    radius: 1.85,
    head: { rim: 0.35, chamfer: 0.15, step: 0.07, length: 3 },
    hood: { h: 2.6, rounding: 0.6, seam: 0.06, seamOut: 0.03 },
    pocket: { w: 1, h: 0.06, d: 2.4, from: 0.2 },
    exit: { u: 3.45, v: 3.4 },
    relief: { base: 0.75, start: 0.15, ribs: 9, step: 0.18, high: 0.62, low: 0.52, end: 0.45, length: 1.75 },
    pin: { radius: 0.24, length: 1.9, spacing: 1.9 },
    earth: { w: 0.7, h: 0.12, d: 1, from: 0.2, inset: 0.13 },
  },
};

/**
 * Outline of the plug's hood seen from its side (traced from the product
 * photo), in cm: `u` back from the head's face along the pins, `v` across
 * towards the cable. It only sits at the back end of the long round head, no
 * higher than the head, with a nearly straight back edge and rounded corners,
 * and reaches below the head to the cable exit.
 */
const PLUG_HOOD: { u: number; v: number }[] = [
  { u: 2.5, v: -1.7 },
  { u: 3.4, v: -1.82 },
  { u: 3.9, v: -1.6 },
  { u: 4.25, v: -1.15 },
  { u: 4.4, v: -0.4 },
  { u: 4.4, v: 1.6 },
  { u: 4.25, v: 2.4 },
  { u: 3.95, v: 3 },
  { u: 3.9, v: 3.4 },
  { u: 3, v: 3.4 },
  { u: 2.95, v: 2.9 },
  { u: 2.7, v: 2.3 },
  { u: 2.5, v: 1.7 },
];

/** Middle of the hood's outline along the pins, the seam is pushed out from there. */
const PLUG_HOOD_CENTRE = {
  u: (Math.min(...PLUG_HOOD.map((p) => p.u)) + Math.max(...PLUG_HOOD.map((p) => p.u))) / 2,
};
/** Height of the plug's axis above the floor: it lies on the rim of its face. */
const PLUG_Y = POWER_CABLE.plug.radius;
/** Where the cable leaves the plug's hood (the strain relief starts there). */
const PLUG_EXIT: Vec3 = {
  x: POWER_CABLE.plug.x + POWER_CABLE.plug.exit.v,
  y: PLUG_Y,
  z: POWER_CABLE.plug.front + POWER_CABLE.plug.exit.u,
};
/** End of the plug's strain relief, where the cable goes in. */
const PLUG_CABLE_END: Vec3 = { ...PLUG_EXIT, x: PLUG_EXIT.x + POWER_CABLE.plug.relief.length };

/**
 * The angled mains plug, like the product photo: round head with chamfered
 * rim, the curved hood behind it, the ribbed strain relief at a right angle,
 * the earthing clips on the head's sides and the two pins.
 *
 * @param at - where it lies: the middle of its face (lying on its side like on the floor)
 * @returns the plug's parts
 */
function powerPlug(at: Vec3 = { x: POWER_CABLE.plug.x, y: PLUG_Y, z: POWER_CABLE.plug.front }): BoxPart[] {
  const { radius, head, hood, pocket, relief, pin, earth, exit } = POWER_CABLE.plug;
  const { x, y: PLUG_Y, z: front } = at;
  const PLUG_EXIT: Vec3 = { x: x + exit.v, y: PLUG_Y, z: front + exit.u };
  return [
    {
      kind: "lathe",
      name: "power-plug",
      material: "black",
      // Long round head: the face's rim, a small step behind it, then the head up to the hood
      profile: [
        { r: 0, along: 0 },
        { r: radius - head.chamfer, along: 0 },
        { r: radius, along: head.chamfer },
        { r: radius, along: head.rim },
        { r: radius - head.step, along: head.rim + head.step },
        { r: radius - head.step, along: head.length - head.chamfer },
        { r: radius - head.chamfer, along: head.length },
        { r: 0, along: head.length },
      ],
      position: { x, y: PLUG_Y, z: front },
    },
    {
      kind: "flat",
      name: "power-plug-body",
      material: "black",
      thickness: hood.h,
      outline: PLUG_HOOD.map((p) => ({ x: p.v, z: p.u })),
      position: { x, y: PLUG_Y, z: front },
      rounding: hood.rounding,
    },
    // Seam where the hood's two halves meet, all round its edge
    {
      kind: "flat",
      name: "power-plug-seam",
      material: "charcoal",
      thickness: hood.seam,
      outline: PLUG_HOOD.map((p) => {
        const d = Math.hypot(p.v, p.u - PLUG_HOOD_CENTRE.u) || 1;
        return {
          x: p.v + (p.v / d) * hood.seamOut,
          z: p.u + ((p.u - PLUG_HOOD_CENTRE.u) / d) * hood.seamOut,
        };
      }),
      position: { x, y: PLUG_Y, z: front },
    },
    // Pockets on the head's sides, across from the pins, in which the earthing clips sit
    ...[-1, 1].map((side, i): BoxPart => ({
      name: `power-plug-pocket-${i + 1}`,
      material: "charcoal",
      size: { w: pocket.h, h: pocket.w, d: pocket.d },
      position: { x: x + side * (radius - pocket.h / 2), y: PLUG_Y, z: front + pocket.from + pocket.d / 2 },
    })),
    {
      kind: "lathe",
      name: "power-plug-relief",
      material: "black",
      axis: "x",
      profile: [
        { r: 0, along: 0 },
        { r: relief.base, along: 0 },
        // corrugated sleeve
        ...Array.from({ length: relief.ribs }, (_, i) => ({
          r: i % 2 === 0 ? relief.high : relief.low,
          along: relief.start + i * relief.step,
        })),
        { r: relief.end, along: relief.length },
        { r: 0, along: relief.length },
      ],
      position: PLUG_EXIT,
    },
    ...[-1, 1].map((side, i): BoxPart => ({
      name: `power-plug-earth-${i + 1}`,
      material: "metal",
      size: { w: earth.h, h: earth.w, d: earth.d },
      position: { x: x + side * (radius - earth.inset), y: PLUG_Y, z: front + earth.from + earth.d / 2 },
    })),
    ...[-1, 1].map((side, i): BoxPart => ({
      kind: "cylinder",
      name: `power-plug-pin-${i + 1}`,
      material: "metal",
      radius: pin.radius,
      length: pin.length,
      // the two pins stand one above the other (the plug lies on its side)
      position: { x, y: PLUG_Y + (side * pin.spacing) / 2, z: front - pin.length / 2 },
    })),
  ];
}

/** Path of the power cable, from inside the box to the back of the plug. */
const POWER_CABLE_PATH: Vec3[] = (() => {
  const { radius, belowHole, coil } = POWER_CABLE;
  const y = POWER_HOLE_CENTRE.y - belowHole;
  const z = POWER_HOLE_CENTRE.z;
  // Distances (cm) of the way down to the floor and of the lead back over the turns
  const down = { out: 0.5, bendX: 2.7, bendY: 10, lowX: 4.7, lowY: 3, step: 1 };
  const steps = (coil.turns * 2 * DEGREES_PER_HALF_TURN) / coil.stepDegrees;
  // Equal turns lying on top of each other: each turn one cable thickness higher, the lowest on the floor
  const spiral = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI + (i / steps) * coil.turns * 2 * Math.PI;
    const height = radius + (i / steps) * coil.turns * 2 * radius;
    return { x: coil.x + coil.radius * Math.cos(angle), y: height, z: coil.z + coil.radius * Math.sin(angle) };
  });
  const top = spiral[spiral.length - 1];
  // From the top turn down beside the coil (cm)
  const off = { aside: 0.3, drop: 0.8, back: 3, out: 1, low: 1.2, away: 8 };
  // Into the plug's strain relief, from beyond its end
  const toPlug = { past: 2, aside: 1.5 };
  return [
    { x: SIDE_X - BOARD / 2 - down.out, y, z },
    { x: RIGHT_OUTSIDE + down.out, y, z },
    { x: RIGHT_OUTSIDE + down.bendX, y: down.bendY, z: z + down.out },
    { x: RIGHT_OUTSIDE + down.lowX, y: down.lowY, z: z + down.step + down.out },
    ...spiral,
    // the top end comes down beside the coil and goes to the plug
    { x: top.x + off.aside, y: top.y - off.drop, z: top.z - off.back },
    { x: top.x + off.out, y: off.low, z: top.z - off.away },
    { x: PLUG_CABLE_END.x + toPlug.past, y: radius, z: PLUG_CABLE_END.z + toPlug.aside },
    { x: PLUG_CABLE_END.x + down.out, y: PLUG_CABLE_END.y, z: PLUG_CABLE_END.z },
    PLUG_CABLE_END,
  ];
})();

/**
 * Marks the power cable's parts: shown while it is out or while it is stowed,
 * and clicked (with the lid open) to stow it or take it out.
 *
 * @param state - out or stowed
 * @param parts - the parts
 * @returns the same parts, marked
 */
function powerCableAs(state: "out" | "stowed", parts: BoxPart[]): BoxPart[] {
  return parts.map((part) => ({ ...part, cable: state, toggles: { device: "cable", needs: "lid" } }));
}

/** Where across the lid's chain hangs: about in the middle (from the photo, cm). */
const CHAIN_X = 0;

/**
 * Tells whether a point lies inside the tilted monitor's frame.
 *
 * @param p - the point
 * @returns true if it is inside
 */
function insideMonitor(p: Vec3): boolean {
  const t = MONITOR.tilt;
  const dy = p.y - MONITOR_CENTER.y;
  const dz = p.z - MONITOR_CENTER.z;
  const along = dy * Math.cos(t) + dz * Math.sin(t);
  const across = -dy * Math.sin(t) + dz * Math.cos(t);
  return (
    Math.abs(p.x - MONITOR_CENTER.x) < MONITOR.w / 2 &&
    Math.abs(along) < MONITOR.h / 2 &&
    Math.abs(across) < MONITOR.d / 2
  );
}

/**
 * The power cable stowed in the box (cm). It stays in its hole: from there it
 * runs outside along the right wall, under the printer holder's board, up to
 * the wall's slanted front edge (`wrap`: how far up along it), round that edge
 * and in through the gap between the monitor and the wall (`inside` behind
 * the front), back to where the two paper rolls are missing on the right of
 * the upper row. There it is wound in wide loops lying on the lower rolls:
 * straight runs from side to side, against the board at the back and
 * `monitorGap` short of the monitor at the front, joined by half circles
 * across the whole gap, each turn on the one before. It is wound as high as
 * lets the plug, lying on top, end `topGap` below the top edge of the wood,
 * or lower where its hood would reach into the back of the slanted monitor
 * (`lower`: in steps of that many turns);
 * the runs are as long as makes up the cable's length. The plug's pins point
 * towards the board.
 */
const STOWED_CABLE = {
  monitorGap: 0.1,
  topGap: 1,
  lower: 0.25,
  pinsOff: 0.1,
  underHolder: 1.5,
  wrap: 0.5,
  inside: 3,
  back: 4,
  loopSamples: 48,
  run: { min: 0.5, steps: 40 },
};

/**
 * Length of a path through its points.
 *
 * @param points - the points, in order
 * @returns the summed straight distances between them
 */
function pathLength(points: Vec3[]): number {
  return points
    .slice(1)
    .reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y, p.z - points[i].z), 0);
}

/**
 * The stowed cable's way from its hole to the pile: outside along the right
 * wall, round its slanted front edge, in beside the monitor.
 *
 * @param first - where the pile's first run starts
 * @returns the points, from inside the hole
 */
function stowedCableLead(first: Vec3): Vec3[] {
  const { underHolder, wrap, inside, back } = STOWED_CABLE;
  const r = POWER_CABLE.radius;
  const [hole, out] = POWER_CABLE_PATH;
  const face = RIGHT_OUTSIDE + r;
  // the slanted front edge of the side wall, and its outward direction (front and up)
  const foot = SLOPE_FOOT;
  const topFront = { z: BACK + SIDE_FLAT_TOP, y: WALL_TOP };
  const len = Math.hypot(topFront.z - foot.z, topFront.y - foot.y);
  const along = { z: (topFront.z - foot.z) / len, y: (topFront.y - foot.y) / len };
  const normal = { z: along.y, y: -along.z };
  const edge = { z: foot.z + (topFront.z - foot.z) * wrap, y: foot.y + (topFront.y - foot.y) * wrap };
  const at = (x: number, off: number): Vec3 => ({ x, y: edge.y + normal.y * off, z: edge.z + normal.z * off });
  // in the gap between the monitor's side and the wall
  const gapX = (MONITOR.w / 2 + SIDE_X - BOARD / 2) / 2;
  return [
    hole,
    // (bent tightly out of the hole, to lie against the wall: the dust cover goes over it)
    { ...out, x: face },
    { x: face, y: out.y, z: HOLDER_SIDE_FRONT + underHolder },
    // up the outside of the wall to just below the edge
    at(face, -1),
    // round the edge, lying on it
    at(face, r),
    at(RIGHT_OUTSIDE - BOARD / 2, r),
    at(SIDE_X - BOARD / 2 - r, r),
    at(gapX, r),
    // in beside the monitor, then back to the pile
    at(gapX, -inside),
    { x: gapX, y: first.y + 2 * r, z: first.z + back },
    { x: gapX, y: first.y, z: first.z + r },
  ];
}

/**
 * The stowed cable's loops: a stadium (straight runs along x joined by half
 * circles across the gap), wound upwards from its front right corner.
 *
 * @param run - length of the straight runs
 * @param turns - how many times round
 * @returns the points along it
 */
function stowedCableLoops(run: number, turns: number): Vec3[] {
  const r = POWER_CABLE.radius;
  const back = INNER_FRONT_WALL + BOARD + r;
  const front = MONITOR_REAR_Z - STOWED_CABLE.monitorGap - r;
  const bend = (front - back) / 2;
  const middleZ = (front + back) / 2;
  // in the middle of the room right of the upper rolls
  const { lower, upper, spacing, radius } = SPARE_ROLLS;
  const lastUpper = (upper - 1 - (lower - 1) / 2) * spacing + radius;
  const middleX = (lastUpper + SIDE_X - BOARD / 2) / 2;
  const left = middleX - run / 2;
  const right = middleX + run / 2;
  const loop = 2 * run + 2 * Math.PI * bend;
  const onRolls = ROLLS_FLOOR + 2 * radius + r;
  const count = Math.ceil(turns * STOWED_CABLE.loopSamples);
  return Array.from({ length: count + 1 }, (_, i) => {
    const s = (turns * loop * i) / count;
    const y = onRolls + (s / loop) * 2 * r;
    let t = s % loop;
    if (t < run) return { x: right - t, y, z: front };
    t -= run;
    if (t < Math.PI * bend) {
      const a = t / bend;
      return { x: left - bend * Math.sin(a), y, z: middleZ + bend * Math.cos(a) };
    }
    t -= Math.PI * bend;
    if (t < run) return { x: left + t, y, z: back };
    const a = (t - run) / bend;
    return { x: right + bend * Math.sin(a), y, z: middleZ - bend * Math.cos(a) };
  });
}

/**
 * Where the plug lies on top of the stowed cable: as low as it goes without
 * any of its parts sinking into the cable below.
 *
 * @param x - middle of its face (across)
 * @param z - its face (the pins point towards the board)
 * @param cable - the cable's points
 * @returns the middle of its face
 */
function plugOnCable(x: number, z: number, cable: Vec3[]): Vec3 {
  const r = POWER_CABLE.radius;
  const rollsTop = ROLLS_FLOOR + 2 * SPARE_ROLLS.radius;
  // each part's lowest point relative to the plug's axis, and the cable under it
  const y = powerPlug({ x, y: 0, z }).reduce((high, part) => {
    const b = partBounds(part);
    const under = cable.filter((p) => p.x > b.min.x - r && p.x < b.max.x + r && p.z > b.min.z - r && p.z < b.max.z + r);
    return Math.max(high, rollsTop - b.min.y, ...under.map((p) => p.y + r - b.min.y));
  }, 0);
  return { x, y, z };
}

/**
 * The stowed power cable and its plug: as long as the cable that is out.
 *
 * @returns the cable's path, and where the plug lies
 */
function stowedCable(): { points: Vec3[]; plug: Vec3 } {
  const { topGap, pinsOff, run } = STOWED_CABLE;
  const r = POWER_CABLE.radius;
  const { radius, exit, relief, pin } = POWER_CABLE.plug;
  const reach = exit.v + relief.length;
  // as many turns as let the plug on top end just below the top edge of the wood
  const onRolls = ROLLS_FLOOR + 2 * SPARE_ROLLS.radius + r;
  const highest = (WALL_TOP - topGap - 2 * radius - r - onRolls) / (2 * r);
  const faceZ = INNER_FRONT_WALL + BOARD + pin.length + pinsOff;
  const lead = { aside: 1.2, in: 0.5 };
  const wholeFor = (length: number): { points: Vec3[]; plug: Vec3 } => {
    // as many turns as let the plug on top stay clear of the monitor
    let turns = highest;
    let loops = stowedCableLoops(length, turns);
    const clear = (plug: Vec3): boolean =>
      powerPlug(plug).every((part) => {
        const b = partBounds(part);
        return [b.min.x, b.max.x].every((x) =>
          [b.min.y, b.max.y].every((y) => [b.min.z, b.max.z].every((z) => !insideMonitor({ x, y, z }))),
        );
      });
    const plugAt = (cable: Vec3[]): Vec3 => {
      const xs = cable.map((p) => p.x);
      return plugOnCable((Math.min(...xs) + Math.max(...xs)) / 2 - (reach - radius) / 2, faceZ, cable);
    };
    while (!clear(plugAt(loops)) && turns > STOWED_CABLE.lower) {
      turns -= STOWED_CABLE.lower;
      loops = stowedCableLoops(length, turns);
    }
    // the plug over the middle of the loops
    const plug = plugAt(loops);
    const cableEnd: Vec3 = { x: plug.x + reach, y: plug.y, z: plug.z + exit.u };
    const last = loops[loops.length - 1];
    return {
      points: [
        ...stowedCableLead(loops[0]),
        ...loops,
        // from the top of the loops to the plug's cable end, coming in from beside it
        { x: cableEnd.x + lead.aside, y: (last.y + cableEnd.y) / 2 + r, z: (last.z + cableEnd.z) / 2 },
        { x: cableEnd.x + lead.in, y: cableEnd.y, z: cableEnd.z },
        cableEnd,
      ],
      plug,
    };
  };
  // the runs as long as makes up the cable's length, at most as long as the room allows
  const target = pathLength(POWER_CABLE_PATH);
  const { lower, upper, spacing } = SPARE_ROLLS;
  const room = SIDE_X - BOARD / 2 - ((upper - 1 - (lower - 1) / 2) * spacing + SPARE_ROLLS.radius);
  const bend = (MONITOR_REAR_Z - STOWED_CABLE.monitorGap - r - (INNER_FRONT_WALL + BOARD + r)) / 2;
  let lo = run.min;
  let hi = room - 2 * (bend + r);
  for (let i = 0; i < run.steps; i++) {
    const mid = (lo + hi) / 2;
    if (pathLength(wholeFor(mid).points) < target) lo = mid;
    else hi = mid;
  }
  return wholeFor((lo + hi) / 2);
}

/**
 * The power cable stowed in the box and its plug, named like the cable that is out with "stowed-" in front.
 *
 * @returns the parts
 */
function stowedPowerCable(): BoxPart[] {
  const { points, plug } = stowedCable();
  const parts: BoxPart[] = [
    {
      kind: "tube",
      name: "power-cable",
      material: "black",
      radius: POWER_CABLE.radius,
      points,
      position: { x: 0, y: 0, z: 0 },
    },
    ...powerPlug(plug),
  ];
  return parts.map((part) => ({ ...part, name: `stowed-${part.name}` }));
}

/**
 * Marks parts of the customer display as standing on the lid.
 *
 * @param parts - the parts
 * @returns the same parts, marked
 */
function onLid(parts: BoxPart[]): BoxPart[] {
  return parts.map((part) => ({ ...part, display: "lid" }));
}

/**
 * The customer display's parts on the lid.
 *
 * @returns the parts
 */
function displayOnLid(): BoxPart[] {
  const { base, neck, head, bezel, face, label, wheel } = DISPLAY;
  const baseZ = DISPLAY.z + base.back;
  const baseTop = LID_TOP + base.h;
  const side = DISPLAY.x + base.w / 2;
  const [cos, sin] = [Math.cos(DISPLAY.tilt), Math.sin(DISPLAY.tilt)];
  // a spot of the tilted head in the side view: `up` along it, `out` of it towards the cashier
  const onHead = (up: number, out: number): SidePoint => ({ z: up * sin + out * cos, y: up * cos - out * sin });
  const hingeAt = onHead(head.hinge.up, head.d / 2 + head.hinge.d / 2);
  // the opening on the customer side: its front edge and its floor, into the head
  const front = -head.d / 2;
  const floor = front + bezel.recess;
  const top = head.h / 2;
  const opening = { low: bezel.up - bezel.h / 2, high: bezel.up + bezel.h / 2, half: bezel.w / 2 };
  const window = {
    low: face.up - face.h / 2 - bezel.margin,
    high: face.up + face.h / 2 + bezel.margin,
    half: face.w / 2 + bezel.margin,
  };
  // the rim below the opening, and the same with the badge's pocket in it
  const below: [number, number][] = [
    [opening.low, front],
    [window.low, floor],
    [-top, floor],
    [-top, front],
  ];
  const pocket = {
    low: label.up - label.h / 2 - label.margin,
    high: label.up + label.h / 2 + label.margin,
    w: label.w + 2 * label.margin,
  };
  const withPocket: [number, number][] = [
    ...below,
    [pocket.low, front],
    [pocket.low, front + label.pocket],
    [pocket.high, front + label.pocket],
    [pocket.high, front],
  ];
  const beside = (head.w - pocket.w) / 2;
  const rims: { name: string; w: number; x: number; outline: [number, number][] }[] = [
    {
      name: "top",
      w: head.w,
      x: 0,
      outline: [
        [opening.high, front],
        [top, front],
        [top, floor],
        [window.high, floor],
      ],
    },
    { name: "bottom", w: pocket.w, x: 0, outline: withPocket },
    { name: "bottom-left", w: beside, x: -(pocket.w + beside) / 2, outline: below },
    { name: "bottom-right", w: beside, x: (pocket.w + beside) / 2, outline: below },
  ];
  // the neck seen from the side: the plate, the curve up, the hump's flat top
  const humpFront = -base.d / 2 + neck.hump.fromFront;
  const humpBack = humpFront + neck.hump.d;
  const curve = Array.from({ length: neck.hump.steps + 1 }, (_, i) => {
    const t = i / neck.hump.steps;
    return {
      z: humpBack + neck.hump.rise * (1 - t),
      y: neck.plate.h + ((neck.hump.h - neck.plate.h) * (1 - Math.cos(Math.PI * t))) / 2,
    };
  });
  const plateBack = base.d / 2 - neck.plate.fromBack;
  return onLid([
    {
      name: "display-base",
      material: "black",
      size: { w: base.w, h: base.h, d: base.d },
      rounding: base.rounding,
      position: { x: DISPLAY.x, y: LID_TOP + base.h / 2, z: baseZ },
    },
    // (the wedge at the foot of its customer side, under the badge and as wide)
    {
      kind: "profile",
      name: "display-toe",
      material: "black",
      thickness: label.w,
      outline: [
        { z: 0, y: 0 },
        { z: 0, y: base.toe.h },
        { z: -base.toe.out, y: base.toe.nose },
        { z: -base.toe.out, y: 0 },
      ],
      position: { x: DISPLAY.x, y: LID_TOP, z: baseZ - base.d / 2 },
    },
    {
      kind: "profile",
      name: "display-neck",
      material: "black",
      thickness: neck.w,
      outline: [
        { z: plateBack, y: 0 },
        { z: plateBack, y: neck.plate.h },
        ...curve,
        { z: humpFront, y: neck.hump.h },
        { z: humpFront, y: 0 },
      ],
      position: { x: DISPLAY.x, y: baseTop, z: baseZ },
    },
    // the head: its body behind the sunk-in window, and the rim round that
    {
      name: "display-head",
      material: "black",
      size: { w: head.w, h: head.h, d: head.d - bezel.recess },
      rounding: head.rounding,
      position: alongNormal(DISPLAY_HEAD, DISPLAY.tilt, bezel.recess / 2),
      tilt: DISPLAY.tilt,
    },
    ...rims.map(({ name, w, x, outline }): BoxPart => ({
      kind: "profile",
      name: `display-rim-${name}`,
      material: "black",
      thickness: w,
      outline: outline.map(([up, out]) => onHead(up, out)),
      position: { ...DISPLAY_HEAD, x: DISPLAY_HEAD.x + x },
    })),
    // (the rim beside the opening: slanting in across the head, so cut out as seen along it)
    ...[
      { name: "left", turn: -1 },
      { name: "right", turn: 1 },
    ].map(({ name, turn }): BoxPart => ({
      kind: "flat",
      name: `display-rim-${name}`,
      material: "black",
      thickness: head.h,
      outline: [
        { x: (turn * head.w) / 2, z: front },
        { x: turn * opening.half, z: front },
        { x: turn * window.half, z: floor },
        { x: (turn * head.w) / 2, z: floor },
      ],
      position: DISPLAY_HEAD,
      tilt: DISPLAY.tilt,
    })),
    {
      name: "display-hinge",
      material: "black",
      size: { w: head.hinge.w, h: head.hinge.h, d: head.hinge.d },
      position: { x: DISPLAY_HEAD.x, y: DISPLAY_HEAD.y + hingeAt.y, z: DISPLAY_HEAD.z + hingeAt.z },
      tilt: DISPLAY.tilt,
    },
    {
      name: "display-face",
      material: "customerDisplay",
      size: { w: face.w, h: face.h, d: bezel.sheet },
      position: onDisplayFace(face.up, bezel.sheet, -bezel.recess),
      tilt: DISPLAY.tilt,
    },
    {
      name: "display-label",
      material: "bixolonLabel",
      size: { w: label.w, h: label.h, d: bezel.sheet },
      position: onDisplayFace(label.up, bezel.sheet, -label.pocket),
      tilt: DISPLAY.tilt,
    },
    {
      name: "display-wheel-recess",
      material: "rubber",
      size: { w: FACE_DEPTH, h: wheel.recess.h, d: wheel.recess.d },
      position: { x: side + FACE_DEPTH / 2, y: LID_TOP + wheel.above, z: baseZ - wheel.fromMiddle },
    },
    {
      kind: "cylinder",
      name: "display-wheel",
      material: "charcoal",
      axis: "x",
      radius: wheel.radius,
      length: wheel.length,
      position: { x: side + wheel.out - wheel.length / 2, y: LID_TOP + wheel.above, z: baseZ - wheel.fromMiddle },
    },
  ]);
}

/** The customer display's parts on the lid. */
const DISPLAY_ON_LID: BoxPart[] = displayOnLid();

/** Play beside the cable sleeve where it passes the stowed printer holder (cm). */
const STOW_PLAY = 0.1;
/** Length of the room on the right, from the divider to the right wall (measured, cm). */
const ROOM_LENGTH = 18.5;
/**
 * Gap between the divider and the stowed printer holder's back end, where the
 * cable sleeve passes it: the sleeve and a millimeter (cm).
 */
const STOW_SLEEVE_GAP = 2 * CABLE_SLEEVE_RADIUS + STOW_PLAY;
/**
 * The Intel NUC 11 Essential (NUC11ATK), measured and from photos of all
 * its sides (cm), as it lies: `w` wide, `h` high,
 * `d` deep. Its housing is a hollow shell with walls `wall` thick and rounded
 * upright edges (`corner`, drawn in `arcSteps`); on it the `lid`, `h` thick,
 * over a narrow `seam` (`h` high, set `in`); inside, the `board` (`h` thick,
 * `lift` above the floor, `gap` off the walls). Under it (photo `Unten.JPG`), each `u` and `w` from the
 * middle: a cross-head `screw` in every corner (`radius`, `h` proud, its cross
 * `cross` long, `slot` wide and a `print` thick), beside each a rubber nub (`feet`: `radius`, `h`),
 * towards the middle four `ties` - long round openings (`u` x `w`, drawn with
 * `arcSteps` a half round) with a `bridge` across, to pass a cable tie
 * through - and three `stickers` without their print (`u` x `w`, their
 * middles `at`, a `print` thick): a black, a white and a grey one.
 */
const NUC = {
  w: 13.5,
  h: 3.5,
  d: 11.5,
  corner: 0.7,
  arcSteps: 6,
  wall: 0.2,
  board: { h: 0.1, lift: 0.05, gap: 0.05 },
  lid: { h: 0.3 },
  seam: { h: 0.06, in: 0.08 },
  screw: { radius: 0.28, h: 0.05, u: 5.7, w: 4.5, cross: 0.34, slot: 0.07, print: 0.01 },
  feet: { radius: 0.55, h: 0.1, u: 5.55, w: 3 },
  ties: { u: 3.05, w: 3.7, size: { u: 2.1, w: 1.25 }, bridge: 0.3, arcSteps: 8 },
  stickers: {
    print: 0.01,
    label: { u: 7.4, w: 4.8, at: { u: 0, w: 0 } },
    serial: { u: 3.1, w: 2.55, at: { u: 0.1, w: -3.85 } },
    approval: { u: 4.1, w: 1.8, at: { u: -0.1, w: 3.95 } },
  },
};

/**
 * Inside the box (cm, from the photo of the opened lid and as measured): no
 * floor board, the drawer is the bottom. The room on the right is `roomDepth`
 * deep from the back wall to a large board across the box and
 * {@link ROOM_LENGTH} long from a divider to the right wall: room for the printer with its
 * holder, stowed for transport turned a quarter turn, and the cable sleeve
 * beside it. Before that board, behind the slanted monitor, the spare paper
 * rolls (`rolls`: 58 mm wide, with a little play) lie. A mini PC (Intel NUC
 * 11 Essential, 135 x 115 x 36 mm) stands on edge on a wooden block at the far
 * left, its front panel facing up, and beside it a high shelf board on which
 * the customer display stands while the lid is open (the PC reaches higher,
 * its top `pc.belowTop` below the top edge of the walls, as measured); the shelf lies on the divider, flush with its outer face.
 * `shelf.above` is the shelf's height above the drawer.
 */
const INTERIOR = {
  roomDepth: 16.5,
  rolls: 5.8,
  shelf: { above: 12.7 },
  divider: { x: SIDE_X - BOARD - ROOM_LENGTH },
  // (the NUC standing on its back: its height across, its depth up, its width along)
  // (against the left wall: its rubber nubs touch it, so its housing is their height off it)
  pc: { w: NUC.h, h: NUC.d, d: NUC.w, gap: NUC.feet.h, fromBack: 0.8, belowTop: 4 },
  display: { x: -8, z: -11.5 },
};
/** Bottom of the room inside: the drawer's top (there is no floor board), on which the inside parts stand. */
const INNER_FLOOR_TOP = WALL_BOTTOM + DRAWER.h;
/** Back of the room inside: the back wall's inner face. */
const INNER_BACK = BACK + BOARD;
/** Rearmost point of the monitor (the top edge of its tilted frame). */
const MONITOR_REAR_Z =
  MONITOR_CENTER.z - (Math.abs(Math.sin(MONITOR.tilt)) * MONITOR.h + Math.abs(Math.cos(MONITOR.tilt)) * MONITOR.d) / 2;
/** Front of the room inside: the back face of the board towards the monitor (measured from the back wall). */
const INNER_FRONT_WALL = INNER_BACK + INTERIOR.roomDepth;
/**
 * The box's outside for what is laid over it (the dust cover): half its width,
 * its back and front, the lid's top, the slanted front edge of its side walls
 * (`slope`, in the side view), and the `room` on the right in which the
 * printer's holder is stowed (between the walls' inner faces, up to their top).
 */
export const BOX_OUTLINE = {
  halfWidth: BOX_WIDTH / 2,
  back: BACK,
  front: FRONT,
  top: LID_TOP,
  slope: { from: { z: BACK + SIDE_FLAT_TOP, y: WALL_TOP }, to: SLOPE_FOOT },
  room: {
    min: { x: INTERIOR.divider.x + BOARD / 2, y: INNER_FLOOR_TOP, z: INNER_BACK },
    max: { x: SIDE_X - BOARD / 2, y: WALL_TOP, z: INNER_FRONT_WALL },
  },
};
/**
 * Middle of the monitor stand's foot along the box: halfway between the board
 * towards the room and the narrow board in front, so it reaches about as far
 * into both.
 */
const MONITOR_FOOT_Z = (INNER_BACK + INTERIOR.roomDepth + BOARD + MIDDLE_FRONT - MIDDLE_DEPTH) / 2;
/**
 * Where the spare rolls lie: on the monitor stand's foot, which reaches back
 * under them, raised by the mains cable running under them to the power strip.
 */
const ROLLS_FLOOR = INNER_FLOOR_TOP + MONITOR_STAND.base.h + 2 * POWER_CABLE.radius;
/**
 * The notch in the underside of the board towards the monitor, which the
 * monitor stand's foot reaches into (`clearance` wider than the foot on each
 * side, `gap` higher), and the half circle up from the notch's middle the
 * power cable runs through (`cable` round, drawn with `steps` points).
 */
const INNER_FRONT_NOTCH = { clearance: 0.25, gap: 0.1, cable: 1.5, steps: 12 };

/** Top of the shelf board in the left part, on which the display stands. */
const INNER_SHELF_TOP = INNER_FLOOR_TOP + INTERIOR.shelf.above;

/**
 * Cross-section of the board towards the monitor (across and up from its
 * bottom middle): the notch in its underside for the monitor stand's foot,
 * the half circle up from the notch's middle for the power cable, and the
 * notches in its top edge for the stowed holder's brackets.
 *
 * @param h - its height
 * @param notches - the notches in its top edge, each from where to where across
 * @param depth - how deep they are
 * @returns the outline
 */
function innerFrontOutline(
  h: number,
  notches: { from: number; to: number }[],
  depth: number,
): { x: number; y: number }[] {
  const { clearance, gap, cable, steps } = INNER_FRONT_NOTCH;
  const half = MONITOR_STAND.base.back / 2 + clearance;
  const notch = MONITOR_STAND.base.h + gap;
  const arc = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI - (i / steps) * Math.PI;
    return { x: cable * Math.cos(angle), y: notch + cable * Math.sin(angle) };
  });
  return [
    { x: -INNER_WIDTH / 2, y: 0 },
    { x: -half, y: 0 },
    { x: -half, y: notch },
    ...arc,
    { x: half, y: notch },
    { x: half, y: 0 },
    { x: INNER_WIDTH / 2, y: 0 },
    { x: INNER_WIDTH / 2, y: h },
    // (the top edge runs from right to left)
    ...[...notches]
      .sort((a, b) => b.to - a.to)
      .flatMap(({ from, to }) => [
        { x: to, y: h },
        { x: to, y: h - depth },
        { x: from, y: h - depth },
        { x: from, y: h },
      ]),
    { x: -INNER_WIDTH / 2, y: h },
  ];
}

/**
 * How the printer's holder is stowed in the room on the right (for transport):
 * turned a quarter turn about the upright axis, its back end (with the
 * rental sign on it) {@link STOW_SLEEVE_GAP} from the divider (the cable
 * sleeve passes between), its side board against the back of the board towards the monitor,
 * the brackets hooked into that board's notches. A point (x, z) goes to
 * (z + offset.x, -x + offset.z), as the 3D view's group turned by `turn`.
 */
export const HOLDER_STOW = {
  turn: Math.PI / 2,
  // past the gap for the sleeve and the laminated rental sign on the back board's back
  offset: {
    x: INTERIOR.divider.x + BOARD / 2 + STOW_SLEEVE_GAP + LAMINATED_DEPTH - HOLDER_BACK,
    y: 0,
    z: INNER_FRONT_WALL + RIGHT_OUTSIDE,
  },
};

/**
 * Where a point of the printer's holder is once the holder is stowed.
 *
 * @param p - the point with the holder hanging on the box
 * @returns the point with the holder stowed
 */
export function stowedHolderPoint(p: Vec3): Vec3 {
  return { x: p.z + HOLDER_STOW.offset.x, y: p.y, z: -p.x + HOLDER_STOW.offset.z };
}

/**
 * Where a point of the customer display on the lid is once the display stands
 * inside: lowered onto the shelf, to the left, turned round.
 *
 * @param p - the point with the display on the lid
 * @returns the point with the display inside
 */
function displayInsidePoint(p: Vec3): Vec3 {
  const baseZ = DISPLAY.z + DISPLAY.base.back;
  return {
    x: p.x - DISPLAY.x + INTERIOR.display.x,
    y: p.y - LID_TOP + INNER_SHELF_TOP,
    z: INTERIOR.display.z - (p.z - baseZ),
  };
}

/**
 * The customer display's cable with the display inside (cm): out of its base
 * as on the lid, back past it and coiled up on the shelf behind it (`turns`
 * round, each lying on the one before, `gap` off the back wall and the base),
 * then over to the shelf's notch and down through it beside the cable sleeve,
 * as far down.
 */
const DISPLAY_CABLE_IN_BOX = { turns: 2, gap: 0.1, samples: 24 };

/**
 * The path of the customer display's cable with the display inside.
 *
 * @returns the points, from the display's base
 */
function displayCableInBoxPath(): Vec3[] {
  const { turns, gap, samples } = DISPLAY_CABLE_IN_BOX;
  const r = DISPLAY_CABLE_RADIUS;
  const onShelf = INNER_SHELF_TOP + r;
  const [start, out] = DISPLAY_CABLE_PATH.slice(0, 2).map(displayInsidePoint);
  const baseOnLid = DISPLAY_ON_LID.find((p) => p.name === "display-base");
  if (!baseOnLid) throw new Error("the display has no base");
  const base = partBounds(displayInside(baseOnLid));
  // the coil between the back wall and the base, under the display's middle
  const back = INNER_BACK + r + gap;
  const front = base.min.z - r - gap;
  const radius = (front - back) / 2;
  const centre = { x: (base.min.x + base.max.x) / 2, z: (front + back) / 2 };
  const steps = turns * samples;
  const coil = Array.from({ length: steps + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / samples;
    return {
      x: centre.x + radius * Math.cos(a),
      y: onShelf + (i / samples) * 2 * r,
      z: centre.z + radius * Math.sin(a),
    };
  });
  const top = coil[coil.length - 1];
  // down through the notch on the left of the sleeve, as far down as it goes
  const sleeveEnd = sleeveInside().slice(-1)[0];
  const x = SHELF_NOTCH.x - CABLE_SLEEVE_RADIUS - SHELF_NOTCH.beside / 2;
  return [
    start,
    { ...out, y: onShelf },
    { x: out.x, y: onShelf, z: centre.z },
    ...coil,
    { x: (top.x + x) / 2, y: top.y, z: (top.z + SHELF_NOTCH.z) / 2 },
    { x, y: onShelf, z: SHELF_NOTCH.z },
    { x, y: INNER_SHELF_TOP - BOARD / 2, z: SHELF_NOTCH.z },
    { x, y: sleeveEnd.y, z: SHELF_NOTCH.z },
  ];
}

/**
 * Moves a part of the customer display from the lid into the box: lowered onto
 * the inner floor, to the left, and turned round so its screen faces the front.
 *
 * @param part - the display part on the lid
 * @returns the same part inside the box
 */
function displayInside(part: BoxPart): BoxPart {
  const at = displayInsidePoint(part.position);
  const moved = {
    ...part,
    name: `${part.name}-inside`,
    display: "inside" as const,
    // (turned round: what is on its one side on the lid is on the other inside)
    position: { ...at, x: 2 * INTERIOR.display.x - at.x },
  };
  let turned: BoxPart = moved;
  if (moved.kind === undefined || moved.kind === "cuboid") {
    turned = { ...moved, tilt: -(moved.tilt ?? 0) };
  } else if (moved.kind === "profile") {
    turned = { ...moved, outline: moved.outline.map((p) => ({ z: -p.z, y: p.y })) };
  } else if (moved.kind === "flat") {
    turned = { ...moved, tilt: -(moved.tilt ?? 0), outline: moved.outline.map((p) => ({ x: -p.x, z: -p.z })) };
  }
  return turned;
}

/**
 * A socket of the NUC (photos): an opening in the housing's wall, lined with a
 * thin metal `shell` that starts `recess` behind the wall's face, its edge
 * there `h` thick, and goes in to a dark floor (cm).
 */
const NUC_SOCKET = { h: 0.02, recess: 0.05, shell: 0.015 };

/**
 * Front panel of the NUC, from the photo `Vorne.JPG`: its elements sit in a
 * row `row` below the top, each `at` a share of the panel's width from its
 * left end, and their sizes (cm).
 */
const NUC_FRONT = {
  row: 2.45,
  power: { at: 0.168, w: 0.9, d: 0.9, h: 0.08, symbol: 0.6, print: 0.05 },
  // a USB socket (photo): an opening `w` x `d` going `depth` in; the blue tongue along one
  // side, `below` the wall's face (the sockets on the back are the same, lying)
  usb: {
    first: 0.345,
    second: 0.487,
    w: 0.55,
    d: 1.3,
    depth: 0.9,
    tongue: { w: 0.18, d: 1.1, gap: 0.05, below: 0.12 },
  },
  // the IR window's black rubber cap, standing `h` proud with rounded edges
  ir: { at: 0.621, w: 1.05, d: 1.8, h: 0.3, rounding: 0.1, corner: 0.2, arcSteps: 4 },
  jack: { headphone: 0.759, microphone: 0.862, ring: 0.33, hole: 0.15, h: 0.06 },
};

/**
 * The NUC's back, from the photo `Hinten.JPG` (cm; `u` across from the
 * middle - seen from behind positive is left -, `v` up from the middle): a
 * row of `count` upright `vents` cut through the wall (`w` x `h`, `pitch`
 * apart, the first at `from`), behind them the `cooler` (`d` deep, `behind`
 * the back); the sockets, each an opening `w` x `h` going `depth` in, some
 * with a `tongue` (`w` x `h`, `below` the wall's face): DisplayPort, network,
 * two USB 2 and two blue USB 3 one over the other (`upper`, `lower`; as the
 * front's), HDMI; the round power `jack` (`radius`, drawn in `steps`, going
 * `depth` in to its `hole` and `pin`, which ends `below` the wall's face,
 * the parts on its floor a `print` thick); the `tab` of the lock standing
 * `out` with its `screw`.
 */
const NUC_BACK = {
  vents: { count: 14, w: 0.44, h: 0.87, pitch: 0.615, from: 3.9, v: 0.92 },
  cooler: { d: 2.4, behind: 1 },
  displayPort: { u: 4.57, v: -0.7, w: 1.8, h: 0.6, depth: 0.9, tongue: { w: 1.3, h: 0.12, below: 0.2 } },
  network: { u: 2.55, v: -0.48, w: 1.63, h: 1.1, depth: 1.2 },
  usb: { upper: -0.17, lower: -1.05, plain: 0.77, blue: -1.1 },
  hdmi: { u: -3.24, v: -0.7, w: 1.6, h: 0.6, depth: 0.9, tongue: { w: 1.1, h: 0.1, below: 0.2 } },
  jack: { u: -5.09, v: -0.87, radius: 0.33, steps: 24, depth: 0.7, hole: 0.2, pin: 0.06, below: 0.15, print: 0.02 },
  tab: { u: -5.75, v: 0.64, w: 1.87, h: 0.8, out: 0.45, screw: { u: -5.4, radius: 0.22, h: 0.06 } },
};

/**
 * The NUC's sides, from the photos `Links.JPG` and `Rechts.JPG` (cm): a
 * grille of diamond-shaped holes cut through the wall (`half` their half
 * diagonal, `pitch` apart along a row, the rows `rise` apart and shifted by
 * half a pitch, `rows` of them with `count` holes in the long ones), its
 * middle `v` above the housing's. On the right side the lock's `slot` (`w` x
 * `h`, `back` behind the middle, in the grille's middle row): round it the
 * wall is solid (`zone`), behind it a black plate (`edge` wider all round,
 * its own opening `rim` narrower, `print` thick).
 */
const NUC_SIDE = {
  grille: { half: 0.2, pitch: 0.66, rise: 0.42, rows: 5, count: 13, v: -0.18 },
  slot: { w: 0.8, h: 0.3, back: 2.8, rim: 0.06, edge: 0.15, print: 0.02, zone: { w: 1.9, h: 1.1 } },
};

/**
 * The cable lock docked on the mini PC (photo of the lock): of it shows only
 * its round chrome body, `body` across and `length` long, on the PC's end
 * towards the monitor, in the gap before the board there, sitting in the
 * lock's slot in the PC's side (see {@link NUC_SIDE}; cm). One sees it from
 * above through that gap.
 */
const PC_LOCK = { body: 1.9, length: 1.9 };

/**
 * The cable lock docked on the mini PC, in the slot of the PC's side.
 *
 * @param middle - the PC's middle across (x) and up (y)
 * @param middle.x - across
 * @param middle.y - up
 * @param end - the PC's end towards the monitor (z)
 * @returns the lock's body
 */
function pcLock(middle: { x: number; y: number }, end: number): BoxPart {
  const { body, length } = PC_LOCK;
  // (the PC stands on its back, its lid away from the wall: the slot lies below its middle, a little off it across)
  return {
    kind: "cylinder",
    name: "mini-pc-lock",
    material: "chrome",
    axis: "z",
    radius: body / 2,
    length,
    position: { x: middle.x + NUC_SIDE.grille.v, y: middle.y - NUC_SIDE.slot.back, z: end + length / 2 },
  };
}

/**
 * A rectangle's outline seen from above (x across, z along), round its middle.
 *
 * @param w - its width across
 * @param d - its length along
 * @param clockwise - wound the other way (for a hole in an outline)
 * @returns the corners
 */
export function rectangle(w: number, d: number, clockwise = false): { x: number; z: number }[] {
  const corners = [
    { x: -w / 2, z: -d / 2 },
    { x: w / 2, z: -d / 2 },
    { x: w / 2, z: d / 2 },
    { x: -w / 2, z: d / 2 },
  ];
  return clockwise ? corners.reverse() : corners;
}

/**
 * A rectangle with rounded corners seen from above, round its middle.
 *
 * @param w - its width across
 * @param d - its length along
 * @param r - the corners' radius
 * @param steps - points per corner
 * @returns the outline
 */
export function roundedRectangle(w: number, d: number, r: number, steps: number): { x: number; z: number }[] {
  const centres = [
    { x: w / 2 - r, z: -d / 2 + r, from: -Math.PI / 2 },
    { x: w / 2 - r, z: d / 2 - r, from: 0 },
    { x: -w / 2 + r, z: d / 2 - r, from: Math.PI / 2 },
    { x: -w / 2 + r, z: -d / 2 + r, from: Math.PI },
  ];
  return centres.flatMap((c) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const a = c.from + ((Math.PI / 2) * i) / steps;
      return { x: c.x + r * Math.cos(a), z: c.z + r * Math.sin(a) };
    }),
  );
}

/** A spot of the NUC as it lies: `u` across (left to right seen from the front), `v` up, `w` towards its front. */
interface NucSpot {
  /** Across, from the middle. */
  u: number;
  /** Up, from the middle. */
  v: number;
  /** Towards the front, from the middle. */
  w: number;
}

/**
 * How a NUC stands in the scene: which way its width (`u`), its height (`v`)
 * and its depth (`w`, towards its front) point, where its `middle` is, what
 * its parts are called (`prefix`), and whether its `rear` is drawn (not where
 * it stands on its back).
 */
interface NucPlace {
  /** First part of every part's name. */
  prefix: string;
  /** Where its width points. */
  u: "x" | "y" | "z";
  /** Where its top points. */
  v: "x" | "y" | "z";
  /** Where its front points. */
  w: "x" | "y" | "z";
  /** Its middle. */
  middle: Vec3;
  /** Whether its back's sockets are drawn. */
  rear: boolean;
  /** Which of its front's USB sockets the TSE stick is plugged into (0 the first), if any. */
  tse?: number;
  /**
   * Quarter turns (anticlockwise, looking at its front) that set a picture on
   * its front upright, its top towards the NUC's lid.
   */
  upright: number;
}

/**
 * The Swissbit TSE (the fiscal security module; photos of the real one from
 * all sides): a small USB stick in a metal sleeve, `w` wide, `l` long (as
 * measured) and `h` thick. Seen from its front, the outer end's left corner
 * is nearly `square`, its right one `round` (its front faces the PC's back) (`corners`, drawn in `arcSteps`).
 * Its `plug` end goes `l` into the socket (as measured: 1.5 cm stand out); it
 * is as wide and as thick as the rest, its edges `rounding` off alike (in
 * `roundingSteps`, as the 3D view rounds the rest), so the two run into each
 * other without a step, but hollow like any USB plug: a metal
 * `shell` round it, in one half of it the blue `tongue` with the contacts
 * (`h` thick, `in` from the shell's sides, `short` of its end) - the socket's
 * own tongue goes into the other half (the stick sits `off` the socket's
 * middle towards it). Near its outer end a `slot` for a lanyard (`h` high,
 * `fromEnd`), not even either: it ends `fromSquare` before the side of the
 * square corner with nearly `square` corners of its own, and `fromRound`
 * before the other side with a `round` end. In the slot, on its edge towards
 * the plug and looking out of the stick's end, a long narrow green `led` (`w`
 * long, `h` across the stick's thickness) that is lit while the stick
 * is plugged in and the till has power. Lasered into the metal (drawn `print`
 * thick): on its `front` a shield with "SECURED BY" and "swissbit", on its
 * `back` "swissbit", a data matrix code and the lines of type, on the edge
 * left of its front the `side` marks (each `w` x `l`, `fromEnd`). A click
 * (with the lid open) pulls it out and lays it on the plain wooden shelf
 * beside the PC, in the corner at the back wall (`out`: lifted until its plug
 * is `clear` of the socket, laid `fromPc` and `fromBack`; three `steps`).
 */
const TSE_STICK = {
  w: 1.22,
  l: 2.4,
  h: 0.45,
  corners: { square: 0.05, round: 0.25 },
  arcSteps: 5,
  rounding: 0.04,
  roundingSteps: 3,
  plug: { l: 0.9, shell: 0.03, off: 0.025, tongue: { h: 0.17, in: 0.03, short: 0.05 } },
  slot: { h: 0.32, fromEnd: 0.13, fromSquare: 0.1, fromRound: 0.19, square: 0.04, round: 0.13 },
  led: { w: 0.5, h: 0.2 },
  print: 0.01,
  front: { w: 0.9, l: 0.95, fromEnd: 0.66 },
  back: { w: 0.9, l: 1.55, fromEnd: 0.66 },
  side: { w: 0.36, l: 1.7, fromEnd: 0.45 },
  out: { clear: 1, fromPc: 0.3, fromBack: 0.4, steps: 3 },
};

/**
 * A rectangle whose four corners are each rounded by a radius of its own.
 *
 * @param min - its lower left corner
 * @param min.a - across
 * @param min.b - up
 * @param max - its upper right corner
 * @param max.a - across
 * @param max.b - up
 * @param radii - the corners' radii: lower left, lower right, upper right, upper left (0 for a sharp one)
 * @param steps - how many steps each rounded corner is drawn in
 * @returns its outline, anticlockwise from the lower left corner
 */
function unevenRounded(
  min: { a: number; b: number },
  max: { a: number; b: number },
  radii: readonly number[],
  steps: number,
): { a: number; b: number }[] {
  const quarter = Math.PI / 2;
  // each corner's middle (its radius in from both sides) and the angle its arc starts at
  const corners = [
    { a: min.a, b: min.b, in: { a: 1, b: 1 }, from: 2 * quarter },
    { a: max.a, b: min.b, in: { a: -1, b: 1 }, from: -quarter },
    { a: max.a, b: max.b, in: { a: -1, b: -1 }, from: 0 },
    { a: min.a, b: max.b, in: { a: 1, b: -1 }, from: quarter },
  ];
  return corners.flatMap((corner, i) => {
    const r = radii[i];
    const middle = { a: corner.a + corner.in.a * r, b: corner.b + corner.in.b * r };
    return r > 0
      ? Array.from({ length: steps + 1 }, (_, k) => {
          const angle = corner.from + (k / steps) * quarter;
          return { a: middle.a + r * Math.cos(angle), b: middle.b + r * Math.sin(angle) };
        })
      : [{ a: corner.a, b: corner.b }];
  });
}

/**
 * The TSE stick plugged into one of a NUC's front USB sockets (see {@link TSE_STICK}).
 *
 * @param tools - the NUC's makers of parts
 * @param socket - the socket's middle on the front
 * @param socket.u - across the front
 * @param socket.v - up the front
 * @returns the stick's parts: "-tse", "-tse-plug", "-tse-tongue", "-tse-led", "-tse-front", "-tse-back", "-tse-side", all clickable and moving together
 */
function tseStick(tools: NucTools, socket: { u: number; v: number }): BoxPart[] {
  const { half, box, plate, frame } = tools;
  const { w, l, h, corners, arcSteps, rounding, roundingSteps, plug, slot, led, print, front, back, side } = TSE_STICK;
  const { tongue } = plug;
  const spot = { u: socket.u, v: socket.v + plug.off };
  // what stands out of the socket: half as long and half as wide
  const [along, across] = [(l - plug.l) / 2, w / 2];
  // the stick's outer end; seen from its front (which looks along v) the square corner is at the left: towards -u
  // (its front looks along -v)
  const end = half.w + 2 * along;
  const onFace = (points: { a: number; b: number }[]): Partial<NucSpot>[] => points.map((p) => ({ u: p.a, w: p.b }));
  const slotTop = along - slot.fromEnd;
  return [
    plate(
      "-tse",
      "stainless",
      "v",
      { ...spot, w: half.w + along },
      h,
      onFace(
        unevenRounded(
          { a: -across, b: -along },
          { a: across, b: along },
          [0, 0, corners.round, corners.square],
          arcSteps,
        ),
      ),
      [
        onFace(
          unevenRounded(
            { a: slot.fromSquare - across, b: slotTop - slot.h },
            { a: across - slot.fromRound, b: slotTop },
            [slot.square, slot.round, slot.round, slot.square],
            arcSteps,
          ).reverse(),
        ),
      ],
      rounding,
    ),
    // its end in the socket: a hollow metal shell as wide and as thick as the rest, its edges rounded alike (it
    // reaches over the rest by the rounding, which draws in the rest's end: no groove between the two)
    plate(
      "-tse-plug",
      "stainless",
      "w",
      { w: half.w + (rounding - plug.l) / 2 },
      plug.l + rounding,
      unevenRounded(
        { a: spot.u - across, b: spot.v - h / 2 },
        { a: spot.u + across, b: spot.v + h / 2 },
        [rounding, rounding, rounding, rounding],
        roundingSteps,
      ).map((p) => ({ u: p.a, v: p.b })),
      [frame("u", "v", w - 2 * plug.shell, h - 2 * plug.shell, spot, true)],
    ),
    // (its blue tongue in the half away from the socket's tongue: under the stick's front)
    box(
      "-tse-tongue",
      "usbBlue",
      { u: spot.u, v: spot.v - h / 2 + plug.shell + tongue.h / 2, w: half.w - (plug.l - tongue.short) / 2 },
      { u: w - 2 * (plug.shell + tongue.in), v: tongue.h, w: plug.l - tongue.short },
    ),
    box(
      "-tse-led",
      "tseLed",
      { ...spot, w: end - slot.fromEnd - slot.h + print / 2 },
      { u: led.w, v: led.h, w: print },
    ),
    // the print on its front and its back (each reaching down over the plug's shell) and on one edge
    box(
      "-tse-front",
      "tseFront",
      { u: spot.u, v: spot.v - (h + print) / 2, w: end - front.fromEnd - front.l / 2 },
      { u: front.w, v: print, w: front.l },
    ),
    box(
      "-tse-back",
      "tseBack",
      { u: spot.u, v: spot.v + (h + print) / 2, w: end - back.fromEnd - back.l / 2 },
      { u: back.w, v: print, w: back.l },
    ),
    box(
      "-tse-side",
      "tseSide",
      { u: spot.u - (w + print) / 2, v: spot.v, w: end - side.fromEnd - side.l / 2 },
      { u: print, v: side.w, w: side.l },
    ),
  ].map((part): BoxPart => ({ ...part, movesWithTse: true, toggles: { device: "tse", needs: "lid" } }));
}

/** A tongue in one of the NUC's sockets: its look and size, `v` above the socket's middle, ending `below` the wall's face. */
interface NucTongue {
  /** Its look. */
  material: BoxMaterial;
  /** Its size across. */
  across: number;
  /** Its size up. */
  up: number;
  /** Its middle above the socket's. */
  v: number;
  /** How far behind the wall's face it ends. */
  below: number;
}

/** A socket of the NUC: where its parts' names end, its middle, its opening (`across` x `up`), how far it goes in. */
interface NucSocket {
  /** The name of one of its pieces ("" for its rim, "-shell", "-floor", "-tongue"). */
  name: (piece: string) => string;
  /** Its middle on the wall. */
  spot: { u: number; v: number };
  /** The opening's size across. */
  across: number;
  /** The opening's size up. */
  up: number;
  /** How far it goes in. */
  depth: number;
  /** The tongue in it, if any. */
  tongue?: NucTongue;
}

/** What a NUC's parts are made with: its half sizes and the makers of its parts, turned as it stands. */
interface NucTools {
  /** Half its width, height and depth. */
  half: NucSpot;
  /** A cuboid: its name's end, look, middle and size (and the quarter turns of the picture on it). */
  box: (name: string, material: BoxMaterial, centre: Partial<NucSpot>, size: NucSpot, pictureTurns?: number) => BoxPart;
  /** A cylinder: its name's end, look, axis, radius, length and middle. */
  round: (
    name: string,
    material: BoxMaterial,
    axis: keyof NucSpot,
    radius: number,
    length: number,
    centre: Partial<NucSpot>,
  ) => BoxPart;
  /** A plate cut to an outline (round its middle), lying square to one of the NUC's directions. */
  plate: (
    name: string,
    material: BoxMaterial,
    normal: keyof NucSpot,
    centre: Partial<NucSpot>,
    thickness: number,
    outline: Partial<NucSpot>[],
    holes?: Partial<NucSpot>[][],
    rounding?: number,
  ) => BoxPart;
  /** A rectangle in two of the NUC's directions, round a spot. */
  frame: (
    a: keyof NucSpot,
    b: keyof NucSpot,
    w: number,
    h: number,
    centre?: Partial<NucSpot>,
    clockwise?: boolean,
  ) => Partial<NucSpot>[];
  /** A socket going into the front (`face` 1) or the back (-1). */
  socket: (face: number, socket: NucSocket) => BoxPart[];
  /** A USB socket lying across, with its tongue. */
  usb: (
    face: number,
    name: (piece: string) => string,
    spot: { u: number; v: number },
    tongue: BoxMaterial,
  ) => BoxPart[];
}

/**
 * The makers of a NUC's parts, turned as it stands.
 *
 * @param place - how it stands
 * @returns the makers
 */
function nucTools(place: NucPlace): NucTools {
  const { prefix, middle } = place;
  const half = { u: NUC.w / 2, v: NUC.h / 2, w: NUC.d / 2 };
  // a way along the NUC's own directions, in the scene's
  const turned = (spot: Partial<NucSpot>): Vec3 => {
    const way = { x: 0, y: 0, z: 0 };
    way[place.u] = spot.u ?? 0;
    way[place.v] = spot.v ?? 0;
    way[place.w] = spot.w ?? 0;
    return way;
  };
  const at = (spot: Partial<NucSpot>): Vec3 => {
    const way = turned(spot);
    return { x: middle.x + way.x, y: middle.y + way.y, z: middle.z + way.z };
  };
  const box: NucTools["box"] = (name, material, centre, size, pictureTurns) => {
    const s = turned(size);
    return { name: `${prefix}${name}`, material, size: { w: s.x, h: s.y, d: s.z }, position: at(centre), pictureTurns };
  };
  const round: NucTools["round"] = (name, material, axis, radius, length, centre) => ({
    kind: "cylinder",
    name: `${prefix}${name}`,
    material,
    axis: place[axis],
    radius,
    length,
    position: at(centre),
  });
  const plate: NucTools["plate"] = (name, material, normal, centre, thickness, outline, holes = [], rounding) => {
    const common = { name: `${prefix}${name}`, material, thickness, position: at(centre), rounding };
    const across = place[normal];
    let part: BoxPart;
    if (across === "y") {
      const flat = (points: Partial<NucSpot>[]): { x: number; z: number }[] =>
        points.map(turned).map((p) => ({ x: p.x, z: p.z }));
      part = { ...common, kind: "flat", outline: flat(outline), holes: holes.map(flat) };
    } else if (across === "z") {
      const upright = (points: Partial<NucSpot>[]): { x: number; y: number }[] =>
        points.map(turned).map((p) => ({ x: p.x, y: p.y }));
      part = { ...common, kind: "section", outline: upright(outline), holes: holes.map(upright) };
    } else {
      const sideways = (points: Partial<NucSpot>[]): SidePoint[] => points.map(turned).map((p) => ({ z: p.z, y: p.y }));
      part = { ...common, kind: "profile", outline: sideways(outline), holes: holes.map(sideways) };
    }
    return part;
  };
  const frame: NucTools["frame"] = (a, b, w, h, centre = {}, clockwise = false) =>
    rectangle(w, h, clockwise).map((p) => ({ [a]: (centre[a] ?? 0) + p.x, [b]: (centre[b] ?? 0) + p.z }));
  const socket: NucTools["socket"] = (face, { name, spot, across, up, depth, tongue }) => {
    const { h, recess, shell } = NUC_SOCKET;
    // (how far along the NUC's depth a spot lies that is this far behind the wall's face)
    const into = (behind: number): number => face * (half.w - behind);
    const rim = frame("u", "v", across, up, spot);
    const hole = frame("u", "v", across - 2 * shell, up - 2 * shell, spot, true);
    const shellFrom = recess + h;
    return [
      // the metal's front edge, a little back in the opening
      plate(name(""), "stainless", "w", { w: into(recess + h / 2) }, h, rim, [hole]),
      plate(name("-shell"), "stainless", "w", { w: into((shellFrom + depth) / 2) }, depth - shellFrom, rim, [hole]),
      box(
        name("-floor"),
        "black",
        { ...spot, w: into(depth + shell / 2) },
        { u: across - 2 * shell, v: up - 2 * shell, w: shell },
      ),
      ...(tongue
        ? [
            box(
              name("-tongue"),
              tongue.material,
              { u: spot.u, v: spot.v + tongue.v, w: into((tongue.below + depth) / 2) },
              { u: tongue.across, v: tongue.up, w: depth - tongue.below },
            ),
          ]
        : []),
    ];
  };
  const usb: NucTools["usb"] = (face, name, spot, tongue) => {
    const { w, d, depth, tongue: size } = NUC_FRONT.usb;
    return socket(face, {
      name,
      spot,
      across: d,
      up: w,
      depth,
      // the tongue along the socket's upper side (photo), a little off it
      tongue: {
        material: tongue,
        across: size.d,
        up: size.w,
        v: w / 2 - NUC_SOCKET.shell - size.gap - size.w / 2,
        below: size.below,
      },
    });
  };
  return { half, box, round, plate, frame, socket, usb };
}

/**
 * An Intel NUC 11 Essential with all its sides (see {@link NUC}), placed in
 * the scene: a hollow shell - floor, four walls with their openings, rounded
 * corners, seam and lid - with the board inside.
 *
 * @param place - how it stands
 * @returns its parts
 */
function nuc(place: NucPlace): BoxPart[] {
  const tools = nucTools(place);
  const { half, box, round, plate, frame, usb: usbSocket } = tools;
  const { power, usb, ir, jack } = NUC_FRONT;
  const row = half.v - NUC_FRONT.row;
  const across = (share: number): number => -half.u + share * NUC.w;
  const sockets = [usb.first, usb.second].map(across);

  // --- the housing ---
  const seamTop = half.v - NUC.lid.h;
  const seamBottom = seamTop - NUC.seam.h;
  const wallFrom = -half.v + NUC.wall;
  const wallMid = (wallFrom + seamBottom) / 2;
  const wallH = seamBottom - wallFrom;
  const straight = { u: NUC.w - 2 * NUC.corner, w: NUC.d - 2 * NUC.corner };
  const rounded = (inset: number): Partial<NucSpot>[] =>
    roundedRectangle(NUC.w - 2 * inset, NUC.d - 2 * inset, NUC.corner - inset, NUC.arcSteps).map((p) => ({
      u: p.x,
      w: p.z,
    }));
  const around = rounded(0);
  const layer = (
    name: string,
    material: BoxMaterial,
    from: number,
    to: number,
    outline: Partial<NucSpot>[],
    holes: Partial<NucSpot>[][] = [],
  ): BoxPart => plate(name, material, "v", { v: (from + to) / 2 }, to - from, outline, holes);
  // the openings for cable ties in the floor: long, their ends round
  const { ties } = NUC;
  const tieSpots = [-1, 1].flatMap((u) => [-1, 1].map((w) => ({ u: u * ties.u, w: w * ties.w })));
  const tieHole = (spot: { u: number; w: number }): Partial<NucSpot>[] => {
    const r = ties.size.w / 2;
    const end = (side: number): Partial<NucSpot>[] =>
      Array.from({ length: ties.arcSteps + 1 }, (_, i) => {
        const a = (side < 0 ? Math.PI : 0) + (Math.PI * i) / ties.arcSteps;
        return { u: spot.u + side * (ties.size.u / 2 - r) + r * Math.sin(a), w: spot.w + r * Math.cos(a) };
      });
    return [...end(1), ...end(-1)];
  };
  // the rounded upright edges: a quarter of a ring each, as thick as the walls
  const corners = [
    { u: 1, w: -1, from: -Math.PI / 2 },
    { u: 1, w: 1, from: 0 },
    { u: -1, w: 1, from: Math.PI / 2 },
    { u: -1, w: -1, from: Math.PI },
  ].map((corner, k) => {
    const arc = (radius: number): Partial<NucSpot>[] =>
      Array.from({ length: NUC.arcSteps + 1 }, (_, i) => {
        const a = corner.from + ((Math.PI / 2) * i) / NUC.arcSteps;
        return {
          u: (corner.u * straight.u) / 2 + radius * Math.cos(a),
          w: (corner.w * straight.w) / 2 + radius * Math.sin(a),
        };
      });
    return plate(`-corner-${k + 1}`, "charcoal", "v", { v: wallMid }, wallH, [
      ...arc(NUC.corner),
      ...arc(NUC.corner - NUC.wall).reverse(),
    ]);
  });
  const rear = place.rear ? nucRear(tools) : { holes: [], parts: [] };
  const upright = frame("u", "v", straight.u, wallH, { v: wallMid });
  const housing = [
    layer("-floor", "charcoal", -half.v, wallFrom, around, tieSpots.map(tieHole)),
    ...tieSpots.map((spot, i) =>
      box(
        `-tie-${i + 1}`,
        "charcoal",
        { ...spot, v: (-half.v + wallFrom) / 2 },
        { u: ties.bridge, v: NUC.wall, w: ties.size.w },
      ),
    ),
    // the front wall with the two USB sockets' openings, the back wall with the vents and its sockets'
    plate(
      "-wall-front",
      "charcoal",
      "w",
      { w: half.w - NUC.wall / 2 },
      NUC.wall,
      upright,
      sockets.map((u) => frame("u", "v", usb.d, usb.w, { u, v: row }, true)),
    ),
    plate("-wall-back", "charcoal", "w", { w: -half.w + NUC.wall / 2 }, NUC.wall, upright, rear.holes),
    ...corners,
    layer("-seam", "black", seamBottom, seamTop, rounded(NUC.seam.in)),
    layer("-lid", "charcoal", seamTop, half.v, around),
    layer(
      "-board",
      "black",
      wallFrom + NUC.board.lift,
      wallFrom + NUC.board.lift + NUC.board.h,
      rounded(NUC.wall + NUC.board.gap),
    ),
  ];

  // --- the front ---
  const jackMaterials = ["audioPink", "audioGreen"] as const;
  const front: BoxPart[] = [
    box(
      "-power",
      "charcoal",
      { u: across(power.at), v: row, w: half.w + power.h / 2 },
      { u: power.d, v: power.w, w: power.h },
    ),
    // the standby symbol on the button lights up blue while it has power; its bar points to the lid (photo)
    box(
      "-power-symbol",
      "powerSymbol",
      { u: across(power.at), v: row, w: half.w + power.h + power.print / 2 },
      { u: power.symbol, v: power.symbol, w: power.print },
      place.upright,
    ),
    ...sockets.flatMap((u, i) => usbSocket(1, (piece) => `-usb${piece}-${i + 1}`, { u, v: row }, "usbBlue")),
    ...(place.tse === undefined ? [] : tseStick(tools, { u: sockets[place.tse], v: row })),
    plate(
      "-ir",
      "rubber",
      "w",
      { u: across(ir.at), v: row, w: half.w + ir.h / 2 },
      ir.h,
      roundedRectangle(ir.d, ir.w, ir.corner, ir.arcSteps).map((p) => ({ u: p.x, v: p.z })),
      [],
      ir.rounding,
    ),
    ...[jack.headphone, jack.microphone].flatMap((share, i): BoxPart[] => [
      round(`-jack-ring-${i + 1}`, jackMaterials[i], "w", jack.ring, jack.h, {
        u: across(share),
        v: row,
        w: half.w + jack.h / 2,
      }),
      round(`-jack-${i + 1}`, "black", "w", jack.hole, jack.h * 2, { u: across(share), v: row, w: half.w + jack.h }),
    ]),
  ];

  // --- the sides: walls with a grille of diamond-shaped holes; on the right one the lock's slot ---
  const { grille, slot } = NUC_SIDE;
  const slotAt = { w: -slot.back, v: grille.v };
  const diamonds = Array.from({ length: grille.rows }, (_, r) => {
    const count = grille.count - (r % 2);
    const v = grille.v + (r - (grille.rows - 1) / 2) * grille.rise;
    return Array.from({ length: count }, (_, i) => ({ w: (i - (count - 1) / 2) * grille.pitch, v }));
  }).flat();
  const diamond = (c: { w: number; v: number }): Partial<NucSpot>[] => [
    { w: c.w - grille.half, v: c.v },
    { w: c.w, v: c.v + grille.half },
    { w: c.w + grille.half, v: c.v },
    { w: c.w, v: c.v - grille.half },
  ];
  // (round the slot the wall is solid)
  const clearOfSlot = (c: { w: number; v: number }): boolean =>
    Math.abs(c.w - slotAt.w) > slot.zone.w / 2 || Math.abs(c.v - slotAt.v) > slot.zone.h / 2;
  const sideWall = frame("w", "v", straight.w, wallH, { v: wallMid });
  const sides = [
    plate("-grille-left", "charcoal", "u", { u: -half.u + NUC.wall / 2 }, NUC.wall, sideWall, diamonds.map(diamond)),
    plate("-grille-right", "charcoal", "u", { u: half.u - NUC.wall / 2 }, NUC.wall, sideWall, [
      ...diamonds.filter(clearOfSlot).map(diamond),
      frame("w", "v", slot.w, slot.h, slotAt, true),
    ]),
    // the lock's plate behind the wall, black like the housing (photo)
    plate(
      "-security-slot",
      "black",
      "u",
      { u: half.u - NUC.wall - slot.print / 2 },
      slot.print,
      frame("w", "v", slot.w + 2 * slot.edge, slot.h + 2 * slot.edge, slotAt),
      [frame("w", "v", slot.w - 2 * slot.rim, slot.h - 2 * slot.rim, slotAt, true)],
    ),
  ];

  // --- the underside: screws, rubber nubs and the stickers ---
  const { screw, feet, stickers } = NUC;
  const cornersUnder = [-1, 1].flatMap((u) =>
    [-1, 1].map((w, i) => ({ u, w, name: `${u < 0 ? "left" : "right"}-${i + 1}` })),
  );
  const sticker = (
    name: string,
    material: BoxMaterial,
    size: { u: number; w: number; at: { u: number; w: number } },
  ): BoxPart =>
    box(name, material, { ...size.at, v: -half.v - stickers.print / 2 }, { u: size.u, v: stickers.print, w: size.w });
  const under: BoxPart[] = [
    ...cornersUnder.flatMap(({ u, w, name }) => [
      round(`-foot-${name}`, "rubber", "v", feet.radius, feet.h, {
        u: u * feet.u,
        v: -half.v - feet.h / 2,
        w: w * feet.w,
      }),
      round(`-screw-${name}`, "black", "v", screw.radius, screw.h, {
        u: u * screw.u,
        v: -half.v - screw.h / 2,
        w: w * screw.w,
      }),
      // its cross: two slots square to each other
      ...[
        { u: screw.cross, w: screw.slot },
        { u: screw.slot, w: screw.cross },
      ].map((slotSize, k) =>
        box(
          `-screw-${name}-slot-${k + 1}`,
          "metal",
          { u: u * screw.u, v: -half.v - screw.h - screw.print / 2, w: w * screw.w },
          { ...slotSize, v: screw.print },
        ),
      ),
    ]),
    sticker("-label", "black", stickers.label),
    sticker("-serial", "sumupWhite", stickers.serial),
    sticker("-approval", "leverGrey", stickers.approval),
  ];

  return [...housing, ...front, ...sides, ...under, ...rear.parts];
}

/**
 * The NUC's back (see {@link NUC_BACK}): the openings in its wall - the vents
 * and the sockets' - and what sits in and behind them.
 *
 * @param tools - the makers of the NUC's parts
 * @returns the wall's `holes` and the `parts`
 */
function nucRear(tools: NucTools): { holes: Partial<NucSpot>[][]; parts: BoxPart[] } {
  const { half, box, round, frame, socket, usb: usbSocket } = tools;
  const { vents, cooler, displayPort, network, usb, hdmi, jack, tab } = NUC_BACK;
  const back = -1;
  const lined = [
    { name: "-back-display-port", port: displayPort, tongue: displayPort.tongue },
    { name: "-back-network", port: network, tongue: undefined },
    { name: "-back-hdmi", port: hdmi, tongue: hdmi.tongue },
  ].map(({ name, port, tongue }): NucSocket => ({
    name: (piece) => `${name}${piece}`,
    spot: { u: port.u, v: port.v },
    across: port.w,
    up: port.h,
    depth: port.depth,
    tongue: tongue && { material: "black", across: tongue.w, up: tongue.h, v: 0, below: tongue.below },
  }));
  const stacked = [
    { name: "usb2", u: usb.plain, tongue: "sumupWhite" as const },
    { name: "usb3", u: usb.blue, tongue: "usbBlue" as const },
  ].flatMap(({ name, u, tongue }) =>
    [usb.upper, usb.lower].map((v, i) => ({ name: `-back-${name}`, n: i + 1, spot: { u, v }, tongue })),
  );
  const ventSpots = Array.from({ length: vents.count }, (_, i) => ({ u: vents.from - i * vents.pitch, v: vents.v }));
  const holes = [
    ...ventSpots.map((spot) => frame("u", "v", vents.w, vents.h, spot, true)),
    ...lined.map((s) => frame("u", "v", s.across, s.up, s.spot, true)),
    ...stacked.map((s) => frame("u", "v", NUC_FRONT.usb.d, NUC_FRONT.usb.w, s.spot, true)),
    Array.from({ length: jack.steps }, (_, i) => {
      const a = -(2 * Math.PI * i) / jack.steps;
      return { u: jack.u + jack.radius * Math.cos(a), v: jack.v + jack.radius * Math.sin(a) };
    }),
  ];
  const first = ventSpots[0].u;
  const last = ventSpots[ventSpots.length - 1].u;
  const parts = [
    // the cooler's metal shows through the vents
    box(
      "-cooler",
      "metal",
      { u: (first + last) / 2, v: vents.v, w: -half.w + cooler.behind + cooler.d / 2 },
      { u: first - last + vents.w, v: vents.h, w: cooler.d },
    ),
    ...lined.flatMap((s) => socket(back, s)),
    ...stacked.flatMap((s) => usbSocket(back, (piece) => `${s.name}${piece}-${s.n}`, s.spot, s.tongue)),
    // the power jack: a round hole, on its floor the metal with the dark hole, the pin standing in it
    round("-back-power", "stainless", "w", jack.radius, jack.print, {
      u: jack.u,
      v: jack.v,
      w: -half.w + jack.depth + jack.print / 2,
    }),
    round("-back-power-hole", "black", "w", jack.hole, jack.print, {
      u: jack.u,
      v: jack.v,
      w: -half.w + jack.depth - jack.print / 2,
    }),
    round("-back-power-pin", "stainless", "w", jack.pin, jack.depth - jack.below, {
      u: jack.u,
      v: jack.v,
      w: -half.w + (jack.depth + jack.below) / 2,
    }),
    box("-lock-tab", "black", { u: tab.u, v: tab.v, w: -half.w - tab.out / 2 }, { u: tab.w, v: tab.h, w: tab.out }),
    round("-lock-tab-screw", "stainless", "w", tab.screw.radius, tab.screw.h, {
      u: tab.screw.u,
      v: tab.v,
      w: -half.w - tab.out - tab.screw.h / 2,
    }),
  ];
  return { holes, parts };
}

/**
 * The mini PC in the box: the NUC standing on its back on a wooden block, its
 * front panel (power button, two USB ports, IR window, headphone and
 * microphone jacks) facing up, its underside towards the side wall; the TSE
 * stick plugged into its first USB port.
 *
 * @param x - middle of the PC across the box
 * @returns the PC, its block and the lock docked on it
 */
function miniPc(x: number): BoxPart[] {
  const { pc } = INTERIOR;
  // (as measured: its top 4 cm below the top edge of the walls)
  const top = WALL_TOP - pc.belowTop;
  const bottom = top - pc.h;
  // (`gap` off the side wall, `fromBack` before the back wall)
  const back = INNER_BACK + pc.fromBack;
  const z = back + pc.d / 2;
  return [
    {
      name: "mini-pc-stand",
      material: "wood",
      size: { w: pc.w, h: bottom - INNER_FLOOR_TOP, d: pc.d },
      position: { x, y: (bottom + INNER_FLOOR_TOP) / 2, z },
    },
    ...nuc({
      prefix: "mini-pc",
      u: "z",
      v: "x",
      w: "y",
      middle: { x, y: bottom + pc.h / 2, z },
      rear: false,
      // (the TSE stick in its first USB socket)
      tse: 0,
      upright: -1,
    }),
    pcLock({ x, y: bottom + pc.h / 2 }, back + pc.d),
  ];
}

/** How far in from the shelf's start the sleeve goes down (cm, centre line). */
const SHELF_NOTCH_IN = 2.6;
/** Play beside the display's cable in the shelf's notch (cm). */
const SHELF_NOTCH_PLAY = 0.03;
/** Gap between the sleeve and the back wall where it goes down (cm). */
const SHELF_NOTCH_OFF_WALL = 0.1;
/**
 * Where the cable sleeve goes down through the shelf (from the photo): a
 * notch in the shelf's back edge, a little in from the shelf's start, as wide
 * as the sleeve and, beside it on the left, the customer display's thin cable
 * (`beside`: its thickness and a little play). x and z are the sleeve's centre
 * line, against the notch's right side.
 */
const SHELF_NOTCH = {
  x: INTERIOR.divider.x + BOARD / 2 - SHELF_NOTCH_IN,
  z: INNER_BACK + CABLE_SLEEVE_RADIUS + SHELF_NOTCH_OFF_WALL,
  beside: 2 * DISPLAY_CABLE_RADIUS + SHELF_NOTCH_PLAY,
  segments: 8,
};

/**
 * Outline of the shelf seen from above, with the round-ended notch for the sleeve in its back edge.
 *
 * @param from - left end of the shelf (x)
 * @param to - right end of the shelf (x)
 * @param depth - from the back wall to the front board
 * @returns the outline, relative to the shelf's back left corner
 */
function shelfOutline(from: number, to: number, depth: number): { x: number; z: number }[] {
  const r = CABLE_SLEEVE_RADIUS + SHELF_NOTCH.beside / 2;
  const cx = SHELF_NOTCH.x - SHELF_NOTCH.beside / 2 - from;
  const cz = SHELF_NOTCH.z - INNER_BACK;
  // round end of the notch, from its right side through its far end to its left side
  const round = Array.from({ length: SHELF_NOTCH.segments + 1 }, (_, i) => {
    const a = (Math.PI * i) / SHELF_NOTCH.segments;
    return { x: cx + r * Math.cos(a), z: cz + r * Math.sin(a) };
  });
  return [
    { x: 0, z: 0 },
    { x: 0, z: depth },
    { x: to - from, z: depth },
    { x: to - from, z: 0 },
    { x: cx + r, z: 0 },
    ...round,
    { x: cx - r, z: 0 },
  ];
}

/**
 * The printer holder's two brackets: the flat leg across the wall and the
 * holder's board, the hook bent down inside the wall, and the screw.
 *
 * @returns the parts
 */
function holderBrackets(): BoxPart[] {
  const { w, sheet, screw } = HOLDER_BRACKET;
  const inside = SIDE_X - BOARD / 2;
  // across the wall and the holder's board, flush with its outer face; the hook as long
  const end = RIGHT_OUTSIDE + BOARD;
  const hook = end - inside;
  return HOLDER_BRACKET_Z.flatMap((z, i): BoxPart[] => [
    {
      name: `holder-bracket-${i + 1}`,
      material: "steelSheet",
      size: { w: end - inside, h: sheet, d: w },
      position: { x: (inside + end) / 2, y: WALL_TOP - sheet / 2, z },
    },
    {
      name: `holder-bracket-hook-${i + 1}`,
      material: "steelSheet",
      size: { w: sheet, h: hook, d: w },
      position: { x: inside - sheet / 2, y: WALL_TOP - hook / 2, z },
    },
    {
      kind: "cylinder",
      name: `holder-bracket-screw-${i + 1}`,
      material: "stainless",
      axis: "y",
      radius: screw.radius,
      length: screw.h,
      // countersunk: hardly standing out of the bracket, so the lid closes over it when the holder is stowed
      position: { x: RIGHT_OUTSIDE + screw.at, y: WALL_TOP + screw.proud - screw.h / 2, z },
    },
    {
      kind: "flat",
      name: `holder-bracket-screw-${i + 1}-torx`,
      material: "black",
      thickness: SCREW.torx.print,
      outline: torxStar(screw.radius / SCREW.radius).map((p) => ({ x: p.u, z: p.v })),
      position: { x: RIGHT_OUTSIDE + screw.at, y: WALL_TOP + screw.proud + SCREW.torx.print / 2, z },
    },
  ]);
}

/**
 * The board towards the monitor, across the box: one board, in its top edge
 * the two notches for the holder's brackets (as deep as their sheet).
 *
 * @returns the parts
 */
function innerFrontBoard(): BoxPart[] {
  const { w, sheet, start } = HOLDER_BRACKET;
  const z = INNER_FRONT_WALL + BOARD / 2;
  // where the stowed holder's brackets hang: along from its back end, past the sleeve's gap and the rental sign
  const divider = INTERIOR.divider.x + BOARD / 2 + STOW_SLEEVE_GAP + LAMINATED_DEPTH;
  const notches = Object.values(start).map((from) => ({ from: divider + from, to: divider + from + w }));
  return [
    {
      kind: "section",
      name: "inner-front",
      material: "wood",
      grain: "y",
      thickness: BOARD,
      outline: innerFrontOutline(WALL_TOP - INNER_FLOOR_TOP, notches, sheet),
      position: { x: 0, y: INNER_FLOOR_TOP, z },
    },
  ];
}

/**
 * The shelf's edge over the divider: a strip `w` wide whose top outer edge is
 * strongly rounded (`radius`, most of the board's thickness); square below,
 * where it lies on the divider (cm).
 */
const SHELF_EDGE = { w: BOARD, radius: 1.5, steps: 10 };

/**
 * Cross-section of the shelf's rounded edge, from its inner bottom corner round.
 *
 * @returns the outline (x across, y up), relative to its inner bottom corner
 */
function shelfEdgeOutline(): { x: number; y: number }[] {
  const { w, radius, steps } = SHELF_EDGE;
  // the quarter circle from the outer face up and over to the top
  const round = Array.from({ length: steps + 1 }, (_, i) => {
    const a = (Math.PI / 2) * (i / steps);
    return { x: w - radius + radius * Math.cos(a), y: BOARD - radius + radius * Math.sin(a) };
  });
  return [{ x: 0, y: 0 }, { x: w, y: 0 }, ...round, { x: 0, y: BOARD }];
}

/**
 * The screw holding the shelf to the divider, from above through the rounded
 * edge (photo of the opened box), in the middle from back to front, its head
 * sunk `below` the lowest point of the rounding over it (so it does not stand
 * out), in a bore `play` wider than the head.
 */
const SHELF_SCREW = { below: 0.05, play: 0.01 };

/**
 * Height of the shelf's rounded edge's top, across it.
 *
 * @param x - across, from the edge's inner side
 * @returns the height above its bottom
 */
function shelfEdgeTop(x: number): number {
  const { w, radius } = SHELF_EDGE;
  const start = w - radius;
  return x <= start ? BOARD : BOARD - radius + Math.sqrt(radius * radius - (x - start) ** 2);
}

/**
 * The screw through the shelf's rounded edge into the divider, and the bore
 * its head is sunk into.
 *
 * @param edge - where the edge's outline starts: its inner bottom corner, and its middle along
 * @returns the screw's parts, and the bore (relative to the edge)
 */
function shelfScrew(edge: Vec3): { parts: BoxPart[]; bore: NonNullable<SectionPart["bores"]>[number] } {
  const { radius, h, torx } = SCREW;
  // over the divider's middle: the edge is as wide as the divider
  const across = SHELF_EDGE.w / 2;
  const { z } = edge;
  // the rounding falls away outwards, so it is lowest over the head's outer rim
  const floor = shelfEdgeTop(across + radius) - SHELF_SCREW.below;
  const at = { x: edge.x + across, z };
  return {
    parts: [
      {
        kind: "cylinder",
        axis: "y",
        name: "shelf-screw",
        material: "stainless",
        radius,
        length: h,
        position: { x: at.x, y: edge.y + floor - h / 2, z },
      },
      {
        kind: "flat",
        name: "shelf-screw-torx",
        material: "black",
        thickness: torx.print,
        outline: torxStar().map((p) => ({ x: p.u, z: p.v })),
        position: { x: at.x, y: edge.y + floor + torx.print / 2, z },
      },
    ],
    bore: { x: across, z: z - edge.z, radius: radius + SHELF_SCREW.play, floor },
  };
}

/**
 * The room inside the box: the board towards the monitor, divider, shelf, and
 * the mini PC (all standing on the drawer).
 *
 * @returns the parts
 */
function boxInterior(): BoxPart[] {
  const { divider, pc } = INTERIOR;
  const depth = INNER_FRONT_WALL - INNER_BACK;
  const leftInside = -SIDE_X + BOARD / 2;
  const pcX = leftInside + pc.gap + pc.w / 2;
  const shelfFrom = pcX + pc.w / 2;
  // The shelf lies on the divider and ends flush with its outer face; its last strip there is the rounded edge:
  // one board with the rest of it (drawn as two shapes, the board's rounded end hidden inside the edge's strip,
  // so no joint shows between them)
  const shelfTo = divider.x + BOARD / 2;
  const edgeFrom = shelfTo - SHELF_EDGE.w;
  const dividerH = INTERIOR.shelf.above - BOARD;
  const edge = { x: edgeFrom, y: INNER_SHELF_TOP - BOARD, z: INNER_BACK + depth / 2 };
  const screw = shelfScrew(edge);
  return [
    ...innerFrontBoard(),
    {
      kind: "flat",
      monitorKind: "plain",
      name: "inner-shelf",
      // plain spruce, not painted like the box; its grain runs along it
      material: "spruce",
      grain: "x",
      thickness: BOARD,
      sharesGrain: true,
      outline: shelfOutline(shelfFrom, edgeFrom + BOARD_ROUNDING.radius, depth),
      position: { x: shelfFrom, y: INNER_SHELF_TOP - BOARD / 2, z: INNER_BACK },
    },
    {
      kind: "section",
      name: "inner-shelf-edge",
      material: "spruce",
      grain: "x",
      sharesGrain: true,
      thickness: depth,
      outline: shelfEdgeOutline(),
      position: edge,
      bores: [screw.bore],
    },
    // screwed onto the divider from above
    ...screw.parts,
    {
      name: "inner-divider",
      material: "spruce",
      grain: "y",
      size: { w: BOARD, h: dividerH, d: depth },
      position: { x: divider.x, y: INNER_FLOOR_TOP + dividerH / 2, z: INNER_BACK + depth / 2 },
    },
    // (with the monitor that has the PC built in there is no mini PC: the shelf runs on to the side wall instead)
    ...miniPc(pcX).map((part): BoxPart => ({ ...part, monitorKind: "plain" })),
  ];
}

/**
 * Spare paper rolls (58 mm wide, 80 mm across) in the gap behind the monitor:
 * a row of five side by side on the inner floor, and on top three more from
 * the left (the two places on the right keep the power cable), their axes
 * pointing to the front, each with its core hole.
 */
const SPARE_ROLLS = { lower: 5, upper: 3, radius: 3.95, length: 5.7, spacing: 8, core: { radius: 0.6, length: 5.8 } };

/**
 * The spare paper rolls behind the monitor.
 *
 * @returns the rolls and their cores
 */
function spareRolls(): BoxPart[] {
  const { lower, upper, radius, length, spacing, core } = SPARE_ROLLS;
  const places = lower;
  // In the middle of the gap between the board and the monitor
  const z = INNER_FRONT_WALL + BOARD + INTERIOR.rolls / 2;
  const slots = [lower, upper].flatMap((count, row) => Array.from({ length: count }, (_, place) => ({ row, place })));
  return slots.flatMap(({ row, place }, i): BoxPart[] => {
    const centre = {
      x: (place - (places - 1) / 2) * spacing,
      y: ROLLS_FLOOR + radius + row * 2 * radius,
      z,
    };
    return [
      { kind: "cylinder", name: `paper-roll-${i + 1}`, material: "paper", radius, length, position: centre },
      {
        kind: "cylinder",
        name: `paper-roll-core-${i + 1}`,
        material: "black",
        radius: core.radius,
        length: core.length,
        position: centre,
      },
    ];
  });
}

/**
 * The mains cable inside the box and the power strip it feeds: from the hole
 * in the right wall down onto the drawer, under the spare rolls to the
 * monitor stand's foot, over it and through the half circle in the board
 * towards the room (`x` across), behind it down into the end of the power
 * strip lying on the drawer in the room's left part, right against the board
 * and with its left end against the mini PC's block (`strip`: black, `w` ×
 * `d`, `h` high, a strain relief `relief` long at the cable's end, which the
 * cable turns into from `turn` beside it), three German sockets in its top
 * (`socket`, the first `from` its left end, `every` apart). `in`:
 * how far in front of the board the cable runs under the rolls, `drop` /
 * `climb`: how far from the foot's edge it runs down and up.
 */
export const MAINS = {
  x: -0.6,
  in: 0.6,
  drop: 0.6,
  climb: 0.8,
  out: 0.8,
  strip: { w: 14.6, d: 5, h: 4, relief: 1.2, turn: 0.3 },
  // German (Schuko) sockets: a round recess `r` round and `depth` deep, its floor `floor` thick
  // with two pin holes (`pin`: `r` round, `apart` across the strip's length), earthing clips on
  // its walls (`clip`: `w` wide, `t` thick, `below` the strip's top, `gap` off the wall)
  socket: {
    r: 1.95,
    depth: 1.6,
    floor: 0.1,
    from: 2.6,
    every: 4.6,
    count: 3,
    steps: 24,
    pin: { r: 0.25, apart: 1.9, print: 0.02 },
    clip: { w: 0.8, t: 0.15, below: 0.3, gap: 0.08 },
  },
};

/**
 * A black power strip with three German (Schuko) sockets (see {@link MAINS}):
 * its body with the sockets' recesses in its top, and in each recess its
 * floor with two pin holes and the two earthing clips on its walls.
 *
 * @param name - its name (the sockets are `${name}-socket-1` …)
 * @param at - the middle of its underside
 * @returns its parts, and the middle of each socket's floor
 */
export function powerStrip(name: string, at: Vec3): { parts: BoxPart[]; sockets: Vec3[] } {
  const { strip, socket } = MAINS;
  const { pin, clip } = socket;
  const top = at.y + strip.h;
  const floor = top - socket.depth;
  const left = at.x - strip.w / 2;
  const socketsX = Array.from({ length: socket.count }, (_, i) => left + socket.from + i * socket.every);
  const parts: BoxPart[] = [
    {
      kind: "flat",
      name,
      material: "black",
      thickness: strip.h,
      outline: rectangle(strip.w, strip.d),
      // the sockets' recesses in its top
      holes: socketsX.map((sx) =>
        Array.from({ length: socket.steps }, (_, i) => {
          const angle = -(i / socket.steps) * 2 * Math.PI;
          return { x: sx - at.x + socket.r * Math.cos(angle), z: socket.r * Math.sin(angle) };
        }),
      ),
      position: { x: at.x, y: at.y + strip.h / 2, z: at.z },
    },
    ...socketsX.flatMap((sx, i): BoxPart[] => {
      const socketName = `${name}-socket-${i + 1}`;
      return [
        // the recess's floor
        {
          kind: "cylinder",
          name: socketName,
          material: "charcoal",
          axis: "y",
          radius: socket.r,
          length: socket.floor,
          position: { x: sx, y: floor - socket.floor / 2, z: at.z },
        },
        ...[-1, 1].map((s, k): BoxPart => ({
          kind: "cylinder",
          name: `${socketName}-pin-${k + 1}`,
          material: "black",
          axis: "y",
          radius: pin.r,
          length: pin.print,
          position: { x: sx + (s * pin.apart) / 2, y: floor + pin.print / 2, z: at.z },
        })),
        // the earthing clips on its walls, across from the pin holes
        ...[-1, 1].map((s, k): BoxPart => ({
          name: `${socketName}-earth-${k + 1}`,
          material: "stainless",
          size: { w: clip.w, h: socket.depth - clip.below, d: clip.t },
          position: {
            x: sx,
            y: floor + (socket.depth - clip.below) / 2,
            z: at.z + s * (socket.r - clip.t / 2 - clip.gap),
          },
        })),
      ];
    }),
  ];
  return { parts, sockets: socketsX.map((sx) => ({ x: sx, y: floor, z: at.z })) };
}

/**
 * The mains cable inside the box and its power strip (see {@link MAINS}).
 *
 * @returns their parts
 */
function mainsInside(): BoxPart[] {
  const { x, in: inset, drop, climb, out, strip } = MAINS;
  const { base } = MONITOR_STAND;
  const r = POWER_CABLE.radius;
  const start = POWER_CABLE_PATH[0];
  const floor = INNER_FLOOR_TOP + r;
  const onFoot = INNER_FLOOR_TOP + base.h + r;
  const z = INNER_FRONT_WALL + BOARD + inset;
  // the foot's edge where the cable meets it (the foot narrows towards the front)
  const footBack = MONITOR_FOOT_Z - base.d / 2;
  const edge = (base.back + (base.front - base.back) * ((z - footBack) / base.d)) / 2;
  // right against the board towards the monitor, its left end against the mini PC's block
  const stripZ = INNER_FRONT_WALL - strip.d / 2;
  const stripLeft = -SIDE_X + BOARD / 2 + INTERIOR.pc.gap + INTERIOR.pc.w;
  const stripRight = stripLeft + strip.w;
  const middleY = INNER_FLOOR_TOP + strip.h / 2;
  return [
    {
      kind: "tube",
      name: "mains-inside",
      material: "black",
      radius: r,
      points: [
        start,
        { x: start.x - drop - climb, y: floor, z: (start.z + z) / 2 },
        { x: edge + drop, y: floor, z },
        { x: edge - climb, y: onFoot, z },
        { x: x + climb + drop, y: onFoot, z },
        { x, y: onFoot, z: INNER_FRONT_WALL + BOARD / 2 },
        { x, y: onFoot, z: INNER_FRONT_WALL - out },
        { x: stripRight + strip.relief + strip.turn, y: middleY, z: stripZ + out },
        { x: stripRight + strip.relief, y: middleY, z: stripZ },
      ],
      position: { x: 0, y: 0, z: 0 },
    },
    ...powerStrip("mains-strip", { x: stripLeft + strip.w / 2, y: INNER_FLOOR_TOP, z: stripZ }).parts,
    {
      kind: "cylinder",
      name: "mains-strip-relief",
      material: "black",
      axis: "x",
      radius: r + r / 2,
      length: strip.relief,
      position: { x: stripRight + strip.relief / 2, y: middleY, z: stripZ },
    },
  ];
}

/**
 * Rest of the cable sleeve inside the box: from the opening straight down at
 * a slant across the box to the back wall, onto the shelf (`lift` over it,
 * `knee` before the notch) and bending into straight down through the notch
 * in the shelf's back edge; so low that it passes under what hangs on the
 * key hook.
 *
 * @returns the points after the sleeve has come through the opening
 */
function sleeveInside(): Vec3[] {
  // Distances (cm) from the opening and the notch
  const route = { turnX: 2, turnY: 1.3, turnZ: 3, knee: 1.2, lift: 0.02, below: 2 };
  const inside = SIDE_X - BOARD / 2 - 2;
  const { x, z } = SHELF_NOTCH;
  // lying on the shelf where it reaches the wall
  const lying = INNER_SHELF_TOP + CABLE_SLEEVE_RADIUS + route.lift;
  return [
    { x: inside - route.turnX, y: CABLE_SLEEVE_TOP_Y - route.turnY, z: CABLE_OPENING_Z - route.turnZ },
    { x: x + route.knee, y: lying, z },
    { x, y: INNER_SHELF_TOP, z },
    { x, y: INNER_SHELF_TOP - BOARD / 2, z },
    { x, y: INNER_SHELF_TOP - BOARD - route.below, z },
  ];
}

/** How many points of the sleeve's way lie within the holder (from the connectors under the printer to its back end). */
const SLEEVE_IN_HOLDER = 4;
/** How many points of the sleeve's way lie at its end in the box, the same however the holder is (the bend at the back wall, down the notch). */
const SLEEVE_FIXED_END = 4;

/**
 * The cable sleeve with the printer's holder hanging on the box.
 *
 * @returns the points, from the printer's connectors
 */
function mountedSleevePath(): Vec3[] {
  return [...CABLE_SLEEVE_PATH, ...sleeveInside()];
}

/**
 * The cable sleeve with the printer's holder stowed: from the printer's
 * connectors under the printer to the holder's back end as when it hangs on
 * the box, then straight up the gap between it and the divider, over the
 * divider to the back wall, into the bend down through the shelf's notch.
 * As many points as with the holder on the box, so the 3D view can move the
 * one into the other; the extra ones lie on the way up.
 *
 * @returns the points
 */
function stowedSleevePath(): Vec3[] {
  const r = CABLE_SLEEVE_RADIUS;
  // Distances (cm): off the divider, up from the back end, below the way over the divider, before the back wall
  const way = { offDivider: 0.05, rise: 1.5, below: 3, beforeWall: 2 };
  const inHolder = CABLE_SLEEVE_PATH.slice(0, SLEEVE_IN_HOLDER).map(stowedHolderPoint);
  const end = inHolder[inHolder.length - 1];
  const inside = sleeveInside();
  const fixed = inside.slice(-SLEEVE_FIXED_END);
  const over = fixed[0];
  const gapX = INTERIOR.divider.x + BOARD / 2 + r + way.offDivider;
  // the points between: up the gap evenly, and the last one before the back wall
  const between = mountedSleevePath().length - SLEEVE_IN_HOLDER - SLEEVE_FIXED_END;
  const from = end.y + way.rise;
  const to = over.y - way.below;
  const upGap = Array.from({ length: between - 1 }, (_, i) => ({
    x: gapX,
    y: from + ((to - from) * i) / (between - 2),
    z: end.z,
  }));
  return [...inHolder, ...upGap, { x: gapX, y: over.y, z: over.z + way.beforeWall }, ...fixed];
}

/**
 * Hinge line of the lid: the outer back top edge (axis across, along x). The
 * hinges' knuckles sit there (seen from behind, photo); turning about it, the
 * lid lifts off the back wall without running into it.
 */
export const LID_HINGE: SidePoint = { z: BACK, y: WALL_TOP };
/** How far the lid opens (a little past upright, like the photo), in degrees. */
const LID_OPEN_DEGREES = 95;
/** How far the lid opens, in radians around the x axis. */
export const LID_OPEN_ANGLE = (LID_OPEN_DEGREES / DEGREES_PER_HALF_TURN) * Math.PI;
/**
 * The lid's two small hinges (from the photos, cm): two leaves set flat into
 * the back wall's top and the lid's underside, from the back edge forwards,
 * meeting at a knuckle of three pieces outside at the back edge; two screws
 * in each leaf. `proud` is how far a leaf stands out of its wood.
 */
const LID_HINGE_PLAN = {
  x: 11,
  w: 3.5,
  leaf: 1.3,
  sheet: 0.12,
  proud: 0.02,
  knuckle: { radius: 0.22, gap: 0.05, pieces: 3 },
  screw: { radius: 0.22, h: 0.04, inset: 0.75, from: 0.8 },
};

/**
 * The chain that keeps the opened lid from tipping over backwards (from the
 * photo, cm): screwed on under the lid through its end link, `fromHinge` in
 * from the hinge, `x` across; its other end screwed on the back face of the
 * board towards the monitor, `belowTop` below its top edge. `count` links
 * (measured, the two bent end links included) of `wire` (radius), `length` x
 * `width` outside (measured); the wire is estimated so that this chain is
 * just taut with the lid all the way open. The screw heads `head` round, `h` high.
 */
const LID_CHAIN = {
  x: CHAIN_X,
  fromHinge: 12,
  belowTop: 2,
  link: { count: 23, length: 1.5, width: 0.7, wire: 0.11, arcSteps: 8 },
  screw: { head: 0.35, h: 0.15 },
};

/** Where a link of the lid's chain lies: its centre, its long axis and its short axis. */
export interface ChainLinkPose {
  /** Centre of the link. */
  center: Vec3;
  /** Unit vector along the chain, from the lid towards the board. */
  along: Vec3;
  /** Unit vector across the link (every other link turned a quarter turn about `along`). */
  across: Vec3;
}

/**
 * One end of the chain, screwed on (photo): the last link is bent a quarter
 * turn in its middle. Its one half lies flat on the surface, the screw through
 * its eye clamping it; the other half stands straight out of the surface, the
 * next link hanging in its eye.
 */
interface ChainEnd {
  /** The screw head's middle, on the flat half's wire. */
  head: Vec3;
  /** The middle of the standing half's eye, where the next link hangs. */
  hook: Vec3;
  /** The bent link's centre line, closed. */
  points: Vec3[];
}

/**
 * The centre line of a chain link: two half circles joined by straight sides,
 * as (along, across) pairs; with a point in the middle of each side, where an
 * end link is bent.
 *
 * @returns the points, once round
 */
function chainLinkOutline(): { along: number; across: number }[] {
  const { link } = LID_CHAIN;
  const half = link.length / 2 - link.wire;
  const r = link.width / 2 - link.wire;
  const arc = (end: number): { along: number; across: number }[] =>
    Array.from({ length: link.arcSteps + 1 }, (_, i) => {
      const t = -Math.PI / 2 + (Math.PI * i) / link.arcSteps;
      return { along: end * (half - r + r * Math.cos(t)), across: end * r * Math.sin(t) };
    });
  return [...arc(1), { along: 0, across: r }, ...arc(-1), { along: 0, across: -r }];
}

/**
 * A bent end link screwed onto a surface.
 *
 * @param surface - where the screw's axis meets the surface
 * @param normal - the surface's outward direction (unit)
 * @param out - the direction the standing half points in: along the taut chain (unit)
 * @returns the screw head's middle, the hook and the link
 */
function chainEnd(surface: Vec3, normal: Vec3, out: Vec3): ChainEnd {
  // the flat half lies on the surface, under the chain: towards the chain's direction there
  const into = out.x * normal.x + out.y * normal.y + out.z * normal.z;
  const along = { x: out.x - normal.x * into, y: out.y - normal.y * into, z: out.z - normal.z * into };
  const size = Math.hypot(along.x, along.y, along.z);
  const flat = { x: along.x / size, y: along.y / size, z: along.z / size };
  const { link, screw } = LID_CHAIN;
  const eye = link.length / 2 - link.width / 2;
  const at = (p: Vec3, v: Vec3, k: number): Vec3 => ({ x: p.x + v.x * k, y: p.y + v.y * k, z: p.z + v.z * k });
  // the flat half's wire lies on the surface; the bend a half link's eye away from the screw
  const bend = at(at(surface, normal, link.wire), flat, eye);
  const across = {
    x: flat.y * normal.z - flat.z * normal.y,
    y: flat.z * normal.x - flat.x * normal.z,
    z: flat.x * normal.y - flat.y * normal.x,
  };
  const points = [...chainLinkOutline(), chainLinkOutline()[0]].map((p) =>
    // the half towards the screw lies flat, the other half points along the taut chain
    at(at(bend, p.along < 0 ? flat : out, p.along), across, p.across),
  );
  return {
    head: at(surface, normal, 2 * link.wire + screw.h / 2),
    hook: at(bend, out, eye),
    points,
  };
}

/**
 * Turns a direction under the lid the way the lid turns when it opens (or back, with a negative angle).
 *
 * @param v - the direction
 * @param angle - the angle (radians)
 * @returns the turned direction
 */
function turnWithLid(v: Vec3, angle: number): Vec3 {
  return {
    x: v.x,
    y: v.y * Math.cos(angle) + v.z * Math.sin(angle),
    z: -v.y * Math.sin(angle) + v.z * Math.cos(angle),
  };
}

/** How often the end links' bend is worked out again from where the taut chain then runs (it settles fast). */
const CHAIN_END_ROUNDS = 8;

/**
 * The chain's two end links, bent so far that with the lid all the way open the
 * taut chain runs on straight out of them, without a kink: under the lid (with
 * the lid closed) and on the board towards the monitor.
 */
const [CHAIN_END_TOP, CHAIN_END_BOTTOM] = (() => {
  const top = {
    surface: { x: LID_CHAIN.x, y: LID_HINGE.y, z: LID_HINGE.z + LID_CHAIN.fromHinge },
    normal: { x: 0, y: -1, z: 0 },
  };
  const bottom = {
    surface: { x: LID_CHAIN.x, y: WALL_TOP - LID_CHAIN.belowTop, z: INNER_FRONT_WALL },
    normal: { x: 0, y: 0, z: -1 },
  };
  // start along the line between the screws, then point each standing half at the other's hook
  let from = onOpenLid(top.surface, LID_OPEN_ANGLE);
  let to = bottom.surface;
  let ends: ChainEnd[] = [];
  for (let round = 0; round < CHAIN_END_ROUNDS; round++) {
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    const n = Math.hypot(d.x, d.y, d.z);
    const down = { x: d.x / n, y: d.y / n, z: d.z / n };
    ends = [
      chainEnd(top.surface, top.normal, turnWithLid(down, -LID_OPEN_ANGLE)),
      chainEnd(bottom.surface, bottom.normal, { x: -down.x, y: -down.y, z: -down.z }),
    ];
    from = onOpenLid(ends[0].hook, LID_OPEN_ANGLE);
    to = ends[1].hook;
  }
  return ends;
})();
/** Where the chain's screws are (with the lid closed). */
const CHAIN_TOP = CHAIN_END_TOP.head;
const CHAIN_BOTTOM = CHAIN_END_BOTTOM.head;
/** Where the loose links hang from: the standing halves' eyes. */
const CHAIN_HOOK_BOTTOM = CHAIN_END_BOTTOM.hook;

/**
 * Where a point under the lid is with the lid opened by an angle: turned about
 * the hinge like the lid's group in the 3D view.
 *
 * @param p - the point with the lid closed
 * @param angle - how far the lid is open (radians)
 * @returns the point
 */
function onOpenLid(p: Vec3, angle: number): Vec3 {
  const dy = p.y - LID_HINGE.y;
  const dz = p.z - LID_HINGE.z;
  return {
    x: p.x,
    y: LID_HINGE.y + dy * Math.cos(angle) + dz * Math.sin(angle),
    z: LID_HINGE.z - dy * Math.sin(angle) + dz * Math.cos(angle),
  };
}

/**
 * Where the loose links hang from under the lid, with the lid opened by an angle.
 *
 * @param angle - how far the lid is open (radians)
 * @returns the top end link's hook
 */
function chainTopAt(angle: number): Vec3 {
  return onOpenLid(CHAIN_END_TOP.hook, angle);
}

/** The chain's loose links: how many, their spacing (taut with the lid all the way open) and its length. */
const CHAIN_LINKS = (() => {
  const { link } = LID_CHAIN;
  const from = chainTopAt(LID_OPEN_ANGLE);
  const span = Math.hypot(CHAIN_HOOK_BOTTOM.y - from.y, CHAIN_HOOK_BOTTOM.z - from.z);
  // all but the two bent end links; they interlock: each about its inside length further on
  const count = link.count - 2;
  return { count, pitch: (span - link.length) / (count - 1), length: span };
})();

/**
 * How the chain's shape is solved: bisection steps and limits, how slack
 * counts as taut, samples along a curve, how far apart its tangent is taken
 * (cm), and how far it may loop sideways on the shelf (towards the divider).
 */
const CATENARY = { steps: 60, maxU: 30, maxA: 1e4, slack: 1e-6, samples: 64, tangentStep: 0.05, maxBends: 6 };

/** A path through space by distance along it: from 0 to its length. */
type ChainPath = (s: number) => Vec3;

/**
 * Turns a list of points into a path by distance along it.
 *
 * @param points - the points, in order
 * @returns the path and its length
 */
function polylinePath(points: Vec3[]): { at: ChainPath; length: number } {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    const q = points[i - 1];
    lengths.push(lengths[i - 1] + Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z));
  }
  const length = lengths[lengths.length - 1];
  const at: ChainPath = (s) => {
    const t = Math.max(0, Math.min(length, s));
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < t) i++;
    const f = (t - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    const p = points[i - 1];
    const q = points[i];
    return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, z: p.z + (q.z - p.z) * f };
  };
  return { at, length };
}

/**
 * Bisection for an increasing function: where it reaches a value.
 *
 * @param f - the function
 * @param value - the value to reach
 * @param lo - lower end of the search
 * @param hi - upper end of the search
 * @returns the argument
 */
function solveRising(f: (u: number) => number, value: number, lo: number, hi: number): number {
  let a = lo;
  let b = hi;
  for (let i = 0; i < CATENARY.steps; i++) {
    const u = (a + b) / 2;
    if (f(u) < value) a = u;
    else b = u;
  }
  return (a + b) / 2;
}

/**
 * A chain of a given length hanging freely between two points in the upright
 * plane at `x`: a catenary, or a straight line when it is taut.
 *
 * @param x - the plane
 * @param from - the upper end
 * @param to - the other end
 * @param length - the chain's length
 * @returns the points along it
 */
function hangingChain(x: number, from: SidePoint, to: SidePoint, length: number): Vec3[] {
  const straight = Math.hypot(to.y - from.y, to.z - from.z);
  const n = CATENARY.samples;
  if (length <= straight * (1 + CATENARY.slack)) {
    return Array.from({ length: n + 1 }, (_, i) => ({
      x,
      y: from.y + ((to.y - from.y) * i) / n,
      z: from.z + ((to.z - from.z) * i) / n,
    }));
  }
  // From the end with the smaller z: sinh(u) / u = sqrt(LÂ² - vÂ²) / h, then a = h / 2u
  const flip = to.z < from.z;
  const [p1, p2] = flip ? [to, from] : [from, to];
  const h = p2.z - p1.z;
  const v = p2.y - p1.y;
  const u = solveRising((w) => Math.sinh(w) / w, Math.sqrt(length * length - v * v) / h, 0, CATENARY.maxU);
  const a = h / (2 * u);
  const z0 = (p1.z + p2.z) / 2 - a * Math.atanh(v / length);
  const c = p1.y - a * Math.cosh((p1.z - z0) / a);
  const start = Math.sinh((p1.z - z0) / a);
  return Array.from({ length: n + 1 }, (_, i) => {
    const s = (length * i) / n;
    const z = z0 + a * Math.asinh((flip ? length - s : s) / a + start);
    return { x, y: a * Math.cosh((z - z0) / a) + c, z };
  });
}

/**
 * A chain too long to hang free above the shelf: it hangs down from the lid,
 * lies on the shelf and rises to the board's screw; where even then it is too
 * long, the part on the shelf bends aside: once towards +x (at most
 * `room.right`), or in more bends to both sides (at most `room.left` to -x).
 *
 * @param x - the upright plane of its ends
 * @param from - the upper end
 * @param to - the end on the board
 * @param length - the chain's length
 * @param rest - height of its middle line lying on the shelf
 * @param room - how far it may bend aside on the shelf, to either side
 * @param room.left - towards -x
 * @param room.right - towards +x
 * @returns the points along it
 */
function restingChain(
  x: number,
  from: SidePoint,
  to: SidePoint,
  length: number,
  rest: number,
  room: { left: number; right: number },
): Vec3[] {
  const h1 = from.y - rest;
  const h2 = Math.max(0, to.y - rest);
  const across = Math.abs(to.z - from.z);
  const dir = Math.sign(to.z - from.z) || 1;
  // each hanging end is half a catenary with its low point on the shelf: a sets how far it reaches out
  const reach = (a: number, hh: number): number => (a === 0 ? 0 : a * Math.acosh(1 + hh / a));
  const arc = (a: number, hh: number): number => Math.sqrt(hh * hh + 2 * a * hh);
  const total = (a: number): number => across - reach(a, h1) - reach(a, h2) + arc(a, h1) + arc(a, h2);
  const widest = solveRising((a) => reach(a, h1) + reach(a, h2), across, 0, CATENARY.maxA);
  const a = length >= total(0) ? 0 : solveRising((w) => -total(w), -length, 0, widest);
  const n = CATENARY.samples;
  const hang = (end: SidePoint, hh: number, toward: number): Vec3[] => {
    const s = arc(a, hh);
    // from the end down to the low point, by distance r still to go
    return Array.from({ length: n + 1 }, (_, i) => {
      const r = (s * (n - i)) / n;
      const out = a === 0 ? 0 : a * Math.asinh(r / a);
      return { x, y: rest + Math.sqrt(a * a + r * r) - a, z: end.z + toward * (reach(a, hh) - out) };
    });
  };
  const down = hang(from, h1, dir);
  const up = hang(to, h2, -dir).reverse();
  // the part on the shelf, as long as what is left; bent aside in a half sine if longer than the gap
  const flat = Math.max(0, length - arc(a, h1) - arc(a, h2));
  const z1 = down[down.length - 1].z;
  const z2 = up[0].z;
  const gap = Math.abs(z2 - z1);
  const bump = (amp: number, bends: number): Vec3[] =>
    Array.from({ length: n + 1 }, (_, i) => ({
      x: x + amp * Math.sin((bends * Math.PI * i) / n),
      y: rest,
      z: z1 + ((z2 - z1) * i) / n,
    }));
  // one bend to the right, or as few bends to both sides as take up its length
  const reachAside = (bends: number): number => (bends === 1 ? room.right : Math.min(room.left, room.right));
  let bends = 1;
  while (bends < CATENARY.maxBends && polylinePath(bump(reachAside(bends), bends)).length < flat) bends++;
  const amp =
    flat <= gap
      ? 0
      : Math.min(
          reachAside(bends),
          solveRising((w) => polylinePath(bump(w, bends)).length, flat, 0, reachAside(bends)),
        );
  return [...down, ...bump(amp, bends).slice(1, -1), ...up];
}

/**
 * Where each link of the lid's chain lies with the lid opened by an angle:
 * slack it hangs as a catenary from the lid's screw to the board's, resting
 * on the shelf where it would hang lower; taut with the lid all the way open.
 *
 * @param angle - how far the lid is open (radians)
 * @returns one pose per link, from the lid down
 */
export function lidChainPoses(angle: number): ChainLinkPose[] {
  const { link, x } = LID_CHAIN;
  const from = chainTopAt(angle);
  const rest = INNER_SHELF_TOP + link.width / 2;
  const free = hangingChain(x, from, CHAIN_HOOK_BOTTOM, CHAIN_LINKS.length);
  // on the shelf: up to its end at the divider, and up to the customer display standing on it
  const room = {
    right: INTERIOR.divider.x + BOARD / 2 - x - link.width / 2,
    left: x - (INTERIOR.display.x + DISPLAY.head.w / 2) - link.width / 2,
  };
  const points = free.every((p) => p.y >= rest)
    ? free
    : restingChain(x, from, CHAIN_HOOK_BOTTOM, CHAIN_LINKS.length, rest, room);
  const path = polylinePath(points);
  // with the lid barely open even the bend on the shelf cannot take it all: the slack links slide together
  const squeeze = Math.min(1, path.length / CHAIN_LINKS.length);
  return Array.from({ length: CHAIN_LINKS.count }, (_, i): ChainLinkPose => {
    const s = (link.length / 2 + i * CHAIN_LINKS.pitch) * squeeze;
    const ahead = path.at(s + CATENARY.tangentStep);
    const behind = path.at(s - CATENARY.tangentStep);
    const d = { x: ahead.x - behind.x, y: ahead.y - behind.y, z: ahead.z - behind.z };
    const n = Math.hypot(d.x, d.y, d.z);
    const along = { x: d.x / n, y: d.y / n, z: d.z / n };
    // every other link lies across the chain's upright plane: its short axis is x, made square to the chain
    const flat = { x: 1 - along.x * along.x, y: -along.x * along.y, z: -along.x * along.z };
    const f = Math.hypot(flat.x, flat.y, flat.z);
    const lying = { x: flat.x / f, y: flat.y / f, z: flat.z / f };
    const standing = {
      x: lying.y * along.z - lying.z * along.y,
      y: lying.z * along.x - lying.x * along.z,
      z: lying.x * along.y - lying.y * along.x,
    };
    return { center: path.at(s), along, across: i % 2 === 0 ? lying : standing };
  });
}

/**
 * The lid's chain: the two screws and the links, built where they are with the
 * lid all the way open (taut); the 3D view moves each link as the lid swings.
 *
 * @returns the screws (the top one swings with the lid) and the links
 */
function lidChain(): BoxPart[] {
  const { link, screw } = LID_CHAIN;
  const outline = chainLinkOutline();
  const ends = [
    { name: "lid-chain-end-top", end: CHAIN_END_TOP, swingsWithLid: true },
    { name: "lid-chain-end-bottom", end: CHAIN_END_BOTTOM, swingsWithLid: false },
  ].map(({ name, end, swingsWithLid }): BoxPart => ({
    kind: "tube",
    name,
    material: "metal",
    radius: link.wire,
    points: end.points,
    position: { x: 0, y: 0, z: 0 },
    lid: "open",
    ...(swingsWithLid ? { swingsWithLid } : {}),
  }));
  const links = lidChainPoses(LID_OPEN_ANGLE).map(({ center, along, across }, i): BoxPart => ({
    kind: "tube",
    name: `lid-chain-link-${i + 1}`,
    material: "metal",
    radius: link.wire,
    points: [...outline, outline[0]].map((p) => ({
      x: center.x + along.x * p.along + across.x * p.across,
      y: center.y + along.y * p.along + across.y * p.across,
      z: center.z + along.z * p.along + across.z * p.across,
    })),
    position: { x: 0, y: 0, z: 0 },
    lid: "open",
    chainLink: i,
  }));
  return [
    {
      kind: "cylinder",
      name: "lid-chain-screw-top",
      material: "stainless",
      axis: "y",
      radius: screw.head,
      length: screw.h,
      position: CHAIN_TOP,
      swingsWithLid: true,
    },
    { ...torxFacing("lid-chain-screw-top", CHAIN_TOP, screw, "y", -1), swingsWithLid: true },
    {
      kind: "cylinder",
      name: "lid-chain-screw-bottom",
      material: "stainless",
      axis: "z",
      radius: screw.head,
      length: screw.h,
      position: CHAIN_BOTTOM,
    },
    torxFacing("lid-chain-screw-bottom", CHAIN_BOTTOM, screw, "z", -1),
    ...ends,
    ...links,
  ];
}

/** Pixel size of the Box ID card image, so the card keeps its proportions. */
const BOX_ID_IMAGE = { w: 636, h: 445 };
/**
 * The laminated Box ID card under the lid (from the photo, cm): the card, the
 * clear laminate's margin around it, and how far in from the lid's right and
 * front edges the laminate sits.
 */
const BOX_ID_CARD = {
  w: 11,
  margin: LAMINATE.margin,
  fromRight: 2.3,
  fromFront: 2.3,
  laminate: LAMINATE.thick,
};

/**
 * The hook in the middle of the back wall's inside (photo of the opened box),
 * with the drawer's key and three NFC tags on a ring (cm). The hook: a screw
 * hook as in the drawing `Hacken.png`, a wire (`wire` thick) screwed in at
 * `x`, `fromTop` under the wall's top edge (the sleeve runs below): a straight
 * `shank` out of the wall, a `bend` down (`reach` long, its curve pulled by
 * `pull` at both ends, drawn through `steps` points) into the bottom of a
 * round `loop` about the shank's line (`across` over the wire; from `fromDegrees` at the
 * bottom near the wall forwards, up and back over the top to `toDegrees`,
 * where it stays open towards the wall; angles from straight forwards, up
 * counted positive). The ring (`radius`, its wire `ringWire`) hangs in the
 * loop's bottom. The tags: teardrops (a
 * `small` round top with the hole and a `big` round bottom `apart`, `thick`),
 * hanging side by side from the ring (`spread` apart), one behind the other;
 * the key (a flat `head`, a round `shaft`) in front of them, `gap` between
 * each and from the wall. Shapes are drawn through `samples` points.
 */
const KEY_HOOK = {
  // just right of the lid's chain; the tags clear of the sleeve coming over the divider with the printer stowed
  x: 0.2,
  wire: 0.12,
  fromTop: 2,
  shank: 0.3,
  bend: { reach: 0.5, pull: 0.25, steps: 12 },
  loop: { across: 1.5, fromDegrees: -120, toDegrees: 120, steps: 24 },
  ring: { radius: 0.9, wire: 0.07 },
  tag: { small: 0.5, big: 1.4, apart: 2.1, thick: 0.4, spread: 0.8 },
  key: {
    at: -0.3,
    head: { w: 2, h: 1.6, below: 0.35, corner: 0.5 },
    thick: 0.25,
    hole: 0.2,
    blade: { w: 0.75, length: 2.2, thick: 0.18 },
  },
  // the tags hang right against the wall
  gap: 0.02,
  samples: 24,
};

/** Points per quarter round on the key's head. */
const KEY_ARC_STEPS = 6;
/** Points round the key's hole. */
const KEY_HOLE_STEPS = 24;
/**
 * The key's blade seen from the front, in shares of its width (across, from
 * its middle) and length (down from the head): straight along one edge, its
 * cuts in and out along the other, a pointed tip.
 */
const KEY_BLADE = [
  { x: -0.5, y: 0 },
  { x: 0.5, y: 0 },
  { x: 0.5, y: -0.14 },
  { x: 0.2, y: -0.23 },
  { x: 0.5, y: -0.32 },
  { x: 0.25, y: -0.41 },
  { x: 0.5, y: -0.5 },
  { x: 0.12, y: -0.61 },
  { x: 0.5, y: -0.7 },
  { x: 0.28, y: -0.8 },
  { x: 0.4, y: -0.89 },
  { x: 0.1, y: -1 },
  { x: -0.5, y: -0.93 },
];
/**
 * A teardrop seen from the front: round at the top and, larger, at the bottom,
 * the straight sides touching both.
 *
 * @param small - radius of the top
 * @param big - radius of the bottom
 * @param apart - distance between their middles (the bottom's lower)
 * @returns the outline (x across, y up), the top's middle at 0
 */
function teardrop(small: number, big: number, apart: number): { x: number; y: number }[] {
  const n = KEY_HOOK.samples;
  // where the sides touch the circles: tilted from level by this much
  const tilt = Math.asin((big - small) / apart);
  const arc = (r: number, cy: number, from: number, to: number): { x: number; y: number }[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = from + ((to - from) * i) / n;
      return { x: r * Math.cos(a), y: cy + r * Math.sin(a) };
    });
  return [...arc(small, 0, tilt, Math.PI - tilt), ...arc(big, -apart, Math.PI - tilt, 2 * Math.PI + tilt)];
}

/**
 * The key hook with the drawer's key and the NFC tags.
 *
 * @returns the parts
 */
function keyHook(): BoxPart[] {
  const { x, wire, fromTop, shank, bend, loop, ring, tag, key, gap, samples } = KEY_HOOK;
  const wall = INNER_BACK;
  // screwed in that far under the wall's top edge, the shank in the loop's middle
  const shaft = WALL_TOP - fromTop;
  // (measured over the wire)
  const radius = loop.across / 2 - wire;
  // (the lowest of the loop's wire: there the ring hangs)
  const y = shaft - radius;
  // against the wall: the tags one behind the other (red, green, blue), the key in front
  const tagZ = [0, 1, 2].map((k) => wall + gap + tag.thick / 2 + k * tag.thick);
  const keyZ = tagZ[2] + tag.thick / 2 + gap + key.thick / 2;
  const radians = (degrees: number): number => (degrees / DEGREES_PER_HALF_TURN) * Math.PI;
  const from = radians(loop.fromDegrees);
  const to = radians(loop.toDegrees);
  // the loop's middle: far enough out for the shank and the bend to reach its start
  const ringZ = wall + shank + bend.reach - radius * Math.cos(from);
  const round = Array.from({ length: loop.steps + 1 }, (_, i) => {
    const angle = from + ((to - from) * i) / loop.steps;
    return { x, y: shaft + radius * Math.sin(angle), z: ringZ + radius * Math.cos(angle) };
  });
  // the bend: leaving the shank straight forwards, arriving along the loop
  /** A spot of the wire seen from the side: up and out of the wall. */
  type Spot = { y: number; z: number };
  const mix = (a: Spot, b: Spot, t: number): Spot => ({ y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
  const start: Spot = { y: shaft, z: wall + shank };
  const end: Spot = { y: round[0].y, z: round[0].z };
  const leave: Spot = { y: start.y, z: start.z + bend.pull };
  const arrive: Spot = { y: end.y - bend.pull * Math.cos(from), z: end.z + bend.pull * Math.sin(from) };
  const curve = Array.from({ length: bend.steps }, (_, i) => {
    const t = i / bend.steps;
    const [a, b, c] = [mix(start, leave, t), mix(leave, arrive, t), mix(arrive, end, t)];
    const spot = mix(mix(a, b, t), mix(b, c, t), t);
    return { x, y: spot.y, z: spot.z };
  });
  // the ring's wire rests on the hook's
  const centre = { y: y + wire + ring.wire - ring.radius };
  const hang = (dx: number): number => centre.y - Math.sqrt(ring.radius ** 2 - dx ** 2);
  const tags: [string, BoxMaterial, number, number][] = [
    ["red", "tagRed", -tag.spread, tagZ[0]],
    ["green", "tagGreen", tag.spread, tagZ[1]],
    ["blue", "tagBlue", 0, tagZ[2]],
  ];
  const { w, h, below, corner } = key.head;
  // the ring through a hole `below` the head's top
  const keyTop = hang(key.at) + below;
  return [
    {
      kind: "tube",
      name: "key-hook",
      material: "stainless",
      radius: wire,
      points: [{ x, y: shaft, z: wall }, ...curve, ...round],
      position: { x: 0, y: 0, z: 0 },
    },
    {
      kind: "tube",
      name: "key-ring",
      material: "stainless",
      radius: ring.wire,
      points: Array.from({ length: samples + 1 }, (_, i) => {
        const a = (2 * Math.PI * i) / samples;
        return { x: x + ring.radius * Math.sin(a), y: centre.y + ring.radius * Math.cos(a), z: ringZ };
      }),
      position: { x: 0, y: 0, z: 0 },
    },
    ...tags.map(([color, material, dx, z]): BoxPart => ({
      kind: "section",
      name: `key-tag-${color}`,
      material,
      thickness: tag.thick,
      outline: teardrop(tag.small, tag.big, tag.apart),
      // the ring through the hole in the round top
      position: { x: x + dx, y: hang(dx), z },
    })),
    // a flat key: its rounded head with the hole the ring runs through, below it the blade
    // with its cuts along one edge and a pointed tip
    {
      kind: "section",
      name: "drawer-key-head",
      material: "metal",
      thickness: key.thick,
      outline: roundedRectangle(w, h, corner, KEY_ARC_STEPS).map((p) => ({ x: p.x, y: p.z - h / 2 })),
      holes: [
        Array.from({ length: KEY_HOLE_STEPS }, (_, i) => {
          const a = -(2 * Math.PI * i) / KEY_HOLE_STEPS;
          return { x: key.hole * Math.cos(a), y: -below + key.hole * Math.sin(a) };
        }),
      ],
      position: { x: x + key.at, y: keyTop, z: keyZ },
    },
    {
      kind: "section",
      name: "drawer-key-blade",
      material: "metal",
      thickness: key.blade.thick,
      outline: KEY_BLADE.map((p) => ({ x: p.x * key.blade.w, y: p.y * key.blade.length })),
      position: { x: x + key.at, y: keyTop - h, z: keyZ },
    },
  ];
}

/**
 * The Box ID card under the lid: seen when the lid is open, right at the top.
 *
 * @returns the laminate and the card on it (both swing with the lid)
 */
function boxIdCard(): BoxPart[] {
  const { w, margin, fromRight, fromFront, laminate } = BOX_ID_CARD;
  const d = (w * BOX_ID_IMAGE.h) / BOX_ID_IMAGE.w;
  const lamW = w + 2 * margin;
  const lamD = d + 2 * margin;
  const x = LID_WIDTH / 2 - fromRight - lamW / 2;
  const z = BACK + SIDE_FLAT_TOP - fromFront - lamD / 2;
  const under = WALL_TOP - laminate;
  return [
    {
      name: "box-id-laminate",
      material: "laminate",
      size: { w: lamW, h: laminate, d: lamD },
      position: { x, y: WALL_TOP - laminate / 2, z },
      swingsWithLid: true,
    },
    // The image's top is at the lid's front edge, which is up when the lid is open
    {
      name: "box-id-sign",
      material: "boxIdSign",
      size: { w, h: FACE_DEPTH, d },
      position: { x, y: under - FACE_DEPTH / 2, z },
      swingsWithLid: true,
    },
  ];
}

/**
 * The lid's two hinges, at the top of the back wall.
 *
 * @returns the leaves, knuckles and screws (those on the lid swing with it)
 */
function lidHinges(): BoxPart[] {
  const { x, w, leaf, sheet, proud, knuckle, screw } = LID_HINGE_PLAN;
  const piece = (w - (knuckle.pieces - 1) * knuckle.gap) / knuckle.pieces;
  const wallFace = LID_HINGE.y + proud;
  const lidFace = LID_HINGE.y - proud;
  return [-1, 1].flatMap((side, i): BoxPart[] => {
    const n = i + 1;
    const cx = side * x;
    const screwXs = [cx - w / 2 + screw.inset, cx + w / 2 - screw.inset];
    return [
      {
        name: `lid-hinge-wall-${n}`,
        material: "metal",
        size: { w, h: sheet, d: leaf },
        position: { x: cx, y: wallFace - sheet / 2, z: LID_HINGE.z + leaf / 2 },
      },
      {
        name: `lid-hinge-lid-${n}`,
        material: "metal",
        size: { w, h: sheet, d: leaf },
        position: { x: cx, y: lidFace + sheet / 2, z: LID_HINGE.z + leaf / 2 },
        swingsWithLid: true,
      },
      // knuckle: three pieces along the hinge line, the middle one belongs to the lid's leaf
      ...[-1, 0, 1].map((k, j): BoxPart => ({
        kind: "cylinder",
        name: `lid-hinge-knuckle-${n}-${j + 1}`,
        material: "metal",
        axis: "x",
        radius: knuckle.radius,
        length: piece,
        position: { x: cx + k * (piece + knuckle.gap), y: LID_HINGE.y, z: LID_HINGE.z },
        ...(k === 0 ? { swingsWithLid: true } : {}),
      })),
      // two screw heads on the wall's leaf, two under the lid's leaf
      ...screwXs.flatMap((sx, j): BoxPart[] => {
        const name = `lid-hinge-screw-${n}-${j + 1}`;
        const position = { x: sx, y: wallFace + screw.h / 2, z: LID_HINGE.z + screw.from };
        const head = { head: screw.radius, h: screw.h };
        return [
          { kind: "cylinder", name, material: "stainless", axis: "y", radius: screw.radius, length: screw.h, position },
          torxFacing(name, position, head, "y", 1),
        ];
      }),
      ...screwXs.flatMap((sx, j): BoxPart[] => {
        const name = `lid-hinge-screw-${n}-${j + screwXs.length + 1}`;
        const position = { x: sx, y: lidFace - screw.h / 2, z: LID_HINGE.z + screw.from };
        const head = { head: screw.radius, h: screw.h };
        return [
          {
            kind: "cylinder",
            name,
            material: "stainless",
            axis: "y",
            radius: screw.radius,
            length: screw.h,
            position,
            swingsWithLid: true,
          },
          { ...torxFacing(name, position, head, "y", -1), swingsWithLid: true },
        ];
      }),
    ];
  });
}

/** Hinge of the paper cover in the box's side view: the axis (across, along x) it swings about. */
export const COVER_HINGE: SidePoint = printerPoint(PRINTER_HINGE.at);

/** Names of the printer holder's parts: the printer, its holder's boards, brackets and screws, the NFC reader. */
const HOLDER_PART = /^(printer-|nfc-|holder-bracket|holder-screw)/;
/** The holder's wooden boards and laminated sign: clicking them (with the lid open) stows the holder or takes it out. */
const HOLDER_HANDLE = /^printer-(side-board|board|sign|laminate)$/;

/**
 * Marks the parts of the printer's holder: they move with it when it is
 * stowed; its boards stow it (with the lid open); the printer does not open
 * while it is stowed.
 *
 * @param part - any part of the box
 * @returns the part, marked if it belongs to the holder
 */
function onHolder(part: BoxPart): BoxPart {
  if (!HOLDER_PART.test(part.name)) return part;
  const toggles: BoxPart["toggles"] = HOLDER_HANDLE.test(part.name)
    ? { device: "holder", needs: "lid" }
    : part.toggles && { ...part.toggles, blockedBy: "holder" };
  return { ...part, movesWithHolder: true, ...(toggles ? { toggles } : {}) };
}

/**
 * The Torx recess of a screw head: a star whose six lobes swing between the
 * outer and the inner radius.
 *
 * @param size - how large against {@link SCREW}'s head (smaller screws, smaller recess)
 * @returns its outline round its middle, as two coordinates across the head
 */
function torxStar(size = 1): { u: number; v: number }[] {
  const { lobes, lobe, waist, samples } = SCREW.torx;
  return Array.from({ length: samples }, (_, i) => {
    const a = (2 * Math.PI * i) / samples;
    const r = size * (waist + ((lobe - waist) * (1 + Math.cos(lobes * a))) / 2);
    return { u: r * Math.cos(a), v: r * Math.sin(a) };
  });
}

/**
 * Heights of the screws into a tall board: the first and the last
 * {@link SIDE_SCREW}'s `fromEdge` from its bottom and top, the others evenly between.
 *
 * @param bottom - the board's bottom
 * @param top - the board's top
 * @param count - how many screws (at least two)
 * @returns their heights, from the bottom
 */
function fromEdges(bottom: number, top: number, count: number): number[] {
  const from = bottom + SIDE_SCREW.fromEdge;
  const to = top - SIDE_SCREW.fromEdge;
  return Array.from({ length: count }, (_, k) => from + ((to - from) * k) / (count - 1));
}

/**
 * The Torx recess on a screw head facing along an axis (up or down, or to the
 * front or back), its star as much smaller than {@link SCREW}'s as the head is.
 *
 * @param name - the head's name (the recess gets "-torx" added)
 * @param centre - the head's middle
 * @param head - the head's size
 * @param head.head - its radius
 * @param head.h - its height along the axis
 * @param axis - the axis the head faces along: y (up or down) or z (front or back)
 * @param facing - which way along it the head's face looks: -1 or 1
 * @returns the recess
 */
function torxFacing(
  name: string,
  centre: Vec3,
  head: { head: number; h: number },
  axis: "y" | "z",
  facing: number,
): BoxPart {
  const { print } = SCREW.torx;
  const star = torxStar(head.head / SCREW.radius);
  const face = centre[axis] + facing * (head.h / 2 + print / 2);
  if (axis === "y") {
    return {
      kind: "flat",
      name: `${name}-torx`,
      material: "black",
      thickness: print,
      outline: star.map((p) => ({ x: p.u, z: p.v })),
      position: { x: centre.x, y: face, z: centre.z },
    };
  }
  return {
    kind: "section",
    name: `${name}-torx`,
    material: "black",
    thickness: print,
    outline: star.map((p) => ({ x: p.u, y: p.v })),
    position: { x: centre.x, y: centre.y, z: face },
  };
}

/**
 * The screws holding the side walls to a board between them: heads on the
 * walls' outsides, at the board's middle from back to front.
 *
 * @param board - the board
 * @param board.name - the screws' names start with it
 * @param board.z - its middle from back to front
 * @param board.ys - the screws' heights, the same in each wall
 * @returns their heads and Torx recesses
 */
function sideScrews(board: { name: string; z: number; ys: number[] }): BoxPart[] {
  const { name, z, ys } = board;
  const places = [-1, 1].flatMap((outward) => ys.map((y) => ({ outward, y })));
  return places.flatMap(({ outward, y }, i) =>
    screwAcross(`${name}-${i + 1}`, { x: (outward * BOX_WIDTH) / 2, y, z }, outward),
  );
}

/**
 * A screw driven across (along x) into a face: its head on the face, a little
 * proud, with the Torx recess.
 *
 * @param name - the head's name (the recess gets "-torx" added)
 * @param at - where the screw's axis meets the face
 * @param outward - which way the face points: -1 left, 1 right
 * @param proud - how far its head stands out of the face (negative: sunk in)
 * @returns the head and its recess
 */
function screwAcross(name: string, at: Vec3, outward: number, proud = SCREW.proud): BoxPart[] {
  const { radius, h, torx } = SCREW;
  return [
    {
      kind: "cylinder",
      axis: "x",
      name,
      material: "stainless",
      radius,
      length: h,
      position: { x: at.x + outward * (proud - h / 2), y: at.y, z: at.z },
    },
    {
      kind: "profile",
      name: `${name}-torx`,
      material: "black",
      thickness: torx.print,
      outline: torxStar().map((p) => ({ z: at.z + p.u, y: at.y + p.v })),
      position: { x: at.x + outward * (proud + torx.print / 2), y: 0, z: 0 },
    },
  ];
}

/**
 * The printer holder's side board is screwed to its back board: `count`
 * screws from the side board's outside (against the box wall while the holder
 * hangs there) into the middle of the back board's edge, evenly from
 * `fromTop` below the top down to `aboveCut` above the side board's
 * cut-off lower back corner.
 */
const HOLDER_SCREW = { count: 3, fromTop: 2.5, aboveCut: 2.5 };

/**
 * The screws joining the printer holder's side board and back board.
 *
 * @returns their heads and Torx recesses
 */
function holderScrews(): BoxPart[] {
  const { count, fromTop, aboveCut } = HOLDER_SCREW;
  const z = HOLDER_BACK + BOARD / 2;
  // where the side board's cut-off corner leaves its back edge at the screws' line
  const [upper, lower] = PRINTER_REAR_SLANT;
  const cutY = upper.y + ((z - upper.z) * (lower.y - upper.y)) / (lower.z - upper.z);
  const top = HOLDER_BOARD_TOP - fromTop;
  const bottom = cutY + aboveCut;
  // flush: the board lies against the box wall, or stowed against the board towards the monitor
  const flush = -SCREW.torx.print / 2;
  return Array.from({ length: count }, (_, k) => {
    const y = bottom + ((top - bottom) * k) / (count - 1);
    return screwAcross(`holder-screw-${k + 1}`, { x: RIGHT_OUTSIDE, y, z }, -1, flush);
  }).flat();
}

/**
 * The screws holding the foot battens to the side walls, seen from below:
 * their heads, Torx recesses and the wood above them.
 *
 * @returns the parts
 */
function footScrews(): BoxPart[] {
  const { radius, h, torx } = SCREW;
  const bottom = GLIDER.h + FOOT_SCREW.sink;
  const top = GLIDER.h + FOOT_HEIGHT;
  const star = torxStar().map((p) => ({ x: p.u, z: p.v }));
  return footScrewPlaces().flatMap(({ x, z }, i): BoxPart[] => [
    {
      kind: "cylinder",
      axis: "y",
      name: `foot-screw-${i + 1}`,
      material: "stainless",
      radius,
      length: h,
      position: { x, y: bottom + h / 2, z },
    },
    {
      kind: "flat",
      name: `foot-screw-${i + 1}-torx`,
      material: "black",
      thickness: torx.print,
      outline: star,
      position: { x, y: bottom - torx.print / 2, z },
    },
    // the wood above the head, up to the batten's top (the hole only goes as deep as the head)
    {
      kind: "cylinder",
      axis: "y",
      name: `foot-screw-${i + 1}-wood`,
      material: "wood",
      radius,
      length: top - bottom - h,
      position: { x, y: (top + bottom + h) / 2, z },
    },
  ]);
}

/**
 * Where the screws holding the foot battens sit, seen from below.
 *
 * @returns their middles
 */
function footScrewPlaces(): { x: number; z: number }[] {
  return [FOOT_Z.front, FOOT_Z.back].flatMap((z) =>
    [-SIDE_X, SIDE_X].flatMap((x) => [-FOOT_SCREW.apart, FOOT_SCREW.apart].map((off) => ({ x, z: z + off }))),
  );
}

/**
 * A foot batten under the box: as long as the box is wide, with the holes its
 * screws' heads are sunk into.
 *
 * @param name - its name
 * @param z - its middle from back to front
 * @returns the batten
 */
function footBatten(name: string, z: number): BoxPart {
  const { radius } = SCREW;
  const { samples } = FOOT_SCREW;
  const w = BOX_WIDTH / 2;
  const d = FOOT_DEPTH / 2;
  const holes = footScrewPlaces()
    .filter((p) => Math.abs(p.z - z) < d)
    .map((p) =>
      // clockwise against the outline, so they stay holes
      Array.from({ length: samples }, (_, i) => {
        const a = -(2 * Math.PI * i) / samples;
        return { x: p.x + radius * Math.cos(a), z: p.z - z + radius * Math.sin(a) };
      }),
    );
  return {
    kind: "flat",
    name,
    material: "wood",
    // battens: the grain runs along them
    grain: "x",
    thickness: FOOT_HEIGHT,
    outline: [
      { x: -w, z: -d },
      { x: w, z: -d },
      { x: w, z: d },
      { x: -w, z: d },
    ],
    holes,
    position: { x: 0, y: GLIDER.h + FOOT_HEIGHT / 2, z },
  };
}

/** All parts of the BonPrinter Box, before the printer holder's are marked. */
const PARTS: BoxPart[] = [
  // Two battens under the box as feet
  footBatten("foot-front", FOOT_Z.front),
  footBatten("foot-back", FOOT_Z.back),
  ...[FOOT_Z.front, FOOT_Z.back].flatMap((z, row) =>
    GLIDER_X.map((x, i): BoxPart => ({
      kind: "cylinder",
      axis: "y",
      name: `glider-${row * GLIDER_X.length + i + 1}`,
      material: "felt",
      radius: GLIDER.radius,
      length: GLIDER.h,
      position: { x, y: GLIDER.h / 2, z },
    })),
  ),
  ...footScrews(),
  ...sideScrews({
    name: "back-screw",
    z: BACK + BOARD / 2,
    ys: fromEdges(WALL_TOP - BACK_WALL_HEIGHT, WALL_TOP, SIDE_SCREW.back),
  }),
  ...sideScrews({
    name: "inner-front-screw",
    z: INNER_FRONT_WALL + BOARD / 2,
    ys: fromEdges(INNER_FLOOR_TOP, WALL_TOP, SIDE_SCREW.innerFront),
  }),
  // the narrow middle board on the drawer: one in the middle of each end
  ...sideScrews({ name: "middle-screw", z: MIDDLE_FRONT - MIDDLE_DEPTH / 2, ys: [MIDDLE_TOP - BOARD / 2] }),

  // Wooden box: side walls, back wall, lid and the middle board on the drawer
  {
    kind: "profile",
    name: "side-left",
    material: "wood",
    thickness: BOARD,
    position: { x: -SIDE_X, y: 0, z: 0 },
    outline: SIDE_OUTLINE,
    holes: SIDE_HOLES,
  },
  {
    kind: "profile",
    name: "side-right",
    material: "wood",
    thickness: BOARD,
    position: { x: SIDE_X, y: 0, z: 0 },
    outline: SIDE_OUTLINE_RIGHT,
    holes: [...SIDE_HOLES, POWER_HOLE],
  },
  {
    name: "back-wall",
    material: "wood",
    size: { w: INNER_WIDTH, h: BACK_WALL_HEIGHT, d: BOARD },
    position: { x: 0, y: WALL_TOP - BACK_WALL_HEIGHT / 2, z: BACK + BOARD / 2 },
  },
  // laminated like the Box ID card: the clear laminate against the wall, the sign on it
  {
    name: "back-laminate",
    material: "laminate",
    size: { w: CASH_SIGN.w + 2 * LAMINATE.margin, h: CASH_SIGN.h + 2 * LAMINATE.margin, d: LAMINATE.thick },
    position: { x: 0, y: WALL_TOP - CASH_SIGN.top - CASH_SIGN.h / 2, z: BACK - LAMINATE.thick / 2 },
  },
  {
    name: "back-sign",
    material: "cashSign",
    size: { w: CASH_SIGN.w, h: CASH_SIGN.h, d: FACE_DEPTH },
    position: { x: 0, y: WALL_TOP - CASH_SIGN.top - CASH_SIGN.h / 2, z: BACK - LAMINATE.thick - FACE_DEPTH / 2 },
  },
  {
    name: "lid",
    // glazed like the box, then sealed with boat varnish on top and round the edges
    material: "varnished",
    size: { w: LID_WIDTH, h: BOARD, d: SIDE_FLAT_TOP },
    position: { x: 0, y: WALL_TOP + BOARD / 2, z: BACK + SIDE_FLAT_TOP / 2 },
    swingsWithLid: true,
    toggles: { device: "lid" },
  },
  ...lidHinges(),
  ...lidChain(),
  ...boxIdCard(),
  ...keyHook(),
  ...boxInterior(),
  ...spareRolls(),
  // the mains cable inside: from the side hole under the rolls through the half circle to the power strip
  ...mainsInside(),
  {
    kind: "flat",
    name: "middle-board",
    material: "wood",
    thickness: BOARD,
    outline: middleBoardOutline(),
    position: { x: 0, y: MIDDLE_TOP - BOARD / 2, z: MIDDLE_FRONT - MIDDLE_DEPTH / 2 },
  },

  // Safescan LD-4141 cash drawer: housing, front panel with note slot, lock and label
  {
    name: "drawer",
    material: "black",
    size: { w: INNER_WIDTH, h: DRAWER.h, d: DRAWER.d },
    position: { x: 0, y: WALL_BOTTOM + DRAWER.h / 2, z: INNER_FRONT - DRAWER.front - DRAWER.d / 2 },
  },
  {
    name: "drawer-bottom",
    material: "sheet",
    size: { w: INNER_WIDTH - 2 * DRAWER_BOTTOM_EDGE, h: FACE_DEPTH, d: DRAWER.d - 2 * DRAWER_BOTTOM_EDGE },
    position: { x: 0, y: WALL_BOTTOM - FACE_DEPTH / 2, z: INNER_FRONT - DRAWER.front - DRAWER.d / 2 },
  },
  // the fixed frame, with the opening the inner front sits in flush; clicking it opens or closes the drawer too
  // (it looks like part of the front)
  {
    kind: "section",
    name: "drawer-front",
    material: "black",
    toggles: { device: "drawer" },
    thickness: DRAWER.front,
    outline: [
      { x: -INNER_WIDTH / 2, y: 0 },
      { x: INNER_WIDTH / 2, y: 0 },
      { x: INNER_WIDTH / 2, y: DRAWER.h },
      { x: -INNER_WIDTH / 2, y: DRAWER.h },
    ],
    holes: [
      roundedRectangle(DRAWER_PANEL.w, DRAWER_PANEL.h, DRAWER_FRONT.face.radius, DRAWER_FRONT.face.arcSteps).map(
        (p) => ({ x: p.x, y: DRAWER_PANEL.y - WALL_BOTTOM + p.z }),
      ),
    ],
    position: { x: 0, y: WALL_BOTTOM, z: INNER_FRONT - DRAWER.front / 2 },
  },
  onDrawer(
    {
      kind: "roundedPlate",
      name: "drawer-face",
      material: "charcoal",
      size: { w: DRAWER_PANEL.w, h: DRAWER_PANEL.h, d: DRAWER_FRONT.face.out },
      radius: DRAWER_FRONT.face.radius,
      // flush with the frame
      position: { x: 0, y: DRAWER_PANEL.y, z: INNER_FRONT - DRAWER_FRONT.face.out / 2 },
    },
    false,
  ),
  onDrawer(
    {
      name: "drawer-slot",
      material: "black",
      size: { w: DRAWER_SLOT.w, h: DRAWER_FRONT.slot.h, d: DRAWER_FRONT.slot.d },
      position: {
        x: DRAWER_SLOT.x,
        y: onDrawerFront(DRAWER_FRONT.slot.fromTop),
        z: DRAWER_FACE_FRONT + DRAWER_FRONT.slot.d / 2,
      },
    },
    false,
  ),
  onDrawer(
    {
      kind: "cylinder",
      name: "drawer-lock",
      // a silver lock (photo)
      material: "chrome",
      radius: DRAWER_FRONT.lock.ring,
      length: DRAWER_FRONT.lock.out,
      position: {
        x: acrossDrawerFront(DRAWER_FRONT.lock.x),
        y: onDrawerFront(DRAWER_FRONT.lock.fromTop),
        z: DRAWER_FACE_FRONT + DRAWER_FRONT.lock.out / 2,
      },
    },
    false,
  ),
  onDrawer(
    {
      kind: "cylinder",
      name: "drawer-lock-core",
      material: "chrome",
      radius: DRAWER_FRONT.lock.core,
      length: DRAWER_FRONT.lock.out + FACE_GAP,
      position: {
        x: acrossDrawerFront(DRAWER_FRONT.lock.x),
        y: onDrawerFront(DRAWER_FRONT.lock.fromTop),
        z: DRAWER_FACE_FRONT + (DRAWER_FRONT.lock.out + FACE_GAP) / 2,
      },
    },
    false,
  ),
  onDrawer(
    {
      name: "drawer-lock-keyway",
      material: "black",
      size: { w: DRAWER_FRONT.lock.keyway.w, h: DRAWER_FRONT.lock.keyway.h, d: FACE_DEPTH },
      position: {
        x: acrossDrawerFront(DRAWER_FRONT.lock.x),
        y: onDrawerFront(DRAWER_FRONT.lock.fromTop),
        z: DRAWER_FACE_FRONT + DRAWER_FRONT.lock.out + FACE_GAP + FACE_DEPTH / 2,
      },
    },
    false,
  ),
  onDrawer(
    {
      name: "drawer-label",
      material: "safescanLabel",
      size: { w: DRAWER_LABEL_WIDTH, h: DRAWER_FRONT.label.h, d: DRAWER_FRONT.label.d },
      position: {
        x: acrossDrawerFront((DRAWER_FRONT.label.from + DRAWER_FRONT.label.to) / 2),
        y: onDrawerFront(DRAWER_FRONT.label.fromTop),
        z: DRAWER_FACE_FRONT + DRAWER_FRONT.label.d / 2,
      },
    },
    false,
  ),
  ...drawerTray(),

  // Touch monitor on the 45Â° slope, standing on two small blocks
  {
    name: "monitor-block-left",
    material: "wood",
    size: { w: MONITOR_BLOCK.w, h: MONITOR_BLOCK.h, d: MONITOR_BLOCK.d },
    position: { x: -middleNotchHalf(), y: MIDDLE_TOP + MONITOR_BLOCK.h / 2, z: MONITOR_BLOCK_Z },
  },
  {
    name: "monitor-block-right",
    material: "wood",
    size: { w: MONITOR_BLOCK.w, h: MONITOR_BLOCK.h, d: MONITOR_BLOCK.d },
    position: { x: middleNotchHalf(), y: MIDDLE_TOP + MONITOR_BLOCK.h / 2, z: MONITOR_BLOCK_Z },
  },
  {
    name: "monitor",
    monitorKind: "plain",
    toggles: { device: "panelPc" },
    material: "black",
    size: { w: MONITOR.w, h: MONITOR.h, d: MONITOR.d },
    position: MONITOR_CENTER,
    tilt: MONITOR.tilt,
  },
  {
    name: "monitor-back",
    monitorKind: "plain",
    toggles: { device: "panelPc" },
    material: "black",
    size: { w: MONITOR_BACK.w, h: MONITOR_BACK.h, d: MONITOR_BACK.d },
    position: alongNormal(MONITOR_CENTER, MONITOR.tilt, -(MONITOR.d / 2 + MONITOR_BACK.d / 2)),
    tilt: MONITOR.tilt,
  },
  // The panel shows the app window on the Windows desktop with the taskbar (drawn by the 3D view)
  {
    name: "screen",
    monitorKind: "plain",
    toggles: { device: "panelPc" },
    material: "screen",
    size: { w: MONITOR_PANEL.w, h: MONITOR_PANEL.h, d: FACE_DEPTH },
    position: alongNormal(MONITOR_CENTER, MONITOR.tilt, MONITOR_SCREEN_OUT),
    tilt: MONITOR.tilt,
  },

  // Own monitor stand inside the box: a black folding stand (photo)
  ...monitorStand(),
  // The SumUp Solo card terminal on the floor beside the box
  ...sumupSolo(),

  // Removable printer holder on the right: side board against the box, back board behind the printer
  {
    kind: "profile",
    name: "printer-side-board",
    material: "wood",
    thickness: BOARD,
    position: { x: RIGHT_OUTSIDE + BOARD / 2, y: 0, z: 0 },
    outline: [
      { z: HOLDER_BACK, y: HOLDER_BOARD_TOP },
      ...bracketSeats(HOLDER_BOARD_TOP, true),
      { z: HOLDER_SIDE_FRONT, y: HOLDER_BOARD_TOP },
      { z: HOLDER_SIDE_FRONT, y: HOLDER_BOARD_BOTTOM },
      HOLDER_SIDE_CUT[1],
      HOLDER_SIDE_CUT[0],
    ],
  },
  {
    name: "printer-board",
    material: "wood",
    size: { w: PRINTER_WIDTH, h: HOLDER_BOARD_HEIGHT, d: BOARD },
    position: { x: HOLDER_X, y: HOLDER_BOARD_MIDDLE, z: HOLDER_BACK + BOARD / 2 },
  },
  ...holderBrackets(),
  ...holderScrews(),
  // laminated like the Box ID card: the clear laminate against the board, the sign on it
  {
    name: "printer-laminate",
    material: "laminate",
    size: { w: HOLDER.signW + 2 * LAMINATE.margin, h: RENTAL_SIGN_HEIGHT + 2 * LAMINATE.margin, d: LAMINATE.thick },
    position: {
      x: HOLDER_X,
      y: HOLDER_BOARD_TOP - HOLDER.signTop - RENTAL_SIGN_HEIGHT / 2,
      z: HOLDER_BACK - LAMINATE.thick / 2,
    },
  },
  {
    name: "printer-sign",
    material: "rentalSign",
    size: { w: HOLDER.signW, h: RENTAL_SIGN_HEIGHT, d: FACE_DEPTH },
    position: {
      x: HOLDER_X,
      y: HOLDER_BOARD_TOP - HOLDER.signTop - RENTAL_SIGN_HEIGHT / 2,
      z: HOLDER_BACK - LAMINATE.thick - FACE_DEPTH / 2,
    },
  },

  {
    kind: "tube",
    name: "cable-sleeve",
    // a black braided sleeve (photo)
    material: "braid",
    radius: CABLE_SLEEVE_RADIUS,
    points: mountedSleevePath(),
    position: { x: 0, y: 0, z: 0 },
    holder: "mounted",
  },
  {
    kind: "tube",
    name: "stowed-cable-sleeve",
    material: "braid",
    radius: CABLE_SLEEVE_RADIUS,
    points: stowedSleevePath(),
    position: { x: 0, y: 0, z: 0 },
    holder: "stowed",
  },
  {
    kind: "tube",
    name: "display-cable-in-box",
    material: "black",
    display: "inside",
    radius: DISPLAY_CABLE_RADIUS,
    points: displayCableInBoxPath(),
    position: { x: 0, y: 0, z: 0 },
  },
  {
    kind: "tube",
    name: "display-cable",
    material: "black",
    display: "lid",
    radius: DISPLAY_CABLE_RADIUS,
    points: DISPLAY_CABLE_PATH,
    position: { x: 0, y: 0, z: 0 },
  },

  // Epson wall bracket: keyhole plate on the board, flanges, base sheet on the printer
  {
    name: "printer-rail",
    material: "metal",
    size: { w: PRINTER_BRACKET.plate.w / MM_PER_CM, h: PRINTER_BRACKET.plate.h / MM_PER_CM, d: BRACKET_SHEET },
    position: {
      x: HOLDER_X,
      y: printerPoint({ fromRear: PRINTER_BRACKET.plate.fromRear, fromBottom: 0 }).y,
      z: PRINTER_BACK + BRACKET_SHEET / 2,
    },
  },
  bracketFlange("printer-rail-flange-top", 1),
  bracketFlange("printer-rail-flange-bottom", -1),
  {
    name: "printer-rail-base",
    material: "metal",
    size: { w: PRINTER_BRACKET.base.w / MM_PER_CM, h: PRINTER_BRACKET.base.h / MM_PER_CM, d: BRACKET_SHEET },
    position: onPrinter(0, { fromRear: PRINTER_BRACKET.plate.fromRear, fromBottom: -PRINTER_BRACKET.sheet / 2 }),
    tilt: PRINTER_LEAN,
  },

  // Epson TM-T20III mounted upright: housing, feet and controls, NFC reader on top.
  // Closed: one outer skin with the paper cover. Open: the housing without the cover,
  // and the cover with lever, LEDs and feed button turned about its hinge.
  ...PRINTER_SKIN.map((strip, i): BoxPart => ({
    ...printerStrip(strip, `printer-skin-${i + 1}`, "black", 0),
    printer: "closed",
  })),
  {
    ...printerStrip(PRINTER_LEVER, "printer-lever", "leverGrey", PRINTER_ROUNDING),
    printer: "closed",
    toggles: { device: "printer" },
  },
  ...COVER_CONTROLS.map(({ name, closed, control }): BoxPart => ({
    ...printerControl(name, closed, control),
    printer: "closed",
  })),
  ...PRINTER_BODY.map((strip, i): BoxPart => ({
    ...printerStrip(strip, `printer-body-${i + 1}`, "black", 0),
    printer: "open",
  })),
  ...PRINTER_PAPER_COVER.map((strip, i): BoxPart => ({
    ...printerStrip(openStrip(strip), `printer-cover-${i + 1}`, "black", 0),
    printer: "open",
    toggles: { device: "printer" },
    swingsWithCover: true,
  })),
  {
    ...printerStrip(openStrip(PRINTER_LEVER), "printer-lever-open", "leverGrey", PRINTER_ROUNDING),
    printer: "open",
    toggles: { device: "printer" },
    swingsWithCover: true,
  },
  ...COVER_CONTROLS.map(({ name, open, control }): BoxPart => ({
    ...printerControl(`${name}-open`, open, control, true),
    printer: "open",
    swingsWithCover: true,
  })),
  ...PRINTER_FEET.map((foot, i) => printerControl(`printer-foot-${i + 1}`, "charcoal", foot)),
  ...printerPaper(),
  {
    name: "printer-power-switch",
    material: "charcoal",
    size: {
      w: PRINTER_POWER_SWITCH.w / MM_PER_CM,
      h: PRINTER_POWER_SWITCH.rise / MM_PER_CM,
      d: PRINTER_POWER_SWITCH.d / MM_PER_CM,
    },
    position: onPrinter(PRINTER_POWER_SWITCH.x, {
      fromRear:
        PRINTER_FACE_BOTTOM.fromRear +
        (PRINTER_POWER_SWITCH.fromBottom - PRINTER_FACE_BOTTOM.fromBottom) * Math.tan(PRINTER_FACE_SLANT) +
        PRINTER_POWER_SWITCH.rise / 2,
      fromBottom: PRINTER_POWER_SWITCH.fromBottom,
    }),
    tilt: PRINTER_LEAN - PRINTER_FACE_SLANT,
  },
  {
    name: "printer-epson-label",
    material: "epsonLabel",
    size: {
      w: PRINTER_EPSON_LABEL.w / MM_PER_CM,
      h: PRINTER_EPSON_LABEL.print / MM_PER_CM,
      d: PRINTER_EPSON_LABEL.h / MM_PER_CM,
    },
    position: onPrinter(PRINTER_EPSON_LABEL.x, {
      fromRear:
        PRINTER_FACE_BOTTOM.fromRear +
        (PRINTER_EPSON_LABEL.fromBottom - PRINTER_FACE_BOTTOM.fromBottom) * Math.tan(PRINTER_FACE_SLANT) +
        PRINTER_EPSON_LABEL.lift +
        PRINTER_EPSON_LABEL.print / 2,
      fromBottom: PRINTER_EPSON_LABEL.fromBottom,
    }),
    tilt: PRINTER_LEAN - PRINTER_FACE_SLANT,
  },
  // ACS ACR1252U NFC reader lying lengthwise: body, top panel with the NFC mark, cable strain relief at the back
  {
    kind: "profile",
    name: "nfc-reader",
    material: "black",
    thickness: NFC_READER.width,
    position: { x: NFC_CENTER.x, y: 0, z: 0 },
    outline: roundedSection(NFC_CENTER, NFC_READER.length, NFC_READER.h, NFC_READER.topRadius, NFC_READER.bottomRadius),
    rounding: NFC_READER.rounding,
  },
  ...nfcReaderTop(),
  ...powerCableAs("out", [
    {
      kind: "tube",
      name: "power-cable",
      material: "black",
      radius: POWER_CABLE.radius,
      points: POWER_CABLE_PATH,
      position: { x: 0, y: 0, z: 0 },
    },
    ...powerPlug(),
  ]),
  ...powerCableAs("stowed", stowedPowerCable()),
  {
    kind: "tube",
    name: "nfc-cable",
    material: "black",
    radius: NFC_CABLE_RADIUS,
    points: NFC_CABLE_PATH,
    position: { x: 0, y: 0, z: 0 },
  },

  // Bixolon BCD-3000 customer display: on the lid, facing the customer at the back, while the lid is
  // closed; once it opens, the display stands inside on the left
  ...DISPLAY_ON_LID,
  ...DISPLAY_ON_LID.map(displayInside),
];

/**
 * The Speedport W 701V router (cm; measured, its depth of 7 cm from its data
 * sheet, the rest from photos of all its sides), standing on its lower edge,
 * its silver face to the front.
 * - `face`: the silver front plate with the mirroring silver window in its
 *   middle (`window`: the black `frame` round it, the `pane` with the maker's
 *   logo, each `print` thick); over and under the frame a row of the lamps'
 *   names (`leds`: each strip `w` wide and `h` high, `gap` off the frame).
 * - `body`: the white housing behind it (`in` smaller all round): first a
 *   straight `wall`, then a steep `slope` (`d` deep) in to its flat back, which
 *   begins `top` below the housing's upper edge and `side` in from its sides.
 * - `raised`: the narrow foot standing on the flat back, from `fromTop` below
 *   the router's upper edge down to the floor; on it the silver type `label`
 *   (without its text: `x` from the middle towards the antenna's side,
 *   `fromTop`) and the two black `slots` of the phone sockets (`count` of them
 *   `pitch` apart, the first `x` likewise, `fromTop`).
 * - `hood`: the wide foot over the sockets, as wide as `w`: it comes out of
 *   the narrow foot at `top` (`d` behind the body's back, `h` over the floor),
 *   slopes down to its `edge` furthest back (`d`, from `high` down to `low`)
 *   and is hollow underneath, back to the `wall` the sockets are in (that far
 *   behind the body's back); a `leg` at either end stands on the floor.
 * - `sockets`: on the wall under the hood (`up` over the floor, each `print`
 *   thick, a black opening `in` smaller in each): from the side away from the
 *   antenna the two grey phone line sockets (`line`), the four yellow network
 *   sockets (`lan`), each `w` wide and `h` high and `pitch` apart, the row
 *   starting `from` the body's edge; then the round black power socket (`power`).
 * - `vents`: black slots on the body's slope (`print` off it, each reaching
 *   from `from` to `to` of the slope's way in): a row of `top.count` along the
 *   upper slope, a column of `side.count` down either side's.
 * - `antenna`: white, on the top behind the face, `x` from the middle: its
 *   joint `joint` over the housing, from there its thicker foot (`foot`) and
 *   its rod (`rod`), each `r` thick and `h` long, its end bevelled by `tip`.
 *   It is drawn folded down, lying along the upper edge towards the middle;
 *   the 3D view swings it upright about its joint.
 */
const SPEEDPORT = {
  w: 23,
  h: 15.2,
  face: { d: 0.7, radius: 0.7 },
  window: { frame: { s: 5.5, radius: 0.5 }, pane: { w: 4.7, h: 4.7 }, print: 0.02 },
  leds: { w: 5.5, h: 1.2, gap: 0.1 },
  body: { in: 0.2, radius: 0.7, wall: 1.5, slope: { d: 0.7, top: 1.8, side: 1.8 } },
  raised: { w: 17, d: 0.8, radius: 0.6, fromTop: 5 },
  label: { w: 7, h: 3.5, x: -3.5, fromTop: 6.6, print: 0.01 },
  slots: { w: 0.45, h: 1.6, x: 4.9, pitch: 1.3, count: 2, fromTop: 6.6, print: 0.01 },
  hood: {
    w: 18.5,
    rounding: 0.2,
    top: { d: 0.8, h: 3.3 },
    edge: { d: 4.1, high: 2, low: 1.6 },
    wall: 2.6,
    leg: { w: 1.6, h: 2 },
  },
  sockets: {
    up: 0.35,
    print: 0.02,
    in: 0.2,
    from: 5.6,
    pitch: 1.75,
    line: { w: 1.4, h: 1.2, count: 2 },
    lan: { w: 1.5, h: 1.2, count: 4 },
    power: { r: 0.45, gap: 1.2 },
  },
  vents: {
    print: 0.01,
    from: 0.15,
    to: 0.85,
    top: { count: 28, w: 0.22, pitch: 0.58 },
    side: { count: 16, h: 0.2, pitch: 0.55, fromTop: 3.2 },
  },
  antenna: { x: -9.1, joint: 0.5, foot: { r: 0.45, h: 2.7 }, rod: { r: 0.35, h: 5.8 }, tip: 0.2 },
};

/**
 * The Speedport W 701V router standing on its lower edge, its face to the front.
 *
 * @param prefix - what its parts' names begin with
 * @param at - the middle of its face's lower edge, on the face's outside
 * @param turned - whether it stands turned half round, its face to the back
 * @param antennaToggle - which device a click on its antenna unfolds (and folds again)
 * @returns the parts
 */
function speedport(
  prefix: string,
  at: Vec3,
  turned: boolean,
  antennaToggle: NonNullable<BoxPart["toggles"]>,
): BoxPart[] {
  // turned half round, what was left is right and what was behind is in front
  const s = turned ? -1 : 1;
  const { w, h, face, window, leds, body, raised, label, slots, hood, sockets, vents, antenna } = SPEEDPORT;
  // from the front back: the face's back, the straight wall's end, the body's flat back, the narrow foot's back
  const faceBack = at.z - s * face.d;
  const wallBack = faceBack - s * body.wall;
  const bodyBack = wallBack - s * body.slope.d;
  const raisedBack = bodyBack - s * raised.d;
  const [low, top] = [at.y, at.y + h];
  const wall = bodyBack - s * hood.wall;
  // the slope's outer edge (at the straight wall's end) and its inner edge (at the flat back)
  const outer = { x: w / 2 - body.in, top: top - body.in, low: low + body.in };
  const inner = { x: outer.x - body.slope.side, top: outer.top - body.slope.top };
  // a flat four-cornered face between the given points (x from the router's middle)
  const quad = (name: string, material: BoxMaterial, points: Vec3[]): BoxPart => ({
    kind: "quad",
    name: `${prefix}-${name}`,
    material,
    points: points.map((p) => ({ ...p, x: s * p.x })),
    position: { x: at.x, y: 0, z: 0 },
  });
  // a point of the upper slope `x` from the middle, and of a side's slope `y` high, `t` of the way in (`off` the slope)
  const onTop = (x: number, t: number, off: number): Vec3 => ({
    x,
    y: outer.top + (inner.top - outer.top) * t + off,
    z: wallBack + (bodyBack - wallBack) * t - s * off,
  });
  const onSide = (side: number, y: number, t: number, off: number): Vec3 => ({
    x: side * (outer.x + (inner.x - outer.x) * t + off),
    y,
    z: wallBack + (bodyBack - wallBack) * t - s * off,
  });
  // a thin print on a face looking back, its middle `x` from the router's and `y` high
  const print = (
    name: string,
    material: BoxMaterial,
    size: { w: number; h: number },
    x: number,
    y: number,
    on: number,
    t: number,
  ): BoxPart => ({
    name: `${prefix}-${name}`,
    material,
    size: { ...size, d: t },
    position: { x: at.x + s * x, y, z: on - (s * t) / 2 },
  });
  // the sockets in a row from the side away from the antenna: a coloured block each, a black opening in it
  const kinds = [
    ...Array.from({ length: sockets.line.count }, () => ({
      name: "line",
      material: "routerSilver" as const,
      size: sockets.line,
    })),
    ...Array.from({ length: sockets.lan.count }, () => ({
      name: "lan",
      material: "portYellow" as const,
      size: sockets.lan,
    })),
  ];
  const socketAt = (i: number): number => w / 2 - sockets.from - i * sockets.pitch;
  const ventsTop = (vents.top.count - 1) * vents.top.pitch;
  const sideUp = (k: number): number => top - vents.side.fromTop - k * vents.side.pitch;
  // the antenna's joint over the housing's upper edge, and its rod's outline from there to its end
  const pivot = { x: at.x + s * antenna.x, y: outer.top + antenna.joint, z: (faceBack + wallBack) / 2 };
  const reach = antenna.foot.h + antenna.rod.h;
  const rod = [
    { r: 0, along: 0 },
    { r: antenna.foot.r, along: 0 },
    { r: antenna.foot.r, along: antenna.foot.h },
    { r: antenna.rod.r, along: antenna.foot.h },
    { r: antenna.rod.r, along: reach - antenna.tip },
    { r: antenna.rod.r - antenna.tip, along: reach },
    { r: 0, along: reach },
  ];
  return [
    {
      kind: "roundedPlate",
      name: `${prefix}-face`,
      material: "routerSilver",
      size: { w, h, d: face.d },
      radius: face.radius,
      position: { x: at.x, y: (low + top) / 2, z: at.z - (s * face.d) / 2 },
    },
    {
      kind: "roundedPlate",
      name: `${prefix}-window-frame`,
      material: "black",
      size: { w: window.frame.s, h: window.frame.s, d: window.print },
      radius: window.frame.radius,
      position: { x: at.x, y: (low + top) / 2, z: at.z + (s * window.print) / 2 },
    },
    {
      name: `${prefix}-window`,
      material: "routerWindow",
      size: { w: window.pane.w, h: window.pane.h, d: window.print },
      position: { x: at.x, y: (low + top) / 2, z: at.z + s * (window.print + window.print / 2) },
    },
    ...(["routerLedsTop", "routerLedsBottom"] as const).map((material, i): BoxPart => {
      const side = i === 0 ? 1 : -1;
      return {
        name: `${prefix}-leds-${i + 1}`,
        material,
        size: { w: leds.w, h: leds.h, d: window.print },
        position: {
          x: at.x,
          y: (low + top) / 2 + side * (window.frame.s / 2 + leds.gap + leds.h / 2),
          z: at.z + (s * window.print) / 2,
        },
      };
    }),
    {
      kind: "roundedPlate",
      name: `${prefix}-body`,
      material: "sumupWhite",
      size: { w: 2 * outer.x, h: outer.top - outer.low, d: body.wall },
      radius: body.radius,
      position: { x: at.x, y: (outer.low + outer.top) / 2, z: (faceBack + wallBack) / 2 },
    },
    // behind the straight wall the housing slopes in at the top and at both sides, down to its flat back
    {
      name: `${prefix}-back`,
      material: "sumupWhite",
      size: { w: 2 * inner.x, h: inner.top - outer.low, d: body.slope.d },
      position: { x: at.x, y: (outer.low + inner.top) / 2, z: (wallBack + bodyBack) / 2 },
    },
    quad("slope-top", "sumupWhite", [
      { x: -outer.x, y: outer.top, z: wallBack },
      { x: outer.x, y: outer.top, z: wallBack },
      { x: inner.x, y: inner.top, z: bodyBack },
      { x: -inner.x, y: inner.top, z: bodyBack },
    ]),
    ...[-1, 1].map((side, i) =>
      quad(`slope-side-${i + 1}`, "sumupWhite", [
        { x: side * outer.x, y: outer.low, z: wallBack },
        { x: side * outer.x, y: outer.top, z: wallBack },
        { x: side * inner.x, y: inner.top, z: bodyBack },
        { x: side * inner.x, y: outer.low, z: bodyBack },
      ]),
    ),
    {
      kind: "roundedPlate",
      name: `${prefix}-raised`,
      material: "sumupWhite",
      size: { w: raised.w, h: top - raised.fromTop - low, d: raised.d },
      radius: raised.radius,
      position: { x: at.x, y: (low + top - raised.fromTop) / 2, z: (bodyBack + raisedBack) / 2 },
    },
    print("label", "routerSilver", label, label.x, top - label.fromTop - label.h / 2, raisedBack, label.print),
    ...Array.from({ length: slots.count }, (_, i) =>
      print(
        `phone-slot-${i + 1}`,
        "black",
        slots,
        slots.x + i * slots.pitch,
        top - slots.fromTop - slots.h / 2,
        raisedBack,
        slots.print,
      ),
    ),
    {
      kind: "profile",
      name: `${prefix}-hood`,
      material: "sumupWhite",
      thickness: hood.w,
      rounding: hood.rounding,
      outline: [
        { z: bodyBack - s * hood.top.d, y: low + hood.top.h },
        { z: bodyBack - s * hood.edge.d, y: low + hood.edge.high },
        { z: bodyBack - s * hood.edge.d, y: low + hood.edge.low },
        { z: wall, y: low + hood.edge.low },
        { z: wall, y: low },
        { z: bodyBack, y: low },
        { z: bodyBack, y: low + hood.top.h },
      ],
      position: { x: at.x, y: 0, z: 0 },
    },
    ...[-1, 1].map((side, i): BoxPart => {
      const reach = hood.edge.d - hood.wall;
      return {
        name: `${prefix}-hood-leg-${i + 1}`,
        material: "sumupWhite",
        size: { w: hood.leg.w, h: hood.leg.h, d: reach },
        position: {
          x: at.x + side * (hood.w / 2 - hood.leg.w / 2),
          y: low + hood.leg.h / 2,
          z: wall - (s * reach) / 2,
        },
      };
    }),
    ...kinds.flatMap(({ name, material, size }, i) => [
      print(`socket-${name}-${i + 1}`, material, size, socketAt(i), low + sockets.up + size.h / 2, wall, sockets.print),
      print(
        `socket-${name}-${i + 1}-opening`,
        "black",
        { w: size.w - 2 * sockets.in, h: size.h - 2 * sockets.in },
        socketAt(i),
        low + sockets.up + size.h / 2,
        wall - s * sockets.print,
        sockets.print,
      ),
    ]),
    {
      kind: "cylinder",
      name: `${prefix}-socket-power`,
      material: "black",
      radius: sockets.power.r,
      length: sockets.print,
      position: {
        x: at.x + s * (socketAt(kinds.length - 1) - sockets.pitch - sockets.power.gap),
        y: low + sockets.up + sockets.lan.h / 2,
        z: wall - (s * sockets.print) / 2,
      },
    },
    ...Array.from({ length: vents.top.count }, (_, i) => {
      const x = -ventsTop / 2 + i * vents.top.pitch;
      const [from, to] = [x - vents.top.w / 2, x + vents.top.w / 2];
      return quad(`vent-top-${i + 1}`, "black", [
        onTop(from, vents.from, vents.print),
        onTop(to, vents.from, vents.print),
        onTop(to, vents.to, vents.print),
        onTop(from, vents.to, vents.print),
      ]);
    }),
    ...[-1, 1].flatMap((side, i) =>
      Array.from({ length: vents.side.count }, (_, k) => {
        const [from, to] = [sideUp(k) - vents.side.h / 2, sideUp(k) + vents.side.h / 2];
        return quad(`vent-side-${i + 1}-${k + 1}`, "black", [
          onSide(side, from, vents.from, vents.print),
          onSide(side, to, vents.from, vents.print),
          onSide(side, to, vents.to, vents.print),
          onSide(side, from, vents.to, vents.print),
        ]);
      }),
    ),
    // the antenna: a knuckle on the housing, the rod on it folded down along the upper edge towards the middle
    {
      kind: "lathe",
      name: `${prefix}-antenna-joint`,
      material: "sumupWhite",
      axis: "y",
      profile: [
        { r: 0, along: 0 },
        { r: antenna.foot.r, along: 0 },
        { r: antenna.foot.r, along: antenna.joint + antenna.foot.r },
        { r: 0, along: antenna.joint + antenna.foot.r },
      ],
      position: { ...pivot, y: outer.top },
    },
    {
      kind: "lathe",
      name: `${prefix}-antenna`,
      material: "sumupWhite",
      axis: "x",
      // (turned, it points the other way: the same outline from its end back to the joint)
      profile: turned ? [...rod].reverse().map((p) => ({ r: p.r, along: -p.along })) : rod,
      position: pivot,
      toggles: antennaToggle,
      swingsWithAntenna: { device: antennaToggle.device, turn: (s * Math.PI) / 2 },
    },
  ];
}

/**
 * The kitchen printer: the same receipt printer in a wooden box of its own
 * (same wood, same white glaze), standing on the floor right of the cash box
 * (cm, from the photos of the real one and as measured on it). The
 * box (`w` wide, `d` deep, its walls `h` high) stands on four `glider`s
 * (brown caps, grey `felt` on them with a `hole` for the cross-head `screw`,
 * their middles `in` from the box's edges both ways); its side walls run
 * from back to front, the back wall, the floor and a cross wall stand between
 * them, the cross wall `rear` before the back wall (the bay for the power
 * strip). The printer stands upright in the front left bay, open to the
 * front, in the middle between the left wall and the divider, its wall
 * bracket on the cross wall; right of the divider a front panel (`panel`
 * wide) closes the bay for the spare rolls and cables, flush with the walls'
 * front edges. A loose lid lies on
 * top, exactly as large as the box (its edges rounded by `rounding`), in two
 * pieces (photo from above): its back right `corner` is cut off slantwise,
 * `across` along the back edge and `along` the right one, the two lying
 * against each other without a gap; a click on either takes both off together: lifted `lift` straight up, moved to
 * the right and laid on the floor `aside` beside the box (`steps`: the share
 * of the way's time by which each of the three is done). While the router's
 * antenna stands up or the mains cable is out, the corner piece does not go on
 * with it: it lies on the printer under the lid, and slips `under` the large
 * piece on its way there. Under it (`inside`,
 * as in the photo with the lid off): in the bay behind the front panel a white
 * power `strip` on the floor (`beside` from the divider), two black power
 * `supply` units plugged into it (`gap` apart); over them a `shelf` of plain
 * wood (not glazed, `h` thick) fills the bay, on it a spare paper `roll`
 * standing on its end (its top `below` the walls' upper edge) and the blue
 * data `lead` coiled before it; in
 * the rear bay the white router, raised (its top `router.below` the walls'),
 * its antenna lying on it along its back edge. The black `mains` cable runs
 * from the strip along the right wall through a `notch` at the cross wall's
 * foot (`fromWall` from the right wall) into the rear bay, `through` behind
 * the cross wall; it is as thick and as long as the cash box's power cable.
 * There it goes up along the cross wall (`byCross` off it, bending over
 * `rise`) and is wound to and fro over the bay's width (`hank`: long loops
 * `rz` half as deep, `fromWall` from the right wall, their ends rounded in
 * `arcSteps`), between the router and the cross wall where there is room: one
 * side along the cross wall, the other on the step of the router's back. Its
 * mains `plug` (the same as the cash box's) stands on its pins (`tilt`) at the
 * hank's left end, `fromWall` from the left wall, `gap` beside the hank,
 * `rest` over the step of the router's back; the cable comes to it from the hank's
 * upper end (`bend`, `turn`). A click on the cable takes it `out` through the opening of the
 * lid's corner piece: up `riser` before the back wall, over that wall `over`
 * from the box's right side (`arch` over it, `off` its outside), down to the
 * ground and coiled there (`coil`: `behind` the box, `aside` of where it
 * comes down), the plug lying `lead` beside the coil. On its way it is first
 * gathered under the opening (`gather`: a narrow spiral), then lifted `clear`
 * over the lid and swung out and down in a bow `bump` high (`move`; its lower
 * `ramp` share stays behind; drawn through `samples` points).
 * from the back wall. `gap` from the cash box's power cable, `z` its middle from back to
 * front. Screws as in the photos: `screws` gives their places on the side
 * walls and the back wall.
 */
const KITCHEN_PRINTER = {
  gap: 15,
  z: 0,
  w: 28,
  d: 26,
  h: 24,
  panel: 8,
  rear: 7.5,
  lid: {
    rounding: 0.3,
    corner: { across: 11, along: 9.5 },
    label: { w: 9, h: 1.1, print: 0.02 },
    lift: 5,
    aside: 2,
    under: 0.3,
    steps: [{ until: 0.25 }, { until: 0.65 }, { until: 1 }],
  },
  inside: {
    strip: { w: 5, h: 4, d: 12, beside: 0.2 },
    supply: { w: 4.5, h: 5.5, d: 5, gap: 0.6 },
    shelf: { h: BOARD },
    roll: { radius: 3.9, h: 5.8, core: 0.6, proud: 0.05, below: 4.5 },
    lead: { radius: 0.25, rx: 2.8, rz: 1.6, turns: 2, stepDegrees: 30, fromFront: 0.4 },
    mains: {
      radius: POWER_CABLE.radius,
      through: 1,
      stepDegrees: 20,
      byCross: 0.05,
      rise: 1.5,
      bend: 0.8,
      turn: 1.9,
      hank: { rz: 1.85, turns: 6, fromWall: 0.2, arcSteps: 6 },
      out: {
        riser: 3.3,
        over: 3.3,
        arch: 0.3,
        off: 0.1,
        lead: 1.5,
        coil: { rx: 8, rz: 8, turns: 4.25, behind: 2.5, aside: 1 },
      },
      gather: { radius: 0.45, turns: 8, from: 1 },
      move: { clear: 2, bump: 20, ramp: 0.15, samples: 240, smooth: 6, steps: 3 },
    },
    plug: { fromWall: 0.2, gap: 0.3, rest: 0.1, tilt: -Math.PI / 2 },
    router: { off: 0.1, below: 2 },
    notch: { w: 1.6, h: 1.4, fromWall: 1.1 },
  },
  glider: {
    radius: 1.25,
    h: 0.5,
    in: 4,
    felt: { radius: 1.1, h: 0.3, hole: 0.2, steps: 12 },
    screw: { h: 0.1, slot: { l: 0.26, w: 0.05, print: 0.01 } },
  },
  // the screws (photos of its left, right and back): in the side walls two `rows` of them (each at its `share`
  // of the walls' height) and a row into the `floor` (each `fromBack`), in the back wall only two into the floor
  // (each at its `share` of the box's width)
  screws: {
    rows: [{ share: 0.25 }, { share: 0.75 }],
    floor: {
      left: [{ fromBack: 5.7 }, { fromBack: 19.6 }],
      right: [{ fromBack: 6.4 }, { fromBack: 20.5 }],
      back: [{ share: 0.27 }, { share: 0.73 }],
    },
  },
  // the wooden pegs that hold the loose lid (photo from above, lid off): one in a side wall's top at each corner,
  // `fromEdge` from the box's front or back; at the lid's cut-off corner two, each `atCorner` from that corner,
  // one in the side wall and one in the back wall. Glazed white like the box, they stand `proud`, their top edge
  // bevelled at 45 degrees by `chamfer`, the rest `sunk` in the wall; the lid has a blind hole (`play` wider,
  // drawn `print` thick on its underside) over each
  pegs: { radius: 0.25, proud: 1, sunk: 1.5, chamfer: 0.1, fromEdge: 3, atCorner: 5.5, play: 0.05, print: 0.02 },
};

/**
 * A cable coiled up in an oval, each turn its thickness higher.
 *
 * @param coil - the oval
 * @param coil.radius - the cable's radius
 * @param coil.rx - the oval's half size across
 * @param coil.rz - its half size from back to front
 * @param coil.turns - how many turns
 * @param coil.stepDegrees - a point every so many degrees
 * @returns the cable's points round the oval's middle, from its underside up
 */
function ovalCoil(coil: { radius: number; rx: number; rz: number; turns: number; stepDegrees: number }): Vec3[] {
  const steps = Math.round((coil.turns * 2 * DEGREES_PER_HALF_TURN) / coil.stepDegrees);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / steps) * coil.turns * 2 * Math.PI;
    return { x: coil.rx * Math.cos(angle), y: (angle / Math.PI) * coil.radius, z: coil.rz * Math.sin(angle) };
  });
}

/**
 * A cable wound to and fro in long loops with rounded ends, each turn its
 * thickness higher: it starts on the front side at the right end's arc, runs
 * to the left, round and back, and ends on the front side again.
 *
 * @param hank - the loops
 * @param hank.radius - the cable's radius
 * @param hank.from - the left end across
 * @param hank.to - the right end across
 * @param hank.rz - half the loops' depth
 * @param hank.turns - how many whole turns
 * @param hank.arcSteps - how many steps each rounded end is drawn in
 * @param hank.end - where across it ends on the front side, after the last whole turn
 * @returns the cable's points round the hank's middle line (x across as given, y from its underside up, z from that line)
 */
function hankCoil(hank: {
  radius: number;
  from: number;
  to: number;
  rz: number;
  turns: number;
  arcSteps: number;
  end: number;
}): Vec3[] {
  const { from, to, rz, turns, arcSteps } = hank;
  const [left, right] = [from + rz, to - rz];
  // a rounded end about its middle: from the side `sign` (1 front, -1 back) round to the other one
  const arc = (middle: number, sign: number): { x: number; z: number }[] =>
    Array.from({ length: arcSteps + 1 }, (_, i) => {
      const angle = (i / arcSteps) * Math.PI;
      return { x: middle - sign * rz * Math.sin(angle), z: sign * rz * Math.cos(angle) };
    });
  const flat = [
    ...Array.from({ length: turns }, () => [...arc(left, 1), ...arc(right, -1)]).flat(),
    { x: hank.end, z: rz },
  ];
  const start = { x: right, z: rz };
  const along = [0];
  flat.forEach((p, i) => {
    const before = i > 0 ? flat[i - 1] : start;
    along.push(along[i] + Math.hypot(p.x - before.x, p.z - before.z));
  });
  // (each whole turn lifts it by its thickness)
  const perTurn = (along[along.length - 1] - Math.abs(right - hank.end)) / turns;
  return [start, ...flat].map((p, i) => ({ x: p.x, y: (along[i] / perTurn) * 2 * hank.radius, z: p.z }));
}

/** The kitchen printer's mains cable and plug, stowed and taken out, for moving them between the two. */
interface KitchenMains {
  /** The cable's first points, from the power strip to behind the cross wall's notch: they stay. */
  fixed: Vec3[];
  /** Its way on from the last of those while it is stowed: up, wound to and fro behind the router, to the plug. */
  stowed: Vec3[];
  /** Its way on while it is out: up through the lid's corner opening, over the back wall, coiled on the ground. */
  out: Vec3[];
  /** Where it is gathered under the opening on its way: the spiral's middle, its lower and upper end. */
  column: { x: number; z: number; from: number; to: number };
  /** The plug's face middle: stowed (standing on its pins), under the opening, and lying outside. */
  plug: { stowed: Vec3; under: Vec3; out: Vec3 };
  /** The lid's top, over which it is lifted. */
  lidTop: number;
}

/**
 * Where the cable goes into the mains plug's strain relief.
 *
 * @param at - the middle of the plug's face
 * @param tilt - how far the plug is tilted about its axis across (0 lying, its pins to the back)
 * @returns the point
 */
function plugCableEnd(at: Vec3, tilt: number): Vec3 {
  const { exit, relief } = POWER_CABLE.plug;
  return {
    x: at.x + exit.v + relief.length,
    y: at.y - exit.u * Math.sin(tilt),
    z: at.z + exit.u * Math.cos(tilt),
  };
}

/**
 * What lies in the kitchen printer's box under its lid: the power strip with
 * the two power supplies, the shelf over them with the spare roll and the data
 * lead on it in the bay behind the front panel; the router in the rear bay, the
 * mains cable through the cross wall's notch, wound to and fro over the bay's
 * width between the router and the cross wall, its plug standing beside that hank -
 * and the same cable taken out, lying behind the box.
 *
 * @param bayMin - the front right bay's lower left back corner
 * @param bayMax - its upper right front corner
 * @param rearMin - the rear bay's lower left back corner
 * @param rearMax - its upper right front corner
 * @param way - where across the mains cable runs through the cross wall's notch
 * @returns the parts, and the mains cable's ways for moving it
 */
function kitchenInside(
  bayMin: Vec3,
  bayMax: Vec3,
  rearMin: Vec3,
  rearMax: Vec3,
  way: number,
): { parts: BoxPart[]; mains: KitchenMains } {
  const { strip, supply, shelf, roll, lead, mains, plug, router } = KITCHEN_PRINTER.inside;
  const bayX = (bayMin.x + bayMax.x) / 2;
  const stripAt = { x: bayMin.x + strip.beside + strip.w / 2, y: bayMin.y + strip.h / 2, z: bayMin.z + strip.d / 2 };
  // the spare roll's top a measured way below the walls' upper edge, the shelf right under the roll
  const shelfTop = bayMax.y - roll.below - roll.h;
  const rollAt = { x: bayX, y: shelfTop + roll.h / 2, z: bayMin.z + roll.radius };
  const rearMiddle = { x: (rearMin.x + rearMax.x) / 2, z: (rearMin.z + rearMax.z) / 2 };
  // the router stands turned half round, its face a hair off the back wall, its feet and sockets towards the cross
  // wall, raised so that its upper edge comes just below the walls'
  const routerAt = { x: rearMiddle.x, y: rearMax.y - router.below - SPEEDPORT.h, z: rearMin.z + router.off };
  const routerParts = speedport("kitchen-router", routerAt, true, { device: "kitchenAntenna", needs: "kitchenLid" });
  const routerPart = (name: string): Bounds => {
    const found = routerParts.find((part) => part.name === `kitchen-router-${name}`);
    if (!found) throw new Error(`the router has no ${name}`);
    return partBounds(found);
  };
  const routerTop = rearMax.y - router.below;
  const r = mains.radius;
  const low = bayMin.y + r;
  const { radius: head, pin } = POWER_CABLE.plug;
  // the cable's first points stay where they are: from the strip's end along the floor through the notch
  const fixed = [
    { x: stripAt.x + strip.w / 2, y: low, z: bayMin.z + mains.through },
    { x: way, y: low, z: bayMin.z + mains.through },
    { x: way, y: low, z: rearMax.z - mains.through },
  ];
  const [from] = fixed.slice(-1);
  // --- stowed: up along the cross wall, wound to and fro over the bay's width between the router and the cross
  // wall: its front side along the cross wall, its back side on the step of the router's back ---
  const { hank } = mains;
  const crossZ = rearMax.z - r - mains.byCross;
  const hankAt = { y: routerPart("raised").max.y + r, z: crossZ - hank.rz };
  // the plug stands on its pins at the left wall, on the step of the router's back; the hank fills the rest
  const plugStowed = {
    x: rearMin.x + plug.fromWall + head,
    y: routerPart("raised").max.y + plug.rest + pin.length,
    z: hankAt.z,
  };
  const stowedEnd = plugCableEnd(plugStowed, plug.tilt);
  const wound = hankCoil({
    radius: r,
    from: plugStowed.x + head + plug.gap + r,
    to: rearMax.x - r - hank.fromWall,
    rz: hank.rz,
    turns: hank.turns,
    arcSteps: hank.arcSteps,
    end: stowedEnd.x + 2 * mains.turn,
  }).map((p) => ({ x: p.x, y: hankAt.y + p.y, z: hankAt.z + p.z }));
  const [woundStart] = wound;
  const [woundEnd] = wound.slice(-1);
  const stowed = [
    from,
    { x: way, y: low + mains.rise, z: crossZ },
    { x: way, y: woundStart.y - mains.rise, z: crossZ },
    ...wound,
    // up from the hank's upper end and round into the plug's strain relief
    { x: stowedEnd.x + mains.turn, y: (woundEnd.y + stowedEnd.y) / 2, z: (crossZ + stowedEnd.z) / 2 },
    { x: stowedEnd.x + mains.bend, y: stowedEnd.y, z: stowedEnd.z },
    stowedEnd,
  ];
  // --- out: up through the lid's corner opening, over the back wall, down to the ground, coiled behind the box ---
  const { out } = mains;
  const riserZ = rearMin.z + out.riser;
  const wallTop = rearMax.y;
  const outside = rearMin.z - BOARD - r - out.off;
  const overX = rearMax.x + BOARD - out.over;
  const outCoilAt = {
    x: overX - out.coil.aside - out.coil.rx,
    y: r,
    z: outside - out.coil.behind - out.coil.rz,
  };
  // (wound the other way round: it starts running away from the box)
  const outCoil = ovalCoil({ radius: r, stepDegrees: mains.stepDegrees, ...out.coil }).map((p) => ({
    x: outCoilAt.x + p.x,
    y: outCoilAt.y + p.y,
    z: outCoilAt.z - p.z,
  }));
  const [outCoilEnd] = outCoil.slice(-1);
  const outEnd = { x: outCoilEnd.x - out.lead, y: head, z: outCoilEnd.z };
  const plugOut = {
    x: outEnd.x - (plugCableEnd(plugStowed, 0).x - plugStowed.x),
    y: head,
    z: outEnd.z - POWER_CABLE.plug.exit.u,
  };
  const outWay = [
    from,
    { x: way, y: low, z: riserZ + mains.rise },
    { x: way, y: low + mains.rise, z: riserZ },
    { x: way, y: wallTop - mains.rise, z: riserZ },
    { x: overX, y: wallTop + r + out.arch, z: rearMin.z - BOARD / 2 },
    { x: overX, y: wallTop - mains.rise, z: outside },
    { x: overX, y: r + mains.rise, z: outside },
    { x: overX, y: r, z: outside - mains.rise },
    ...outCoil,
    { x: (outCoilEnd.x + outEnd.x) / 2, y: (outCoilEnd.y + outEnd.y) / 2, z: outEnd.z },
    outEnd,
  ];
  const cable = (name: string, state: "stowed" | "out", points: Vec3[]): BoxPart => ({
    kind: "tube",
    name,
    material: "black",
    radius: r,
    points: [...fixed, ...points.slice(1)],
    position: { x: 0, y: 0, z: 0 },
    kitchenCable: state,
    toggles: { device: "kitchenCable", needs: "kitchenLid" },
  });
  const kitchenMains: KitchenMains = {
    fixed,
    stowed,
    out: outWay,
    column: { x: way, z: riserZ, from: low + mains.gather.from, to: routerTop },
    plug: {
      stowed: plugStowed,
      under: { x: way - (stowedEnd.x - plugStowed.x), y: plugStowed.y, z: riserZ },
      out: plugOut,
    },
    lidTop: wallTop + BOARD,
  };
  const parts: BoxPart[] = [
    {
      name: "kitchen-power-strip",
      material: "sumupWhite",
      size: { w: strip.w, h: strip.h, d: strip.d },
      position: stripAt,
    },
    ...[0, 1].map((k): BoxPart => ({
      name: `kitchen-power-supply-${k + 1}`,
      material: "black",
      size: { w: supply.w, h: supply.h, d: supply.d },
      position: {
        x: stripAt.x,
        y: bayMin.y + strip.h + supply.h / 2,
        z: stripAt.z + (k - 1 / 2) * (supply.d + supply.gap),
      },
    })),
    // the shelf: plain wood, filling the bay
    {
      name: "kitchen-shelf",
      material: "spruce",
      grain: "z",
      size: { w: bayMax.x - bayMin.x, h: shelf.h, d: bayMax.z - bayMin.z },
      position: { x: bayX, y: shelfTop - shelf.h / 2, z: (bayMin.z + bayMax.z) / 2 },
    },
    {
      kind: "cylinder",
      axis: "y",
      name: "kitchen-spare-roll",
      material: "paper",
      radius: roll.radius,
      length: roll.h,
      position: rollAt,
    },
    {
      kind: "cylinder",
      axis: "y",
      name: "kitchen-spare-roll-core",
      material: "black",
      radius: roll.core,
      length: roll.h + roll.proud,
      position: rollAt,
    },
    {
      kind: "tube",
      name: "kitchen-data-lead",
      material: "usbBlue",
      radius: lead.radius,
      points: ovalCoil(lead),
      position: { x: bayX, y: shelfTop + lead.radius, z: bayMax.z - lead.fromFront - lead.rz - lead.radius },
    },
    ...routerParts,
    // the mains cable, stowed and taken out (the 3D view shows one of the two, and moves it between them)
    cable("kitchen-mains-cable", "stowed", stowed),
    cable("kitchen-mains-cable-out", "out", outWay),
    // its plug, drawn lying outside: the 3D view stands it on its pins beside the hank while the cable is stowed
    ...powerPlug(plugOut).map((part): BoxPart => ({
      ...part,
      name: part.name.replace(/^power-plug/, "kitchen-mains-plug"),
      movesWithKitchenPlug: true,
      toggles: { device: "kitchenCable", needs: "kitchenLid" },
    })),
  ];
  return { parts, mains: kitchenMains };
}

/**
 * One of the feet under the kitchen printer's box (photo from below): a brown
 * plastic cap screwed to the floor board, grey felt glued onto it, a hole in
 * the felt's middle through which the cross-head screw is seen.
 *
 * @param name - the cap's name (the felt's halves get "-felt-1|2", the screw "-screw", its slots "-screw-slot-1|2")
 * @param at - the foot's middle on the ground
 * @returns the foot's parts
 */
function kitchenGlider(name: string, at: Vec3): BoxPart[] {
  const { radius, h, felt, screw } = KITCHEN_PRINTER.glider;
  const { slot } = screw;
  /**
   * Half of the felt's ring, seen from above.
   *
   * @param side - -1 its back half, 1 its front one
   * @returns its outline: the outer arc, then the hole's back
   */
  const half = (side: number): { x: number; z: number }[] => {
    const arc = (r: number): { x: number; z: number }[] =>
      Array.from({ length: felt.steps + 1 }, (_, i) => {
        const angle = (i / felt.steps) * Math.PI;
        return { x: at.x + r * Math.cos(angle), z: at.z + side * r * Math.sin(angle) };
      });
    return [...arc(felt.radius), ...arc(felt.hole).reverse()];
  };
  const head = felt.h - screw.h;
  return [
    {
      kind: "cylinder",
      axis: "y",
      name,
      material: "capBrown",
      radius,
      length: h - felt.h,
      position: { x: at.x, y: at.y + (h + felt.h) / 2, z: at.z },
    },
    ...[-1, 1].map((side, i): BoxPart => ({
      kind: "flat",
      name: `${name}-felt-${i + 1}`,
      material: "feltGrey",
      thickness: felt.h,
      outline: half(side),
      position: { x: 0, y: at.y + felt.h / 2, z: 0 },
    })),
    // the screw's head deep in the hole, its cross slot seen from below
    {
      kind: "cylinder",
      axis: "y",
      name: `${name}-screw`,
      material: "stainless",
      radius: felt.hole,
      length: screw.h,
      position: { x: at.x, y: at.y + head + screw.h / 2, z: at.z },
    },
    ...[
      { w: slot.l, d: slot.w },
      { w: slot.w, d: slot.l },
    ].map(({ w, d }, i): BoxPart => ({
      name: `${name}-screw-slot-${i + 1}`,
      material: "black",
      size: { w, h: slot.print, d },
      position: { x: at.x, y: at.y + head - slot.print / 2, z: at.z },
    })),
  ];
}

/**
 * The kitchen printer's box with its printer.
 *
 * @param printer - the cash box's printer as it hangs there, closed and with its cover open: copied into the kitchen printer's box
 * @returns the parts, all named "kitchen-...", its mains cable's ways for moving it, and how far the lid's corner piece is moved from its place on the box to where it lies on the printer
 */
function kitchenPrinter(printer: readonly BoxPart[]): { parts: BoxPart[]; mains: KitchenMains; cornerRest: Vec3 } {
  // a click on either piece of the lid takes the whole lid off or puts it back on; the corner piece moves on its
  // own way (it does not go on over the router's antenna standing up through its place, nor over the mains cable
  // taken out through it: it lies on the printer then)
  const lidMain = { toggles: { device: "kitchenLid" }, movesWithKitchenLid: true } as const;
  const lidCorner = { toggles: { device: "kitchenLid" }, movesWithKitchenCorner: true } as const;
  const { gap, w, d, h, panel, rear, lid, glider, screws, inside, pegs } = KITCHEN_PRINTER;
  const taken = modelBounds(printer.filter((part) => part.printer !== "open"));
  const others = modelBounds(PARTS);
  // the box's left, back and underside
  const left = others.max.x + gap;
  const back = KITCHEN_PRINTER.z - d / 2;
  const low = glider.h;
  const [front, right, top] = [back + d, left + w, low + h];
  // the cross wall before the rear bay, the divider left of the front panel
  const cross = back + BOARD + rear;
  const divider = right - BOARD - panel - BOARD;
  // where the mains cable runs from the front right bay into the rear bay: along the right wall
  const way = right - BOARD - inside.notch.fromWall;
  // (the printer in the middle between the left wall and the divider)
  const beside = (divider - left - BOARD - (taken.max.x - taken.min.x)) / 2;
  const board = (name: string, min: Vec3, max: Vec3, grain?: "x" | "y" | "z"): BoxPart => ({
    name: `kitchen-${name}`,
    material: "wood",
    size: { w: max.x - min.x, h: max.y - min.y, d: max.z - min.z },
    position: { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 },
    ...(grain ? { grain } : {}),
  });
  // the printer, moved from the cash box's holder into the bay: on the floor, its bracket on the cross wall
  const move = {
    x: left + BOARD + beside - taken.min.x,
    y: low + BOARD - taken.min.y,
    z: cross + BOARD - taken.min.z,
  };
  const moved = printer.map((part): BoxPart => {
    // (its paper cover opens like the cash box's, by a click on its lever, on its own)
    const copy = { ...part, name: `kitchen-${part.name}` };
    delete copy.toggles;
    return {
      ...copy,
      ...(part.toggles ? { toggles: { ...part.toggles, device: "kitchenPrinter" as const } } : {}),
      position: { x: part.position.x + move.x, y: part.position.y + move.y, z: part.position.z + move.z },
    };
  });
  const heights = screws.rows.map((row) => low + row.share * h);
  const [lower, upper] = heights;
  const screwBack = (name: string, x: number, y: number): BoxPart[] => {
    const centre = { x, y, z: back - SCREW.proud + SCREW.h / 2 };
    return [
      {
        kind: "cylinder",
        name: `kitchen-screw-${name}`,
        material: "stainless",
        radius: SCREW.radius,
        length: SCREW.h,
        position: centre,
      },
      torxFacing(`kitchen-screw-${name}`, centre, { head: SCREW.radius, h: SCREW.h }, "z", -1),
    ];
  };
  // the lid's pegs, each in the middle of its wall's thickness: three corners, then the cut-off corner's two
  const pegSpots = [
    { x: left + BOARD / 2, z: front - pegs.fromEdge },
    { x: right - BOARD / 2, z: front - pegs.fromEdge },
    { x: left + BOARD / 2, z: back + pegs.fromEdge },
    { x: right - BOARD / 2, z: back + pegs.atCorner },
    { x: right - pegs.atCorner, z: back + BOARD / 2 },
  ];
  const within = kitchenInside(
    { x: divider + BOARD, y: low + BOARD, z: cross + BOARD },
    { x: right - BOARD, y: top, z: front - BOARD },
    { x: left + BOARD, y: low + BOARD, z: back + BOARD },
    { x: right - BOARD, y: top, z: cross },
    way,
  );
  const parts: BoxPart[] = [
    board("side-left", { x: left, y: low, z: back }, { x: left + BOARD, y: top, z: front }),
    board("side-right", { x: right - BOARD, y: low, z: back }, { x: right, y: top, z: front }),
    board("back", { x: left + BOARD, y: low, z: back }, { x: right - BOARD, y: top, z: back + BOARD }),
    // (the floor's and the lid's grain runs from back to front)
    board("floor", { x: left + BOARD, y: low, z: back + BOARD }, { x: right - BOARD, y: low + BOARD, z: front }, "z"),
    // the cross wall, a notch at its foot for the mains cable from the power strip into the rear bay
    {
      kind: "section",
      name: "kitchen-cross",
      material: "wood",
      grain: "y",
      thickness: BOARD,
      outline: [
        { x: left + BOARD, y: low + BOARD },
        { x: way - inside.notch.w / 2, y: low + BOARD },
        { x: way - inside.notch.w / 2, y: low + BOARD + inside.notch.h },
        { x: way + inside.notch.w / 2, y: low + BOARD + inside.notch.h },
        { x: way + inside.notch.w / 2, y: low + BOARD },
        { x: right - BOARD, y: low + BOARD },
        { x: right - BOARD, y: top },
        { x: left + BOARD, y: top },
      ],
      position: { x: 0, y: 0, z: cross + BOARD / 2 },
    },
    board("divider", { x: divider, y: low + BOARD, z: cross + BOARD }, { x: divider + BOARD, y: top, z: front }),
    board("front", { x: divider + BOARD, y: low + BOARD, z: front - BOARD }, { x: right - BOARD, y: top, z: front }),
    // the loose lid in its two pieces, their edges rounded: a click on either takes both off
    ...[
      {
        name: "kitchen-lid",
        outline: [
          { x: right - lid.corner.across, z: back },
          { x: left, z: back },
          { x: left, z: front },
          { x: right, z: front },
          { x: right, z: back + lid.corner.along },
        ],
      },
      {
        name: "kitchen-lid-corner",
        outline: [
          { x: right, z: back },
          { x: right - lid.corner.across, z: back },
          { x: right, z: back + lid.corner.along },
        ],
      },
    ].map(({ name, outline }): BoxPart => ({
      kind: "flat",
      name,
      // sealed with boat varnish like the cash box's lid
      material: "varnished",
      grain: "z",
      thickness: BOARD,
      outline,
      rounding: lid.rounding,
      position: { x: 0, y: top + BOARD / 2, z: 0 },
      ...(name === "kitchen-lid" ? lidMain : lidCorner),
    })),
    // "Küchendrucker" written on the lid's front edge
    {
      name: "kitchen-lid-label",
      material: "kitchenLabel",
      size: { w: lid.label.w, h: lid.label.h, d: lid.label.print },
      position: { x: (left + right) / 2, y: top + BOARD / 2, z: front + lid.label.print / 2 },
      toggles: { device: "kitchenLid" },
      movesWithKitchenLid: true,
    },
    ...pegSpots.flatMap(({ x, z }, i): BoxPart[] => [
      {
        kind: "lathe",
        name: `kitchen-peg-${i + 1}`,
        material: "wood",
        axis: "y",
        profile: [
          { r: 0, along: 0 },
          { r: pegs.radius, along: 0 },
          { r: pegs.radius, along: pegs.sunk + pegs.proud - pegs.chamfer },
          { r: pegs.radius - pegs.chamfer, along: pegs.sunk + pegs.proud },
          { r: 0, along: pegs.sunk + pegs.proud },
        ],
        position: { x, y: top - pegs.sunk, z },
      },
      {
        kind: "cylinder",
        name: `kitchen-lid-hole-${i + 1}`,
        material: "charcoal",
        axis: "y",
        radius: pegs.radius + pegs.play,
        length: pegs.print,
        position: { x, y: top - pegs.print / 2, z },
        // (the cut-off corner's two holes are in the lid's corner piece)
        ...(z < back + lid.corner.along && x > right - lid.corner.across ? lidCorner : lidMain),
      },
    ]),
    ...within.parts,
    ...[left + glider.in, right - glider.in].flatMap((x, i) =>
      [back + glider.in, front - glider.in].flatMap((z, k) =>
        kitchenGlider(`kitchen-glider-${i * 2 + k + 1}`, { x, y: 0, z }),
      ),
    ),
    ...moved,
    // screws (photos): through the left wall into the back wall and the cross wall (both rows) and the floor
    ...[back + BOARD / 2, cross + BOARD / 2].flatMap((z, i) =>
      heights.flatMap((y, k) => screwAcross(`kitchen-screw-left-${i * 2 + k + 1}`, { x: left, y, z }, -1)),
    ),
    ...screws.floor.left.flatMap(({ fromBack }, i) =>
      screwAcross(`kitchen-screw-left-floor-${i + 1}`, { x: left, y: low + BOARD / 2, z: back + fromBack }, -1),
    ),
    // through the right wall into the back wall and the front panel (both rows), the cross wall (upper row
    // only) and the floor
    ...[
      { y: lower, z: back + BOARD / 2 },
      { y: upper, z: back + BOARD / 2 },
      { y: upper, z: cross + BOARD / 2 },
      { y: lower, z: front - BOARD / 2 },
      { y: upper, z: front - BOARD / 2 },
    ].flatMap(({ y, z }, i) => screwAcross(`kitchen-screw-right-${i + 1}`, { x: right, y, z }, 1)),
    ...screws.floor.right.flatMap(({ fromBack }, i) =>
      screwAcross(`kitchen-screw-right-floor-${i + 1}`, { x: right, y: low + BOARD / 2, z: back + fromBack }, 1),
    ),
    // through the divider into the front panel's other end (both rows): their heads beside the printer
    ...heights.flatMap((y, i) =>
      screwAcross(`kitchen-screw-divider-${i + 1}`, { x: divider, y, z: front - BOARD / 2 }, -1),
    ),
    // through the back wall only into the floor
    ...screws.floor.back.flatMap(({ share }, i) => screwBack(`back-floor-${i + 1}`, left + share * w, low + BOARD / 2)),
  ];
  // the lid's corner piece laid on the printer: at its back right, their right and back edges flush
  const cornerRest = {
    x: taken.max.x + move.x - right,
    y: taken.max.y + move.y - top,
    z: taken.min.z + move.z - back,
  };
  return { parts, mains: within.mains, cornerRest };
}

/** The cash box's printer as it hangs on its holder, closed: its housing, controls, paper and wall bracket. */
const PRINTER_ONLY = PARTS.filter((part) => /^printer-/.test(part.name) && !HOLDER_HANDLE.test(part.name));

/** All parts of the box, the printer holder's marked to move with it, the boards' edges rounded. */
export const BOX_PARTS: readonly BoxPart[] = PARTS.map(onHolder).map(roundedBoard);

/** Names of the boards that make the cash box's outer shell: its walls, its lid and its foot battens. */
const BOX_SHELL_NAMES = ["side-left", "side-right", "back-wall", "lid", "foot-front", "foot-back"];

/**
 * The wooden cash box alone, without the printer on its holder and all that
 * stands beside it: its outer boards. The 3D view turns about their middle.
 */
export const BOX_SHELL_PARTS: readonly BoxPart[] = BOX_PARTS.filter((part) => BOX_SHELL_NAMES.includes(part.name));

/**
 * The kitchen printer in its wooden box, standing right of the cash box: a
 * thing of its own; its lid comes off and its printer's paper cover opens.
 */
const KITCHEN = kitchenPrinter(PRINTER_ONLY);
export const KITCHEN_PRINTER_PARTS: readonly BoxPart[] = KITCHEN.parts.map(roundedBoard);

/** How far right of the kitchen printer's box the mini PC lies to be looked at (cm). */
const DEBUG_PC_GAP = 8;

/**
 * The mini PC once more, lying right of the kitchen printer's box with all
 * its sides to be looked at: in the box it stands hidden. Only the 3D view's
 * debug tools show it (local builds).
 */
export const DEBUG_PC_PARTS: readonly BoxPart[] = (() => {
  const box = modelBounds(KITCHEN_PRINTER_PARTS.filter((p) => p.printer !== "open"));
  return nuc({
    prefix: "debug-mini-pc",
    u: "x",
    v: "y",
    w: "z",
    middle: {
      x: box.max.x + DEBUG_PC_GAP + NUC.w / 2,
      y: box.min.y + NUC.feet.h + NUC.h / 2,
      z: box.max.z - NUC.d / 2,
    },
    rear: true,
    upright: 0,
  });
})();

/**
 * The Epson DM-D70 customer display on its stand, in portrait (cm; the manual's
 * external dimensions, the rest measured on the real one, and photos of all its sides): white, its front black
 * glass. It stands `gap` left of the SumUp cradle, its front in line with the
 * cradle's.
 * - `base`: the stand's square plate with the grey "EPSON" (`logo`) on its
 *   front, `lift` over the floor on four rubber `feet` (each `in` from the
 *   plate's edges); underneath a metal `plate` (`in` from the edges, `print`
 *   thick) with the round `hole` of the cable in its middle and four `screws`
 *   (each `x` and `z` from the middle).
 * - `panel`: the display itself, its lower edge `up` over the floor (so the
 *   whole stands 19.72 cm high), `back` behind the base's front; its `glass`
 *   (`in` from the edges, `t` proud) with the unlit `screen` (the manual's
 *   viewing area) in its middle.
 * - `stickers`: two of them at the top of the panel's back, without their text
 *   (`in` from the panel's edges: a grey and a white one, each `w` wide and
 *   `h` high, `print` thick).
 * - `column`: the stand's column on the base (`behind` the panel's back) with
 *   the `joint` on it, and the `neck` that carries the display: one sloping
 *   part right on the panel's back, nearly as wide as the panel (`w`), thin at
 *   its top and deep at its foot - its side view as points `d` behind the
 *   panel's back and `h` over the base.
 * - `cable`: the white lead out of the base's back (half a metre, `r` its
 *   radius): it runs `gap` straight back and into its `coil` lying on the floor
 *   (`r` its radius, `turns` turns on top of each other, a point every
 *   `stepDegrees`); the top turn's end runs `tail` on to the side down to the
 *   floor and ends in a USB-A plug lying there: a white `housing` and its metal
 *   `tip`.
 */
const DM_D70 = {
  gap: 4,
  base: { w: 10.9, d: 10.9, h: 1.4, lift: 0.1, rounding: 0.15, corner: 0.5 },
  logo: { w: 2.5, h: 0.6, print: 0.01 },
  feet: { w: 3, d: 1, in: 0.45 },
  plate: { in: 0.35, print: 0.02 },
  hole: { r: 1.6, print: 0.01 },
  screws: { x: 4.1, z: 2.3, r: 0.32, h: 0.05 },
  panel: { w: 11.6, h: 18, d: 1.3, up: 1.72, back: 0.35, rounding: 0.15, corner: 0.3 },
  glass: { in: 0.1, t: 0.05 },
  screen: { w: 8.59, h: 15.41, print: 0.01 },
  stickers: { in: 0.25, print: 0.01, grey: { w: 4.8, h: 3.3 }, white: { w: 5.5, h: 2.1 } },
  column: { w: 6.5, d: 6.5, h: 3.7, behind: 1.5, rounding: 0.3 },
  joint: { w: 6, d: 6, h: 2.4, behind: 1.5, rounding: 0.3 },
  neck: {
    w: 10.8,
    rounding: 0.3,
    // (as measured: from 3.6 cm below the panel's upper edge 10.8 cm down, 1.9 cm deep at its top, 5.4 at its foot)
    outline: [
      { d: 0, h: 14.62 },
      { d: 1.9, h: 14.4 },
      { d: 5.4, h: 5.4 },
      { d: 5.4, h: 5.1 },
      { d: 0, h: 3.82 },
    ],
  },
  cable: {
    r: 0.15,
    gap: 0.8,
    coil: { r: 2.95, turns: 2.25, stepDegrees: 20 },
    tail: 4.5,
    housing: { w: 1.6, h: 0.8, d: 2.9 },
    tip: { w: 1.2, h: 0.45, d: 1.2 },
  },
};

/**
 * The customer display's cable on the floor behind it, as far as it lies
 * outside the stand: straight back, coiled up and on to the side, where its
 * USB-A plug lies.
 *
 * @param x - the stand's middle across
 * @param back - the back of the stand's base
 * @returns the parts
 */
function displayCable(x: number, back: number): BoxPart[] {
  const { r, gap, coil, tail, housing, tip } = DM_D70.cable;
  // the coil's middle, from where the cable comes out: it runs straight back and into the coil's right side
  const middle = { x: -coil.r, z: -(gap + coil.r) };
  const step = (coil.stepDegrees / DEGREES_PER_HALF_TURN) * Math.PI;
  const steps = Math.round((coil.turns * 2 * Math.PI) / step);
  // round the coil, each turn the cable's thickness higher; it ends at the coil's back, heading to the side
  const turns = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = (i / steps) * coil.turns * 2 * Math.PI;
    return { x: middle.x + coil.r * Math.cos(angle), y: (angle / Math.PI) * r, z: middle.z - coil.r * Math.sin(angle) };
  });
  const top = turns[turns.length - 1];
  const end = { x: top.x - tail, y: 0, z: top.z };
  return [
    {
      kind: "tube",
      name: "debug-display-cable",
      material: "sumupWhite",
      radius: r,
      points: [{ x: 0, y: 0, z: r }, ...turns, { x: top.x - tail / 2, y: top.y / 2, z: top.z }, end],
      position: { x, y: r, z: back },
    },
    // (the plug lying across, in the cable's line)
    {
      name: "debug-display-cable-plug",
      material: "sumupWhite",
      size: { w: housing.d, h: housing.h, d: housing.w },
      position: { x: x + end.x - housing.d / 2, y: housing.h / 2, z: back + end.z },
    },
    {
      name: "debug-display-cable-plug-tip",
      material: "metal",
      size: { w: tip.d, h: tip.h, d: tip.w },
      position: { x: x + end.x - housing.d - tip.d / 2, y: housing.h / 2, z: back + end.z },
    },
  ];
}

/**
 * The Epson DM-D70 customer display beside the SumUp cradle, to be looked at
 * from all sides. Only the 3D view's debug tools show it (local builds).
 */
export const DEBUG_DISPLAY_PARTS: readonly BoxPart[] = ((): BoxPart[] => {
  const { base, logo, feet, plate, hole, screws, panel, glass, screen, stickers, column, joint, neck } = DM_D70;
  const cradle = modelBounds(PARTS.filter((part) => /^sumup-cradle/.test(part.name)));
  // the base: its middle across, its front and back, its underside and top
  const x = cradle.min.x - DM_D70.gap - panel.w / 2;
  const front = cradle.max.z;
  const back = front - base.d;
  const top = base.lift + base.h;
  // the panel: its front and back, its lower and upper edge
  const face = front - panel.back;
  const rear = face - panel.d;
  const [low, high] = [panel.up, panel.up + panel.h];
  const white = (
    name: string,
    size: { w: number; h: number; d: number },
    position: Vec3,
    rounding?: number,
  ): CuboidPart => ({
    name: `debug-display-${name}`,
    material: "sumupWhite",
    size,
    position,
    ...(rounding === undefined ? {} : { rounding }),
  });
  // a thin print on the panel's back, `from` its edge on side `side` (+1 right, -1 left as seen from the front)
  const sticker = (name: string, material: BoxMaterial, { w, h }: { w: number; h: number }, side: number): BoxPart => ({
    name: `debug-display-sticker-${name}`,
    material,
    size: { w, h, d: stickers.print },
    position: {
      x: x + side * (panel.w / 2 - stickers.in - w / 2),
      // (the grey one's top `in` below the panel's; the lower one's lower edge in line with the grey one's)
      y: high - stickers.in - stickers.grey.h + h / 2,
      z: rear - stickers.print / 2,
    },
  });
  return [
    {
      ...white(
        "base",
        { w: base.w, h: base.h, d: base.d },
        { x, y: base.lift + base.h / 2, z: (front + back) / 2 },
        base.rounding,
      ),
      corner: base.corner,
    },
    {
      name: "debug-display-logo",
      material: "epsonLabelLight",
      size: { w: logo.w, h: logo.h, d: logo.print },
      position: { x, y: base.lift + base.h / 2, z: front + logo.print / 2 },
    },
    {
      name: "debug-display-base-plate",
      material: "metal",
      size: { w: base.w - 2 * plate.in, h: plate.print, d: base.d - 2 * plate.in },
      position: { x, y: base.lift - plate.print / 2, z: (front + back) / 2 },
    },
    {
      kind: "cylinder",
      name: "debug-display-base-hole",
      material: "black",
      axis: "y",
      radius: hole.r,
      length: hole.print,
      position: { x, y: base.lift - plate.print - hole.print / 2, z: (front + back) / 2 },
    },
    ...[-1, 1].flatMap((side, i) =>
      [-1, 1].flatMap((end, k): BoxPart[] => [
        {
          name: `debug-display-foot-${i * 2 + k + 1}`,
          material: "rubber",
          size: { w: feet.w, h: base.lift, d: feet.d },
          position: {
            x: x + side * (base.w / 2 - feet.in - feet.w / 2),
            y: base.lift / 2,
            z: (front + back) / 2 + end * (base.d / 2 - feet.in - feet.d / 2),
          },
        },
        {
          kind: "cylinder",
          name: `debug-display-base-screw-${i * 2 + k + 1}`,
          material: "stainless",
          axis: "y",
          radius: screws.r,
          length: screws.h,
          position: {
            x: x + side * screws.x,
            y: base.lift - plate.print - screws.h / 2,
            z: (front + back) / 2 + end * screws.z,
          },
        },
      ]),
    ),
    {
      ...white(
        "panel",
        { w: panel.w, h: panel.h, d: panel.d },
        { x, y: (low + high) / 2, z: (face + rear) / 2 },
        panel.rounding,
      ),
      corner: panel.corner,
    },
    {
      name: "debug-display-glass",
      material: "black",
      size: { w: panel.w - 2 * glass.in, h: panel.h - 2 * glass.in, d: glass.t },
      position: { x, y: (low + high) / 2, z: face + glass.t / 2 },
    },
    {
      name: "debug-display-screen",
      material: "charcoal",
      size: { w: screen.w, h: screen.h, d: screen.print },
      position: { x, y: (low + high) / 2, z: face + glass.t + screen.print / 2 },
    },
    // (seen from behind the grey one is on the left)
    sticker("grey", "leverGrey", stickers.grey, 1),
    sticker("white", "paper", stickers.white, -1),
    white(
      "column",
      { w: column.w, h: column.h, d: column.d },
      { x, y: top + column.h / 2, z: rear - column.behind - column.d / 2 },
      column.rounding,
    ),
    white(
      "joint",
      { w: joint.w, h: joint.h, d: joint.d },
      { x, y: top + column.h + joint.h / 2, z: rear - joint.behind - joint.d / 2 },
      joint.rounding,
    ),
    {
      kind: "profile",
      name: "debug-display-neck",
      material: "sumupWhite",
      thickness: neck.w,
      rounding: neck.rounding,
      outline: neck.outline.map((point) => ({ z: rear - point.d, y: top + point.h })),
      position: { x, y: 0, z: 0 },
    },
    ...displayCable(x, back),
  ];
})();

/** How far right of the lying mini PC the router stands to be looked at (cm). */
const DEBUG_ROUTER_GAP = 8;

/**
 * The Speedport W 701V router once more, standing right of the lying mini PC
 * with all its sides to be looked at: in the kitchen printer's box it stands
 * hidden. Only the 3D view's debug tools show it (local builds).
 */
export const DEBUG_ROUTER_PARTS: readonly BoxPart[] = ((): BoxPart[] => {
  const pc = modelBounds(DEBUG_PC_PARTS);
  return speedport("debug-router", { x: pc.max.x + DEBUG_ROUTER_GAP + SPEEDPORT.w / 2, y: 0, z: pc.max.z }, false, {
    device: "antenna",
  });
})();

/** Corners of an outline nearer than this (cm) count as one, when it is cut. */
const OUTLINE_PART_GRAIN = 1e-6;

/**
 * The FRITZ!Box 7430 router (from photos of the real one from all sides;
 * outer sizes from its data sheet: 226 x 160 x
 * 47 mm), lying flat, its lamps to the front (cm). Seen from above it is `w`
 * by `d` with corners `corner` round (`arcSteps`).
 * - `top`: the silver shell, standing out over the housing all round: its
 *   underside level, `from` over the floor; its upper side falls gently from
 *   the `back` edge to its `crown` (heights over the floor), and from there -
 *   the last `nose` before the front edge - it bulges down (in `steps`) to
 *   an edge only `lip` thick, `tip` over the floor. That nose is one solid
 *   piece down to the edge's height, with the housing's underside running
 *   up to it from below: thin at the front edge, growing thicker to the back.
 * - `red`: the red panel let into it (`w` wide, its middle `x` beside the
 *   router's; from the front edge - over whose bulge it runs - `d` back;
 *   `print` proud of the shell).
 * - `fins`: the two silver fins on the shell, `x` beside the middle each,
 *   `w` thick, their edges rounded by `rounding`: each rises from `from` to
 *   its `peak` and falls to `to` (places from back to front, the peak's
 *   height over the floor; `sink` into the shell).
 * - `leds`: five slits for the lamps on the red panel at its front edge
 *   (each `w` wide and `d` long, running down over the bulge, the first `x`
 *   beside the middle, `pitch` apart), and `buttons`: the two round silver keys at the panel's back
 *   edge (`r`, `h` proud, `z` behind the middle, at these `x`).
 * - `logo`: the white lettering on the panel (`w` x `d`, at `x`/`z`).
 * - `body`: the dark housing under the shell (`in` from its sides, `back`
 *   from its back edge; its underside `from` over the floor, reaching
 *   `under` behind the front edge there and rising from there to the front
 *   edge's height, `nose` behind that edge - so nothing is open between
 *   the bulge and the underside).
 * - `flange` and `foot`: the housing's flat rim (`in` smaller than the shell
 *   all round, `t` thick) and under it the plinth it stands on (`w` x `d`,
 *   its middle `z` behind the router's, `lift` over the floor on four round
 *   `pads`: `r`, `x`/`front`/`back` from the middle).
 * - `sockets`: in the housing's back (`y` their middle over the floor, each
 *   `print` thick): the grey DSL and the black phone socket (`line`), four
 *   yellow network sockets (`lan`), each `w` x `h` at its `x`, and the round
 *   power socket (`power`).
 * - `names`: the lettering - beside each lamp its name, running back from
 *   the slit (`leds`: the plate they are on `d` long, `margin` beside the
 *   outer lamps, the names `gap` behind the slits), on the keys theirs
 *   (`keys`: a plate `w` x `d` over both), under the sockets theirs
 *   (`sockets`: a strip `h` high, `below` them, from `from` to `to`).
 * - `vents`: dark slits - on the red panel (`top`: `rows` of `count`, each
 *   `w` x `d`, the first at `x`/`z`, `pitch` and `row` apart), in the
 *   housing's two sides (`side`: each `h` high and `d` wide, `pitch` apart,
 *   their middle `y` over the floor; a run of `count` beginning `from` the
 *   housing's back, on the `left` and the `right`), and under the plinth
 *   (`bottom`: `groups` of `count` slits side by side, each `w` long, at
 *   these `z`).
 * - `usb` in the left side and the `phone` socket in the right one (each
 *   `w` x `h`, its middle `fromBack` and `y` over the floor; the USB's
 *   opening `in` smaller than its metal rim).
 * - `label`: the type label under the plinth (`w` x `d`): the model's name
 *   and the maker's mark only - none of the real one's numbers and keys.
 */
const FRITZBOX = {
  w: 22.6,
  d: 16,
  corner: 2,
  arcSteps: 8,
  top: { from: 2.3, back: 2.8, crown: 2.65, nose: 2, tip: 1.4, lip: 0.05, steps: 8 },
  red: { w: 18.3, x: -1.55, d: 12.4, print: 0.02 },
  fins: { x: 9.2, w: 1.3, rounding: 0.5, from: -0.5, peak: { z: -6.5, y: 5 }, to: -7.8, sink: 0.1 },
  leds: { w: 0.35, d: 2, x: -5.4, pitch: 1.93, count: 5, in: 0.05 },
  buttons: { r: 0.75, h: 0.12, z: -4.5, at: [{ x: -5.7 }, { x: -3.6 }] },
  logo: { w: 3.7, d: 0.65, x: 4.85, z: -1.7 },
  body: { in: 0.6, back: 0.5, nose: 0.8, from: 0.9, under: 3.7 },
  flange: { in: 0.4, t: 0.15 },
  foot: {
    w: 19,
    d: 11.1,
    z: -0.55,
    lift: 0.1,
    corner: 1.2,
    pads: { r: 0.6, x: 9, front: 4.45, back: -5.55 },
  },
  sockets: {
    y: 1.7,
    print: 0.02,
    w: 1.3,
    h: 1.1,
    line: [
      { x: 6.95, material: "leverGrey" as const },
      { x: 5.45, material: "black" as const },
    ],
    lan: [{ x: -1.95 }, { x: -3.35 }, { x: -4.7 }, { x: -6.1 }],
    power: { x: -7.5, r: 0.4 },
  },
  names: {
    leds: { d: 2.5, margin: 0.6, gap: 0.15 },
    keys: { w: 3.7, d: 1.6 },
    sockets: { h: 0.35, below: 0.1, from: -8.3, to: 7.8 },
  },
  vents: {
    top: { x: -1.3, z: -2.9, w: 0.7, d: 0.1, count: 5, pitch: 1.625, rows: 4, row: 0.33 },
    side: {
      h: 0.8,
      d: 0.12,
      pitch: 0.38,
      y: 1.6,
      count: 8,
      left: [{ from: 1.75 }, { from: 9.1 }],
      right: [{ from: 6 }],
    },
    bottom: { w: 1.7, d: 0.12, count: 6, pitch: 0.356, groups: 7, group: 2.02, at: [{ z: -4.6 }, { z: 3.4 }] },
  },
  usb: { fromBack: 6.9, y: 1.6, w: 1.4, h: 0.6, in: 0.12 },
  phone: { fromBack: 4.7, y: 1.6, w: 1.6, h: 1 },
  label: { w: 5.6, d: 4.3 },
};

/** A plate of lettering on the FRITZ!Box: its size, and each name on it with the place it is written at. */
export interface FritzNames {
  /** The plate's width, as it is read (cm). */
  w: number;
  /** Its height. */
  h: number;
  /** Whether the names run up the plate (turned a quarter) instead of across. */
  turned: boolean;
  /** Whether each name is centred on its place instead of beginning there. */
  centred: boolean;
  /** The names: their lines, and their place from the plate's left and upper edge. */
  names: { lines: string[]; x: number; y: number }[];
}

/**
 * The lettering on the FRITZ!Box, for the 3D view to paint: the lamps' names
 * on the red panel (running back from each slit), the two keys' names and
 * the sockets' names under them (read from behind).
 */
export const FRITZBOX_NAMES: Record<"leds" | "keys" | "sockets", FritzNames> = ((): Record<
  "leds" | "keys" | "sockets",
  FritzNames
> => {
  const { leds, buttons, sockets, names } = FRITZBOX;
  const strip = names.sockets;
  const keysMiddle = (buttons.at[0].x + buttons.at[buttons.at.length - 1].x) / 2;
  return {
    leds: {
      w: (leds.count - 1) * leds.pitch + 2 * names.leds.margin,
      h: names.leds.d,
      turned: true,
      centred: false,
      names: [["Power / DSL"], ["Fon"], ["DECT"], ["WLAN"], ["Info"]].map((lines, k) => ({
        lines,
        x: names.leds.margin + k * leds.pitch,
        y: names.leds.d - names.leds.gap,
      })),
    },
    keys: {
      w: names.keys.w,
      h: names.keys.d,
      turned: true,
      centred: true,
      names: [["DECT"], ["WLAN", "WPS"]].map((lines, k) => ({
        lines,
        x: names.keys.w / 2 + buttons.at[k].x - keysMiddle,
        y: names.keys.d / 2,
      })),
    },
    // (read from behind: what is right seen from the front is left there)
    sockets: {
      w: strip.to - strip.from,
      h: strip.h,
      turned: false,
      centred: true,
      names: [
        ...["DSL", "FON 1"].map((name, k) => ({ name, x: sockets.line[k].x })),
        ...sockets.lan.map(({ x }, k) => ({ name: `LAN ${k + 1}`, x })),
        { name: "Power", x: sockets.power.x },
      ].map(({ name, x }) => ({ lines: [name], x: strip.to - x, y: strip.h / 2 })),
    },
  };
})();

/**
 * The part of a convex outline (seen from above) that lies on one side of a line across it.
 *
 * @param outline - the outline
 * @param z - where the line runs
 * @param behind - keep what lies behind the line (smaller `z`) instead of what lies before it
 * @returns that part's outline
 */
function outlinePart(outline: { x: number; z: number }[], z: number, behind: boolean): { x: number; z: number }[] {
  const kept = (point: { z: number }): boolean => (behind ? point.z <= z : point.z >= z);
  const cut = outline.flatMap((point, i) => {
    const next = outline[(i + 1) % outline.length];
    const crossing =
      kept(point) === kept(next) ? [] : [{ x: point.x + ((next.x - point.x) * (z - point.z)) / (next.z - point.z), z }];
    return [...(kept(point) ? [point] : []), ...crossing];
  });
  // (a corner lying on the line itself is not to be there twice)
  return cut.filter((point, i) => {
    const last = cut[(i + cut.length - 1) % cut.length];
    return Math.hypot(point.x - last.x, point.z - last.z) > OUTLINE_PART_GRAIN;
  });
}

/**
 * The FRITZ!Box 7430 router lying flat, its lamps to the front.
 *
 * @param prefix - what its parts' names begin with
 * @param at - its middle, on the floor
 * @returns the parts
 */
function fritzBox(prefix: string, at: Vec3): BoxPart[] {
  const { w, d, corner, arcSteps, top, red, fins, leds, buttons, logo, body, flange, foot, sockets } = FRITZBOX;
  const { names, vents, usb, phone, label } = FRITZBOX;
  // the shell's upper side falls gently to its crown: how far it is tilted, and its height `z` before the middle
  const crownAt = d / 2 - top.nose;
  const fall = (top.back - top.crown) / (d - top.nose);
  const tilt = Math.atan(fall);
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  const height = (z: number): number => top.crown - (z - crownAt) * fall;
  // (before the crown it bulges down to the front edge: a quarter of an oval)
  const bulge = (z: number): number =>
    top.tip + top.lip + (top.crown - top.tip - top.lip) * Math.sqrt(Math.max(0, 1 - ((z - crownAt) / top.nose) ** 2));
  const topAt = (z: number): number => (z <= crownAt ? height(z) : bulge(Math.min(z, d / 2)));
  // (the shell in two pieces: the thin one behind the crown, and before it the solid nose down to the front edge)
  const topLine: SidePoint[] = [
    { z: -d / 2, y: height(-d / 2) },
    { z: crownAt, y: top.crown },
  ];
  const noseLine: SidePoint[] = Array.from({ length: top.steps + 1 }, (_, k) => {
    const z = crownAt + top.nose * Math.sin((k / top.steps) * (Math.PI / 2));
    return { z, y: topAt(z) };
  });
  const shellOutline = roundedRectangle(w, d, corner, arcSteps);
  // a spot on the upper side behind the crown - `z` before the middle, `off` over it
  const onTop = (x: number, z: number, off: number): Vec3 => ({
    x: at.x + x,
    y: at.y + height(z) + off * cos,
    z: at.z + z + off * sin,
  });
  const back = at.z - d / 2 + body.back;
  const redFrom = d / 2 - red.d;
  const redOutline = roundedRectangle(red.w, red.d + red.print, corner, arcSteps).map((p) => ({
    x: p.x,
    z: p.z + redFrom + (red.d + red.print) / 2,
  }));
  const raised = (line: SidePoint[]): SidePoint[] => line.map((p) => ({ z: p.z, y: p.y + red.print }));
  const flat = (
    name: string,
    material: BoxMaterial,
    thickness: number,
    outline: { x: number; z: number }[],
    position: Vec3,
    tilted = 0,
  ): BoxPart => ({
    kind: "flat",
    name: `${prefix}-${name}`,
    material,
    thickness,
    outline,
    position,
    tilt: tilted,
  });
  const round = (
    name: string,
    material: BoxMaterial,
    axis: "y" | "z",
    radius: number,
    length: number,
    position: Vec3,
  ): BoxPart => ({
    kind: "cylinder",
    name: `${prefix}-${name}`,
    material,
    axis,
    radius,
    length,
    position,
  });
  return [
    {
      kind: "relief",
      name: `${prefix}-top`,
      material: "routerSilver",
      outline: outlinePart(shellOutline, crownAt, true),
      top: topLine,
      from: top.from,
      position: at,
    },
    {
      kind: "relief",
      name: `${prefix}-nose`,
      material: "routerSilver",
      outline: outlinePart(shellOutline, crownAt, false),
      top: noseLine,
      from: top.tip,
      position: at,
    },
    // (the red panel: the same shape, a little proud of the shell all round, so it also shows on the front edge)
    {
      kind: "relief",
      name: `${prefix}-red`,
      material: "fritzRed",
      outline: outlinePart(redOutline, crownAt, true),
      top: raised(topLine),
      from: top.from - red.print,
      position: { x: at.x + red.x, y: at.y, z: at.z },
    },
    {
      kind: "relief",
      name: `${prefix}-red-nose`,
      material: "fritzRed",
      outline: outlinePart(redOutline, crownAt, false),
      top: [...raised(noseLine), { z: d / 2 + red.print, y: top.tip + top.lip + red.print }],
      from: top.tip - red.print,
      position: { x: at.x + red.x, y: at.y, z: at.z },
    },
    ...[-1, 1].map((side, k): BoxPart => ({
      kind: "profile",
      name: `${prefix}-fin-${k + 1}`,
      material: "routerSilver",
      thickness: fins.w,
      rounding: fins.rounding,
      outline: [
        { z: fins.from, y: height(fins.from) - fins.sink },
        { z: (fins.from + fins.peak.z) / 2, y: (height(fins.from) + fins.peak.y) / 2 + fins.sink },
        { z: fins.peak.z, y: fins.peak.y },
        { z: fins.to, y: (height(fins.to) + fins.peak.y) / 2 },
        { z: fins.to, y: height(fins.to) - fins.sink },
      ],
      position: { x: at.x + side * fins.x, y: at.y, z: at.z },
    })),
    // (each lamp's slit runs down over the bulge: in short straight pieces lying on it)
    ...Array.from({ length: leds.count * top.steps }, (_, n): BoxPart => {
      const [k, piece] = [Math.floor(n / top.steps), n % top.steps];
      const [from, to] = [piece, piece + 1].map((step) => d / 2 - leds.in - leds.d + (step / top.steps) * leds.d);
      const drop = topAt(from) - topAt(to);
      const slope = Math.atan2(drop, to - from);
      return {
        name: piece === 0 ? `${prefix}-led-${k + 1}` : `${prefix}-led-${k + 1}-piece-${piece + 1}`,
        material: "charcoal",
        size: { w: leds.w, h: red.print, d: Math.hypot(to - from, drop) },
        position: {
          x: at.x + leds.x + k * leds.pitch,
          y: at.y + (topAt(from) + topAt(to)) / 2 + (red.print + red.print / 2) * Math.cos(slope),
          z: at.z + (from + to) / 2 + (red.print + red.print / 2) * Math.sin(slope),
        },
        tilt: slope,
      };
    }),
    ...buttons.at.map(({ x }, k) =>
      round(`button-${k + 1}`, "routerSilver", "y", buttons.r, buttons.h, onTop(x, buttons.z, buttons.h / 2)),
    ),
    {
      name: `${prefix}-logo`,
      material: "fritzLogo",
      // (a plate lying on its back, so its lettering shows upwards, its tops to the back)
      size: { w: logo.w, h: logo.d, d: red.print },
      position: onTop(logo.x, logo.z, red.print + red.print / 2),
      tilt: tilt - Math.PI / 2,
    },
    // the dark housing under the shell, its underside rising to the front edge's height under the nose;
    // its flat rim (ending where that rise begins) and the plinth on its pads
    {
      kind: "profile",
      name: `${prefix}-body`,
      material: "charcoal",
      thickness: w - 2 * body.in,
      outline: [
        { z: d / 2 - body.nose, y: top.tip },
        { z: crownAt, y: top.from },
        { z: -d / 2 + body.back, y: top.from },
        { z: -d / 2 + body.back, y: body.from },
        { z: d / 2 - body.under, y: body.from },
      ],
      position: at,
    },
    flat(
      "flange",
      "charcoal",
      flange.t,
      outlinePart(roundedRectangle(w - 2 * flange.in, d - 2 * flange.in, corner, arcSteps), d / 2 - body.under, true),
      { x: at.x, y: at.y + body.from - flange.t / 2, z: at.z },
    ),
    flat(
      "foot",
      "charcoal",
      body.from - flange.t - foot.lift,
      roundedRectangle(foot.w, foot.d, foot.corner, arcSteps),
      {
        x: at.x,
        y: at.y + (body.from - flange.t + foot.lift) / 2,
        z: at.z + foot.z,
      },
    ),
    ...[-1, 1].flatMap((side, k) =>
      [foot.pads.front, foot.pads.back].map((z, n) =>
        round(`pad-${2 * k + n + 1}`, "rubber", "y", foot.pads.r, foot.lift, {
          x: at.x + side * foot.pads.x,
          y: at.y + foot.lift / 2,
          z: at.z + z,
        }),
      ),
    ),
    // the sockets in its back
    ...[...sockets.line, ...sockets.lan.map(({ x }) => ({ x, material: "portYellow" as const }))].map(
      ({ x, material }, k): BoxPart => ({
        name: `${prefix}-socket-${k + 1}`,
        material,
        size: { w: sockets.w, h: sockets.h, d: sockets.print },
        position: { x: at.x + x, y: at.y + sockets.y, z: back - sockets.print / 2 },
      }),
    ),
    round("power", "black", "z", sockets.power.r, sockets.print, {
      x: at.x + sockets.power.x,
      y: at.y + sockets.y,
      z: back - sockets.print / 2,
    }),
    // the lettering: the lamps' names on the red panel and the keys' on the keys (plates lying on their backs,
    // their tops to the back), the sockets' names under them
    {
      name: `${prefix}-led-names`,
      material: "fritzLedNames",
      size: { w: FRITZBOX_NAMES.leds.w, h: names.leds.d, d: red.print },
      position: onTop(
        leds.x + ((leds.count - 1) * leds.pitch) / 2,
        d / 2 - leds.in - leds.d - names.leds.d / 2,
        red.print + red.print / 2,
      ),
      tilt: tilt - Math.PI / 2,
    },
    {
      name: `${prefix}-key-names`,
      material: "fritzKeyNames",
      size: { w: names.keys.w, h: names.keys.d, d: red.print },
      position: onTop(
        (buttons.at[0].x + buttons.at[buttons.at.length - 1].x) / 2,
        buttons.z,
        buttons.h + red.print / 2,
      ),
      tilt: tilt - Math.PI / 2,
    },
    {
      name: `${prefix}-socket-names`,
      material: "fritzSocketNames",
      size: { w: names.sockets.to - names.sockets.from, h: names.sockets.h, d: sockets.print },
      position: {
        x: at.x + (names.sockets.from + names.sockets.to) / 2,
        y: at.y + sockets.y - sockets.h / 2 - names.sockets.below - names.sockets.h / 2,
        z: back - sockets.print / 2,
      },
    },
    // the vents: slits on the red panel, in the housing's sides and under the plinth
    ...Array.from({ length: vents.top.rows * vents.top.count }, (_, n): BoxPart => {
      const [row, k] = [Math.floor(n / vents.top.count), n % vents.top.count];
      return {
        name: `${prefix}-vent-top-${n + 1}`,
        material: "charcoal",
        size: { w: vents.top.w, h: red.print, d: vents.top.d },
        position: onTop(
          vents.top.x + k * vents.top.pitch,
          vents.top.z - row * vents.top.row,
          red.print + red.print / 2,
        ),
        tilt,
      };
    }),
    ...[
      { side: -1, name: "left", runs: vents.side.left },
      { side: 1, name: "right", runs: vents.side.right },
    ].flatMap(({ side, name, runs }) =>
      runs.flatMap(({ from }, run) =>
        Array.from({ length: vents.side.count }, (_, k): BoxPart => ({
          name: `${prefix}-vent-${name}-${run * vents.side.count + k + 1}`,
          material: "black",
          size: { w: sockets.print, h: vents.side.h, d: vents.side.d },
          position: {
            x: at.x + side * (w / 2 - body.in + sockets.print / 2),
            y: at.y + vents.side.y,
            z: back + from + k * vents.side.pitch,
          },
        })),
      ),
    ),
    ...vents.bottom.at.flatMap(({ z }, block) =>
      Array.from({ length: vents.bottom.groups * vents.bottom.count }, (_, n): BoxPart => {
        const [group, k] = [Math.floor(n / vents.bottom.count), n % vents.bottom.count];
        return {
          name: `${prefix}-vent-bottom-${block * vents.bottom.groups * vents.bottom.count + n + 1}`,
          material: "black",
          size: { w: vents.bottom.w, h: sockets.print, d: vents.bottom.d },
          position: {
            x: at.x + (group - (vents.bottom.groups - 1) / 2) * vents.bottom.group,
            y: at.y + foot.lift - sockets.print / 2,
            z: at.z + z + (k - (vents.bottom.count - 1) / 2) * vents.bottom.pitch,
          },
        };
      }),
    ),
    // the USB socket in the left side (a metal rim, dark inside) and the phone socket in the right one
    {
      name: `${prefix}-usb`,
      material: "metal",
      size: { w: sockets.print, h: usb.h, d: usb.w },
      position: { x: at.x - (w / 2 - body.in + sockets.print / 2), y: at.y + usb.y, z: back + usb.fromBack },
    },
    {
      name: `${prefix}-usb-opening`,
      material: "black",
      size: { w: sockets.print, h: usb.h - 2 * usb.in, d: usb.w - 2 * usb.in },
      position: {
        x: at.x - (w / 2 - body.in + sockets.print + sockets.print / 2),
        y: at.y + usb.y,
        z: back + usb.fromBack,
      },
    },
    {
      name: `${prefix}-phone`,
      material: "black",
      size: { w: sockets.print, h: phone.h, d: phone.w },
      position: { x: at.x + (w / 2 - body.in + sockets.print / 2), y: at.y + phone.y, z: back + phone.fromBack },
    },
    // (the type label under the plinth: a plate lying face down, its top to the front)
    {
      name: `${prefix}-label`,
      material: "fritzLabel",
      size: { w: label.w, h: label.d, d: sockets.print },
      position: { x: at.x, y: at.y + foot.lift - sockets.print / 2, z: at.z + foot.z },
      tilt: Math.PI / 2,
    },
  ];
}

/** How far behind the router standing alone the FRITZ!Box lies to be looked at (cm). */
const DEBUG_FRITZBOX_GAP = 6;

/**
 * A FRITZ!Box 7430 lying behind the Speedport that stands alone, to be looked
 * at from all sides. Only the 3D view's debug tools show it (local builds).
 */
export const DEBUG_FRITZBOX_PARTS: readonly BoxPart[] = ((): BoxPart[] => {
  const router = modelBounds(DEBUG_ROUTER_PARTS);
  return fritzBox("debug-fritzbox", {
    x: (router.min.x + router.max.x) / 2,
    y: 0,
    z: router.min.z - DEBUG_FRITZBOX_GAP - FRITZBOX.d / 2,
  });
})();

/** The hinge of the kitchen printer's paper cover (side view): the cash printer's {@link COVER_HINGE}, moved with it. */
export const KITCHEN_COVER_HINGE: SidePoint = (() => {
  const [first] = PRINTER_ONLY;
  const copy = KITCHEN_PRINTER_PARTS.find((part) => part.name === `kitchen-${first.name}`);
  if (!copy) throw new Error("no printer in the kitchen printer's box");
  return {
    z: COVER_HINGE.z + copy.position.z - first.position.z,
    y: COVER_HINGE.y + copy.position.y - first.position.y,
  };
})();

/**
 * How far the kitchen printer's loose lid is moved on its way off the box: it
 * has no hinges, so it is lifted straight up, moved to the right and laid on
 * the floor beside the box. Each step starts and ends gently.
 *
 * @param progress - 0 on the box, 1 lying beside it
 * @returns its offset from where it lies on the box
 */
export function kitchenLidPose(progress: number): Vec3 {
  const { w, h, lid, glider } = KITCHEN_PRINTER;
  const [up, over, down] = kitchenLidSteps(progress);
  return { x: (w + lid.aside) * over, y: lid.lift * up - (lid.lift + glider.h + h) * down, z: 0 };
}

/** The TSE stick as it is plugged into the mini PC: its middle, about which the 3D view moves and turns it. */
export const TSE_STICK_PIVOT: Vec3 = (() => {
  const b = modelBounds(BOX_PARTS.filter((part) => part.movesWithTse));
  return { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2 };
})();

/**
 * Where the TSE stick is on its way out of the mini PC: pulled straight up
 * out of the socket, moved over the plain wooden shelf beside the PC while it
 * is turned flat (its label up), and laid there in the corner at the back
 * wall. Each step starts and ends gently.
 *
 * @param progress - 0 plugged in, 1 lying on the shelf
 * @returns its middle and how far it is turned about the axis from back to front
 */
export function tseStickPose(progress: number): { at: Vec3; turn: number } {
  const { l, w, h, plug, out } = TSE_STICK;
  const shelf = BOX_PARTS.find((part) => part.name === "inner-shelf");
  if (!shelf) throw new Error("the box has no inner shelf");
  const on = partBounds(shelf);
  const [up, over, down] = Array.from({ length: out.steps }, (_, n) => {
    const s = Math.min(1, Math.max(0, progress * out.steps - n));
    return s * s * (HOLDER_MOVE.ease - 2 * s);
  });
  const from = TSE_STICK_PIVOT;
  const lying = { x: on.min.x + out.fromPc + l / 2, y: on.max.y + h / 2, z: on.min.z + out.fromBack + w / 2 };
  const lift = plug.l + out.clear;
  return {
    at: {
      x: from.x + (lying.x - from.x) * over,
      y: from.y + lift * up + (lying.y - from.y - lift) * down,
      z: from.z + (lying.z - from.z) * over,
    },
    turn: (Math.PI / 2) * over,
  };
}

/**
 * How far each of the three steps of the kitchen printer's lid's way is done.
 *
 * @param progress - 0 on the box, 1 lying beside it
 * @returns the shares done of lifting it, moving it to the right and laying it down, each eased
 */
function kitchenLidSteps(progress: number): number[] {
  const { steps } = KITCHEN_PRINTER.lid;
  return steps.map(({ until }, n) => {
    const since = n > 0 ? steps[n - 1].until : 0;
    const s = Math.min(1, Math.max(0, (progress - since) / (until - since)));
    return s * s * (HOLDER_MOVE.ease - 2 * s);
  });
}

/**
 * How far the corner piece of the kitchen printer's lid is moved: it goes off
 * the box and back with the lid. While the router's antenna stands up or the
 * mains cable is out it cannot go on: then it comes back lower than the large
 * piece, slips under it and is laid on the printer, under the lid.
 *
 * @param progress - the lid's way: 0 on the box, 1 lying beside it
 * @param resting - 0 if it goes on the box with the lid, 1 if it is laid on the printer
 * @returns its offset from where it lies on the box
 */
export function kitchenCornerPose(progress: number, resting: number): Vec3 {
  const { lid } = KITCHEN_PRINTER;
  const [up, over, down] = kitchenLidSteps(progress);
  const withLid = kitchenLidPose(progress);
  const rest = KITCHEN.cornerRest;
  const under = BOARD + lid.under;
  return {
    x: withLid.x + resting * rest.x * (1 - over),
    y: withLid.y + resting * ((rest.y + under) * (1 - up) - under * (1 - down)),
    z: resting * rest.z * (1 - over),
  };
}

/**
 * How the printer's holder moves in and out of the box: lifted until its
 * bottom is `clear` above the walls, moved over the room on the right, turned
 * about its own middle there, lowered into it (cm); four equal steps, each eased
 * (`ease`: smoothstep, easeÂ·sÂ² - 2Â·sÂ³).
 */
const HOLDER_MOVE = { clear: 2, steps: 4, ease: 3 };

/** The holder's middle (across and back to front) as it hangs on the box, and how far it is lifted. */
const HOLDER_MOVE_PATH = (() => {
  const b = modelBounds(BOX_PARTS.filter((p) => p.movesWithHolder && p.printer !== "open"));
  return {
    middle: { x: (b.min.x + b.max.x) / 2, y: 0, z: (b.min.z + b.max.z) / 2 },
    lift: WALL_TOP + HOLDER_MOVE.clear - b.min.y,
  };
})();

/**
 * Where the printer's holder is on its way into the box, as the 3D view's
 * group places it: turned by `turn` about the upright axis, then moved by
 * `offset`. Each step starts and ends gently.
 *
 * @param progress - 0 hanging on the box, 1 stowed in it
 * @returns the turn (radians) and the offset
 */
export function holderPose(progress: number): { turn: number; offset: Vec3 } {
  const { middle, lift } = HOLDER_MOVE_PATH;
  const step = (n: number): number => {
    const s = Math.min(1, Math.max(0, progress * HOLDER_MOVE.steps - n));
    return s * s * (HOLDER_MOVE.ease - 2 * s);
  };
  const [up, over, turning, down] = Array.from({ length: HOLDER_MOVE.steps }, (_, n) => step(n));
  const turn = HOLDER_STOW.turn * turning;
  const target = stowedHolderPoint(middle);
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  // turned about its middle (which stays put), the middle moved over and lifted
  return {
    turn,
    offset: {
      x: middle.x - (middle.x * c + middle.z * s) + (target.x - middle.x) * over,
      y: lift * up * (1 - down),
      z: middle.z - (-middle.x * s + middle.z * c) + (target.z - middle.z) * over,
    },
  };
}

/**
 * The cable sleeve's way while the printer's holder moves: its part in the
 * holder moves with it, its end in the box stays, and the stretch between
 * goes over gently from the way through the side wall's opening to the way
 * up beside the divider. Points near the holder share most of its lift and
 * swing beyond that, so the sleeve hangs on to it.
 *
 * @param progress - 0 hanging on the box, 1 stowed in it (as for {@link holderPose})
 * @returns the points, from the printer's connectors; as many as the sleeve has standing still
 */
export function sleevePathAt(progress: number): Vec3[] {
  const mounted = mountedSleevePath();
  const stowedWay = stowedSleevePath();
  const { turn, offset } = holderPose(progress);
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const posed = (p: Vec3): Vec3 => ({
    x: p.x * c + p.z * s + offset.x,
    y: p.y + offset.y,
    z: -p.x * s + p.z * c + offset.z,
  });
  const t = Math.min(1, Math.max(0, progress));
  const w = t * t * (HOLDER_MOVE.ease - 2 * t);
  const blend = (a: Vec3, b: Vec3, k: number): Vec3 => ({
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    z: a.z + (b.z - a.z) * k,
  });
  const inHolder = mounted.slice(0, SLEEVE_IN_HOLDER).map(posed);
  // how far the holder's end of the sleeve is off where a plain blend would put it
  const last = SLEEVE_IN_HOLDER - 1;
  const plain = blend(mounted[last], stowedWay[last], w);
  const off = { x: inHolder[last].x - plain.x, y: inHolder[last].y - plain.y, z: inHolder[last].z - plain.z };
  const fixedFrom = mounted.length - SLEEVE_FIXED_END;
  const between = fixedFrom - SLEEVE_IN_HOLDER;
  const middle = mounted.slice(SLEEVE_IN_HOLDER, fixedFrom).map((a, i) => {
    const p = blend(a, stowedWay[SLEEVE_IN_HOLDER + i], w);
    const share = 1 - (i + 1) / (between + 1);
    return { x: p.x + off.x * share, y: p.y + off.y * share, z: p.z + off.z * share };
  });
  return [...inHolder, ...middle, ...mounted.slice(fixedFrom)];
}

/**
 * How the power cable moves into the box and out (cm): pulled forward on the
 * floor until clear of the printer's holder, lifted until `clear` above the
 * walls and the holder, moved over its place, lowered onto it; four equal
 * steps. The stretch just out of the hole stays: from where the stowed cable
 * leaves the holder's underside it is lifted, over `ramp` from nothing to all
 * the way. Both ways are drawn through `samples` points, rounded through
 * their own points first (`smooth` per stretch).
 */
const POWER_CABLE_MOVE = { clear: 2, ramp: 3, steps: 4, samples: 300, smooth: 6 };

/**
 * How much each of four points in a row counts at `t` between the middle two
 * (Catmull-Rom): `scale` · (`one` + `t`·t + `t2`·t² + `t3`·t³).
 */
const CATMULL_ROM = {
  scale: 0.5,
  weights: [
    { one: 0, t: -1, t2: 2, t3: -1 },
    { one: 2, t: 0, t2: -5, t3: 3 },
    { one: 0, t: 1, t2: 4, t3: -3 },
    { one: 0, t: 0, t2: -1, t3: 1 },
  ],
};

/**
 * A path rounded through its points (Catmull-Rom).
 *
 * @param points - the points
 * @param per - points per stretch between two of them
 * @returns the rounded path, through every one of them
 */
function roundedPath(points: Vec3[], per: number): Vec3[] {
  const result: Vec3[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const near = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      const weights = CATMULL_ROM.weights.map(
        (w) => CATMULL_ROM.scale * (w.one + w.t * t + w.t2 * t * t + w.t3 * t * t * t),
      );
      const along = (axis: keyof Vec3): number => near.reduce((sum, p, n) => sum + p[axis] * weights[n], 0);
      result.push({ x: along("x"), y: along("y"), z: along("z") });
    }
  }
  return [...result, points[points.length - 1]];
}

/**
 * A path through evenly spaced points along it.
 *
 * @param points - the path
 * @param count - how many points
 * @returns the points, the first and the last as before
 */
function evenlySpaced(points: Vec3[], count: number): Vec3[] {
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + pathLength([points[i - 1], points[i]]));
  const total = at[at.length - 1];
  let i = 0;
  return Array.from({ length: count }, (_, k) => {
    const s = (total * k) / (count - 1);
    while (i < points.length - 2 && at[i + 1] < s) i++;
    const span = at[i + 1] - at[i];
    const f = span > 0 ? Math.min(1, (s - at[i]) / span) : 0;
    const [a, b] = [points[i], points[i + 1]];
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f };
  });
}

/** The power cable's two ways, evenly spaced, and how each point moves between them. */
const POWER_CABLE_WAY = (() => {
  const { clear, ramp, samples, smooth } = POWER_CABLE_MOVE;
  const r = POWER_CABLE.radius;
  const find = (name: string): BoxPart => {
    const found = BOX_PARTS.find((p) => p.name === name);
    if (!found) throw new Error(`the box has no ${name}`);
    return found;
  };
  const outCable = find("power-cable");
  const stowedWay = find("stowed-power-cable");
  if (outCable.kind !== "tube" || stowedWay.kind !== "tube") throw new Error("the power cable is a tube");
  const from = evenlySpaced(roundedPath(outCable.points, smooth), samples);
  const to = evenlySpaced(roundedPath(stowedWay.points, smooth), samples);
  // how far along the stowed way it leaves the hole, and leaves the holder's underside
  // (its lead's second and third point: just outside, and in front of the holder)
  const lead = { outOfHole: 2, pastHolder: 3 };
  const outOfHole = pathLength(stowedWay.points.slice(0, lead.outOfHole));
  const pastHolder = pathLength(stowedWay.points.slice(0, lead.pastHolder));
  const total = pathLength(to);
  const share = (k: number, after: number): number =>
    Math.min(1, Math.max(0, ((total * k) / (samples - 1) - after) / ramp));
  const forward = from.map((_, k) => share(k, outOfHole));
  const lift = from.map((_, k) => share(k, pastHolder));
  // the plug's lowest point, out and stowed
  const plugOut = modelBounds(BOX_PARTS.filter((p) => p.cable === "out" && p !== outCable));
  const plugStowed = modelBounds(BOX_PARTS.filter((p) => p.cable === "stowed" && p !== stowedWay));
  const holder = modelBounds(BOX_PARTS.filter((p) => p.movesWithHolder && p.printer !== "open"));
  // forward far enough for all that moves to be clear of the holder
  const moved = from.filter((_, k) => forward[k] > 0);
  const ahead = holder.max.z + clear + r - Math.min(plugOut.min.z, ...moved.map((p) => p.z - r));
  // up far enough for all that is lifted to be clear of the walls and the holder
  const high = Math.max(WALL_TOP, holder.max.y) + clear;
  const lifted = from.flatMap((p, k) => (lift[k] > 0 ? [Math.min(p.y, to[k].y) - r] : []));
  const up = high - Math.min(plugOut.min.y, plugStowed.min.y, ...lifted);
  return { from, to, forward, lift, ahead, up };
})();

/**
 * The power cable on its way into the box (and back out): its points, and
 * how far its plug is moved from where it lies out.
 *
 * @param progress - 0 out, 1 stowed
 * @returns the cable's points, from its hole, and the plug's shift
 */
export function powerCableAt(progress: number): { points: Vec3[]; plug: Vec3 } {
  const { from, to, forward, lift, ahead, up } = POWER_CABLE_WAY;
  const step = (n: number): number => {
    const s = Math.min(1, Math.max(0, progress * POWER_CABLE_MOVE.steps - n));
    return s * s * (HOLDER_MOVE.ease - 2 * s);
  };
  const [out, raise, over, lower] = Array.from({ length: POWER_CABLE_MOVE.steps }, (_, n) => step(n));
  const points = from.map((a, k) => {
    const b = to[k];
    return {
      x: a.x + (b.x - a.x) * over,
      y: a.y + (b.y - a.y) * over + up * lift[k] * (raise - lower),
      z: a.z + (b.z - a.z) * over + ahead * forward[k] * (out - over),
    };
  });
  const last = points[points.length - 1];
  const into = from[from.length - 1];
  return { points, plug: { x: last.x - into.x, y: last.y - into.y, z: last.z - into.z } };
}

/** The kitchen printer's mains cable: its loose part stowed, gathered under the lid's opening and out, evenly spaced. */
const KITCHEN_CABLE_WAY = (() => {
  const { mains } = KITCHEN_PRINTER.inside;
  const { samples, smooth, ramp } = mains.move;
  const { stowed, out, column } = KITCHEN.mains;
  const turns = Math.round((mains.gather.turns * 2 * DEGREES_PER_HALF_TURN) / mains.stepDegrees);
  const spiral = Array.from({ length: turns + 1 }, (_, i) => {
    const angle = (i / turns) * mains.gather.turns * 2 * Math.PI;
    return {
      x: column.x + mains.gather.radius * Math.cos(angle),
      y: column.from + ((column.to - column.from) * i) / turns,
      z: column.z + mains.gather.radius * Math.sin(angle),
    };
  });
  const even = (points: Vec3[]): Vec3[] => evenlySpaced(roundedPath(points, smooth), samples);
  return {
    stowed: even(stowed),
    gathered: even([stowed[0], ...spiral]),
    out: even(out),
    // how much of the way each point shares: its lower end stays at the floor
    share: Array.from({ length: samples }, (_, k) => Math.min(1, k / ((samples - 1) * ramp))),
  };
})();

/**
 * The kitchen printer's mains cable on its way out of its box (and back in):
 * gathered under the opening of the lid's corner piece, lifted out there,
 * swung over the back wall and laid on the ground behind the box. The plug
 * goes with its end, from standing on its pins behind the router to lying.
 *
 * @param progress - 0 stowed, 1 out
 * @returns the cable's points from the power strip, the middle of the plug's face and the plug's tilt
 */
export function kitchenCableAt(progress: number): { points: Vec3[]; plug: { at: Vec3; tilt: number } } {
  const { move } = KITCHEN_PRINTER.inside.mains;
  const { tilt } = KITCHEN_PRINTER.inside.plug;
  const { fixed, plug, lidTop } = KITCHEN.mains;
  const way = KITCHEN_CABLE_WAY;
  const step = (n: number): number => {
    const s = Math.min(1, Math.max(0, progress * move.steps - n));
    return s * s * (HOLDER_MOVE.ease - 2 * s);
  };
  const [gather, raise, swing] = Array.from({ length: move.steps }, (_, n) => step(n));
  const mix = (a: Vec3, b: Vec3, t: number): Vec3 => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  });
  // lifted until the plug's pins are clear of the lid; in a bow while it swings out and down
  const lift = lidTop + move.clear - (plug.under.y - POWER_CABLE.plug.pin.length);
  const bow = move.bump * (1 - (2 * swing - 1) ** 2);
  const up = (p: Vec3, share: number): Vec3 => ({ ...p, y: p.y + share * lift * raise });
  const at = mix(up(mix(plug.stowed, plug.under, gather), 1), plug.out, swing);
  const pose = { at: { ...at, y: at.y + bow }, tilt: tilt * (1 - swing) };
  const loose = way.stowed.map((p, k) => {
    const q = mix(up(mix(p, way.gathered[k], gather), way.share[k]), way.out[k], swing);
    return { ...q, y: q.y + bow * way.share[k] };
  });
  // its end stays in the plug's strain relief: the points before it follow, less the further they are from it
  const end = plugCableEnd(pose.at, pose.tilt);
  const [last] = loose.slice(-1);
  const points = loose.map((p, k) => {
    const pull = (k / (loose.length - 1)) ** 2;
    return {
      x: p.x + (end.x - last.x) * pull,
      y: p.y + (end.y - last.y) * pull,
      z: p.z + (end.z - last.z) * pull,
    };
  });
  return { points: [...fixed.slice(0, -1), ...points], plug: pose };
}

/**
 * The parts shown with the printer in the given state.
 *
 * @param state - closed or open paper cover
 * @returns the parts to show
 */
export function partsFor(state: PrinterState): BoxPart[] {
  return BOX_PARTS.filter((part) => part.printer === undefined || part.printer === state);
}

/**
 * Axis-aligned bounds of one part: a cuboid with its tilt around the x axis
 * taken into account, or a profile from its outline and board thickness.
 *
 * @param part - the part
 * @returns the smallest box that contains the part
 */
export function partBounds(part: BoxPart): Bounds {
  const { x, y, z } = part.position;
  if (part.kind === "smooth") {
    const b = shapesBounds(part.shapes);
    return {
      min: { x: x + b.min.x, y: y + b.min.y, z: z + b.min.z },
      max: { x: x + b.max.x, y: y + b.max.y, z: z + b.max.z },
    };
  }
  if (part.kind === "cylinder") {
    const along = part.axis ?? "z";
    const half = {
      x: along === "x" ? part.length / 2 : part.radius,
      y: along === "y" ? part.length / 2 : part.radius,
      z: along === "z" ? part.length / 2 : part.radius,
    };
    return {
      min: { x: x - half.x, y: y - half.y, z: z - half.z },
      max: { x: x + half.x, y: y + half.y, z: z + half.z },
    };
  }
  if (part.kind === "section") {
    const xs = part.outline.map((p) => p.x + x);
    const ys = part.outline.map((p) => p.y + y);
    return {
      min: { x: Math.min(...xs), y: Math.min(...ys), z: z - part.thickness / 2 },
      max: { x: Math.max(...xs), y: Math.max(...ys), z: z + part.thickness / 2 },
    };
  }
  if (part.kind === "relief") {
    const xs = part.outline.map((p) => p.x + x);
    const zs = part.outline.map((p) => p.z + z);
    return {
      min: { x: Math.min(...xs), y: y + part.from, z: Math.min(...zs) },
      max: { x: Math.max(...xs), y: y + Math.max(...part.top.map((p) => p.y)), z: Math.max(...zs) },
    };
  }
  if (part.kind === "flat" && part.tilt) {
    // (turned about the axis across through its place: each corner of its outline, at its top and its underside)
    const [cos, sin] = [Math.cos(part.tilt), Math.sin(part.tilt)];
    const corners = part.outline.flatMap((p) =>
      [-part.thickness / 2, part.thickness / 2].map((h) => ({
        x: x + p.x,
        y: y + h * cos - p.z * sin,
        z: z + h * sin + p.z * cos,
      })),
    );
    return {
      min: {
        x: Math.min(...corners.map((c) => c.x)),
        y: Math.min(...corners.map((c) => c.y)),
        z: Math.min(...corners.map((c) => c.z)),
      },
      max: {
        x: Math.max(...corners.map((c) => c.x)),
        y: Math.max(...corners.map((c) => c.y)),
        z: Math.max(...corners.map((c) => c.z)),
      },
    };
  }
  if (part.kind === "flat") {
    const xs = part.outline.map((p) => p.x + x);
    const zs = part.outline.map((p) => p.z + z);
    return {
      min: { x: Math.min(...xs), y: y - part.thickness / 2, z: Math.min(...zs) },
      max: { x: Math.max(...xs), y: y + part.thickness / 2, z: Math.max(...zs) },
    };
  }
  if (part.kind === "quad") {
    return {
      min: {
        x: x + Math.min(...part.points.map((p) => p.x)),
        y: y + Math.min(...part.points.map((p) => p.y)),
        z: z + Math.min(...part.points.map((p) => p.z)),
      },
      max: {
        x: x + Math.max(...part.points.map((p) => p.x)),
        y: y + Math.max(...part.points.map((p) => p.y)),
        z: z + Math.max(...part.points.map((p) => p.z)),
      },
    };
  }
  if (part.kind === "lathe") {
    const r = Math.max(...part.profile.map((p) => p.r));
    const from = Math.min(...part.profile.map((p) => p.along));
    const to = Math.max(...part.profile.map((p) => p.along));
    if (part.axis === "x") {
      return { min: { x: x + from, y: y - r, z: z - r }, max: { x: x + to, y: y + r, z: z + r } };
    }
    if (part.axis === "y") {
      return { min: { x: x - r, y: y + from, z: z - r }, max: { x: x + r, y: y + to, z: z + r } };
    }
    return { min: { x: x - r, y: y - r, z: z + from }, max: { x: x + r, y: y + r, z: z + to } };
  }
  if (part.kind === "tube") {
    // The smooth path stays close to its points: their box, widened by the (largest) radius
    const r = Math.max(part.radius, ...(part.radii ?? []));
    return {
      min: {
        x: x + Math.min(...part.points.map((p) => p.x)) - r,
        y: y + Math.min(...part.points.map((p) => p.y)) - r,
        z: z + Math.min(...part.points.map((p) => p.z)) - r,
      },
      max: {
        x: x + Math.max(...part.points.map((p) => p.x)) + r,
        y: y + Math.max(...part.points.map((p) => p.y)) + r,
        z: z + Math.max(...part.points.map((p) => p.z)) + r,
      },
    };
  }
  if (part.kind === "profile") {
    const ys = part.outline.map((p) => p.y + y);
    const zs = part.outline.map((p) => p.z + z);
    return {
      min: { x: x - part.thickness / 2, y: Math.min(...ys), z: Math.min(...zs) },
      max: { x: x + part.thickness / 2, y: Math.max(...ys), z: Math.max(...zs) },
    };
  }
  const tilt = part.tilt ?? 0;
  const cos = Math.abs(Math.cos(tilt));
  const sin = Math.abs(Math.sin(tilt));
  const half = {
    x: part.size.w / 2,
    y: (cos * part.size.h) / 2 + (sin * part.size.d) / 2,
    z: (sin * part.size.h) / 2 + (cos * part.size.d) / 2,
  };
  return {
    min: { x: x - half.x, y: y - half.y, z: z - half.z },
    max: { x: x + half.x, y: y + half.y, z: z + half.z },
  };
}

/**
 * Bounds of a whole model, used to aim and distance the camera.
 *
 * @param parts - the parts of the model
 * @returns the smallest box that contains every part
 */
export function modelBounds(parts: readonly BoxPart[]): Bounds {
  const all = parts.map(partBounds);
  return {
    min: {
      x: Math.min(...all.map((b) => b.min.x)),
      y: Math.min(...all.map((b) => b.min.y)),
      z: Math.min(...all.map((b) => b.min.z)),
    },
    max: {
      x: Math.max(...all.map((b) => b.max.x)),
      y: Math.max(...all.map((b) => b.max.y)),
      z: Math.max(...all.map((b) => b.max.z)),
    },
  };
}

/**
 * A Google Pixel 10a smartphone in a black rubber case (from photos of the real one from all
 * sides; cm), lying on the ground beside the cash box, its screen up and its
 * top to the back.
 * - `gap`: how far right of the box it lies, `z` its middle before the box's.
 * - `w` x `d`, `h` thick with its case; its corners `corner` round
 *   (`arcSteps`), the case's edges rounded by `rounding`; it lies `print`
 *   over the ground, on its camera's glass.
 * - `rim`: the case's edge round the screen (`w` wide, `h` proud of the
 *   glass); the `glass` is `t` thick, the camera's hole in it `r` round, its
 *   middle `in` from the screen's upper edge.
 * - `keys`: in the right side (`h` high, `out` proud, their middle `y` over
 *   the ground): the power key and under it the volume rocker (each `d` long,
 *   its middle `from` the phone's top).
 * - `ports`: in the lower end (`y` over the ground, `print` proud): the USB
 *   socket (`usb`: `w` x `h`) and a slot on either side of it (`slot`: `w` x
 *   `h`, `x` beside the middle).
 * - `camera`: underneath, the glass bar with the two lenses (`w` x `d`, its
 *   middle `x` beside the phone's and `in` from its top; the lenses `r` round
 *   and `pitch` apart) and beside it the flash (`flash`: `r`, `x`).
 */
const SMARTPHONE = {
  gap: 4,
  z: 21.5,
  w: 7.7,
  d: 15.7,
  h: 1.15,
  corner: 1.4,
  arcSteps: 8,
  rounding: 0.3,
  print: 0.02,
  rim: { w: 0.3, h: 0.08 },
  glass: { t: 0.04, hole: { r: 0.2, in: 0.8 } },
  keys: {
    h: 0.3,
    out: 0.06,
    y: 0.6,
    at: [
      { from: 5, d: 1.3 },
      { from: 7.3, d: 2.2 },
    ],
  },
  ports: { y: 0.55, print: 0.02, usb: { w: 1, h: 0.35 }, slot: { w: 1.3, h: 0.2, x: 1.9 } },
  camera: { w: 4.2, d: 1.8, x: 0.9, in: 2.6, lens: { r: 0.42, pitch: 1.2 }, flash: { r: 0.35, x: -2 } },
};

/**
 * The smartphone lying beside the cash box. Only the 3D view's debug tools
 * show it (local builds).
 */
export const SMARTPHONE_PARTS: readonly BoxPart[] = ((): BoxPart[] => {
  const { gap, z, w, d, h, corner, arcSteps, rounding, print, rim, glass, keys, ports, camera } = SMARTPHONE;
  const x = BOX_OUTLINE.halfWidth + gap + w / 2;
  const top = z - d / 2;
  const body = h - rim.h;
  const screen = roundedRectangle(w - 2 * rim.w, d - 2 * rim.w, corner - rim.w, arcSteps);
  const cameraZ = top + camera.in;
  return [
    {
      kind: "flat",
      name: "smartphone-case",
      material: "rubber",
      thickness: body - print,
      outline: roundedRectangle(w, d, corner, arcSteps),
      rounding,
      position: { x, y: print + (body - print) / 2, z },
    },
    // (the case's edge stands a little proud all round the glass)
    {
      kind: "flat",
      name: "smartphone-rim",
      material: "rubber",
      thickness: rim.h,
      outline: roundedRectangle(w, d, corner, arcSteps),
      holes: [screen],
      position: { x, y: body + rim.h / 2, z },
    },
    {
      kind: "flat",
      name: "smartphone-glass",
      material: "phoneGlass",
      thickness: glass.t,
      outline: screen,
      position: { x, y: body + glass.t / 2, z },
    },
    {
      kind: "cylinder",
      name: "smartphone-front-camera",
      material: "charcoal",
      axis: "y",
      radius: glass.hole.r,
      length: print,
      position: { x, y: body + glass.t + print / 2, z: top + rim.w + glass.hole.in },
    },
    ...keys.at.map((key, k): BoxPart => ({
      name: `smartphone-key-${k + 1}`,
      material: "black",
      size: { w: keys.out, h: keys.h, d: key.d },
      position: { x: x + w / 2 + keys.out / 2, y: keys.y, z: top + key.from },
    })),
    {
      name: "smartphone-usb",
      material: "black",
      size: { w: ports.usb.w, h: ports.usb.h, d: ports.print },
      position: { x, y: ports.y, z: z + d / 2 + ports.print / 2 },
    },
    ...[-1, 1].map((side, k): BoxPart => ({
      name: `smartphone-slot-${k + 1}`,
      material: "black",
      size: { w: ports.slot.w, h: ports.slot.h, d: ports.print },
      position: { x: x + side * ports.slot.x, y: ports.y, z: z + d / 2 + ports.print / 2 },
    })),
    // underneath: the camera's glass bar with its two lenses, and the flash
    {
      kind: "flat",
      name: "smartphone-camera",
      material: "phoneGlass",
      thickness: print / 2,
      outline: roundedRectangle(camera.w, camera.d, camera.d / 2, arcSteps),
      position: { x: x + camera.x, y: print - print / 2 / 2, z: cameraZ },
    },
    ...[-1, 1].map((side, k): BoxPart => ({
      kind: "cylinder",
      name: `smartphone-lens-${k + 1}`,
      material: "chrome",
      axis: "y",
      radius: camera.lens.r,
      length: print / 2,
      position: { x: x + camera.x + (side * camera.lens.pitch) / 2, y: print / 2 / 2, z: cameraZ },
    })),
    {
      kind: "cylinder",
      name: "smartphone-flash",
      material: "paper",
      axis: "y",
      radius: camera.flash.r,
      length: print,
      position: { x: x + camera.flash.x, y: print / 2, z: cameraZ },
    },
  ];
})();

/**
 * An NFC wristband the waiters sign in with (measured, and from photos of the
 * real one; cm): a black silicone band, closed to a round ring and standing
 * on its edge on the ground beside the smartphone, its pad with the chip to
 * the front.
 * - `gap`: how far right of the smartphone it stands.
 * - `length`: the band laid out, without the loop on its end; `t` thick and
 *   `h` wide where it is thin. The ring is drawn in `steps` pieces.
 * - `pad`: the part with the chip, in the ring's front: there the band is
 *   `out` thicker and `h` wide, to `half` on either side of its middle (along
 *   the ring); from there it thins and narrows gently over `taper`.
 * - `mark`: the green lines on the pad, each a thin cord (`r`) lying in the
 *   band: a long six-sided `frame` (`half` long to either side, `h` high to
 *   either side of the band's middle, slanting in over `slant` at its ends;
 *   each side drawn in `pieces`) and two `bows` beside each of its ends
 *   (each `h` high to either side, bent out by `belly`, at these places
 *   along the ring).
 * - `stud`: the metal stud (`r`, `out` proud) `fromEnd` of the band's one
 *   end; `holes`: `count` holes (`r`) in its other end, the `first` this far
 *   from that end, `pitch` apart. It is closed in the hole `used` (counted
 *   from 0 at the end), at the ring's back: so the ring is as long round as
 *   the band from the stud to that hole. The end with the holes lies over
 *   the other one from `lap` before the stud; on it the `loop` the band runs
 *   through (`d` long, `h` high, standing `out` off the band on both sides).
 */
const WRISTBAND = {
  gap: 2.5,
  length: 23.5,
  steps: 96,
  t: 0.3,
  h: 1.4,
  pad: { out: 0.4, h: 1.9, half: 2, taper: 2 },
  mark: {
    r: 0.04,
    frame: { half: 1.75, h: 0.65, slant: 0.9, pieces: 4 },
    bows: { h: 0.45, belly: 0.22, at: [{ along: 2.05 }, { along: 2.45 }] },
  },
  stud: { r: 0.45, out: 0.08, fromEnd: 0.8 },
  holes: { r: 0.12, pitch: 0.8, count: 8, first: 1, used: 3, print: 0.01 },
  lap: 0.4,
  lapSteps: 12,
  loop: { d: 1.1, h: 1.9, out: 0.12 },
};

/**
 * The NFC wristband standing beside the smartphone. Only the 3D view's debug
 * tools show it (local builds).
 */
export const WRISTBAND_PARTS: readonly BoxPart[] = ((): BoxPart[] => {
  const { gap, length, steps, t, h, pad, mark, stud, holes, lap, lapSteps, loop } = WRISTBAND;
  // closed in one of its holes, the ring is as long round (in the band's middle) as the band from stud to hole
  const toEnd = holes.first + holes.used * holes.pitch;
  const round = length - stud.fromEnd - toEnd;
  const r = round / (2 * Math.PI) + t / 2;
  const phone = modelBounds(SMARTPHONE_PARTS);
  const x = phone.max.x + gap + r + t + loop.out;
  const z = (phone.min.z + phone.max.z) / 2;
  const middle = pad.h / 2;
  const back = Math.PI * r;
  // how much of the pad is left, `along` the ring from its front's middle: all of it, then less and less
  const share = (along: number): number => {
    const s = Math.min(1, Math.max(0, (Math.abs(along) - pad.half) / pad.taper));
    return 1 - s * s * (1 + 2 - 2 * s);
  };
  // a point of the ring seen from above: `along` it from its front's middle, `off` its outside
  const spot = (along: number, off: number): { x: number; z: number } => {
    const reach = r + pad.out * share(along) + off;
    return { x: reach * Math.sin(along / r), z: reach * Math.cos(along / r) };
  };
  // a piece of a band round the ring: from one place along it to another, from its inner side there (off the
  // ring's outside) to its outer one
  const piece = (
    name: string,
    along: { from: number; to: number },
    inner: { from: number; to: number },
    outer: number,
    high: number,
  ): BoxPart => ({
    kind: "flat",
    name: `wristband-${name}`,
    material: "rubber",
    thickness: high,
    outline: [spot(along.from, outer), spot(along.to, outer), spot(along.to, inner.to), spot(along.from, inner.from)],
    position: { x, y: middle, z },
  });
  // (the band's inside stays round: there it is as thick as its bulge and its own thickness together)
  const inside = (along: number): number => -t - pad.out * share(along);
  // a green cord on the band's outside: through these places (along the ring, and up from the band's middle)
  const cord = (name: string, line: { along: number; up: number }[]): BoxPart => ({
    kind: "tube",
    name: `wristband-${name}`,
    material: "wristbandMark",
    radius: mark.r,
    points: line.map(({ along, up }) => ({ ...spot(along, 0), y: up })),
    position: { x, y: middle, z },
  });
  const { frame, bows } = mark;
  const corners = [
    { along: 0, up: frame.h },
    { along: frame.half - frame.slant, up: frame.h },
    { along: frame.half, up: 0 },
    { along: frame.half - frame.slant, up: -frame.h },
    { along: -(frame.half - frame.slant), up: -frame.h },
    { along: -frame.half, up: 0 },
    { along: -(frame.half - frame.slant), up: frame.h },
    { along: 0, up: frame.h },
  ];
  const framed = corners.slice(1).flatMap((to, k) =>
    Array.from({ length: frame.pieces }, (_, i) => ({
      along: corners[k].along + ((to.along - corners[k].along) * (i + 1)) / frame.pieces,
      up: corners[k].up + ((to.up - corners[k].up) * (i + 1)) / frame.pieces,
    })),
  );
  // something round on the band at its back: `past` the stud along the ring, lying `off` the ring's outside
  const dot = (
    name: string,
    material: BoxMaterial,
    past: number,
    off: number,
    radius: number,
    out: number,
  ): BoxPart => {
    const at = spot(back + past, off + out / 2);
    return {
      kind: "cylinder",
      name: `wristband-${name}`,
      material,
      axis: "z",
      radius,
      length: out,
      position: { x: x + at.x, y: middle, z: z + at.z },
    };
  };
  return [
    // the ring, in short pieces: each as thick and as wide as the band is there
    ...Array.from({ length: steps }, (_, k): BoxPart => {
      const [from, to] = [k, k + 1].map((step) => -back + (step / steps) * 2 * back);
      const wide = h + (pad.h - h) * share((from + to) / 2);
      return piece(`band-${k + 1}`, { from, to }, { from: inside(from), to: inside(to) }, 0, wide);
    }),
    cord("frame", [corners[0], ...framed]),
    ...[-1, 1].flatMap((side) =>
      bows.at.map(({ along }, k) =>
        cord(`bow-${side < 0 ? "left" : "right"}-${k + 1}`, [
          { along: side * along, up: bows.h },
          { along: side * (along + bows.belly), up: 0 },
          { along: side * along, up: -bows.h },
        ]),
      ),
    ),
    // at the back the end with the holes lies over the other end, as far as that end reaches past the stud
    ...Array.from({ length: lapSteps }, (_, k): BoxPart => {
      const [from, to] = [k, k + 1].map((step) => back - lap + (step / lapSteps) * (lap + toEnd));
      return piece(`strap-${k + 1}`, { from, to }, { from: 0, to: 0 }, t, h);
    }),
    // (the loop on its end, round the band under it)
    piece(
      "loop",
      { from: back + toEnd, to: back + toEnd + loop.d },
      { from: -t - loop.out, to: -t - loop.out },
      t + loop.out,
      loop.h,
    ),
    dot("stud", "chrome", 0, t, stud.r, stud.out),
    // the holes: those towards the band's end on the strap, the others in the band itself
    ...Array.from({ length: holes.count }, (_, k): BoxPart => {
      const past = (holes.used - k) * holes.pitch;
      return dot(`hole-${k + 1}`, "charcoal", past, past > 0 ? t : 0, holes.r, holes.print);
    }).filter((_, k) => k !== holes.used),
  ];
})();

/**
 * A touch monitor with the PC built in (exone panel PC 15.6"; from photos of
 * the real one, cm), which the box can have instead of the plain monitor and
 * the mini PC: an aluminium frame `w` x `h`, `d` thick, its corners `corner`
 * round, lying in the slope with its upper edge flush with the lid's
 * underside, its front `recess` behind the slope's face (flush with it).
 * - `glass`: the black glass over its whole front (`in` from the frame's
 *   edge, `t` thick); the picture is as large as the plain monitor's, its
 *   middle `screen.up` over the frame's; under it the maker's `logo` (`w` x
 *   `h`, its middle `fromBottom` over the frame's lower edge, `print` thick).
 * - `back`: the black housing behind the frame with the PC in it, `d` deep
 *   and `in` smaller than the frame all round; its sides and its top slant in
 *   towards its back (by `slope.side` and `slope.top`), its underside - with
 *   the sockets - stands square.
 */
const PANEL_PC = {
  w: 39.5,
  h: 24.4,
  d: 1.6,
  corner: 1.2,
  recess: 0,
  glass: { in: 0.1, t: 0.05 },
  screen: { up: 0 },
  logo: { w: 4.6, h: 0.9, fromBottom: 1.2, print: 0.01 },
  back: { d: 4.1, in: 1.6, slope: { side: 4.6, top: 0 } },
};

/**
 * The monitor with the PC built in, its stand's upper parts, and the shelf
 * running on to the side wall where the mini PC stands otherwise. Only the
 * 3D view's debug tools show it (local builds): a click on the monitor swaps
 * the two.
 */
export const PANEL_PC_PARTS: readonly BoxPart[] = ((): BoxPart[] => {
  const { w, h, d, corner, recess, glass, screen, logo, back } = PANEL_PC;
  const tilt = MONITOR.tilt;
  // its front `recess` behind the slope's face, its upper edge flush with the lid's underside at the slope's top
  const out = -(recess + d / 2);
  const along = (WALL_TOP - SLOPE_FOOT.y) / Math.SQRT1_2 - h / 2 + recess;
  const centre: Vec3 = {
    x: 0,
    y: SLOPE_FOOT.y + (along + out) * Math.SQRT1_2,
    z: SLOPE_FOOT.z + (out - along) * Math.SQRT1_2,
  };
  // a spot on it: `u` across, `v` up along it from its middle, `n` out of its front
  const at = (u: number, v: number, n: number): Vec3 => {
    const lifted = alongNormal(centre, tilt, n);
    return { x: lifted.x + u, y: lifted.y + v * Math.cos(tilt), z: lifted.z + v * Math.sin(tilt) };
  };
  const front = d / 2 + glass.t;
  // the housing: its outline on the frame's back, and its smaller back
  const near = { half: w / 2 - back.in, top: h / 2 - back.in, low: -h / 2 + back.in, n: -d / 2 };
  const far = { half: near.half - back.slope.side, top: near.top - back.slope.top, low: near.low, n: -d / 2 - back.d };
  /** A corner of the housing, seen from its front. */
  type Corner = "lowLeft" | "lowRight" | "topRight" | "topLeft";
  const corners = (face: typeof near): Record<Corner, Vec3> => ({
    lowLeft: at(-face.half, face.low, face.n),
    lowRight: at(face.half, face.low, face.n),
    topRight: at(face.half, face.top, face.n),
    topLeft: at(-face.half, face.top, face.n),
  });
  const [nearCorners, farCorners] = [corners(near), corners(far)];
  const wall = (name: string, a: Corner, b: Corner): BoxPart => ({
    kind: "quad",
    name: `panel-pc-back-${name}`,
    material: "black",
    points: [nearCorners[a], nearCorners[b], farCorners[b], farCorners[a]],
    position: { x: 0, y: 0, z: 0 },
  });
  const leftInside = -SIDE_X + BOARD / 2;
  const depth = INNER_FRONT_WALL - INNER_BACK;
  const shelfTo = INTERIOR.divider.x + BOARD / 2 - SHELF_EDGE.w + BOARD_ROUNDING.radius;
  const device: BoxPart[] = [
    {
      kind: "roundedPlate",
      name: "panel-pc-frame",
      material: "routerSilver",
      size: { w, h, d },
      radius: corner,
      position: centre,
      tilt,
    },
    {
      kind: "roundedPlate",
      name: "panel-pc-glass",
      material: "phoneGlass",
      size: { w: w - 2 * glass.in, h: h - 2 * glass.in, d: glass.t },
      radius: corner - glass.in,
      position: at(0, 0, d / 2 + glass.t / 2),
      tilt,
    },
    // (the same app window as on the plain monitor)
    {
      name: "panel-pc-screen",
      material: "screen",
      size: { w: MONITOR_PANEL.w, h: MONITOR_PANEL.h, d: FACE_DEPTH },
      position: at(0, screen.up, front + SCREEN_PROUD - FACE_DEPTH / 2),
      tilt,
    },
    {
      name: "panel-pc-logo",
      material: "exoneLogo",
      size: { w: logo.w, h: logo.h, d: logo.print },
      position: at(0, -h / 2 + logo.fromBottom, front + logo.print / 2),
      tilt,
    },
    wall("under", "lowLeft", "lowRight"),
    wall("right", "lowRight", "topRight"),
    wall("top", "topRight", "topLeft"),
    wall("left", "topLeft", "lowLeft"),
    {
      kind: "quad",
      name: "panel-pc-back",
      material: "black",
      points: [farCorners.lowLeft, farCorners.lowRight, farCorners.topRight, farCorners.topLeft],
      position: { x: 0, y: 0, z: 0 },
    },
  ];
  return [
    ...device.map((part): BoxPart => ({ ...part, monitorKind: "panelPc", toggles: { device: "panelPc" } })),
    // its stand's arm, bracket and plate: the plate on the middle of the housing's back
    ...monitorStand(at(0, (far.top + far.low) / 2, far.n - MONITOR_STAND.sheet / 2), "panel-pc-stand", "panelPc"),
    // no mini PC: the shelf of plain spruce runs on to the side wall
    {
      kind: "flat",
      name: "panel-pc-shelf",
      monitorKind: "panelPc",
      material: "spruce",
      grain: "x",
      thickness: BOARD,
      sharesGrain: true,
      outline: shelfOutline(leftInside, shelfTo, depth),
      position: { x: leftInside, y: INNER_SHELF_TOP - BOARD / 2, z: INNER_BACK },
    },
  ];
})();
