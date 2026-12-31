/**
 * The sign of the butcher's shop on the bonnet of the van behind the
 * construction fence: its sausages over the name on light gray, the trade on
 * red below, a white line round everything. Drawn after the shop's own logo:
 * the sausages are traced from it, the letters are set where it has them.
 *
 * @module
 */
import { disc } from "./painted-texture";
import { drawLogo, type TracedLogo } from "./traced-logo";

/** The logo's colors. */
const COLORS = { red: "#8b283a", gray: "#ccd1cd", white: "#ffffff" };

/** The sausages with their white edge (their paths' units: tenths of the logo's pixels). */
const SAUSAGES: TracedLogo = {
  width: 460,
  height: 250,
  layers: [
    {
      color: COLORS.white,
      path: [
        "M216 230 222 227 231 221 234 220 246 220 258 214 263 212 268 213 278 219 287 221 301 221 317 216 331 214 336 214 344 218 351 218 362 212 376 209 391 198 407 182 409 178 409 171 412 167 434 157 438 154 440 151 441 146 440 141 436 137 428 134 412 135 401 130 397 127 396 123 398 119 407 108 415 93 412 83 409 69 397 54 393 52 385 51 379 44 376 42 372 43 364 46 361 47 339 43 324 39 317 39 303 44 291 42 286 40 278 32 273 30 262 29 251 21 244 20 216 20 204 22 194 29 179 30 174 33 168 39 158 41 148 46 142 48 131 49 121 46 111 41 103 41 99 43 92 49 82 52 69 63 61 72 57 81 51 88 50 93 51 97 59 106 62 116 68 122 68 126 66 128 58 132 51 138 43 142 38 149 36 151 33 151 28 147 26 146 23 147 21 151 21 154 23 157 32 162 36 166 41 178 44 183 61 198 64 200 74 202 82 208 86 209 109 211 129 208 134 208 144 212 156 220 172 222 179 227 183 229 191 230Z",
        "M235 191 232 191 228 191 223 187 223 184 223 181 224 177 227 174 231 176 236 184 237 188ZM216 158 213 159 209 159 207 157 206 154 211 142 212 136 208 122 208 113 209 107 214 93 218 89 222 89 225 91 227 93 229 103 227 109 220 116 218 121 217 129 220 149 219 154ZM340 133 336 134 333 133 331 129 332 124 334 122 338 120 346 121 349 124 348 127 346 129ZM424 125 427 122 427 117 424 114 419 114 417 117 418 121 421 124ZM318 107 314 107 310 103 310 97 312 92 313 92 316 93 319 99 320 103 320 106ZM436 101 436 97 434 94 431 93 427 94 427 97 431 101 433 102Z",
      ].join(""),
    },
    {
      color: COLORS.red,
      path: [
        "M211 217 218 216 227 212 246 209 249 206 249 203 248 201 246 199 243 198 231 200 222 199 218 195 213 193 186 191 178 188 173 182 163 177 162 174 163 172 168 171 174 173 179 178 183 180 194 180 211 178 216 177 218 176 217 174 214 173 187 168 184 167 181 161 171 158 167 153 161 148 157 139 153 134 149 119 146 113 136 110 126 111 122 112 115 126 115 134 122 167 123 170 127 174 133 187 138 191 143 198 161 209 189 217Z",
        "M313 210 333 204 341 205 349 204 372 199 375 197 379 192 387 188 389 187 391 181 396 179 398 176 398 171 397 169 394 170 392 172 388 179 376 182 368 188 357 190 348 189 345 187 345 184 345 183 349 180 357 177 358 174 358 172 356 171 344 171 337 170 333 168 332 164 334 162 347 158 352 152 360 148 362 144 362 141 361 139 357 139 351 140 344 143 338 148 324 153 317 157 312 158 306 157 301 151 294 149 292 146 287 135 282 129 277 117 270 109 266 104 256 99 249 99 244 101 241 104 233 122 231 137 232 148 233 156 243 176 248 181 252 188 258 192 264 199 282 206 292 209 304 210ZM327 201 318 202 304 199 301 197 297 193 291 189 281 176 280 166 282 161 284 160 287 161 292 171 309 188 326 194 328 197 328 199ZM117 198 120 197 122 194 119 182 113 174 108 161 99 154 97 147 96 146 89 146 86 147 77 143 67 142 62 143 51 152 49 157 49 161 49 166 50 172 53 177 64 187 92 197 111 199Z",
        "M369 167 373 164 372 163 364 163 362 166 362 167 364 168ZM401 162 403 162 404 161 405 158 400 143 398 141 384 134 381 133 372 134 372 136 377 137 380 141 381 153 382 155ZM186 153 188 153 194 148 196 146 199 138 201 126 201 106 198 92 191 81 188 74 179 69 176 63 168 61 160 56 154 54 137 56 128 56 119 53 109 52 103 54 101 56 99 58 101 59 111 60 118 61 119 62 119 64 118 66 109 68 103 68 100 64 99 59 98 59 84 63 73 74 68 83 64 94 64 97 69 107 73 112 81 116 87 116 108 109 116 103 123 101 139 100 147 101 149 102 159 112 162 126 167 132 173 145 183 153ZM424 147 427 146 427 143 426 141 423 141 419 143 418 144 419 146Z",
        "M307 142 312 140 315 137 317 132 317 124 314 114 309 116 306 116 304 114 303 111 302 96 302 86 304 82 306 80 306 74 306 73 303 72 302 73 299 78 297 78 294 77 293 73 297 66 296 62 291 59 288 54 279 49 275 44 254 36 244 34 234 33 214 34 183 41 179 42 177 44 177 47 182 56 189 61 194 67 198 70 203 79 213 81 228 81 244 82 249 83 258 89 268 92 272 97 279 101 283 108 288 112 292 123 297 130 301 139 304 142ZM378 113 389 109 397 101 400 94 400 84 399 74 397 71 388 62 383 61 379 71 377 72 374 73 357 65 356 62 357 58 359 57 353 53 347 51 332 49 317 51 312 53 311 57 312 63 314 66 319 71 323 87 329 98 332 102 338 105 362 112 372 114ZM376 56 376 54 374 54 368 54 368 56 372 57Z",
      ].join(""),
    },
  ],
};

