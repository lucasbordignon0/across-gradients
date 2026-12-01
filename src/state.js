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
  // Neon: the 2026 two-tone. Sampled from the Brand Evolution 2026 billboard and
  // the OG "design pick": a clipped neon mint and a grey-mint, nothing darker.
  { id: 'neon',   name: 'Neon',   stops: [['#60FFDA', 0], ['#6CF9D8', 30], ['#8FE8D3', 62], ['#B5D6CE', 100]] },
  // Glow: high-key mint with a white heart, edges stepping down to aqua 500.
  { id: 'glow',   name: 'Glow',   stops: [['#F3F7F7', 0], ['#BDFCED', 24], ['#6CF9D8', 56], ['#62E9C8', 80], ['#4FCFB0', 100]] },
  { id: 'across', name: 'Across', stops: [['#08201A', 29.81], ['#30997F', 45.19], ['#60D5B9', 60.58], ['#6CF9D8', 79.81], ['#D6E2E2', 100]] },
  { id: 'aqua',   name: 'Aqua',   stops: [['#0F2F27', 18], ['#4D9385', 40], ['#6CF9D8', 62], ['#98FBE4', 80], ['#D6E2E0', 100]] },
  { id: 'deep',   name: 'Deep',   stops: [['#041410', 22], ['#08201A', 42], ['#1F5F4F', 60], ['#30997F', 78], ['#60D5B9', 100]] },
  { id: 'mint',   name: 'Mint',   stops: [['#59BCA6', 18], ['#66E5C7', 42], ['#6CF9D8', 62], ['#BDFCED', 84], ['#F3F7F7', 100]] },
  { id: 'mono',   name: 'Mono',   stops: [['#151518', 24], ['#3F4247', 44], ['#869099', 64], ['#CEDFEB', 84], ['#D6E2E0', 100]] },
];

export const CANVAS_PRESETS = [
  { id: 'og',     name: 'OG',    w: 1200, h: 630 },
  { id: 'wide',   name: '16:9',  w: 1920, h: 1080 },
  { id: 'sheet',  name: '√2',    w: 1434, h: 1018 },
  { id: 'slide',  name: '4:3',   w: 1600, h: 1200 },
  { id: 'square', name: '1:1',   w: 1200, h: 1200 },
  { id: 'story',  name: '9:16',  w: 1080, h: 1920 },
];

export const TYPES = [
  ['curtain', 'Curtain'],
  ['radial', 'Radial'],
  ['linear', 'Linear'],
  ['mesh', 'Mesh'],
  ['flow', 'Flow'],
  ['stripes', 'Stripes'],
];

export const BLENDS = [['auto', 'Auto'], ['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen']];
export const INTERPS = [['oklch', 'OKLCH'], ['srgb', 'sRGB']];

export const MOTIONS = {
  curtain: [['none', 'Still'], ['sway', 'Sway'], ['drift', 'Drift'], ['breathe', 'Breathe']],
  radial: [['none', 'Still'], ['drift', 'Drift'], ['pulse', 'Pulse'], ['rotate', 'Rotate']],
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
    type: 'curtain',
    mode: 'light',
    palette: 'neon',
    reverse: false,
    stops: paletteStops('neon'),
    spread: 100,
    offset: 0,
    interp: 'oklch',
    smooth: 50,
    grain: 3,
    canvas: { preset: 'og', w: 1200, h: 630 },
    curtain: { bands: 3, width: 100, soft: 30, lean: 12, twist: 55, wobble: 25, balance: 62, seed: 7 },
    radial: { cx: 50, cy: 50, rx: 54.48, ry: 45.4, rot: 0 },
    linear:  { angle: 135, length: 100 },
    mesh:    { cols: 4, rows: 3, jitter: 40, contrast: 80, seed: 7, points: null, key: '' },
    flow:    { count: 5, size: 60, blur: 45, warp: 35, wash: 40, seed: 7, blend: 'auto' },
    stripes: { count: 28, rowH: 3.62, dy: 3.7, dx: 0.45, rot: 0, x: -25, y: -1, length: 92, opacity: 100, flip: false, mirror: false },
    // Accent: an optional partner colour washed in from one corner, over any type.
    accent:  { color: '', x: 92, y: 8, size: 60, strength: 65 },
    motion:  { curtain: 'sway', radial: 'drift', linear: 'sweep', mesh: 'drift', flow: 'drift', stripes: 'wave', speed: 50, amount: 50 },
    look: 'curtain',
  };
}

/** Accent anchor presets (percent of the canvas). */
export const ACCENT_ANCHORS = [
  ['tr', 'Top right', 92, 8], ['tl', 'Top left', 8, 8], ['br', 'Bottom right', 92, 92], ['bl', 'Bottom left', 8, 92],
];

/** Speed 0..100 -> one loop in seconds (30s .. 3s). */
export function duration(speed) {
  return +(30 * Math.pow(0.1, speed / 100)).toFixed(2);
}

