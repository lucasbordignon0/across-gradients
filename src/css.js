// Static CSS / HTML translations of the current scene, for teams that want a
// plain `background:` rule or a div-based element instead of the SVG.
import { pageColor, resolvedStops, mulberry32, hexToRgb, curtainBands } from './state.js';
import { expandStops, luminance, mixHex } from './color.js';

const n = x => Math.round(x * 100) / 100;

function stopList(stops, fmt = s => `${n(s.pos)}%`) {
  return stops.map(s => `${s.color} ${fmt(s)}`).join(', ');
}

/** Abramowitz–Stegun erf, plenty for a soft band edge. */
function erf(x) {
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}

function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${r} ${g} ${b} / ${n(alpha)})`;
}

/**
 * Returns { css, html, note }. `css` is always present. `html` is present when
 * the type needs child elements (mesh, stripes).
 */
export function toCSS(state) {
  const W = state.canvas.w, H = state.canvas.h;
  const bg = pageColor(state);
  const raw = resolvedStops(state);
  // OKLCH with no smoothing maps to CSS's own `in oklch`; anything else is baked into sub-stops.
  const nativeOklch = state.interp === 'oklch' && state.smooth === 0;
  const stops = nativeOklch ? raw : expandStops(raw, { interp: state.interp, smooth: state.smooth / 100, perSegment: 6 });
  const space = nativeOklch ? ' in oklch' : '';
  const notes = [];
  if (!nativeOklch && state.interp === 'oklch') notes.push('Smoothing is baked into extra stops; set Smoothing to 0 for a compact `in oklch` rule.');
  if (state.motion[state.type] !== 'none') notes.push('Motion is not included in the CSS export. Use the SVG export for the animated version.');
  if (state.grain > 0) notes.push('Grain is not included in the CSS export.');
  if ((state.type === 'radial' || state.type === 'linear') && state[state.type].blur > 0) notes.push('Blur is not included in the CSS export; use the SVG or PNG export to keep it.');

  // Partner accent as an extra layer on top of the background image.
  const ac = state.accent;
  const hasAccent = /^#[0-9a-f]{6}$/i.test(ac?.color || '');
  const accentLayer = () => {
    const R = Math.max(W, H) * ac.size / 100, s = ac.strength / 100;
    const core = Math.min(1, s * 1.4), k = 1.5 + (1 - s);
    const at = t => { const e = t * t * (3 - 2 * t); return rgba(mixHex(ac.color, '#FFFFFF', 0.6 * e), core * Math.pow(1 - e, k)); };
    return `radial-gradient(${n(R / W * 100)}% ${n(R / H * 100)}% at ${n(ac.x)}% ${n(ac.y)}%, ${at(0)} 0%, ${at(0.25)} 25%, ${at(0.5)} 50%, ${at(0.75)} 75%, ${at(1)} 100%),\n    `;
  };
  const layers = hasAccent && state.type !== 'mesh' ? accentLayer() : '';
  if (hasAccent && (state.type === 'flow' || state.type === 'stripes')) notes.push('The accent is not included for this type; use the SVG or PNG export.');

  if (state.type === 'curtain') {
    // One horizontal profile through the middle of the bands, as a gradient
    // tilted by the average lean. Per-band twist and motion don't survive.
    const p = state.curtain;
    const { bg: page, bands } = curtainBands(state, W, H);
    const S = (p.soft ?? 55) / 100 * W * 0.07 + 2;
    const N = 48, list = [];
    for (let i = 0; i <= N; i++) {
      const x = W * i / N;
      let c = page;
      for (const b of bands) {
        const { l, r, o } = b.at(0.5), sg = S * b.haze * Math.SQRT2;
        const cov = o * 0.5 * (erf((x - l) / sg) - erf((x - r) / sg));
        if (cov > 0.002) c = mixHex(c, b.color, Math.min(1, cov), 'srgb');
      }
      list.push({ color: c, pos: 100 * i / N });
    }
    notes.push('CSS keeps one row through the middle; the taper and fade along each column are in the SVG/PNG.');
    const css = `background-color: ${page};\nbackground-image: ${layers}linear-gradient(${n(90 + p.lean)}deg, ${stopList(list)});`;
    return { css, note: notes.join(' ') };
  }

  if (state.type === 'radial') {
    const p = state.radial;
    if (p.rot) notes.push('CSS radial-gradient cannot rotate an ellipse; the rotation was dropped.');
    const css = `background-color: ${bg};\nbackground-image: ${layers}radial-gradient(${n(p.rx)}% ${n(p.ry)}% at ${n(p.cx)}% ${n(p.cy)}%${space}, ${stopList(stops)});`;
    return { css, note: notes.join(' ') };
  }

  if (state.type === 'linear') {
    const p = state.linear;
    const k = p.length / 100;
    const scaled = stops.map(s => ({ color: s.color, pos: 50 + (s.pos - 50) * k }));
    const css = `background-color: ${bg};\nbackground-image: ${layers}linear-gradient(${n(p.angle)}deg${space}, ${stopList(scaled)});`;
    return { css, note: notes.join(' ') };
  }

  if (state.type === 'mesh') return { css: '', html: '', note: 'Mesh has no CSS form. Copy HTML gives a canvas embed.' };

  if (state.type === 'flow') {
    const p = state.flow;
    const rng = mulberry32(p.seed * 7919 + 13);
    const minD = Math.min(W, H);
    const colors = raw.length > 1 ? raw.slice(0, -1).map(s => s.color) : [raw[0].color];
    if (state.reverse) colors.reverse();
    const bgLum = luminance(bg);
    const blend = p.blend === 'auto' ? (bgLum > 0.5 ? 'multiply' : 'screen') : p.blend;
    let wash = '';
    if (p.wash > 0 && raw.length > 1) {
      const c1 = raw[raw.length - 1].color, c2 = raw[raw.length - 2].color;
      const ang = rng() * 360;
      wash = `\n  background-image: linear-gradient(${n(ang)}deg${space}, ${rgba(c1, p.wash / 100 * 0.85)}, ${rgba(c2, p.wash / 100 * 0.85)});`;
    }
    const flow = rng() * 180;
    const blobs = [];
    for (let i = 0; i < p.count; i++) {
      let color = colors[i % colors.length];
      const contrast = Math.abs(luminance(color) - bgLum) > 0.5;
      if (contrast && colors.length > 1) color = mixHex(color, colors[(i + 1) % colors.length], 0.4);
      const len = minD * p.size / 100 * (1.0 + 0.6 * rng()) * (contrast ? 0.6 : 1);
      const x = 0.08 + 0.84 * rng(), y = 0.08 + 0.84 * rng();
      const rx = len, ry = len * (0.2 + 0.22 * rng()), rot = flow + (rng() - 0.5) * 50;
      rng(); rng(); rng();
      blobs.push({ x: x * 100, y: y * 100, w: 2 * rx / W * 100, h: 2 * ry / H * 100, rot, color, alpha: contrast ? 0.6 : 0.92 });
    }
    if (p.warp > 0) notes.push('Warp has no CSS equivalent and was dropped; use the SVG export to keep it.');
    const blurCq = (p.blur / 100 * 0.14) * 100;
    const html = `<div class="across-flow" aria-hidden="true">\n  <b>\n${blobs.map(b =>
      `    <i style="left:${n(b.x)}%;top:${n(b.y)}%;width:${n(b.w)}%;height:${n(b.h)}%;transform:translate(-50%,-50%) rotate(${n(b.rot)}deg);background:radial-gradient(closest-side, ${rgba(b.color, b.alpha)}, ${rgba(b.color, b.alpha * 0.8)} 45%, ${rgba(b.color, 0)})"></i>`
    ).join('\n')}\n  </b>\n</div>`;
    const css = `.across-flow {\n  position: relative;\n  overflow: hidden;\n  aspect-ratio: ${W} / ${H};\n  background-color: ${bg};${wash}\n  container-type: size;\n}\n.across-flow > b {\n  position: absolute;\n  inset: 0;\n  filter: blur(${n(blurCq)}cqmin);${blend !== 'normal' ? `\n  mix-blend-mode: ${blend};` : ''}\n}\n.across-flow i {\n  position: absolute;\n  border-radius: 50%;\n}`;
    return { css, html, note: notes.join(' ') };
  }

  // stripes
  const p = state.stripes;
  const rows = [];
  for (let i = 0; i < p.count; i++) rows.push(`    <i style="left:${n(p.x + i * p.dx)}%;top:${n(p.y + i * p.dy)}%"></i>`);
  const stack = (deg) => `  <b style="transform:rotate(${n(deg)}deg)">\n${rows.join('\n')}\n  </b>`;
  const html = `<div class="across-stripes" aria-hidden="true">\n${stack(p.rot)}${p.mirror ? '\n' + stack(p.rot + 180) : ''}\n</div>`;
  const css = `.across-stripes {\n  position: relative;\n  overflow: hidden;\n  aspect-ratio: ${W} / ${H};\n  background: ${bg};\n}\n.across-stripes > b {\n  position: absolute;\n  inset: 0;\n}\n.across-stripes i {\n  position: absolute;\n  width: ${n(p.length)}%;\n  height: ${n(p.rowH)}%;\n  background: linear-gradient(${p.flip ? 270 : 90}deg, ${stopList(stops)});${p.opacity < 100 ? `\n  opacity: ${n(p.opacity / 100)};` : ''}\n}`;
  return { css, html, note: notes.join(' ') };
}
