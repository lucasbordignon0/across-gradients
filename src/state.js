// State, palettes, looks and defaults for the Across gradient builder.

export const TAU = Math.PI * 2;
import { hexToRgb, rgbToHex, mixHex, clamp } from './color.js';
export { hexToRgb, rgbToHex, mixHex, clamp };

/** Brand background per mode. Light is the grey the social artwork sits on. */
export const BG = { light: '#D6E2E0', dark: '#08201A' };

/**
 * Palettes. Stops are ordered core -> edge and positioned as in the reference
 * CSS: radial-gradient(54.48% 45.4% at 50% 50%, #08201A 29.81%, #30997F 45.19%,
 * #60D5B9 60.58%, #6CF9D8 79.81%, #D6E2E2 100%). Variations stay in the
 * aqua family (tokens aqua-100..900 + near-black).
 */
export const PALETTES = [
  { id: 'across', name: 'Across', stops: [['#08201A', 29.81], ['#30997F', 45.19], ['#60D5B9', 60.58], ['#6CF9D8', 79.81], ['#D6E2E2', 100]] },
  { id: 'aqua',   name: 'Aqua',   stops: [['#0F2F27', 18], ['#4D9385', 40], ['#6CF9D8', 62], ['#98FBE4', 80], ['#D6E2E0', 100]] },
  { id: 'deep',   name: 'Deep',   stops: [['#041410', 22], ['#08201A', 42], ['#1F5F4F', 60], ['#30997F', 78], ['#60D5B9', 100]] },
  { id: 'mint',   name: 'Mint',   stops: [['#59BCA6', 18], ['#66E5C7', 42], ['#6CF9D8', 62], ['#BDFCED', 84], ['#F3F7F7', 100]] },
  { id: 'mono',   name: 'Mono',   stops: [['#151518', 24], ['#3F4247', 44], ['#869099', 64], ['#CEDFEB', 84], ['#D6E2E0', 100]] },
];

export const CANVAS_PRESETS = [
  { id: 'wide',   name: '16:9',  w: 1920, h: 1080 },
  { id: 'sheet',  name: '√2',    w: 1434, h: 1018 },
  { id: 'slide',  name: '4:3',   w: 1600, h: 1200 },
  { id: 'square', name: '1:1',   w: 1200, h: 1200 },
  { id: 'story',  name: '9:16',  w: 1080, h: 1920 },
];

export const TYPES = [
  ['radial', 'Radial'],
  ['linear', 'Linear'],
  ['mesh', 'Mesh'],
  ['flow', 'Flow'],
  ['stripes', 'Stripes'],
];

export const BLENDS = [['auto', 'Auto'], ['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen']];
export const INTERPS = [['oklch', 'OKLCH'], ['srgb', 'sRGB']];

export const MOTIONS = {
  radial:  [['none', 'Still'], ['drift', 'Drift'], ['pulse', 'Pulse'], ['rotate', 'Rotate']],
  linear:  [['none', 'Still'], ['sweep', 'Sweep'], ['shift', 'Shift'], ['spin', 'Spin']],
  mesh:    [['none', 'Still'], ['drift', 'Drift'], ['breathe', 'Breathe'], ['swirl', 'Swirl']],
  flow:    [['none', 'Still'], ['drift', 'Drift'], ['pulse', 'Pulse'], ['swirl', 'Swirl']],
  stripes: [['none', 'Still'], ['slide', 'Slide'], ['wave', 'Wave'], ['fan', 'Fan']],
};

export function paletteStops(id) {
  const p = PALETTES.find(p => p.id === id) || PALETTES[0];
  return p.stops.map(([color, pos]) => ({ color, pos }));
}

export function defaultState() {
  return {
    type: 'radial',
    mode: 'light',
    palette: 'across',
    reverse: false,
    stops: paletteStops('across'),
    spread: 100,
    offset: 0,
    interp: 'oklch',
    smooth: 50,
    grain: 6,
    canvas: { preset: 'wide', w: 1920, h: 1080 },
    radial:  { cx: 50, cy: 50, rx: 54.48, ry: 45.4, rot: 0 },
    linear:  { angle: 135, length: 100 },
    mesh:    { cols: 4, rows: 3, jitter: 40, contrast: 80, seed: 7, points: null, key: '' },
    flow:    { count: 5, size: 60, blur: 45, warp: 35, wash: 40, seed: 7, blend: 'auto' },
    stripes: { count: 28, rowH: 3.62, dy: 3.7, dx: 0.45, rot: 0, x: -25, y: -1, length: 92, opacity: 100, flip: false, mirror: false },
    motion:  { radial: 'drift', linear: 'sweep', mesh: 'drift', flow: 'drift', stripes: 'wave', speed: 50, amount: 50 },
    look: 'core',
  };
}