/**
 * Looks: whole-scene recipes. Each is a patch merged over defaultState() and
 * carries its own palette, so a look always comes out the way it was tuned.
 *
 * `use` says what a look is for. Light looks follow the 2026 standard: high-key,
 * mint-led, nothing darker than aqua 500 near the middle. `site` looks reproduce
 * the across.to CSS (near-black core) and are not for marketing images.
 */
export const LOOKS = [
  { id: 'curtain', name: 'Curtain', use: 'light', patch: {
      type: 'curtain', mode: 'light', palette: 'neon', reverse: false, spread: 100, offset: 0, grain: 3,
      curtain: { bands: 3, width: 100, soft: 30, lean: 12, twist: 55, wobble: 25, balance: 62, seed: 7 }, motion: { curtain: 'sway', speed: 30, amount: 50 } } },
  { id: 'veil', name: 'Veil', use: 'light', patch: {
      type: 'curtain', mode: 'light', palette: 'neon', reverse: false, spread: 100, offset: 0, grain: 3,
      curtain: { bands: 3, width: 100, soft: 45, lean: 4, twist: 40, wobble: 20, balance: 70, seed: 21 }, motion: { curtain: 'drift', speed: 25, amount: 45 } } },
  { id: 'glow', name: 'Glow', use: 'light', patch: {
      type: 'radial', mode: 'light', palette: 'glow', reverse: false, spread: 100, offset: 0, grain: 3,
      radial: { cx: 16, cy: 96, rx: 92, ry: 130, rot: -18 }, motion: { radial: 'drift', speed: 35, amount: 40 } } },
  { id: 'halo', name: 'Halo', use: 'light', patch: {
      type: 'radial', mode: 'light', palette: 'glow', reverse: false, spread: 100, offset: 0, grain: 3,
      radial: { cx: 50, cy: 46, rx: 64, ry: 92, rot: 0 }, motion: { radial: 'pulse', speed: 35, amount: 35 } } },
  { id: 'horizon', name: 'Horizon', use: 'light', patch: {
      type: 'radial', mode: 'light', palette: 'mint', reverse: false, spread: 135, offset: 0, grain: 3,
      radial: { cx: 4, cy: 104, rx: 78, ry: 128, rot: 58 }, motion: { radial: 'pulse', speed: 35, amount: 40 } } },
  { id: 'current', name: 'Current', use: 'light', patch: {
      type: 'flow', mode: 'light', palette: 'mint', reverse: false, spread: 100, offset: 0, grain: 3,
      flow: { count: 5, size: 84, blur: 81, warp: 40, wash: 84, seed: 11, blend: 'auto' }, motion: { flow: 'drift' } } },
  { id: 'wash', name: 'Wash', use: 'light', patch: {
      type: 'mesh', mode: 'light', palette: 'mint', reverse: false, grain: 3,
      mesh: { cols: 4, rows: 3, jitter: 45, contrast: 85, seed: 11, points: null, key: '' }, motion: { mesh: 'drift' } } },
  { id: 'ribbon', name: 'Ribbon', use: 'light', patch: {
      type: 'stripes', mode: 'light', palette: 'mint', reverse: false, spread: 100, offset: 0, grain: 3,
      stripes: { count: 24, rowH: 6.6, dy: 6.2, dx: -5.95, rot: -15.5, x: -26, y: -28, length: 143, opacity: 92, flip: false, mirror: true },
      motion: { stripes: 'wave', speed: 76, amount: 38 } } },
  { id: 'ledger', name: 'Ledger', use: 'light', patch: {
      type: 'stripes', mode: 'light', palette: 'mint', reverse: false, spread: 112, offset: 0, grain: 3,
      stripes: { count: 28, rowH: 3.62, dy: 3.7, dx: 0.45, rot: -1.5, x: -25, y: -1, length: 92, opacity: 100, flip: false, mirror: false },
      motion: { stripes: 'slide' } } },
  { id: 'core', name: 'Core', use: 'site', patch: {
      type: 'radial', mode: 'light', palette: 'across', reverse: false, spread: 100, offset: 0,
      radial: { cx: 50, cy: 118, rx: 91, ry: 93, rot: 0 }, motion: { radial: 'drift' } } },
  { id: 'aurora', name: 'Aurora', use: 'dark', patch: {
      type: 'mesh', mode: 'dark', palette: 'across', reverse: true,
      mesh: { cols: 4, rows: 3, jitter: 45, contrast: 75, seed: 5, points: null, key: '' }, motion: { mesh: 'drift' } } },
  { id: 'dusk', name: 'Dusk', use: 'dark', patch: {
      type: 'linear', mode: 'dark', palette: 'across', reverse: true, spread: 110, offset: -6,
      linear: { angle: 118, length: 100 }, motion: { linear: 'shift' } } },
];

/** Old look ids kept working in shared links and specs. */
const LOOK_ALIASES = { slope: 'glow' };
export const findLook = id => LOOKS.find(l => l.id === (LOOK_ALIASES[id] || id));

