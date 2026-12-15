// The fixed 3D stage, in plain three.js. Loaded on demand by src/scripts/page.ts.
// It draws into boxes the page lays out (S.zHero, S.zTravel, S.zWs) and follows the scroll state in S.
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DirectionalLight, DoubleSide,
  DynamicDrawUsage, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera,
  CircleGeometry, PlaneGeometry, PMREMGenerator, PointLight, Points, PointsMaterial, RingGeometry, Scene, Shape, ShapeGeometry, SRGBColorSpace, TextureLoader,
  Vector3, WebGLRenderer, type Material
} from 'three';
import { products, type Product } from '../config/site';
import { S } from '../scripts/stage-state';
import { buildBottle, type PartKind } from './bottle';
import { NOTE_EDGE, NOTE_LINES, MARK_LV, MARK_EUR, COIN_EDGE, COIN_LINES } from '../hero/cash';

const CAM_Z = 11;
const FOV = 28;
const TAN = Math.tan((FOV / 2) * (Math.PI / 180));
/** World units visible top to bottom at the origin. */
const VIEW_H = 2 * CAM_Z * TAN;
/** Where bottles stand in the pallet scene. */
const FLOOR = -1.72;
/** Nominal height of a bottle in its chapter; the drifting shapes are sized for it. */
const TRAVEL_H = VIEW_H * 0.47;
const REST_ANGLE = -0.38;

const PALLET_X = 0.24;   // centre of the pallet, as a fraction of the view width
const PALLET_DX = 1.36;  // column spacing
const PALLET_DZ = 1.36;  // rank spacing
const PALLET_Z = 0.4;    // front rank (the four travelling bottles)
const RANKS = 6;         // ranks dropped in behind the front one
const PROP_COUNT = 18;
const CONFETTI = 54;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Ends at 1 after going a little past it. */
const easeOutBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt));
const seeded = (seed: number) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/* ---------- small textures, drawn here ---------- */

function radialTexture(stops: [number, string][], size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, colour] of stops) grad.addColorStop(at, colour);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new CanvasTexture(c);
}

/* ---------- shapes that drift around a bottle, taken from its label ---------- */

function leafGeometry() {
  const s = new Shape();
  s.moveTo(0, -0.5);
  s.quadraticCurveTo(0.46, -0.08, 0, 0.5);
  s.quadraticCurveTo(-0.46, -0.08, 0, -0.5);
  return new ShapeGeometry(s, 8);
}
function shardGeometry(seed: number) {
  const r = (n: number) => { const x = Math.sin(seed * 91.7 + n * 37.3) * 43758.5; return x - Math.floor(x); };
  const s = new Shape();
  s.moveTo(-0.5 + r(1) * 0.2, -0.3 + r(2) * 0.2);
  s.lineTo(0.5 - r(3) * 0.25, -0.5 + r(4) * 0.3);
  s.lineTo(0.3 + r(5) * 0.2, 0.5 - r(6) * 0.3);
  s.lineTo(-0.3 - r(7) * 0.2, 0.25 + r(8) * 0.2);
  return new ShapeGeometry(s);
}
function plusGeometry() {
  const a = 0.5, w = 0.12;
  const s = new Shape();
  s.moveTo(-w, -a); s.lineTo(w, -a); s.lineTo(w, -w); s.lineTo(a, -w); s.lineTo(a, w); s.lineTo(w, w);
  s.lineTo(w, a); s.lineTo(-w, a); s.lineTo(-w, w); s.lineTo(-a, w); s.lineTo(-a, -w); s.lineTo(-w, -w);
  return new ShapeGeometry(s);
}
function zigzagGeometry() {
  const s = new Shape();
  const pts: [number, number][] = [[-0.5, -0.1], [-0.25, 0.25], [0, -0.1], [0.25, 0.25], [0.5, -0.1]];
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  for (let i = pts.length - 1; i >= 0; i--) s.lineTo(pts[i][0], pts[i][1] - 0.176);
  return new ShapeGeometry(s);
}

interface Bit {
  mesh: InstancedMesh; slot: number;
  rx: number; ry: number; rz: number; sx: number; sy: number; sz: number;
  // drifting around a bottle
  radius: number; theta: number; y: number; size: number; speed: number; bob: number; phase: number;
  // confetti
  u: number; z: number; rise: number; sway: number;
}

/** One draw call per shape: every copy is an instance with its own colour. */
function scatter(geos: BufferGeometry[], colours: string[], count: number, rand: () => number, parent: Object3D): Bit[] {
  const per = geos.map((_, g) => Math.ceil((count - g) / geos.length));
  const meshes = geos.map((geo, g) => {
    const m = new InstancedMesh(geo, new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }), per[g]);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
    parent.add(m);
    return m;
  });
  const colour = new Color();
  const used = geos.map(() => 0);
  return Array.from({ length: count }, (_, n) => {
    const g = n % geos.length;
    const slot = used[g]++;
    meshes[g].setColorAt(slot, colour.set(colours[n % colours.length]));
    return {
      mesh: meshes[g], slot,
      rx: rand() * 6.28, ry: rand() * 6.28, rz: rand() * 6.28,
      sx: (rand() - 0.5) * 0.9, sy: (rand() - 0.5) * 0.9, sz: (rand() - 0.5) * 0.9,
      radius: 1.25 + rand() * 2.5, theta: rand() * Math.PI * 2, y: -0.25 + rand() * (TRAVEL_H + 0.3), size: 0.24 + rand() * 0.42,
      speed: (0.1 + rand() * 0.16) * (rand() > 0.5 ? 1 : -1), bob: 0.25 + rand() * 0.45, phase: rand() * 6.28,
      u: rand(), z: -10 + rand() * 10.5, rise: 0.18 + rand() * 0.42, sway: 0.3 + rand() * 0.6
    };
  });
}