/** Speed 0..100 -> one loop in seconds (30s .. 3s). */
export function duration(speed) {
  return +(30 * Math.pow(0.1, speed / 100)).toFixed(2);
}

/**
 * Looks: whole-scene presets modelled on the eight reference images.
 * Each is a patch merged over defaultState().
 */
export const LOOKS = [
  { id: 'core', name: 'Core', patch: {
      type: 'radial', mode: 'light', reverse: false, spread: 100, offset: 0,
      radial: { cx: 50, cy: 118, rx: 91, ry: 93, rot: 0 }, motion: { radial: 'drift' } } },
  { id: 'halo', name: 'Halo', patch: {
      type: 'radial', mode: 'light', reverse: true, spread: 144, offset: 46,
      radial: { cx: 48.5, cy: 37, rx: 116.5, ry: 118.5, rot: 121 }, motion: { radial: 'drift' } } },
  { id: 'horizon', name: 'Horizon', patch: {
      type: 'radial', mode: 'light', reverse: false, spread: 98, offset: 0,
      radial: { cx: -3.5, cy: 108.5, rx: 73, ry: 120.5, rot: 63 }, motion: { radial: 'pulse' } } },
  { id: 'wash', name: 'Wash', patch: {
      type: 'mesh', mode: 'light', reverse: false,
      mesh: { cols: 4, rows: 3, jitter: 45, contrast: 85, seed: 11, points: null, key: '' }, motion: { mesh: 'drift' } } },
  { id: 'current', name: 'Current', patch: {
      type: 'flow', mode: 'light', reverse: false, spread: 100, offset: 0,
      flow: { count: 5, size: 84, blur: 81, warp: 40, wash: 84, seed: 11, blend: 'auto' }, motion: { flow: 'drift' } } },
  { id: 'ribbon', name: 'Ribbon', patch: {
      type: 'stripes', mode: 'light', reverse: false, spread: 82, offset: -1, grain: 6,
      stripes: { count: 24, rowH: 6.6, dy: 6.2, dx: -5.95, rot: -15.5, x: -26, y: -28, length: 143, opacity: 92, flip: false, mirror: true },
      motion: { stripes: 'wave', speed: 76, amount: 38 } } },
  { id: 'ledger', name: 'Ledger', patch: {
      type: 'stripes', mode: 'light', reverse: false, spread: 112, offset: 0,
      stripes: { count: 28, rowH: 3.62, dy: 3.7, dx: 0.45, rot: -1.5, x: -25, y: -1, length: 92, opacity: 100, flip: false, mirror: false },
      motion: { stripes: 'slide' } } },
  { id: 'slope', name: 'Slope', patch: {
      type: 'linear', mode: 'light', reverse: true, spread: 115, offset: 0,
      linear: { angle: 135, length: 100 }, motion: { linear: 'sweep' } } },
  { id: 'aurora', name: 'Aurora', patch: {
      type: 'mesh', mode: 'dark', reverse: true,
      mesh: { cols: 4, rows: 3, jitter: 45, contrast: 75, seed: 5, points: null, key: '' }, motion: { mesh: 'drift' } } },
  { id: 'dusk', name: 'Dusk', patch: {
      type: 'linear', mode: 'dark', reverse: true, spread: 110, offset: -6,
      linear: { angle: 118, length: 100 }, motion: { linear: 'shift' } } },
];

export function applyLook(base, look) {
  const s = structuredClone(base);
  const p = look.patch;
  for (const k of Object.keys(p)) {
    if (p[k] && typeof p[k] === 'object' && !Array.isArray(p[k])) s[k] = { ...s[k], ...p[k] };
    else s[k] = p[k];
  }
  s.look = look.id;
  return s;
}

/**
 * Stops after reverse + spread/offset, sorted, ready to render. Stops pushed
 * outside 0..100% are clipped the way CSS does it: the colour at the boundary
 * is interpolated and the outside stops are dropped.
 */