export function applyLook(base, look) {
  const s = structuredClone(base);
  const p = look.patch;
  for (const k of Object.keys(p)) {
    if (p[k] && typeof p[k] === 'object' && !Array.isArray(p[k])) s[k] = { ...s[k], ...p[k] };
    else s[k] = p[k];
  }
  if (p.palette) s.stops = paletteStops(p.palette);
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

/**
 * The page colour: the ramp's edge, so every type melts into its own page
 * whatever palette is on. (With the Across palette this is Mist on light and
 * Aqua 900 on dark, the BG values the guidelines name.)
 */
export function pageColor(state) {
  const s = resolvedStops(state);
  if (!s.length) return BG[state.mode];
  // Curtain is a field of the ramp's core colour with columns of its edge
  // colour, so its page is the core.
  return state.type === 'curtain' ? s[0].color : s[s.length - 1].color;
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

/**
 * Curtain: vertical light bands over the ramp's edge colour, the 2026 look.
 * Bands are laid out across an overhanging span so the edges never open up,
 * each one slightly leaning (Lean ± Twist) and coloured from the core end of
 * the ramp. Returns geometry in pixels: { bg, bands: [{x, w, lean, color, soft, ph}] }
 * where x is the band centre at mid-height and lean is in degrees from vertical.
 */
export function curtainBands(state, W, H = W * 0.525) {
  // The reference (Brand Evolution 2026, curtain frames) is a neon field with a
  // few wide grey-mint columns through it. Each column is nearly straight,
  // leans a little, tapers (wider at one end) and fades along its length, so
  // it is solid grey at one end and only a tint at the other. Edges are very
  // soft. No wiggles, no notches: those read as camouflage.
  const p = state.curtain;
  const rng = mulberry32(p.seed * 15485863 + 101);
  const n = Math.max(1, Math.round(p.bands));
  const tw = (p.twist ?? 50) / 100;
  // Uneven placement: columns may bunch up and leave a wide open neon area,
  // like the reference. Even spacing reads as a pattern.
  let xs = [];
  for (let tries = 0; tries < 40; tries++) {
    xs = Array.from({ length: n }, () => -0.06 + 1.12 * rng()).sort((a, b) => a - b);
    if (xs.every((x, i) => i === 0 || x - xs[i - 1] > 0.6 / n)) break;
  }
  const bands = [];
  for (let i = 0; i < n; i++) {
    const x = xs[i] * W;
    const w = (W / n) * (0.35 + 0.55 * rng()) * ((p.width ?? 100) / 100);
    const t = (rng() - 0.5) * 1.4 * tw;                         // taper
    const lean = p.lean + (rng() - 0.5) * 20 * tw;              // degrees
    const dx = Math.tan(lean * Math.PI / 180) * H;
    const strong = 1, weak = 0.45 + 0.4 * rng();
    const topStrong = rng() < 0.5;
    const bow = (rng() - 0.5) * 2 * ((p.wobble ?? 30) / 100) * 0.05 * W;
    bands.push({
      xt: x + dx / 2, xb: x - dx / 2, wt: w * (1 - t), wb: w * (1 + t),
      ot: topStrong ? strong : weak, ob: topStrong ? weak : strong, bow,
      color: rampColor(state, 1), ph: rng(), x, w, haze: rng() < 0.5 ? 1 : 1.8,
    });
  }
  // Where a band sits on row v (0 top, 1 bottom), at width scale k.
  const at = (b, v, k = 1) => {
    const c = b.xt + (b.xb - b.xt) * v + b.bow * Math.sin(Math.PI * v);
    const hw = k * (b.wt + (b.wb - b.wt) * v) / 2;
    return { l: c - hw, r: c + hw, o: clamp(b.ot + (b.ob - b.ot) * v, 0, 1) };
  };
  // Calibrate: scale the band widths so neon covers `balance`% of the frame
  // (grey weighted by its opacity) whatever the seed.
  const target = 1 - clamp((p.balance ?? 64) / 100, 0.05, 0.95);
  const rows = [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95], BINS = 120;
  const grey = k => {
    let sum = 0;
    for (const v of rows) {
      const m = new Float32Array(BINS);
      for (const b of bands) {
        const { l, r, o } = at(b, v, k);
        for (let j = Math.max(0, Math.floor(l / W * BINS)); j < Math.min(BINS, Math.ceil(r / W * BINS)); j++) m[j] = Math.max(m[j], o);
      }
      sum += m.reduce((a, c) => a + c, 0) / BINS;
    }
    return sum / rows.length;
  };
  let lo = 0.05, hi = 4;
  for (let it = 0; it < 22; it++) { const mid = (lo + hi) / 2; if (grey(mid) < target) lo = mid; else hi = mid; }
  const k = (lo + hi) / 2;
  bands.forEach(b => { b.wt *= k; b.wb *= k; b.w *= k; b.at = v => at(b, v); });
  return { bg: rampColor(state, 0), bands };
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
    for (const k of ['canvas', 'curtain', 'radial', 'linear', 'mesh', 'flow', 'stripes', 'accent', 'motion']) s[k] = { ...d[k], ...(parsed[k] || {}) };
    if (!Array.isArray(s.stops) || s.stops.length < 2) s.stops = d.stops;
    return s;
  } catch { return null; }
}
