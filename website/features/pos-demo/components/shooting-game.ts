/**
 * Playing at the shooting booth while walking: before its counter a label
 * says that a click begins a round; then each click (or tap) is a shot where
 * it points, with the time, the shots and the points above; at the end the
 * prize, and a click for another round.
 *
 * @module
 */
import * as THREE from "three";
import {
  aimedAt,
  atBooth,
  beginRound,
  CURTAIN,
  overSince,
  prizeFor,
  ROUND,
  secondsLeft,
  shoot,
  targetsAt,
  type ShootingRound,
} from "../lib/festival-shooting-game";
import { SHOOTING_ROOM } from "../lib/festival-shooting-booth";
import { createShootingGallery } from "./shooting-gallery";
import { createShootingSounds } from "./shooting-sounds";

/** What the labels say: with a mouse (`click`) and on a touch screen (`tap`). */
const TEXT = {
  invite: "Schießbude",
  rules: `${ROUND.shots} Schuss in ${ROUND.seconds} Sekunden: Dose 10, Ente 20, Stern 50 Punkte`,
  begin: { click: "Klicken zum Spielen", tap: "Antippen zum Spielen" },
  again: { click: "Klicken für eine neue Runde", tap: "Antippen für eine neue Runde" },
  over: "Runde vorbei",
};

/** How the labels and the cross to aim with look (pixels). */
const LOOK = {
  dark: "rgba(15, 23, 42, 0.88)",
  light: "#ffffff",
  gold: "#facc15",
  cross: { size: 30, line: 2, gap: 5 },
};

/** How long (seconds) the points of a hit are shown beside the count. */
const PRAISE = 0.9;

/** A screen that has no mouse. */
const TOUCH_ONLY = "(hover: none)";

/** Milliseconds in a second. */
const MS = 1000;

/** The game as the walk uses it. */
export interface ShootingGame {
  /** Shows how it stands, with every picture. */
  update: () => void;
  /**
   * Begins a round or fires, if the player stands at the booth.
   *
   * @param at - where on the picture was clicked, from -1 to 1 to the right and up
   * @param at.x - to the right
   * @param at.y - up
   */
  click: (at: { x: number; y: number }) => void;
  /** Ends the round and takes everything away. */
  hide: () => void;
  /** Removes it for good. */
  dispose: () => void;
}

/**
 * A label over the picture.
 *
 * @param style - how it looks and where it is
 * @returns the label, not shown yet
 */
function label(style: Partial<CSSStyleDeclaration>): HTMLDivElement {
  const made = document.createElement("div");
  Object.assign(made.style, {
    position: "absolute",
    display: "none",
    left: "50%",
    transform: "translateX(-50%)",
    padding: "8px 16px",
    borderRadius: "12px",
    background: LOOK.dark,
    color: LOOK.light,
    font: "600 15px system-ui, sans-serif",
    lineHeight: "1.45",
    textAlign: "center",
    pointerEvents: "none",
    ...style,
  });
  return made;
}

/**
 * Lets who walks play at the shooting booth.
 *
 * @param camera - the walker's eyes
 * @param canvas - the picture
 * @param scene - where the targets and the rifle are shown
 * @returns the game
 */