export function resolvedStops(state) {
  let s = state.stops.map(x => ({ color: x.color, pos: x.pos }));
  if (state.reverse) s = s.map(x => ({ color: x.color, pos: 100 - x.pos })).reverse();
  s = s.map(x => ({ color: x.color, pos: state.offset + x.pos * state.spread / 100 }));
  s.sort((a, b) => a.pos - b.pos);
  return clipStops(s, 0, 100);
}

function clipStops(stops, lo, hi) {
  const colorAt = p => {
    if (p <= stops[0].pos) return stops[0].color;
    if (p >= stops[stops.length - 1].pos) return stops[stops.length - 1].color;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      if (p <= b.pos) { const k = b.pos === a.pos ? 1 : (p - a.pos) / (b.pos - a.pos); return mixHex(a.color, b.color, k, 'srgb'); }
    }
    return stops[stops.length - 1].color;
  };
  const inside = stops.filter(x => x.pos >= lo && x.pos <= hi);
  const out = [];
  if (stops.some(x => x.pos < lo)) out.push({ color: colorAt(lo), pos: lo });
  out.push(...inside);
  if (stops.some(x => x.pos > hi)) out.push({ color: colorAt(hi), pos: hi });
  return out;
}

/** Tiny seeded RNG so mesh layouts are reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Colour at ramp position t (0 = core, 1 = edge), after reverse/spread/offset, in the chosen space. */
export function rampColor(state, t) {
  const stops = resolvedStops(state);
  const p = clamp(t, 0, 1) * 100;
  if (p <= stops[0].pos) return stops[0].color;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i];
    if (p <= b.pos) return mixHex(a.color, b.color, b.pos === a.pos ? 1 : (p - a.pos) / (b.pos - a.pos), state.interp);
  }
  return stops[stops.length - 1].color;
}

/**
 * Mesh control points on a jittered grid that overhangs the canvas so it stays
 * covered. Each point carries a ramp position `t` laid along a random diagonal,
 * so the mesh reads as one brand ramp bent through space, not confetti.
 */
export function makeMeshPoints(cols, rows, jitter, seed) {
  const rng = mulberry32(seed * 104729 + 7);
  const a = 0.3 + 0.4 * rng(), flipX = rng() < 0.5, flipY = rng() < 0.5;
  const jx = jitter / 100 * (100 / (cols - 1)) * 0.45, jy = jitter / 100 * (100 / (rows - 1)) * 0.45;
  const pts = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const gx = 100 * i / (cols - 1), gy = 100 * j / (rows - 1);
    const edgeX = i === 0 || i === cols - 1, edgeY = j === 0 || j === rows - 1;
    // Edge points stay on their edge (they slide along it); interior points jitter freely.
    const x = edgeX ? gx : clamp(gx + (rng() - 0.5) * 2 * jx, 4, 96);
    const y = edgeY ? gy : clamp(gy + (rng() - 0.5) * 2 * jy, 4, 96);
    const fi = flipX ? 1 - i / (cols - 1) : i / (cols - 1), fj = flipY ? 1 - j / (rows - 1) : j / (rows - 1);
    const t = clamp(a * fi + (1 - a) * fj + (rng() - 0.5) * 0.36, 0, 1);
    pts.push({ x: +x.toFixed(2), y: +y.toFixed(2), t: +t.toFixed(3), color: null, ph1: +rng().toFixed(3), ph2: +rng().toFixed(3) });
  }
  return pts;
}
export function ensureMeshPoints(state) {
  const m = state.mesh;
  const key = `${m.cols}x${m.rows}x${m.jitter}x${m.seed}`;
  if (!m.points || m.key !== key) { m.points = makeMeshPoints(m.cols, m.rows, m.jitter, m.seed); m.key = key; }
  return m.points;
}
/** A point's colour: its override, or the ramp sampled at its `t` scaled by Contrast. */
export function meshPointColor(state, p) {
  if (p.color) return p.color;
  const c = state.mesh.contrast / 100;
  return rampColor(state, (1 - c) + c * p.t);
}

// ---- URL state -------------------------------------------------------------
export function encodeState(state) {
  const json = JSON.stringify(state);
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeState(str) {
  try {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(b64)));
    const parsed = JSON.parse(json);
    const d = defaultState();
    const s = { ...d, ...parsed };
    for (const k of ['canvas', 'radial', 'linear', 'mesh', 'flow', 'stripes', 'motion']) s[k] = { ...d[k], ...(parsed[k] || {}) };
    if (!Array.isArray(s.stops) || s.stops.length < 2) s.stops = d.stops;
    return s;
  } catch { return null; }
}