/* ---------- pallet layout ---------- */

interface PalletLayout { stacked: boolean; k: number; cx: number; centre: number }

/** Where the pallet goes. On a wide screen it stands to the right of the pinned text. Everywhere else the page
 *  gives it a box (S.zWs) that scrolls with the text, and it is scaled to fit that box. */
function palletLayout(W: number, H: number, vw: number): PalletLayout {
  const z = S.zWs;
  if (!z) return { stacked: false, k: Math.min(1, Math.max(0.6, vw / 8.4)), cx: vw * PALLET_X, centre: 0.5 };
  const tall = Math.max(0.05, (z.bottom - z.top) / H);
  const k = Math.min(1, Math.max(0.2, Math.min((vw * 0.92) / 6.4, tall / 1.02)));
  return { stacked: true, k, cx: (z.cx / W - 0.5) * vw, centre: (z.top + z.bottom) / 2 / H };
}
/** A turn that sweeps through the pallet from the front rank to the back, every seven seconds. */
function sweepTurn(time: number, rank: number, col: number) {
  const pos = ((time % 7) / 7) * (RANKS + 6) - 2;
  return smooth(clamp01((pos - (rank + col * 0.25)) / 2.2)) * Math.PI * 2;
}
/** Bottles on the pallet never stand quite still: a low wave runs through the ranks. */
function ripple(time: number, rank: number, col: number) {
  return Math.sin(time * 1.7 - rank * 0.75 - col * 0.5) * 0.055;
}

/* ---------- the studio: light shapes baked once into an environment map, nothing downloaded ---------- */

function studio(renderer: WebGLRenderer, scene: Scene) {
  const env = new Scene();
  env.background = new Color('#070605');
  const panel = (colour: string, intensity: number, pos: [number, number, number], size: [number, number], rot?: [number, number, number]) => {
    const m = new Mesh(new PlaneGeometry(size[0], size[1]), new MeshBasicMaterial({ color: new Color(colour).multiplyScalar(intensity), side: DoubleSide, toneMapped: false }));
    m.position.set(...pos);
    if (rot) m.rotation.set(...rot); else m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel('#fff1dc', 5.5, [-5, 2.5, 5], [5, 9]);            // key: broad warm softbox, camera left
  panel('#f4eadb', 0.9, [0, 1, 10], [12, 7]);             // soft front fill
  panel('#f0c15c', 16, [6, 1, -1.5], [0.8, 10]);          // champagne rim, camera right
  panel('#b9c6cf', 9, [-6, 0.5, -4], [0.5, 10]);          // cold edge, back left
  panel('#ffffff', 9, [1.8, 3, 7], [0.2, 8]);             // thin strip for a hard specular line
  panel('#f4eadb', 3, [0, 7, 0], [8, 4], [Math.PI / 2, 0, 0]);
  panel('#6b4320', 0.8, [0, -6, 2], [10, 6], [-Math.PI / 2, 0, 0]);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(env, 0, 0.1, 60).texture;
  pmrem.dispose();
  env.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as Material).dispose(); } });

  // direct light so the printed sleeves read; the environment does the reflections
  const key = new DirectionalLight('#fff3e0', 2.1); key.position.set(-3, 4, 9);
  const warm = new DirectionalLight('#f0c15c', 0.7); warm.position.set(5, 2, 6);
  scene.add(key, warm);
}

/* ---------- mount ---------- */

interface Bottle {
  p: Product; group: Group; spin: Group; blob: Mesh; cloud: Group; drifts: Bit[];
  label: MeshPhysicalMaterial; angle: number; present: number;
  ranks: InstancedMesh[];
}

/** A moment when the browser has nothing more pressing to do. */
const idleMoment = () => new Promise<void>((resolve) => {
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  if (ric) ric(() => resolve(), { timeout: 1500 }); else setTimeout(resolve, 200);
});

/** Lets the browser draw a frame and answer the visitor before the next piece of set-up runs. */
const breathe = () => new Promise<void>((resolve) => {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (s?.yield) s.yield().then(resolve); else setTimeout(resolve, 0);
});

/** Starts the stage. Returns false if the browser cannot give a WebGL context, so the page can fall back to frames.
 *  Everything after the context is set up in short pieces (see `setUp`): done in one go it froze the page for
 *  most of a second on a phone, right in the middle of the first screen's entrance. */
export function mount(container: HTMLElement, base: string) {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return false;
  }
  void setUp(renderer, container, base);
  return true;
}