export function createShootingGame(
  camera: THREE.PerspectiveCamera,
  canvas: HTMLElement,
  scene: THREE.Scene,
): ShootingGame {
  const gallery = createShootingGallery();
  scene.add(gallery.group);
  const sounds = createShootingSounds();
  const raycaster = new THREE.Raycaster();
  const count = label({ top: "64px", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" });
  const message = label({ top: "58%", width: "max-content", maxWidth: "88%", boxSizing: "border-box" });
  const title = document.createElement("div");
  const text = document.createElement("div");
  Object.assign(title.style, { fontSize: "20px", color: LOOK.gold });
  Object.assign(text.style, { whiteSpace: "pre-line" });
  message.append(title, text);
  const cross = document.createElement("div");
  const { size, line, gap } = LOOK.cross;
  // (four strokes round a gap, each with a dark edge, so that it is seen before everything)
  const stroke = (x: number, y: number, w: number, h: number): string =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${LOOK.light}" stroke="${LOOK.dark}" stroke-width="1"/>`;
  const [middle, arm] = [(size - line) / 2, size / 2 - gap - 1];
  cross.innerHTML = `<svg width="${size}" height="${size}">${[
    stroke(middle, 1, line, arm),
    stroke(middle, size - 1 - arm, line, arm),
    stroke(1, middle, arm, line),
    stroke(size - 1 - arm, middle, arm, line),
  ].join("")}</svg>`;
  Object.assign(cross.style, {
    position: "absolute",
    display: "none",
    left: "50%",
    top: "50%",
    width: `${size}px`,
    height: `${size}px`,
    margin: `${-size / 2}px`,
    pointerEvents: "none",
  });
  canvas.parentElement?.append(count, message, cross);

  let round: ShootingRound | null = null;
  let best = 0;
  let praise = { text: "", until: 0 };
  // (the tune at the end is played once for each round)
  let ended = false;
  const seconds = (): number => performance.now() / MS;
  const word = (which: { click: string; tap: string }): string =>
    window.matchMedia(TOUCH_ONLY).matches ? which.tap : which.click;
  const showIf = (element: HTMLElement, shown: boolean): void => {
    element.style.display = shown ? "block" : "none";
  };
  const here = (): boolean => atBooth(camera.position, camera.getWorldDirection(new THREE.Vector3()));
  const hide = (): void => {
    round = null;
    gallery.group.visible = false;
    [count, message, cross].forEach((element) => showIf(element, false));
  };

  /**
   * Shows a round as it stands, or its result.
   *
   * @param current - the round
   * @param now - the time
   */
  const showRound = (current: ShootingRound, now: number): void => {
    const over = overSince(current, now) !== null;
    gallery.group.visible = true;
    gallery.show(targetsAt(current, now), now, camera);
    const left = Math.ceil(secondsLeft(current, now));
    const extra = now < praise.until ? ` ${praise.text}` : "";
    count.textContent = `${left} s · ${ROUND.shots - current.fired} Schuss · ${current.points} Punkte${extra}`;
    count.style.color = extra ? LOOK.gold : LOOK.light;
    if (over && !ended) {
      ended = true;
      best = Math.max(best, current.points);
      sounds.tune("end");
    }
    title.textContent = `${TEXT.over}: ${current.points} Punkte`;
    text.textContent = `Dein Gewinn: ${prizeFor(current.points)}\nBestes Ergebnis: ${best} Punkte\n${word(TEXT.again)}`;
    showIf(count, true);
    showIf(message, over);
    showIf(cross, !over && !window.matchMedia(TOUCH_ONLY).matches);
  };
  return {
    update: () => {
      if (!here()) {
        hide();
      } else if (round) {
        showRound(round, seconds());
      } else {
        title.textContent = TEXT.invite;
        text.textContent = `${TEXT.rules}\n${word(TEXT.begin)}`;
        showIf(message, true);
      }
    },
    click: ({ x, y }) => {
      if (!here()) return;
      const now = seconds();
      const since = round ? overSince(round, now) : -Infinity;
      if (round && since === null) {
        camera.updateMatrixWorld();
        raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
        const { origin, direction } = raycaster.ray;
        const shot = shoot(round, origin, direction, now);
        round = shot.round;
        if (shot.fired) {
          const at = aimedAt(origin, direction);
          const { ground, z } = SHOOTING_ROOM;
          const lands =
            at !== null &&
            Math.abs(at.z - z) < CURTAIN.half &&
            at.y > ground + CURTAIN.from &&
            at.y < ground + CURTAIN.to;
          gallery.shot(now, lands ? at : null);
          sounds.pop();
          if (shot.hit) {
            praise = { text: `+${shot.hit.row.points}`, until: now + PRAISE };
            sounds.tune("hit");
          }
        }
      } else if (since !== null && now - since > ROUND.pause) {
        round = beginRound(now);
        ended = false;
        praise = { text: "", until: 0 };
      }
    },
    hide,
    dispose: () => {
      hide();
      [count, message, cross].forEach((element) => element.remove());
      gallery.group.removeFromParent();
      gallery.dispose();
      sounds.dispose();
    },
  };
}