/** A letter. */
interface Letter {
  /** The character. */
  text: string;
  /** Where it begins across. */
  from: number;
  /** Where it ends across. */
  to: number;
}

/** A line of letters. */
interface LetterLine {
  /** Its color. */
  color: string;
  /** Where its letters begin from above. */
  top: number;
  /** Where they stand. */
  foot: number;
  /** Its letters. */
  letters: Letter[];
}

/** The logo's measures (in thousandths of its size). */
const LOGO = {
  size: 1000,
  // (where the red begins)
  half: 500,
  frame: { inset: 25, t: 10 },
  sausages: { x: 260, y: 80, w: 460 },
  // (the name's hyphen and the two dots over its O)
  hyphen: { x: 393, y: 418, w: 25, h: 15 },
  dots: { left: 540, right: 568, y: 366, r: 7 },
};

/** The name and the trade. */
const LINES: LetterLine[] = [
  {
    color: COLORS.red,
    top: 381,
    foot: 458,
    letters: [
      { text: "W", from: 52, to: 160 },
      { text: "O", from: 162, to: 248 },
      { text: "L", from: 252, to: 320 },
      { text: "F", from: 326, to: 387 },
      { text: "K", from: 429, to: 509 },
      { text: "O", from: 511, to: 597 },
      { text: "S", from: 602, to: 658 },
      { text: "T", from: 663, to: 736 },
      { text: "L", from: 741, to: 802 },
      { text: "I", from: 809, to: 842 },
      { text: "N", from: 858, to: 934 },
    ],
  },
  {
    color: COLORS.white,
    top: 547,
    foot: 618,
    letters: [
      { text: "M", from: 65, to: 149 },
      { text: "E", from: 192, to: 250 },
      { text: "T", from: 283, to: 349 },
      { text: "Z", from: 382, to: 445 },
      { text: "G", from: 480, to: 554 },
      { text: "E", from: 597, to: 654 },
      { text: "R", from: 693, to: 760 },
      { text: "E", from: 801, to: 860 },
      { text: "I", from: 899, to: 931 },
    ],
  },
];

/** The letters' font (their size is fitted to their place). */
const FONT = "bold 100px Georgia, 'Times New Roman', serif";

/**
 * Draws a letter so that it fills its place, whatever font there is.
 *
 * @param context - the canvas to draw on
 * @param letter - the letter
 * @param letter.text - the character
 * @param letter.from - where it begins across
 * @param letter.to - where it ends across
 * @param line - its line
 * @param line.top - where its letters begin from above
 * @param line.foot - where they stand
 */
function drawLetter(context: CanvasRenderingContext2D, { text, from, to }: Letter, { top, foot }: LetterLine): void {
  const box = context.measureText(text);
  const left = box.actualBoundingBoxLeft;
  context.save();
  context.translate(from, foot);
  context.scale(
    (to - from) / (left + box.actualBoundingBoxRight),
    (foot - top) / (box.actualBoundingBoxAscent + box.actualBoundingBoxDescent),
  );
  context.fillText(text, left, -box.actualBoundingBoxDescent);
  context.restore();
}

/**
 * Draws the butcher's logo.
 *
 * @param context - the canvas to draw on
 * @param size - how wide and high it becomes (canvas pixels)
 */
export function drawButcherLogo(context: CanvasRenderingContext2D, size: number): void {
  const { half, frame, sausages, hyphen, dots } = LOGO;
  const inner = LOGO.size - 2 * frame.inset;
  context.save();
  context.scale(size / LOGO.size, size / LOGO.size);
  context.fillStyle = COLORS.gray;
  context.fillRect(0, 0, LOGO.size, half);
  context.fillStyle = COLORS.red;
  context.fillRect(0, half, LOGO.size, LOGO.size - half);
  context.strokeStyle = COLORS.white;
  context.lineWidth = frame.t;
  context.strokeRect(frame.inset, frame.inset, inner, inner);
  drawLogo(context, { logo: SAUSAGES, ...sausages });
  context.font = FONT;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  LINES.forEach((line) => {
    context.fillStyle = line.color;
    line.letters.forEach((letter) => drawLetter(context, letter, line));
  });
  context.fillStyle = COLORS.red;
  context.fillRect(hyphen.x, hyphen.y, hyphen.w, hyphen.h);
  [dots.left, dots.right].forEach((x) => disc(context, COLORS.red, x, dots.y, dots.r));
  context.restore();
}
