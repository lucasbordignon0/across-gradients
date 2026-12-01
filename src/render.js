// SVG renderer. One code path drives the live preview (CSS keyframes inside the
// SVG), the PNG raster (static frame at time t) and the embeddable snippet.
import { TAU, resolvedStops, duration, mulberry32, clamp, curtainBands, pageColor } from './state.js';
import { expandStops, luminance, mixHex } from './color.js';

const n = x => Math.round(x * 100) / 100;
const KEYFRAME_STEPS = 60;
const NOISE = 128;

/** A 128px tile of uniform grey noise, as a PNG data URL (built once). Used for
 *  dithering (breaks 8-bit banding on slow ramps) and for the visible grain. */
let noiseURL = null;
function noiseTile() {
  if (noiseURL) return noiseURL;
  const c = document.createElement('canvas'); c.width = c.height = NOISE;
  const ctx = c.getContext('2d'); const img = ctx.createImageData(NOISE, NOISE);
  const rng = mulberry32(1337);
  for (let i = 0; i < img.data.length; i += 4) { const v = rng() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  return (noiseURL = c.toDataURL('image/png'));
}

/**
 * @param {object} state
 * @param {object} o
 * @param {boolean} [o.animate=false]   emit CSS keyframes instead of a frozen frame
 * @param {number}  [o.t=0]             frozen frame time, 0..1 of one loop
 * @param {number}  [o.elapsed=0]       seconds since the clock started (phase-preserving delay)
 * @param {string}  [o.width] [o.height] attributes on the root (e.g. "100%")
 * @param {string}  [o.uid='acx']       id prefix so several embeds can coexist
 * @param {boolean} [o.reducedMotion=true] include the prefers-reduced-motion guard
 */
export function renderSVG(state, o = {}) {
  const { animate = false, t = 0, elapsed = 0, uid = 'acx', reducedMotion = true } = o;
  const W = state.canvas.w, H = state.canvas.h;
  const width = o.width ?? W, height = o.height ?? H;
  let bg = pageColor(state);
  const raw = resolvedStops(state);
  const stops = expandStops(raw, { interp: state.interp, smooth: state.smooth / 100, perSegment: 16 });
  const D = duration(state.motion.speed);
  const a = state.motion.amount / 100;
  const kind = state.motion[state.type];
  const animating = kind !== 'none';

  const kfs = {};          // key -> fn(t) => {tx,ty,rot,sx,sy}
  const usedKeys = new Set();
  const css = [];
  const defs = [];
  const id = s => `${uid}-${s}`;

  /** Wrap `inner` in a group that moves with keyframe `key`, about (ox, oy). */
  const mover = (mid, ox, oy, key, phase, inner) => {
    if (!key || !animating || !kfs[key]) return inner;
    usedKeys.add(key);
    if (!animate) {
      const m = norm(kfs[key](frac(t + phase)));
      return `<g transform="translate(${n(ox)} ${n(oy)}) translate(${n(m.tx)} ${n(m.ty)}) rotate(${n(m.rot)}) scale(${n(m.sx)} ${n(m.sy)}) translate(${n(-ox)} ${n(-oy)})">${inner}</g>`;
    }
    const delay = -((elapsed % D) + phase * D);
    css.push(`#${id(mid)}{transform-box:view-box;transform-origin:${n(ox)}px ${n(oy)}px;animation:${id(key)} ${D}s linear infinite;animation-delay:${n(delay)}s}`);
    return `<g id="${id(mid)}">${inner}</g>`;
  };

  const stopXML = (list, obb = false) => list.map(s => `<stop offset="${obb ? n(s.pos / 100) : n(s.pos) + '%'}" stop-color="${s.color}"${s.opacity != null ? ` stop-opacity="${n(s.opacity)}"` : ''}/>`).join('');

  let body = '';

  // Blur (radial, linear): a wide Gaussian over the whole gradient that melts
  // the stop transitions so the ramp blends instead of reading as bands.
  const softBlur = (key, amount, inner) => {
    const sd = (amount || 0) / 100 * Math.min(W, H) * 0.3;
    if (sd < 0.5) return inner;
    defs.push(`<filter id="${id(key)}" filterUnits="userSpaceOnUse" x="${-W}" y="${-H}" width="${3 * W}" height="${3 * H}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${n(sd)}" edgeMode="duplicate"/></filter>`);
    return `<g filter="url(#${id(key)})">${inner}</g>`;
  };

  if (state.type === 'curtain') {
    // Vertical light bands, blurred almost only sideways so they stay tall and
    // clean, over the ramp's edge colour. Two blur strengths so some edges read
    // crisper than others, like light through ribbed glass.
    const p = state.curtain;
    const field = curtainBands(state, W, H);
    bg = field.bg;
    // Grey columns over the neon field; each fades along its length through a
    // vertical opacity gradient, then one wide blur melts every edge.
    const S = (p.soft ?? 55) / 100 * W * 0.07 + 2;
    for (const [key, k] of [['cb1', 1], ['cb2', 1.8]]) {
      defs.push(`<filter id="${id(key)}" filterUnits="userSpaceOnUse" x="${-W}" y="${-H}" width="${3 * W}" height="${3 * H}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${n(S * k)} ${n(S * k * 0.6)}"/></filter>`);
    }
    const ext = H * 0.5;
    kfs.drift = t => ({ tx: a * 0.08 * W * Math.sin(TAU * t) });
    const els = field.bands.map((b, i) => {
      const yt = -ext, yb = H + ext, STEPS = 24;
      const L = [], Rr = [];
      for (let j = 0; j <= STEPS; j++) {
        const y = yt + (yb - yt) * j / STEPS, { l, r } = b.at(y / H);
        L.push(`${n(l)},${n(y)}`); Rr.push(`${n(r)},${n(y)}`);
      }
      defs.push(`<linearGradient id="${id('cg' + i)}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n(H)}"><stop offset="0" stop-color="${b.color}" stop-opacity="${n(b.ot)}"/><stop offset="1" stop-color="${b.color}" stop-opacity="${n(b.ob)}"/></linearGradient>`);
      const el = `<polygon points="${L.join(' ')} ${Rr.reverse().join(' ')}" fill="url(#${id('cg' + i)})"/>`;
      kfs['s' + i] = t => ({ tx: a * 0.05 * W * Math.sin(TAU * (t + b.ph)) });
      kfs['b' + i] = t => ({ sx: 1 + a * 0.3 * Math.sin(TAU * (t + b.ph)) });
      const key = kind === 'sway' ? 's' + i : kind === 'breathe' ? 'b' + i : null;
      return `<g filter="url(#${id(b.haze > 1 ? 'cb2' : 'cb1')})">${mover('c' + i, b.x, H / 2, key, 0, el)}</g>`;
    });
    body = mover('cd', W / 2, H / 2, kind === 'drift' ? 'drift' : null, 0, els.join(''));
  }

  if (state.type === 'radial') {
    const p = state.radial;
    const CX = W * p.cx / 100, CY = H * p.cy / 100;
    const RX = Math.max(1, W * p.rx / 100), RY = Math.max(1, H * p.ry / 100);
    defs.push(`<radialGradient id="${id('g')}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${n(CX)} ${n(CY)}) rotate(${n(p.rot)}) scale(${n(RX)} ${n(RY)})">${stopXML(stops)}</radialGradient>`);
    kfs.drift = t => ({ tx: a * 0.22 * W * Math.sin(TAU * t), ty: a * 0.16 * H * Math.sin(2 * TAU * t + 1) });
    kfs.pulse = t => { const s = 1 + a * 0.35 * Math.sin(TAU * t); return { sx: s, sy: s }; };
    kfs.rotate = t => ({ rot: 360 * t });
    body = softBlur('rb', p.blur, mover('r', CX, CY, kind, 0, `<rect x="${-W}" y="${-H}" width="${3 * W}" height="${3 * H}" fill="url(#${id('g')})"/>`));
  }

  if (state.type === 'linear') {
    const p = state.linear;
    const th = p.angle * Math.PI / 180;
    const dx = Math.sin(th), dy = -Math.cos(th);
    const L = (Math.abs(W * dx) + Math.abs(H * dy)) * p.length / 100;
    const x1 = W / 2 - dx * L / 2, y1 = H / 2 - dy * L / 2, x2 = W / 2 + dx * L / 2, y2 = H / 2 + dy * L / 2;
    defs.push(`<linearGradient id="${id('g')}" gradientUnits="userSpaceOnUse" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}">${stopXML(stops)}</linearGradient>`);
    kfs.sweep = t => ({ rot: a * 40 * Math.sin(TAU * t) });
    kfs.shift = t => { const k = a * 0.35 * L * Math.sin(TAU * t); return { tx: dx * k, ty: dy * k }; };
    kfs.spin = t => ({ rot: 360 * t });
    body = softBlur('lb', p.blur, mover('l', W / 2, H / 2, kind, 0, `<rect x="${-W}" y="${-H}" width="${3 * W}" height="${3 * H}" fill="url(#${id('g')})"/>`));
  }

  if (state.type === 'flow') {
    const p = state.flow;
    const rng = mulberry32(p.seed * 7919 + 13);
    const minD = Math.min(W, H);
    // Sheet colours: every stop but the edge (the page). When the core is the
    // light end, start from the mid tones so a small count never opens on white.
    const colors = raw.length > 1 ? raw.slice(0, -1).map(s => s.color) : [raw[0].color];
    if (state.reverse) colors.reverse();
    const bgLum = luminance(bg);
    const blend = p.blend === 'auto' ? (bgLum > 0.5 ? 'multiply' : 'screen') : p.blend;
    // Wash: a soft directional gradient between the two edge-most colours so the
    // page is never flat behind the sheets.
    if (p.wash > 0 && raw.length > 1) {
      const c1 = raw[raw.length - 1].color, c2 = raw[raw.length - 2].color;
      const ang = rng() * 360, th = ang * Math.PI / 180, dx = Math.sin(th), dy = -Math.cos(th);
      const L = Math.abs(W * dx) + Math.abs(H * dy);
      const washStops = expandStops([{ color: c1, pos: 0 }, { color: c2, pos: 100 }], { interp: state.interp, smooth: 0.5 });
      defs.push(`<linearGradient id="${id('wash')}" gradientUnits="userSpaceOnUse" x1="${n(W / 2 - dx * L / 2)}" y1="${n(H / 2 - dy * L / 2)}" x2="${n(W / 2 + dx * L / 2)}" y2="${n(H / 2 + dy * L / 2)}">${stopXML(washStops)}</linearGradient>`);
      body += `<rect width="${W}" height="${H}" fill="url(#${id('wash')})" opacity="${n(p.wash / 100 * 0.85)}"/>`;
    }
    // Sheets: long soft ribbons that share a dominant flow direction (±25°),
    // the way Stripe's and MESH's gradients read as one current rather than
    // as scattered circles. The contrast colour (dark on light, light on dark)
    // is kept smaller and thinner so it accents instead of dominating.
    const flow = rng() * 180;
    const blobs = [];
    for (let i = 0; i < p.count; i++) {
      let color = colors[i % colors.length];
      const contrast = Math.abs(luminance(color) - bgLum) > 0.5;
      // Pull the contrast colour toward its neighbour so it keeps chroma when it
      // multiplies/screens over the page (near-black over grey goes muddy).
      if (contrast && colors.length > 1) color = mixHex(color, colors[(i + 1) % colors.length], 0.4);
      const len = minD * p.size / 100 * (1.0 + 0.6 * rng()) * (contrast ? 0.6 : 1);
      blobs.push({
        x: W * (0.08 + 0.84 * rng()), y: H * (0.08 + 0.84 * rng()),
        rx: len, ry: len * (0.2 + 0.22 * rng()), rot: flow + (rng() - 0.5) * 50,
        color, alpha: contrast ? 0.6 : 0.92, ph1: rng(), ph2: rng(), ph3: rng(),
      });
    }
    const B = p.blur / 100 * minD * 0.14;
    const warp = p.warp / 100 * minD * 0.45;
    const freq = n(1.6 / minD);
    const filt = warp > 0
      ? `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${p.seed}" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="${n(warp)}" xChannelSelector="R" yChannelSelector="G" result="warped"/><feGaussianBlur in="warped" stdDeviation="${n(B)}"/>`
      : `<feGaussianBlur stdDeviation="${n(B)}"/>`;
    defs.push(`<filter id="${id('flow')}" filterUnits="userSpaceOnUse" x="${-W}" y="${-H}" width="${3 * W}" height="${3 * H}" color-interpolation-filters="sRGB">${filt}</filter>`);
    blobs.forEach((b, i) => {
      const fall = [];
      for (let k = 0; k <= 8; k++) { const t = k / 8; const e = t < 0.35 ? 0 : (t - 0.35) / 0.65; fall.push(`<stop offset="${n(t)}" stop-color="${b.color}" stop-opacity="${n(b.alpha * (1 - e * e * (3 - 2 * e)))}"/>`); }
      defs.push(`<radialGradient id="${id('b' + i)}">${fall.join('')}</radialGradient>`);
      kfs['d' + i] = t => ({ tx: a * 0.2 * W * Math.sin(TAU * (t + b.ph1)), ty: a * 0.2 * H * Math.sin(TAU * (t + b.ph2)), rot: a * 14 * Math.sin(TAU * (t + b.ph3)) });
      kfs['p' + i] = t => { const s = 1 + a * 0.3 * Math.sin(TAU * (t + b.ph3)); return { sx: s, sy: s }; };
    });
    kfs.swirl = t => ({ rot: 360 * t });
    const shapes = blobs.map((b, i) => {
      const el = `<ellipse cx="${n(b.x)}" cy="${n(b.y)}" rx="${n(b.rx)}" ry="${n(b.ry)}" transform="rotate(${n(b.rot)} ${n(b.x)} ${n(b.y)})" fill="url(#${id('b' + i)})"/>`;
      if (kind === 'drift') return mover('m' + i, b.x, b.y, 'd' + i, 0, el);
      if (kind === 'pulse') return mover('m' + i, b.x, b.y, 'p' + i, 0, el);
      return el;
    }).join('');
    const inner = kind === 'swirl' ? mover('sw', W / 2, H / 2, 'swirl', 0, shapes) : shapes;
    body += `<g filter="url(#${id('flow')})"${blend !== 'normal' ? ` style="mix-blend-mode:${blend}"` : ''}>${inner}</g>`;
  }

  // Mesh is rendered by WebGL (src/mesh.js); the SVG carries a frozen raster.
  if (state.type === 'mesh' && o.meshImage) {
    body = `<image href="${o.meshImage}" width="${W}" height="${H}" preserveAspectRatio="none"/>`;
  }

  if (state.type === 'stripes') {
    const p = state.stripes;
    const RH = H * p.rowH / 100, LEN = W * p.length / 100;
    const sx = W * p.dx / 100, sy = H * p.dy / 100, x0 = W * p.x / 100, y0 = H * p.y / 100;
    const obb = stops.map(s => ({ ...s }));
    defs.push(`<linearGradient id="${id('g')}" x1="${p.flip ? 1 : 0}" y1="0" x2="${p.flip ? 0 : 1}" y2="0">${stopXML(obb, true)}</linearGradient>`);
    kfs.slide = t => ({ tx: a * 0.25 * W * Math.sin(TAU * t) });
    kfs.wave = t => ({ tx: a * 0.08 * W * Math.sin(TAU * t) });
    kfs.fan = t => ({ rot: a * 8 * Math.sin(TAU * t) });
    const op = p.opacity < 100 ? ` opacity="${n(p.opacity / 100)}"` : '';
    const stack = suffix => {
      const rows = [];
      for (let i = 0; i < p.count; i++) {
        const rect = `<rect width="${n(LEN)}" height="${n(RH)}" fill="url(#${id('g')})"${op}/>`;
        rows.push(`<g transform="translate(${n(x0 + i * sx)} ${n(y0 + i * sy)})">${mover('s' + suffix + i, 0, 0, kind === 'wave' ? 'wave' : null, i / p.count, rect)}</g>`);
      }
      const slid = mover('sl' + suffix, W / 2, H / 2, kind === 'slide' ? 'slide' : null, 0, rows.join(''));
      const rot = `<g transform="rotate(${n(p.rot)} ${n(W / 2)} ${n(H / 2)})">${slid}</g>`;
      return mover('fan' + suffix, W / 2, H / 2, kind === 'fan' ? 'fan' : null, 0, rot);
    };
    body = stack('a');
    if (p.mirror) body += `<g transform="rotate(180 ${n(W / 2)} ${n(H / 2)})">${stack('b')}</g>`;
  }

  // Accent: a partner colour washed in from one corner, over whatever is below.
  const ac = state.accent;
  if (ac && state.type === 'curtain' && /^#[0-9a-f]{6}$/i.test(ac.color || '')) {
    // On a curtain the partner colour is one more column of light, leaning
    // with the others and fading out along its length from the anchor corner,
    // so it belongs to the bands instead of sitting on top as a blob.
    const s = ac.strength / 100, p = state.curtain;
    const top = ac.y < 50, cx = W * ac.x / 100, w = W * ac.size / 100 * 0.42;
    const k = Math.tan((p.lean ?? 8) * Math.PI / 180) * H;
    const at = v => { const c = cx + k * ((top ? 0 : 1) - v); return [c - w / 2 * (1.25 - 0.5 * Math.abs(v - (top ? 0 : 1))), c + w / 2 * (1.25 - 0.5 * Math.abs(v - (top ? 0 : 1)))]; };
    const L = [], Rr = [];
    for (let j = 0; j <= 24; j++) { const y = -H * 0.5 + 2 * H * j / 24, [l, r] = at(y / H); L.push(`${n(l)},${n(y)}`); Rr.push(`${n(r)},${n(y)}`); }
    const col = mixHex(ac.color, '#FFFFFF', 0.12), o = Math.min(1, s * 1.45);
    defs.push(`<linearGradient id="${id('acg')}" gradientUnits="userSpaceOnUse" x1="0" y1="${top ? 0 : n(H)}" x2="0" y2="${top ? n(H) : 0}"><stop offset="0" stop-color="${col}" stop-opacity="${n(o)}"/><stop offset=".45" stop-color="${mixHex(col, '#FFFFFF', 0.3)}" stop-opacity="${n(o * 0.55)}"/><stop offset="1" stop-color="${mixHex(col, '#FFFFFF', 0.6)}" stop-opacity="0"/></linearGradient>`);
    body += `<g filter="url(#${id('cb2')})"><polygon points="${L.join(' ')} ${Rr.reverse().join(' ')}" fill="url(#${id('acg')})"/></g>`;
  } else if (ac && state.type !== 'mesh' && /^#[0-9a-f]{6}$/i.test(ac.color || '')) {
    const R = Math.max(W, H) * ac.size / 100, s = ac.strength / 100;
    const fall = [];
    // Fade through a light tint of the accent rather than the raw colour: half
    // transparent orange over mint averages to khaki, a pale tint reads as light.
    for (let k = 0; k <= 12; k++) {
      const tt = k / 12, e = tt * tt * (3 - 2 * tt);
      // The core stays close to opaque so the partner colour is itself, not a
      // blend with mint; strength mostly sets how far it reaches.
      fall.push(`<stop offset="${n(tt)}" stop-color="${mixHex(ac.color, '#FFFFFF', 0.6 * e)}" stop-opacity="${n(Math.min(1, s * 1.4) * Math.pow(1 - e, 1.5 + (1 - s)))}"/>`);
    }
    defs.push(`<radialGradient id="${id('accent')}" gradientUnits="userSpaceOnUse" cx="${n(W * ac.x / 100)}" cy="${n(H * ac.y / 100)}" r="${n(R)}">${fall.join('')}</radialGradient>`);
    body += `<rect width="${W}" height="${H}" fill="url(#${id('accent')})"/>`;
  }

  // Dither: add ±1-2 levels of tiled noise to the whole scene so slow ramps
  // don't band. Grain: the same tile, visibly, as an overlay.
  const noise = noiseTile();
  const amp = 0.02;
  defs.push(`<filter id="${id('dither')}" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB"><feImage href="${noise}" width="${NOISE}" height="${NOISE}" result="t"/><feTile in="t" result="n"/><feComposite in="SourceGraphic" in2="n" operator="arithmetic" k1="0" k2="1" k3="${amp}" k4="${-amp / 2}"/></filter>`);
  let grain = '';
  if (state.grain > 0) {
    const gs = n(Math.max(0.5, Math.min(W, H) / 1080 * 1.4));
    defs.push(`<pattern id="${id('grain')}" patternUnits="userSpaceOnUse" width="${NOISE}" height="${NOISE}" patternTransform="scale(${gs})"><image href="${noise}" width="${NOISE}" height="${NOISE}"/></pattern>`);
    grain = `<rect width="${W}" height="${H}" fill="url(#${id('grain')})" opacity="${n(state.grain / 100 * 0.6)}" style="mix-blend-mode:overlay"/>`;
  }
  body = state.type === 'mesh'
    ? `<rect width="${W}" height="${H}" fill="${bg}"/>${body}`
    : `<g filter="url(#${id('dither')})"><rect width="${W}" height="${H}" fill="${bg}"/>${body}</g>`;

  // Keyframes for every motion actually used.
  if (animate && animating) {
    for (const key of usedKeys) {
      const fn = kfs[key];
      const frames = [];
      for (let i = 0; i <= KEYFRAME_STEPS; i++) {
        const tt = i / KEYFRAME_STEPS;
        const m = norm(fn(tt % 1));
        frames.push(`${n(tt * 100)}%{transform:translate(${n(m.tx)}px,${n(m.ty)}px) rotate(${n(m.rot)}deg) scale(${n(m.sx)},${n(m.sy)})}`);
      }
      css.push(`@keyframes ${id(key)}{${frames.join('')}}`);
    }
    if (reducedMotion) css.push(`@media (prefers-reduced-motion:reduce){#${id('root')} *{animation:none!important}}`);
  }

  const style = css.length ? `<style>${css.join('\n')}</style>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" id="${id('root')}" viewBox="0 0 ${W} ${H}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Across gradient">` +
    `<defs>${defs.join('')}</defs>${style}` +
    body + grain +
    `</svg>`;
}

function norm(m) {
  return { tx: m.tx || 0, ty: m.ty || 0, rot: m.rot || 0, sx: m.sx ?? 1, sy: m.sy ?? 1 };
}
const frac = x => ((x % 1) + 1) % 1;

/** Rasterize a frozen frame to PNG. Returns a Blob. */
export async function renderPNG(state, { t = 0, scale = 1 } = {}) {
  const W = Math.round(state.canvas.w * scale), H = Math.round(state.canvas.h * scale);
  const svg = renderSVG(state, { animate: false, t, width: W, height: H });
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.decoding = 'sync';
    await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('SVG could not be rasterized')); img.src = url; });
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, W, H);
    return await new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error('PNG encode failed')), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export { clamp };