async function setUp(renderer: WebGLRenderer, container: HTMLElement, base: string) {
  const root = document.documentElement;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  const maxRatio = Math.min(window.devicePixelRatio, coarse ? 1.5 : 1.75);
  renderer.setPixelRatio(maxRatio);
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 80);
  camera.position.set(0, 0, CAM_Z);

  /* ---------- labels: the only download. Asked for first, so they travel while the scene is being built. ---------- */
  const SLEEVE = new Color().setRGB(0.012, 0.012, 0.016);
  const WHITE = new Color(1, 1, 1);
  // Every sleeve starts with a one-pixel white picture where its print will go. The shader is then the same before
  // and after the print arrives, so it can be compiled while the label is still downloading, and swapping the
  // picture in later costs nothing.
  const blank = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  blank.colorSpace = SRGBColorSpace;
  blank.needsUpdate = true;
  const labels = products.map((_, i) => new MeshPhysicalMaterial({
    color: SLEEVE.clone(), roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.1, map: blank,
    ...(i < 2 ? { emissive: WHITE.clone(), emissiveMap: blank, emissiveIntensity: 0 } : {})
  }));
  const labelFade = products.map(() => 0);
  const loader = new TextureLoader();
  let ready = false;
  const loadLabel = (i: number) => new Promise<void>((resolve) => {
    loader.load(`${base}labels/${products[i].id}.webp`, async (tex) => {
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      // Decoded off the main thread, in the form the graphics card takes (upside down, colours untouched), and sent
      // to it now, in a moment of its own: the first frame that shows this label does not stall on it.
      try {
        const bitmap = await createImageBitmap(tex.image as HTMLImageElement, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        (tex as { image: unknown }).image = bitmap;
        tex.flipY = false;
      } catch { /* an older browser: the picture is decoded when it is sent */ }
      if (ready) await idleMoment();
      renderer.initTexture(tex);
      labels[i].map = tex;
      if (i < 2) labels[i].emissiveMap = tex;
      // a first-screen bottle takes over from a still picture, so its print is there at once; the others fade in
      if (i < 2 && !ready) { labelFade[i] = 1; labels[i].color.copy(WHITE); }
      else labelFade[i] = 0.0001;
      resolve();
    }, undefined, () => resolve());
  });
  // the two first-screen bottles' labels together; the other two follow once the stage is running
  const firstLabels = Promise.all([loadLabel(0), loadLabel(1)]);

  await breathe();
  studio(renderer, scene);
  await breathe();

  // Three lamps. On the first screen: a hard key above the bottle, and pink and cyan rims behind it, so the black
  // lacquer has a coloured edge on both sides. In the wholesale room the same two rims swing over the pallet.
  const lamp = new PointLight('#ffffff', 0, 16, 1.5);
  const pink = new PointLight('#ff2e93', 0, 14, 1.5);
  const cyan = new PointLight('#18d6ff', 0, 14, 1.5);
  scene.add(lamp, pink, cyan);

  // shared materials
  const mats: Record<Exclude<PartKind, 'label'>, Material> = {
    paint: new MeshPhysicalMaterial({ color: new Color().setRGB(0.012, 0.012, 0.014), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 }),
    plastic: new MeshStandardMaterial({ color: new Color().setRGB(0.018, 0.018, 0.02), roughness: 0.42, side: DoubleSide }),
    cream: new MeshStandardMaterial({ color: new Color().setRGB(0.84, 0.79, 0.67), roughness: 0.38 }),
    metal: new MeshStandardMaterial({ color: new Color().setRGB(0.22, 0.2, 0.17), metalness: 1, roughness: 0.3 })
  };
  const blobTex = radialTexture([[0, 'rgba(0,0,0,0.9)'], [0.45, 'rgba(0,0,0,0.42)'], [1, 'rgba(0,0,0,0)']], 128);
  const blobGeo = new PlaneGeometry(1, 1);

  const palletRoot = new Group();
  palletRoot.visible = false;
  scene.add(palletRoot);

  const bottles: Bottle[] = [];
  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    const group = new Group();
    const spin = new Group();
    group.add(spin);
    const label = labels[i];
    const ranks: InstancedMesh[] = [];
    for (const part of buildBottle(p.id)) {
      const material = part.kind === 'label' ? label : mats[part.kind];
      spin.add(new Mesh(part.geometry, material));
      // the pallet's copies share the geometry and the material, so they cost one draw call per part
      const im = new InstancedMesh(part.geometry, material, RANKS);
      im.instanceMatrix.setUsage(DynamicDrawUsage);
      im.frustumCulled = false;
      palletRoot.add(im);
      ranks.push(im);
    }
    const blob = new Mesh(blobGeo, new MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0 }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.004;
    blob.scale.setScalar(p.r * 5.2);
    group.add(blob);
    const cloud = new Group();
    cloud.visible = false;
    group.add(cloud);
    const geos = p.props.kind === 'leaves' ? [leafGeometry()]
      : p.props.kind === 'shards' ? [shardGeometry(1), shardGeometry(2), shardGeometry(3)]
      : [new RingGeometry(0.36, 0.5, 32), plusGeometry(), zigzagGeometry()];
    const drifts = scatter(geos, p.props.colors, PROP_COUNT, seeded(1234 + i * 977), cloud);
    group.position.set(0, FLOOR, 0);
    scene.add(group);
    bottles.push({ p, group, spin, blob, cloud, drifts, label, angle: REST_ANGLE - 1.6, present: 0, ranks });
    await breathe();
  }

  const palletBlobs = new InstancedMesh(blobGeo, new MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.7 }), products.length * RANKS);
  palletBlobs.instanceMatrix.setUsage(DynamicDrawUsage);
  palletBlobs.frustumCulled = false;
  palletRoot.add(palletBlobs);

  const confettiRoot = new Group();
  confettiRoot.visible = false;
  scene.add(confettiRoot);
  const confetti = scatter(
    [leafGeometry(), plusGeometry(), new RingGeometry(0.36, 0.5, 32), shardGeometry(5), zigzagGeometry()],
    ['#FF2E93', '#18D6FF', '#F7C948', '#C6E820', '#FF8A1F', '#F1EFEA', '#12A65A', '#6C3BD6'], CONFETTI, seeded(4242), confettiRoot
  );
  for (const bit of confetti) { bit.y = (bit.phase / 6.28) * 9; bit.sx *= 1.5; bit.sy *= 1.5; bit.sz *= 1.5; }

  // dust for the dark rooms
  const dust = new BufferGeometry();
  const dustAt = new Float32Array(150 * 3);
  for (let i = 0; i < 150; i++) { dustAt[i * 3] = (Math.random() - 0.5) * 16; dustAt[i * 3 + 1] = (Math.random() - 0.5) * 8; dustAt[i * 3 + 2] = -3 + Math.random() * 7; }
  dust.setAttribute('position', new BufferAttribute(dustAt, 3));
  const dustMat = new PointsMaterial({ map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']], 64), color: '#f0c15c', size: 0.055, transparent: true, opacity: 0.5, sizeAttenuation: true, depthWrite: false, blending: AdditiveBlending });
  const motes = new Points(dust, dustMat);
  scene.add(motes);

  await breathe();

  /* ---------- size ---------- */
  let W = 1, H = 1;
  // No more pixels than the picture needs: a tablet or a 4K screen would otherwise draw several times what a phone
  // does for no visible gain. `ratio` is the resolution guard's own limit (see the loop).
  const BUDGET = coarse ? 2.6e6 : 5.2e6;
  let ratio = maxRatio;
  const resize = () => {
    W = container.clientWidth || window.innerWidth;
    H = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(ratio, Math.max(0.75, Math.sqrt(BUDGET / (W * H)))));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(container);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  /* ---------- the loop ---------- */
  const dummy = new Object3D();
  const look = new Vector3();
  let idle = 0, time = 0, started = false, last = performance.now();
  // Resolution guard: if the picture cannot keep up on this device, it is drawn with fewer pixels, a step at a time.
  let slowFor = 0, watched = 0, watchedTime = 0;
  // First screen: two bottles stand in the page's two boxes, the 2000G left and the Carbon right. For each: when
  // it lands after its hop, a hand's spin, and the numbers of its pose (worked out every frame from its box).
  let since = 0;
  const stands = [0, 1].map((n) => ({
    zone: n === 0 ? S.zHero : S.zHero2, delay: n * 0.26, landed: false, hopU: 0, air: 0, give: 0, burst: 0,
    spin: 0, vel: 0, swirl: 0, dragging: false, dragX: 0, dragT: 0, radiusPx: 80,
    H: 1, hs: 1, base: 0, x: 0, top: 0, wide: 1, r0: 1, r1: 2, leaf: 1
  }));

  /* ---------- the bottles on the first screen turn by hand ---------- */
  // A strip over each bottle takes sideways drags (touch-action: pan-y leaves scrolling to the browser).
  // The surface follows the finger; let go and it spins on, then a spring brings the label back to the front.
  document.querySelectorAll<HTMLElement>('.hero-spin').forEach((strip) => {
    const st = stands[Number(strip.dataset.bottle) || 0];
    strip.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      st.dragging = true; st.dragX = e.clientX; st.dragT = e.timeStamp; st.vel = 0;
      strip.setPointerCapture(e.pointerId);
      root.classList.add('is-spinning');
    });
    strip.addEventListener('pointermove', (e) => {
      if (!st.dragging) return;
      const d = (e.clientX - st.dragX) / st.radiusPx;
      const ms = Math.max(4, e.timeStamp - st.dragT);
      if (Math.abs(st.spin) > 0.25) root.classList.add('has-spun');   // the hint has done its job
      st.spin += d;
      st.vel = lerp(st.vel, d / (ms / 1000), 0.6);
      st.dragX = e.clientX; st.dragT = e.timeStamp;
    });
    const drop = () => { st.dragging = false; root.classList.remove('is-spinning'); };
    strip.addEventListener('pointerup', drop);
    strip.addEventListener('pointercancel', drop);
    strip.addEventListener('lostpointercapture', drop);
  });

  /* ---------- doodle money around the two bottles ---------- */
  // Notes and coins drawn here onto two small canvases, with the same marker paths the page uses. They fall through
  // each bottle's box, jump when the bottle lands and are carried round by a hand's spin. Nothing is downloaded.
  const cashArt = (w: number, hgt: number, edge: string, lines: string[]) => {
    const c = document.createElement('canvas');
    c.width = w * 2; c.height = hgt * 2;
    const g = c.getContext('2d')!;
    g.scale(2, 2);
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#f4f1ea'; g.fill(new Path2D(edge));
    g.strokeStyle = '#121212'; g.lineWidth = 5; g.stroke(new Path2D(edge));
    g.lineWidth = 4;
    for (const d of lines) g.stroke(new Path2D(d));
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const NOTES = 20, COINS = 10;
  const cashMat = (map: CanvasTexture) => new MeshBasicMaterial({ map, alphaTest: 0.5, side: DoubleSide, toneMapped: false });
  const noteGeo = new PlaneGeometry(1, 0.5);
  const noteLv = new InstancedMesh(noteGeo, cashMat(cashArt(200, 100, NOTE_EDGE, [...NOTE_LINES, MARK_LV])), NOTES / 2);
  const noteEur = new InstancedMesh(noteGeo, cashMat(cashArt(200, 100, NOTE_EDGE, [...NOTE_LINES, MARK_EUR])), NOTES / 2);
  const coins = new InstancedMesh(new CircleGeometry(0.5, 24), cashMat(cashArt(100, 100, COIN_EDGE, COIN_LINES)), COINS);
  const cashRoot = new Group();
  cashRoot.visible = false;
  cashRoot.add(noteLv, noteEur, coins);
  scene.add(cashRoot);
  const cashRand = seeded(90210);
  const tints = ['#F4F1EA', '#D8F04A', '#FF8FC4', '#8FE9FF'];
  const tint = new Color();
  const money = Array.from({ length: NOTES + COINS }, (_, n) => {
    const coin = n >= NOTES;
    const mesh = coin ? coins : n % 2 ? noteEur : noteLv;
    const slot = coin ? n - NOTES : n >> 1;
    mesh.setColorAt(slot, tint.set(coin ? '#F7C948' : tints[(n >> 1) % tints.length]));
    return {
      mesh, slot, coin, side: (n >> (coin ? 0 : 1)) % 2,
      u: cashRand() - 0.5, y: cashRand(), z: -1.3 + cashRand() * 2.4, fall: 0.07 + cashRand() * 0.09, up: 0,
      phase: cashRand() * 6.28, sway: 0.5 + cashRand() * 0.9, turn: (cashRand() - 0.5) * 2.4, size: (coin ? 0.5 : 1) * (0.8 + cashRand() * 0.45)
    };
  });
  for (const m of [noteLv, noteEur, coins]) { m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; }

  // Every shader is compiled before the first frame, hidden things included, so the first sight of the pallet or
  // the confetti never stalls a frame. The graphics driver does it in the background where it can; the page stays free.
  await breathe();
  await renderer.compileAsync(scene, camera).catch(() => { /* compiled on first use instead */ });

  // One throw-away frame of everything there is, squeezed into a single pixel, while the stills still hold the
  // page. The graphics card meets the pallet, the confetti and the far bottles now, not on the frame that first
  // shows them, where the visitor would feel it as a stutter.
  await breathe();
  {
    const hidden = [palletRoot, confettiRoot, cashRoot, ...bottles.map((b) => b.cloud)];
    const culled: Object3D[] = [];
    hidden.forEach((o) => { o.visible = true; });
    scene.traverse((o) => { if (o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    culled.forEach((o) => { o.frustumCulled = true; });
    hidden.forEach((o) => { o.visible = false; });
    renderer.clear();
  }
  await breathe();

  // The stage starts when the scene is built and the two first-screen labels are in, or after a few seconds
  // without them: a label that never arrives must not hold the bottles back.
  await Promise.race([firstLabels, new Promise((resolve) => setTimeout(resolve, 4500))]);
  ready = true;
  root.classList.add('stage-ready');
  // the other two labels wait until the entrance has played: their bottles are two screens away
  setTimeout(() => { void loadLabel(2).then(() => loadLabel(3)); }, 2600);

  function frame(now: number) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    if (!S.live || document.hidden || !ready) return;
    const dt = Math.min(raw, 0.05);
    time += dt;

    // Resolution guard. Frame times are averaged over 45 frames (one-off stalls and tab switches are left out);
    // two slow averages in a row take a step off the resolution, down to 0.75 of the screen's own pixels at the
    // least. It never steps back up, so it cannot flicker between two sizes.
    if (ratio > 0.75 && raw < 0.2 && since > 1.5) {
      watchedTime += raw;
      if (++watched === 45) {
        slowFor = watchedTime / 45 > 0.024 ? slowFor + 1 : 0;      // slower than about 42 frames a second
        watched = 0; watchedTime = 0;
        if (slowFor >= 2) {
          slowFor = 0;
          ratio = Math.max(0.75, Math.min(ratio, renderer.getPixelRatio()) - 0.25);
          resize();
        }
      }
    }

    const vw = (VIEW_H * W) / H;
    const unit = VIEW_H / H;                         // world units per screen pixel at the origin
    const wx = (px: number) => (px / W - 0.5) * vw;
    const wy = (py: number) => (0.5 - py / H) * VIEW_H;
    const h = smooth(S.hero);
    const b = smooth(clamp01(S.build * 1.5));
    const afloat = smooth(clamp01((S.hero - 0.45) / 0.55)) * (1 - clamp01(S.build * 4));
    idle += dt * 0.28 * afloat;
    const pl = palletLayout(W, H, vw);
    const k = started ? 5.5 : 1000;

    // the page's boxes: where the two first-screen bottles stand, and where a travelling bottle floats
    if (!started && S.hero > 0.05) since = 10;         // the page opened further down: no entrance
    since += dt;
    for (let n = 0; n < 2; n++) {
      const st = stands[n], z = st.zone, p = products[n];
      const zoneH = z.bottom - z.top;
      // the bottle fills the box's height (a crown is drawn above it, a scribbled shadow below) unless the box is too narrow for it
      st.H = Math.max(0.5, Math.min(zoneH * 0.8 * unit, VIEW_H * 0.86, (z.w * unit * 0.8 * p.h) / (p.r * 2.5)));
      st.hs = st.H / p.h;
      st.base = wy(z.bottom - zoneH * 0.095);
      st.top = wy(z.top);
      st.x = wx(z.cx);
      st.wide = z.w * unit;
      st.radiusPx = Math.max(24, (p.r * st.hs) / unit);
      // in order: the 3D bottle takes its still's place, hops with one turn, lands with a short bounce, and its
      // label's shapes burst out and ring it (the page starts drawing its doodles on html.hero-landed)
      const t = since - st.delay;
      st.hopU = clamp01((t - 0.12) / 0.68);
      st.air = 4 * st.hopU * (1 - st.hopU);
      const after = t - 0.8;
      if (!st.landed && after > 0) {
        st.landed = true;
        if (n === 0) root.classList.add('hero-landed');
        for (const m of money) if (m.side === n) { m.up = 0.55 + Math.abs(m.u) * 0.5 + (m.phase % 0.4); m.y = 0.72 + (m.phase % 0.24); }   // the landing kicks the money up
      }
      st.give = after > 0 && after < 1.2 ? -Math.sin(after * 23) * Math.exp(-after * 7.5) * st.H * 0.02 : 0;
      st.burst = clamp01(after / 0.85);
      // turning by hand: free spin with a little drag, then a spring to the nearest full turn
      if (!st.dragging) {
        if (Math.abs(st.vel) > 3) st.vel *= Math.exp(-1.5 * dt);
        else {
          const to = Math.round((st.spin + st.vel * 0.22) / (Math.PI * 2)) * Math.PI * 2;
          st.vel += ((to - st.spin) * 34 - st.vel * 7.4) * dt;
        }
        st.spin += st.vel * dt;
        // a whole turn is the same pose, so the count can be dropped once it has settled
        if (Math.abs(st.vel) < 0.02 && Math.abs(Math.sin(st.spin / 2)) < 0.005) { st.spin = 0; st.vel = 0; }
      }
      st.swirl = damp(st.swirl, Math.max(-14, Math.min(14, st.vel)), 3, dt);
      // where the label's shapes ring the bottle: from just outside it to the edge of its box
      st.r0 = (p.r * st.hs * 1.3 + 0.08) * 1.25;
      st.r1 = Math.max(st.r0 * 1.35, Math.min(z.w * unit * 0.46, st.H * 0.56));
      st.leaf = Math.min(1.1, Math.max(0.42, (st.H / TRAVEL_H) * 0.56));
    }
    const zt = S.zTravel;
    const travelH = Math.max(0.5, zt.h * 0.86 * unit);
    const travelBase = wy(zt.top + zt.h * 0.5) - travelH / 2;
    const travelX = wx(zt.cx);
    const cloudScale = Math.min(travelH / TRAVEL_H, vw / 5.4);   // the drifting shapes shrink with the room they have
    const lastI = products.length - 1;
    const rush = 1 + S.vel * 3;

    bottles.forEach((bt, i) => {
      const p = bt.p;
      // the travel: each bottle holds the middle of its chapter, then leaves left as the next arrives from the right
      let t = S.cf - i - 0.5;
      if (i === 0) t = Math.max(t, 0);
      if (i === lastI) t = Math.min(t, 0);
      const away = Math.sign(t) * smooth(clamp01((Math.abs(t) - 0.3) / 0.34));
      const travelScale = (travelH / p.h) * (1 - 0.3 * Math.abs(away));
      // waiting bottles stand beyond the right edge of the screen and leave past the left one, wherever the box is
      const tx = away < 0 ? lerp(travelX, vw * 0.5 + 1.3, -away) : lerp(travelX, -vw * 0.5 - 1.3, away);
      const ty = travelBase - Math.abs(away) * 0.35 * cloudScale + Math.sin(time * 0.9 + i) * 0.05 * afloat;
      const tAngle = REST_ANGLE + (S.cf - i) * 2.4 + idle + away * 2.2;

      // the first screen: the 2000G and the Carbon stand large in front of their spray paint, turned a little towards each other
      const st = i < 2 ? stands[i] : null;
      const hx = st ? st.x : tx;
      const hy = st ? st.base : ty;
      const hs = st ? st.hs : travelScale;
      const hAngle = st ? REST_ANGLE * (i ? -0.6 : 1) + Math.sin(time * 0.35 + i * 2) * 0.2 + Math.sin(time * 0.13 + 2 + i) * 0.12 + S.px * 0.3 : tAngle;
      const mix = st ? h : 1;

      // wholesale: the front rank of the pallet
      const px = pl.cx + (i - lastI / 2) * PALLET_DX * pl.k;

      const g = bt.group;
      g.position.x = damp(g.position.x, lerp(lerp(hx, tx, mix), px, b), k, dt);
      g.position.y = damp(g.position.y, lerp(lerp(hy, ty, mix), FLOOR + ripple(time, -1, i) + 0.055, b), k, dt);
      g.position.z = damp(g.position.z, lerp(0, PALLET_Z * pl.k, b), k, dt);
      const s = damp(g.scale.x, lerp(lerp(hs, travelScale, mix), 0.92 * pl.k, b), k, dt);
      g.scale.setScalar(s);
      g.rotation.z = damp(g.rotation.z, lerp(0, -0.1 - away * 0.25, mix) * (1 - b), k, dt);

      const turn = sweepTurn(time, -1, i);
      const rest = REST_ANGLE + turn + Math.PI * 2 * Math.round((bt.angle - turn - REST_ANGLE) / (Math.PI * 2));
      bt.angle = damp(bt.angle, lerp(lerp(hAngle, tAngle, mix), rest, b), started ? 6 : 1000, dt);
      if (st) {
        // not damped, so they stay crisp: the hop and its turn, the hand's spin, and one tumbling turn on the way out
        const lift = (1 - b) * Math.sin(Math.PI * h);
        bt.spin.rotation.y = bt.angle + st.spin - Math.PI * 2 * easeInOut(st.hopU) * (i ? -1 : 1) + Math.PI * 2 * h;
        bt.spin.rotation.x = lift * 0.42;
        bt.spin.rotation.z = st.air * (i ? 0.09 : -0.09);
        bt.spin.position.y = ((st.air * st.H * 0.1 + st.give) * (1 - h) + lift * st.H * 0.05) / s;
        bt.label.emissiveIntensity = 0.09 * (1 - h);
      } else {
        bt.spin.rotation.y = bt.angle;
      }

      // on the first screen the shadow is a marker scribble on the page, so the soft one stays off until the pallet
      (bt.blob.material as MeshBasicMaterial).opacity = b * 0.8;

      // the print fades in on the sleeve once its image has arrived
      if (labelFade[i] > 0 && labelFade[i] < 1) {
        labelFade[i] = Math.min(1, labelFade[i] + dt / 0.5);
        bt.label.color.copy(SLEEVE).lerp(WHITE, smooth(labelFade[i]));
      }

      // Label shapes drift around the bottle while it floats alone. On the first screen the two bottles' shapes
      // burst out when they land and ring them, taller and closer; they follow a hand's spin like a current.
      const hh = st ? 1 - h : 0;
      const alone = afloat * (1 - Math.abs(away));
      const showing = !st ? alone
        : i === 0 ? (st.landed ? (1 - clamp01(S.build * 4)) * (1 - Math.abs(away)) : 0)
        : Math.max(st.landed ? 1 - smooth(clamp01(S.hero * 2.4)) : 0, alone);
      bt.present = damp(bt.present, showing, 5, dt);
      bt.cloud.visible = bt.present > 0.01;
      if (bt.cloud.visible) {
        bt.cloud.scale.setScalar(1 / s);                 // the cloud is laid out in world units
        const grow = easeOut(bt.present) * (st ? lerp(1, Math.min(1, st.burst * 4), hh) : 1);
        const out = st ? lerp(1, easeOutBack(st.burst), hh) : 1;
        const unitSize = st ? lerp(cloudScale, st.leaf, hh) : cloudScale;
        const drag = st ? st.swirl * 0.3 * hh : 0;
        for (const d of bt.drifts) {
          d.theta += dt * (d.speed * rush + drag);
          d.rx += dt * d.sx * rush; d.ry += dt * d.sy * rush; d.rz += dt * d.sz;
          const u = (d.radius - 1.25) / 2.5;               // 0..1, inner to outer
          const r = (st ? lerp(d.radius * cloudScale, st.r0 + u * (st.r1 - st.r0), hh) : d.radius * cloudScale) * out;
          const y = st ? lerp(d.y * cloudScale, ((d.y + 0.25) / (TRAVEL_H + 0.55)) * st.H * 1.06 - st.H * 0.03, hh) : d.y * cloudScale;
          dummy.position.set(Math.cos(d.theta) * r, y + Math.sin(time * d.bob + d.phase) * 0.16 * unitSize, Math.sin(d.theta) * r * 0.62);
          dummy.rotation.set(d.rx, d.ry, d.rz);
          dummy.scale.setScalar(d.size * unitSize * grow);
          dummy.updateMatrix();
          d.mesh.setMatrixAt(d.slot, dummy.matrix);
        }
        for (const m of bt.cloud.children) (m as InstancedMesh).instanceMatrix.needsUpdate = true;
      }
    });
    started = true;

    // doodle money: it falls through each bottle's box (never over the text between them), flutters like paper,
    // jumps when its bottle lands, is carried round by a hand's spin and shifts a little with the pointer
    const cashShow = 1 - smooth(clamp01(S.hero * 3.4));
    cashRoot.visible = cashShow > 0.01 && stands[0].landed;
    if (cashRoot.visible) {
      for (const m of money) {
        const st = stands[m.side];
        if (!st.landed) { dummy.scale.setScalar(0); dummy.updateMatrix(); m.mesh.setMatrixAt(m.slot, dummy.matrix); continue; }
        m.up *= Math.exp(-2.6 * dt);
        m.y += dt * (m.fall - m.up);
        if (m.y > 1.04) { m.y -= 1.08; m.u = ((m.u + 0.5 + m.phase * 0.37) % 1) - 0.5; }
        if (m.y < -0.04) m.y = -0.04;
        m.u += dt * st.swirl * 0.02 * Math.sign(m.z);       // a spin carries the near pieces one way and the far ones the other
        if (m.u > 0.5) m.u -= 1; else if (m.u < -0.5) m.u += 1;
        const top = st.top, floor = st.base - st.H * 0.04;
        const span = Math.min(st.wide * 0.84, st.H * 0.9);
        dummy.position.set(
          st.x + (m.u + Math.sin(time * m.sway + m.phase) * 0.05) * span + S.px * (m.z + 1.5) * 0.07,
          lerp(top, floor, m.y) - S.py * (m.z + 1.5) * 0.04,
          m.z * st.hs * 1.1);
        dummy.rotation.set(Math.sin(time * m.sway * 1.7 + m.phase) * 1.15, m.phase + time * m.turn, Math.sin(time * m.sway + m.phase * 2) * 0.6);
        dummy.scale.setScalar(m.size * st.leaf * 0.86 * cashShow * smooth(clamp01((m.y + 0.04) / 0.1)) * smooth(clamp01((1.04 - m.y) / 0.1)));
        dummy.updateMatrix();
        m.mesh.setMatrixAt(m.slot, dummy.matrix);
      }
      noteLv.instanceMatrix.needsUpdate = noteEur.instanceMatrix.needsUpdate = coins.instanceMatrix.needsUpdate = true;
    }

    // the pallet: ranks of every bottle drop in behind the four
    palletRoot.visible = S.build > 0.01;
    if (palletRoot.visible) {
      for (let col = 0; col < products.length; col++) {
        for (let rank = 0; rank < RANKS; rank++) {
          const t = clamp01((S.build * 1.9 - 0.3 - rank * 0.11 - col * 0.03) / 0.45);
          const e = easeOut(t);
          const x = pl.cx + (col - lastI / 2) * PALLET_DX * pl.k;
          const z = (PALLET_Z - (rank + 1) * PALLET_DZ) * pl.k;
          dummy.position.set(x, FLOOR + (1 - e) * 6 + (ripple(time, rank, col) + 0.055) * e, z);
          dummy.rotation.set(0, REST_ANGLE + (1 - e) * 2.4 + sweepTurn(time, rank, col), 0);
          dummy.scale.setScalar(0.92 * pl.k * Math.min(1, t * 5));
          dummy.updateMatrix();
          for (const im of bottles[col].ranks) im.setMatrixAt(rank, dummy.matrix);

          dummy.position.set(x, FLOOR + 0.004, z);
          dummy.rotation.set(-Math.PI / 2, 0, 0);
          dummy.scale.setScalar(products[col].r * 5 * e * pl.k);
          dummy.updateMatrix();
          palletBlobs.setMatrixAt(col * RANKS + rank, dummy.matrix);
        }
        for (const im of bottles[col].ranks) im.instanceMatrix.needsUpdate = true;
      }
      palletBlobs.instanceMatrix.needsUpdate = true;
    }

    // wholesale: label shapes of every bottle rise through the room, clear of the text
    const show = smooth(clamp01((S.build - 0.2) / 0.5));
    confettiRoot.visible = show > 0.01;
    if (confettiRoot.visible) {
      const x0 = pl.stacked ? pl.cx - 3.4 * pl.k : vw * 0.02;
      const x1 = pl.stacked ? pl.cx + 3.4 * pl.k : vw * 0.6;
      const top = pl.stacked ? 0.8 + 4.2 * pl.k : 9;
      const fast = 1 + S.vel * 4;
      for (const c of confetti) {
        c.y = (c.y + dt * c.rise * fast) % 9;
        c.rx += dt * c.sx; c.ry += dt * c.sy; c.rz += dt * c.sz;
        dummy.position.set(lerp(x0, x1, c.u) + Math.sin(time * c.sway + c.phase) * 0.3 * pl.k, FLOOR - 0.6 + c.y, pl.stacked ? c.z * pl.k : c.z);
        dummy.rotation.set(c.rx, c.ry, c.rz);
        // shapes grow in near the floor and thin out near the top, so none pops
        dummy.scale.setScalar(c.y < top ? c.size * (pl.stacked ? Math.max(0.5, pl.k) : 1) * show * smooth(clamp01(c.y / 1.2)) * smooth(clamp01((top - c.y) / 1.5)) : 0);
        dummy.updateMatrix();
        c.mesh.setMatrixAt(c.slot, dummy.matrix);
      }
      for (const m of confettiRoot.children) (m as InstancedMesh).instanceMatrix.needsUpdate = true;
    }

    // dust shows in the dark rooms only: the kitchen and the wholesale room
    motes.rotation.y += dt * 0.014;
    motes.position.y = Math.sin(time * 0.12) * 0.25;
    dustMat.opacity = smooth(S.build) * 0.45;
    motes.visible = dustMat.opacity > 0.02;

    // camera: level through the kitchen and the travel, then one crane move up over the pallet
    const bb = smooth(S.build);
    const ck = 4;
    camera.position.set(
      damp(camera.position.x, S.px * 0.22 * h + Math.sin(time * 0.28) * 0.55 * bb * pl.k, ck, dt),
      damp(camera.position.y, lerp(0, 6.4, bb) - S.py * 0.14 * h, ck, dt),
      damp(camera.position.z, lerp(CAM_Z, 12.4, bb), ck, dt)
    );
    let ly = -0.7, lz = -3.4;
    if (pl.stacked) {
      // aim so the middle of the pallet lands in the middle of its box on the page, wherever that box has scrolled to
      const toPallet = Math.atan2(FLOOR + 1.5 * pl.k - 6.4, 12.4 - (PALLET_Z - 3.5 * PALLET_DZ) * pl.k);
      const pitch = toPallet - Math.atan((1 - 2 * Math.min(1.7, Math.max(-0.7, pl.centre))) * TAN);
      ly = 6.4 + Math.sin(pitch) * 12;
      lz = 12.4 - Math.cos(pitch) * 12;
    }
    const lk = pl.stacked ? 12 : ck;
    look.set(0, damp(look.y, lerp(0, ly, bb), lk, dt), damp(look.z, lerp(0, lz, bb), lk, dt));
    camera.lookAt(look);

    // The studio lights sweep across the bottles as the page moves. On the first screen they never rest: two slow
    // swings that do not repeat together keep a highlight travelling over the lacquer, and a hand's spin drags it.
    const fs = 1 - h;
    const sl = stands[0], sr = stands[1];
    scene.environmentIntensity = lerp(0.8, 1.15, h);
    scene.environmentRotation.y = S.hero * 0.6 + S.cf * 0.9 + bb * 0.75 + S.px * 0.14
      + fs * (Math.sin(time * 0.43) * 0.34 + Math.sin(time * 0.19 + 1.3) * 0.42 + Math.sin(sl.spin) * 0.3 + Math.sin(sr.spin) * 0.3);
    // the caps are black plastic: on the first screen they reflect little of the studio, so they stay black on the wall
    (mats.plastic as MeshStandardMaterial).envMapIntensity = lerp(0.3, 1, h);
    // first screen: a hard key between the two bottles, a pink rim behind the left one and a cyan rim behind the right.
    // Wholesale: the same two coloured lamps swing over the pallet.
    lamp.intensity = fs * 9;
    lamp.position.set((sl.x + sr.x) / 2, sl.base + sl.H * 1.05, 3.6);
    pink.intensity = fs * 46 + bb * 78;
    cyan.intensity = fs * 42 + bb * 84;
    pink.position.set(
      lerp(sl.x - sl.H * 0.3, pl.cx - 3.2 * pl.k + Math.sin(time * 0.6) * 1.6 * pl.k, bb),
      lerp(sl.base + sl.H * 0.6, 2.6, bb),
      lerp(-1.0, 2.2 + Math.cos(time * 0.6) * 1.4, bb));
    cyan.position.set(
      lerp(sr.x + sr.H * 0.3, pl.cx + 3.4 * pl.k + Math.cos(time * 0.45) * 1.4 * pl.k, bb),
      lerp(sr.base + sr.H * 0.6, 1.6, bb),
      lerp(-1.0, -3.5 + Math.sin(time * 0.45) * 2.2, bb));

    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
