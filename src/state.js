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

/** Mesh standard: a hand-placed 6×4 grid (x, y, t, ph1, ph2), seed 13. */
const MESH_POINTS = [
  [0, 0, 0.453, 0.793, 0.685],
  [14.37, 0, 0.549, 0.937, 0.035],
  [31.54, 0, 0.559, 0.149, 0.506],
  [65.96, 0, 0.639, 0.849, 0.464],
  [78.65, 0, 0.716, 0.064, 0.477],
  [100, 0, 1, 0.264, 0.253],
  [0, 28.69, 0.268, 0.968, 0.961],
  [9.13, 52.07, 0.471, 0.257, 0.196],
  [37.91, 29.97, 0.443, 0.742, 0.219],
  [57.13, 32.28, 0.642, 0.66, 0.265],
  [82.53, 13.67, 0.912, 0.727, 0.597],
  [100, 45.03, 0.918, 1, 0.72],
  [0, 78.11, 0.139, 0.309, 0.963],
  [30.82, 69.16, 0.077, 0.847, 0.717],
  [49.32, 68.58, 0.4, 0.807, 0.589],
  [58.57, 68.08, 0.401, 0.135, 0.471],
  [91.34, 48.88, 0.486, 0.097, 0.326],
  [100, 62.87, 0.783, 0.667, 0.763],
  [0, 100, 0.034, 0.759, 0.745],
  [27.37, 100, 0, 0.04, 0.931],
  [40.49, 100, 0.329, 0.158, 0.907],
  [52.53, 100, 0.367, 0.223, 0.531],
  [73.44, 100, 0.59, 0.569, 0.226],
  [100, 100, 0.714, 0.89, 0.753],
].map(([x, y, t, ph1, ph2]) => ({ x, y, t, color: null, ph1, ph2 }));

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
    curtain: { bands: 7, width: 100, soft: 30, lean: 1, twist: 87, wobble: 25, balance: 31, seed: 72 },
    radial: { cx: 50, cy: 150, rx: 101, ry: 143, rot: 0, blur: 0 },
    linear:  { angle: 107, length: 189, blur: 0 },
    mesh:    { cols: 6, rows: 4, jitter: 100, contrast: 83, seed: 13, points: structuredClone(MESH_POINTS), key: '6x4x100x13' },
    flow:    { count: 6, size: 116, blur: 52, warp: 29, wash: 50, seed: 90, blend: 'auto' },
    stripes: { count: 56, rowH: 9.3, dy: 7.4, dx: 3.15, rot: 17, x: 30, y: -33.5, length: 71, opacity: 100, flip: true, mirror: true },
    // Accent: an optional partner colour washed in from one corner, over any type.
    accent:  { color: '', x: 92, y: 8, size: 60, strength: 65 },
    // Every type opens still; motion is opt-in from the Motion panel.
    motion:  { curtain: 'none', radial: 'none', linear: 'none', mesh: 'none', flow: 'none', stripes: 'none', speed: 50, amount: 50 },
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
 * The standard for each type: what you get when you pick the type. Palette,
 * spread/offset and motion speed are part of it (every type opens still); the shape params are in
 * defaultState(). Curtain is Neon only (the palette chips are hidden for it;
 * the stops can still be edited).
 */
export const TYPE_DEFAULTS = {
  curtain: { palette: 'neon',   spread: 100, offset: 0,     motion: { curtain: 'none', speed: 30, amount: 50 } },
  radial:  { palette: 'across', spread: 101, offset: -12.5, motion: { radial: 'none', speed: 35, amount: 40 } },
  linear:  { palette: 'across', spread: 83,  offset: -14,   motion: { linear: 'none', speed: 35, amount: 40 } },
  mesh:    { palette: 'glow',   spread: 100, offset: -4,    motion: { mesh: 'none', speed: 35, amount: 35 } },
  flow:    { palette: 'glow',   spread: 61,  offset: -17,   motion: { flow: 'none', speed: 35, amount: 40 } },
  // Stripes: Aqua with the two dark stops pulled toward the core.
  stripes: { palette: 'aqua',   spread: 79,  offset: 4,     motion: { stripes: 'none', speed: 50, amount: 50 },
    stops: [{ color: '#0F2F27', pos: 4.5 }, { color: '#4D9385', pos: 24.5 }, { color: '#6CF9D8', pos: 62 }, { color: '#98FBE4', pos: 80 }, { color: '#D6E2E0', pos: 100 }] },
};

/** A fresh state on a type's standard. */
export function typeState(type) {
  const d = TYPE_DEFAULTS[type] ? type : 'curtain';
  return applyLook(defaultState(), { id: d, patch: { type: d, mode: 'light', reverse: false, grain: 3, ...TYPE_DEFAULTS[d] } });
}

/**
 * Presets: whole-scene recipes on top of the type standards. Each is a patch
 * merged over defaultState() and carries its own palette. Empty for now: the
 * old looks were retired in favour of the type standards above, and new
 * presets go here as { id, name, patch }.
 */
export const LOOKS = [];

/** Retired look ids, mapped to the type standard they now open. */
const RETIRED_LOOKS = {
  veil: 'curtain', glow: 'radial', halo: 'radial', horizon: 'radial', core: 'radial', slope: 'radial',
  current: 'flow', wash: 'mesh', aurora: 'mesh', ribbon: 'stripes', ledger: 'stripes', dusk: 'linear',
};
/** Look up a preset by id, or a type standard by type id (or a retired look id). */
export function findLook(id) {
  const preset = LOOKS.find(l => l.id === id);
  if (preset) return preset;
  const type = TYPE_DEFAULTS[id] ? id : RETIRED_LOOKS[id];
  if (!type) return null;
  return { id: type, name: type, patch: { type, mode: 'light', reverse: false, grain: 3, ...TYPE_DEFAULTS[type] } };
}


export function applyLook(base, look) {
  const s = structuredClone(base);
  const p = look.patch;
  for (const k of Object.keys(p)) {
    if (p[k] && typeof p[k] === 'object' && !Array.isArray(p[k])) s[k] = { ...s[k], ...p[k] };
    else s[k] = structuredClone(p[k]);
  }
  // A patch can carry tuned stops; otherwise the palette's own.
  if (p.palette) s.stops = p.stops ? structuredClone(p.stops) : paletteStops(p.palette);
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
