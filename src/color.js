// Colour math. Gradients in SVG and CSS interpolate in sRGB, which drags a
// near-black -> aqua ramp through muddy greys. We expand every stop pair into
// sub-stops interpolated in OKLCH (perceptual, chroma-preserving) and optionally
// ease the transition so it never bands.

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16));
}
export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
}

const toLin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const toSrgb = c => { c = clamp(c, 0, 1); return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055); };

export function rgbToOklab([r, g, b]) {
  const R = toLin(r), G = toLin(g), B = toLin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}
export function oklabToRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [
    toSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    toSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    toSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
  ];
}
const labToLch = ([L, a, b]) => [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
const lchToLab = ([L, C, h]) => [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)];

/** Mix two hex colours at t (0..1) in OKLCH, shortest hue arc. */
export function mixOklch(a, b, t) {
  const A = labToLch(rgbToOklab(hexToRgb(a))), B = labToLch(rgbToOklab(hexToRgb(b)));
  // Achromatic ends borrow the other side's hue so grey -> aqua doesn't swing.
  if (A[1] < 0.005) A[2] = B[2];
  if (B[1] < 0.005) B[2] = A[2];
  let dh = B[2] - A[2];
  if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  return rgbToHex(oklabToRgb(lchToLab([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + dh * t])));
}
export function mixSrgb(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t));
}
export const mixHex = (a, b, t, mode = 'oklch') => (mode === 'oklch' ? mixOklch : mixSrgb)(a, b, t);

const smoothstep = t => t * t * (3 - 2 * t);

/**
 * Expand stops for rendering. `interp` 'oklch' | 'srgb'; `smooth` 0..1 eases each
 * segment (0 = linear, 1 = smoothstep). In sRGB with no smoothing the stops are
 * returned untouched so the CSS export stays exactly what the user typed.
 */
export function expandStops(stops, { interp = 'oklch', smooth = 0, perSegment = 10 } = {}) {
  if (stops.length < 2 || (interp === 'srgb' && smooth === 0)) return stops;
  const out = [stops[0]];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1], b = stops[i];
    if (b.pos - a.pos < 0.01) { out.push(b); continue; }
    for (let k = 1; k <= perSegment; k++) {
      const t = k / perSegment;
      const e = t + (smoothstep(t) - t) * smooth;
      out.push({ color: k === perSegment ? b.color : mixHex(a.color, b.color, e, interp), pos: a.pos + (b.pos - a.pos) * t });
    }
  }
  return out;
}

/** Relative luminance 0..1, for picking blend modes and ordering blobs. */
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(toLin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
