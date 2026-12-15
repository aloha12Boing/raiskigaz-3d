// Marker doodles for the first screen, made at build time. Nothing here runs in the browser.
// Each doodle is a few strokes given as points in a 780 x 1000 box that is as tall as the bottle's box and
// centred on the bottle (which stands from about y 110 to y 925, x 245 to 578 with its handle).
// There are two such boxes on the first screen, one per bottle.
// Every stroke is drawn three times with a slightly different shake; the page shows one copy at a time, about
// eight times a second, so the lines boil like a drawn film. See .doodles in global.css.

type Pt = [number, number];
interface Stroke { pts: Pt[]; smooth?: boolean; closed?: boolean }
export interface Doodle {
  id: string;
  /** Stroke colour: a CSS custom property name from the hero's palette. */
  ink: 'white' | 'yellow' | 'pink' | 'lime' | 'cyan';
  /** Position in the drawing order. */
  order: number;
  /** Seconds the pen takes. */
  time?: number;
  /** Shown only where there is room (not on phones). */
  roomy?: boolean;
  faint?: boolean;
  strokes: Stroke[];
}

const rng = (seed: number) => { let s = seed % 2147483647 || 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const move = (pts: Pt[], x: number, y: number, k = 1, deg = 0): Pt[] => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return pts.map(([px, py]) => [x + (px * c - py * s) * k, y + (px * s + py * c) * k]);
};
const f = (n: number) => n.toFixed(1);

/** A point list as a path: straight for sharp shapes, a Catmull-Rom curve for smooth ones. */
function path(pts: Pt[], smooth: boolean, closed: boolean): string {
  if (!smooth) return `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${closed ? 'Z' : ''}`;
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}

/* ---------- shapes ---------- */

function ring(cx: number, cy: number, rx: number, ry: number, turns: number, seed: number): Pt[] {
  const r = rng(seed), out: Pt[] = [];
  const steps = Math.round(turns * 26);
  for (let i = 0; i <= steps; i++) {
    const t = (i / 26) * Math.PI * 2 - 2.2;
    const k = 1 + (i / steps) * 0.07 + (r() - 0.5) * 0.035;   // the second lap runs a little wide of the first
    out.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  return out;
}
function star(R: number): Pt[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? R * 0.42 : R;
    return [Math.cos(a) * r, Math.sin(a) * r] as Pt;
  });
}
function hatch(x0: number, x1: number, y: number, h: number, n: number): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, bulge = Math.sin(t * Math.PI);
    return [x0 + (x1 - x0) * t, y + (i % 2 ? 1 : -1) * h * (0.35 + 0.65 * bulge)] as Pt;
  });
}
const BOLT: Pt[] = [[22, 0], [0, 46], [19, 46], [6, 92], [42, 36], [23, 36], [36, 0]];
const arrow = (pts: Pt[]): Stroke[] => {
  const [ex, ey] = pts[pts.length - 1], [px, py] = pts[pts.length - 2];
  const a = Math.atan2(ey - py, ex - px), L = 30;
  const wing = (d: number): Pt => [ex - Math.cos(a + d) * L, ey - Math.sin(a + d) * L];
  return [{ pts, smooth: true }, { pts: [wing(0.5), [ex, ey], wing(-0.5)] }];
};

// Left bottle (the 2000G, with its handle on the right). On a wide screen the box's inner side is its right.
export const DOODLES_L: Doodle[] = [
  { id: 'ring', ink: 'white', order: 0, time: 0.95, strokes: [{ pts: ring(410, 540, 244, 440, 2.08, 11), smooth: true }] },
  { id: 'ground', ink: 'white', order: 1, time: 0.5, faint: true, strokes: [{ pts: hatch(186, 640, 968, 16, 30) }] },
  { id: 'crown', ink: 'yellow', order: 2, time: 0.45, strokes: [
    { pts: move([[-74, 0], [-88, -64], [-42, -28], [0, -82], [42, -28], [88, -64], [74, 0]], 402, 104, 1, -6), closed: true },
    { pts: move([[-70, 14], [70, 14]], 402, 104, 1, -6) }
  ] },
  { id: 'shine', ink: 'yellow', order: 3, time: 0.25, strokes: [
    { pts: [[512, 62], [540, 22]] }, { pts: [[534, 92], [580, 74]] }, { pts: [[296, 50], [276, 12]] }
  ] },
  { id: 'star-a', ink: 'lime', order: 4, time: 0.4, strokes: [{ pts: move(star(34), 664, 352, 1, 8), closed: true }] },
  { id: 'bolt-a', ink: 'cyan', order: 5, time: 0.35, roomy: true, strokes: [{ pts: move(BOLT, 644, 440, 0.8, 10), closed: true }] },
  { id: 'arrow-size', ink: 'white', order: 6, time: 0.4, roomy: true, strokes: arrow([[690, 640], [680, 672], [650, 690], [604, 690]]) },
  { id: 'whisk', ink: 'white', order: 9, time: 0.7, roomy: true, strokes: [
    { pts: move([[45, 176], [45, 96]], 628, 742, 0.9, 16) },
    { pts: move([[45, 96], [8, 52], [18, 10], [45, 0], [72, 10], [82, 52], [45, 96]], 628, 742, 0.9, 16), smooth: true },
    { pts: move([[45, 96], [28, 52], [34, 16], [45, 6], [56, 16], [62, 52], [45, 96]], 628, 742, 0.9, 16), smooth: true },
    { pts: move([[45, 96], [45, 4]], 628, 742, 0.9, 16) }
  ] }
];

