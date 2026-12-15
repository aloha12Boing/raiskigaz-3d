// Builds the four bottles in code from tools/cylinders.json, the same spec Blender renders from
// (tools/build_cylinders.py). Nothing is downloaded for a bottle's shape; only its label is an image.
import { BoxGeometry, BufferGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import specs from '../../tools/cylinders.json';

interface Spec { r: number; h: number; top: 'cap' | 'nub' | 'spike' | 'plug'; foot: 'ring' | 'legs'; handle: boolean }
export type PartKind = 'paint' | 'label' | 'plastic' | 'cream' | 'metal';
export interface BottlePart { kind: PartKind; geometry: BufferGeometry }

const CREASE = (38 * Math.PI) / 180;
const TAU = Math.PI * 2;

/** Sweeps (radius, height) points around the axis; edges sharper than 38 degrees stay crisp, as in Blender. */
export function lathe(points: [number, number][], segments = 56, start = 0, length = TAU): BufferGeometry {
  const g = new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), segments, start, length);
  const out = toCreasedNormals(g, CREASE);
  g.dispose();
  return out;
}
function box(w: number, h: number, d: number, x: number, y: number): BufferGeometry {
  const g = new BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y, 0);
  return g;
}

/** Where the printed sleeve sits on the body. Matches label_rect() in the Python tools. */
export function labelRect(s: Spec): [number, number] {
  return [0.36, s.top === 'cap' ? s.h - 0.5 : s.h - s.r * 0.85 - 0.08];
}

export function buildBottle(id: string): BottlePart[] {
  const s = (specs as unknown as Record<string, Spec>)[id];
  const { r, h } = s;
  const parts: BottlePart[] = [];

  // painted steel body
  let body: [number, number][];
  if (s.top === 'cap') {
    body = [[0.0005, 0.05], [r * 0.9, 0], [r, 0.08], [r, h - 0.3], [r * 0.9, h - 0.12], [r * 0.4, h - 0.04], [0.0005, h - 0.04]];
  } else {
    const shoulder = r * 0.85, neck = r * 0.3, wall = h - shoulder - 0.08;
    body = [[0.0005, 0.05], [r * 0.9, 0], [r, 0.08], [r, wall]];
    for (let i = 1; i <= 14; i++) {
      const a = (i / 14) * (Math.PI / 2);
      body.push([neck + (r - neck) * Math.cos(a), wall + shoulder * Math.sin(a)]);
    }
    body.push([neck, h], [0.0005, h]);
  }
  parts.push({ kind: 'paint', geometry: lathe(body) });

  // printed sleeve: u = 0.5 faces the camera
  const [y0, y1] = labelRect(s);
  const sleeve = new CylinderGeometry(r + 0.004, r + 0.004, y1 - y0, 64, 1, true);
  sleeve.rotateY(Math.PI);
  sleeve.translate(0, (y0 + y1) / 2, 0);
  parts.push({ kind: 'label', geometry: sleeve });

  // black plastic: foot, top, handle
  const plastic: BufferGeometry[] = [];
  if (s.foot === 'ring') {
    plastic.push(lathe([[r * 0.7, 0], [r * 1.04, 0], [r * 1.065, 0.03], [r * 1.065, 0.32], [r * 1.04, 0.36], [r, 0.36]]));
  } else {
    plastic.push(lathe([[r, 0.36], [r * 1.05, 0.335], [r * 1.06, 0.15], [r * 0.8, 0.15]]));
    const arc = (38 * Math.PI) / 180;
    const leg: [number, number][] = [[r * 0.74, 0], [r * 1.01, 0], [r * 1.06, 0.04], [r * 1.06, 0.16], [r * 0.74, 0.16], [r * 0.74, 0]];
    for (let k = 0; k < 6; k++) plastic.push(lathe(leg, 6, (k * TAU) / 6 - arc / 2, arc));
  }
  if (s.top === 'cap') {
    plastic.push(lathe([[r, h - 0.5], [r * 1.065, h - 0.47], [r * 1.065, h - 0.05], [r * 1.03, h], [0.17, h], [0.17, h + 0.03], [0.1, h + 0.05], [0.1, h + 0.14], [0.075, h + 0.16], [0.0005, h + 0.16]]));
  } else if (s.top === 'spike') {
    plastic.push(lathe([[r * 0.36, h - 0.03], [r * 0.36, h + 0.09], [0.17, h + 0.13], [0.14, h + 0.3], [0.1, h + 0.35], [0.04, h + 0.7], [0.03, h + 0.72], [0.0005, h + 0.72]], 32));
  }
  if (s.handle) {
    // carry handle on the viewer's right
    plastic.push(box(0.05, h - 0.5, 0.2, r * 1.065 + 0.15, h / 2), box(0.22, 0.05, 0.2, r + 0.11, h - 0.27), box(0.22, 0.05, 0.2, r + 0.11, 0.27));
  }
  const merged = mergeGeometries(plastic);
  plastic.forEach((g) => g.dispose());
  parts.push({ kind: 'plastic', geometry: merged });

  // small top fittings
  const neck = r * 0.3;
  if (s.top === 'nub') {
    parts.push({ kind: 'metal', geometry: lathe([[neck * 1.12, h - 0.03], [neck * 1.12, h + 0.05], [0.075, h + 0.07], [0.075, h + 0.15], [0.05, h + 0.17], [0.0005, h + 0.17]], 32) });
  } else if (s.top === 'plug') {
    parts.push({ kind: 'cream', geometry: lathe([[neck * 1.18, h - 0.03], [neck * 1.18, h + 0.06], [0.115, h + 0.08], [0.115, h + 0.2], [0.095, h + 0.22], [0.0005, h + 0.22]], 32) });
  }
  return parts;
}