// Right bottle (the Carbon 1400G, narrower, with a spike on top). On a wide screen the box's inner side is its left.
export const DOODLES_R: Doodle[] = [
  { id: 'ring', ink: 'white', order: 1, time: 0.95, strokes: [{ pts: ring(388, 548, 214, 446, 2.08, 23), smooth: true }] },
  { id: 'ground', ink: 'white', order: 2, time: 0.5, faint: true, strokes: [{ pts: hatch(176, 600, 968, 16, 28) }] },
  { id: 'shine', ink: 'cyan', order: 3, time: 0.25, strokes: [
    { pts: [[300, 150], [262, 118]] }, { pts: [[282, 196], [234, 186]] }, { pts: [[478, 150], [514, 116]] }
  ] },
  { id: 'star-b', ink: 'pink', order: 5, time: 0.35, strokes: [{ pts: move(star(32), 118, 352, 1, -12), closed: true }] },
  { id: 'bolt-b', ink: 'yellow', order: 6, time: 0.35, roomy: true, strokes: [{ pts: move(BOLT, 100, 436, 0.8, -12), closed: true }] },
  { id: 'arrow-size', ink: 'white', order: 7, time: 0.4, roomy: true, strokes: arrow([[92, 640], [104, 674], [140, 692], [186, 690]]) },
  { id: 'arrow-e', ink: 'lime', order: 8, time: 0.4, roomy: true, strokes: arrow([[196, 78], [236, 70], [268, 84], [290, 112]]) },
  { id: 'siphon', ink: 'cyan', order: 10, time: 0.7, roomy: true, strokes: [
    { pts: move([[14, 170], [11, 86], [20, 58], [50, 58], [59, 86], [56, 170], [14, 170]], 96, 742, 0.9, -8), smooth: true },
    { pts: move([[23, 58], [23, 36], [47, 36], [47, 58]], 96, 742, 0.9, -8) },
    { pts: move([[47, 44], [72, 40], [80, 54]], 96, 742, 0.9, -8), smooth: true },
    { pts: move([[23, 40], [2, 30], [-2, 62]], 96, 742, 0.9, -8), smooth: true }
  ] },
  { id: 'swirl', ink: 'pink', order: 11, time: 0.7, roomy: true, strokes: [
    { pts: move([[4, 96], [45, 102], [86, 96], [80, 76], [45, 70], [12, 73], [18, 53], [45, 48], [72, 51], [66, 33], [45, 28], [28, 31], [34, 15], [45, 9], [53, 0]], 30, 232, 0.7, -8), smooth: true }
  ] }
];

/** The rough double line under the headline, in its own small box (600 x 40). */
export const UNDERLINE: Doodle = { id: 'underline', ink: 'lime', order: 2, time: 0.45, strokes: [
  { pts: [[6, 14], [120, 9], [260, 15], [400, 8], [520, 13], [594, 9]], smooth: true },
  { pts: [[584, 22], [430, 27], [280, 23], [130, 30], [34, 26]], smooth: true }
] };

/** Three shaken copies of a doodle's strokes, as path data. */
export function shaken(d: Doodle, amp = 3): string[][] {
  return [0, 1, 2].map((v) => {
    const r = rng(d.id.length * 7919 + d.order * 104729 + v * 1299709 + 17);
    return d.strokes.map((s) => path(s.pts.map(([x, y]) => [x + (r() - 0.5) * 2 * amp, y + (r() - 0.5) * 2 * amp] as Pt), !!s.smooth, !!s.closed));
  });
}
