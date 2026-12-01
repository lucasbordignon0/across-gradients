import {
  PALETTES, CANVAS_PRESETS, TYPES, MOTIONS, LOOKS, BLENDS, INTERPS, ACCENT_ANCHORS,
  defaultState, paletteStops, applyLook, findLook, typeState, TYPE_DEFAULTS, duration, encodeState, decodeState, clamp, mixHex, resolvedStops,
  ensureMeshPoints, meshPointColor, pageColor,
} from './state.js';
import { renderSVG, renderPNG } from './render.js';
import { toCSS } from './css.js';
import { expandStops } from './color.js';
import AcrossMesh from './mesh.js';
import { h, section, slider, segmented, button, toggle, toast, copyText, download } from './ui.js';

// ---- State -----------------------------------------------------------------
/** Fresh sessions open on the Curtain standard. */
const startState = () => typeState('curtain');

/**
 * Query-string recipe, for people and agents who want a link instead of a hash:
 *   ?type=radial&w=1200&h=630&seed=9&accent=FC72FF&anchor=tr&still=1
 * `look` takes a preset id, a type id or a retired look id (mapped to its type).
 * Unknown keys are ignored. A #s= hash (Copy link) wins over the query.
 */
function stateFromQuery(qs) {
  const q = new URLSearchParams(qs);
  if (![...q.keys()].length) return null;
  const look = findLook(q.get('look') || q.get('type') || 'curtain') || findLook('curtain');
  const s = applyLook(defaultState(), look);
  // Curtain is Neon only.
  if (s.type !== 'curtain' && q.get('palette') && PALETTES.some(p => p.id === q.get('palette'))) { s.palette = q.get('palette'); s.stops = paletteStops(s.palette); }
  const preset = CANVAS_PRESETS.find(p => p.id === q.get('size'));
  if (preset) s.canvas = { preset: preset.id, w: preset.w, h: preset.h };
  const w = +q.get('w'), hh = +q.get('h');
  if (w && hh) s.canvas = { preset: 'custom', w: clamp(Math.round(w), 64, 8192), h: clamp(Math.round(hh), 64, 8192) };
  const seed = +q.get('seed');
  if (seed) {
    if (s.type === 'curtain') s.curtain.seed = seed;
    if (s.type === 'flow') s.flow.seed = seed;
    if (s.type === 'mesh') s.mesh.seed = seed;
  }
  const accent = (q.get('accent') || '').replace('#', '');
  if (/^[0-9a-f]{6}$/i.test(accent)) {
    const a = ACCENT_ANCHORS.find(x => x[0] === q.get('anchor')) || ACCENT_ANCHORS[0];
    s.accent = { ...s.accent, color: '#' + accent.toUpperCase(), x: a[2], y: a[3] };
  }
  if (q.has('mint')) s.curtain.balance = clamp(+q.get('mint') || 66, 10, 90);
  if (q.has('grain')) s.grain = clamp(+q.get('grain') || 0, 0, 100);
  if (q.get('still') === '1') s.motion = { ...s.motion, [s.type]: 'none' };
  return s;
}
let state = (location.hash.startsWith('#s=') && decodeState(location.hash.slice(3))) || stateFromQuery(location.search) || startState();

const clock = { t0: performance.now(), pausedAt: null,
  elapsed() { return ((this.pausedAt ?? performance.now()) - this.t0) / 1000; },
  pause() { if (this.pausedAt == null) this.pausedAt = performance.now(); },
  play() { if (this.pausedAt != null) { this.t0 += performance.now() - this.pausedAt; this.pausedAt = null; } },
  get paused() { return this.pausedAt != null; },
};
/** Time within the current loop, 0..1 — the frame the user is looking at. */
const currentT = () => { const D = duration(state.motion.speed); return ((clock.elapsed() % D) + D) % D / D; };

const left = document.getElementById('panel-left');
const right = document.getElementById('panel-right');
const stage = document.getElementById('stage');

let frame, svgHost, meshCanvas, meshOverlay, metaEl, playBtn, pointsBtn;
let meshRenderer = null, meshLoopId = 0, showPoints = true, selectedPoint = -1;
let renderQueued = false;
let hashTimer;

function set(patch, { rebuild = false, structural = false } = {}) {
  Object.assign(state, patch);
  if (!('look' in patch)) state.look = null;
  scheduleRender();
  if (rebuild) buildRight();
  if (structural) buildLeft();
  clearTimeout(hashTimer);
  hashTimer = setTimeout(() => history.replaceState(null, '', '#s=' + encodeState(state)), 800);
}
function setSub(key, patch) { set({ [key]: { ...state[key], ...patch } }); }

function scheduleRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; render(); });
}

function render() {
  const isMesh = state.type === 'mesh';
  svgHost.hidden = isMesh; meshCanvas.hidden = !isMesh; meshOverlay.toggleAttribute('hidden', !isMesh || !showPoints);
  pointsBtn.hidden = !isMesh;
  fitFrame();
  if (isMesh) {
    ensureMeshPoints(state);
    drawMesh();
    drawOverlay();
    startMeshLoop();
  } else {
    stopMeshLoop();
    svgHost.innerHTML = renderSVG(state, { animate: true, elapsed: clock.elapsed(), width: '100%', height: '100%' });
  }
  paintRamp();
  const kind = state.motion[state.type];
  metaEl.innerHTML = `<span><b>${state.canvas.w}</b> × <b>${state.canvas.h}</b></span><span>${TYPES.find(t => t[0] === state.type)[1]} · ${state.mode}</span><span>${kind === 'none' ? 'still' : `${MOTIONS[state.type].find(m => m[0] === kind)[1].toLowerCase()} · ${duration(state.motion.speed)}s loop`}</span>`;
  updateLookSelection();
}

function fitFrame() {
  const box = frame.parentElement.getBoundingClientRect();
  const ar = state.canvas.w / state.canvas.h;
  let w = box.width, hh = w / ar;
  if (hh > box.height) { hh = box.height; w = hh * ar; }
  frame.style.width = `${Math.floor(w)}px`;
  frame.style.height = `${Math.floor(hh)}px`;
}

// ---- Mesh (WebGL) ----------------------------------------------------------
/** Scene for the WebGL renderer at a given pixel size and loop time. */
function meshScene(s, W, H, t) {
  const m = s.mesh; ensureMeshPoints(s);
  const pts = m.points.map(p => ({ x: p.x, y: p.y, color: meshPointColor(s, p), ph1: p.ph1, ph2: p.ph2 }));
  const g = AcrossMesh.resolve({ W, H, cols: m.cols, rows: m.rows, points: pts, motion: { kind: s.motion.mesh, amount: s.motion.amount / 100, t } });
  return { cols: g.cols, rows: g.rows, points: g.points, bg: AcrossMesh.hexToRgb01(pageColor(s)), dither: 0.02, grain: s.grain / 100 * 0.5, seed: m.seed };
}
function drawMesh() {
  if (!meshRenderer) {
    try { meshRenderer = AcrossMesh.create(meshCanvas); }
    catch (e) { toast(e.message); return; }
  }
  const dpr = Math.min(2, devicePixelRatio || 1);
  const r = frame.getBoundingClientRect();
  const w = Math.max(2, Math.round(r.width * dpr)), hh = Math.max(2, Math.round(r.height * dpr));
  if (meshCanvas.width !== w || meshCanvas.height !== hh) { meshCanvas.width = w; meshCanvas.height = hh; }
  meshRenderer.draw(meshScene(state, w, hh, currentT()));
}
function startMeshLoop() {
  if (meshLoopId || state.motion.mesh === 'none' || clock.paused) return;
  const loop = () => {
    meshLoopId = 0;
    if (state.type !== 'mesh' || state.motion.mesh === 'none' || clock.paused) return;
    drawMesh();
    meshLoopId = requestAnimationFrame(loop);
  };
  meshLoopId = requestAnimationFrame(loop);
}
function stopMeshLoop() { if (meshLoopId) cancelAnimationFrame(meshLoopId); meshLoopId = 0; }

/** Editor overlay: grid curves + draggable handles, in frame CSS pixels. */
function drawOverlay() {
  if (meshOverlay.hasAttribute('hidden')) return;
  const r = frame.getBoundingClientRect(); const W = r.width, H = r.height;
  const m = state.mesh;
  const { points: pts } = AcrossMesh.resolve({ W, H, cols: m.cols, rows: m.rows, points: m.points.map(p => ({ ...p, color: '#000000' })), motion: { kind: 'none' } }, { ghost: false });
  meshOverlay.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const curves = AcrossMesh.gridCurves(pts, m.cols, m.rows, 10);
  const paths = curves.map(line => `<path d="M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}"/>`).join('');
  const dots = pts.map((p, i) => `<circle data-i="${i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="7"${i === selectedPoint ? ' class="sel"' : ''}/>`).join('');
  meshOverlay.innerHTML = paths + dots;
}
function bindOverlay() {
  let dragging = -1;
  meshOverlay.addEventListener('pointerdown', e => {
    const c = e.target.closest('circle[data-i]'); if (!c) return;
    dragging = +c.dataset.i; selectedPoint = dragging;
    meshOverlay.setPointerCapture(e.pointerId); e.preventDefault();
    refreshPointSection(); drawOverlay();
  });
  meshOverlay.addEventListener('pointermove', e => {
    if (dragging < 0) return;
    const r = frame.getBoundingClientRect();
    const m = state.mesh, p = m.points[dragging];
    const i = dragging % m.cols, j = Math.floor(dragging / m.cols);
    // Edge points slide along their edge so the mesh keeps covering the canvas.
    const x = clamp((e.clientX - r.left) / r.width * 100, 0, 100), y = clamp((e.clientY - r.top) / r.height * 100, 0, 100);
    if (i !== 0 && i !== m.cols - 1) p.x = +x.toFixed(2);
    if (j !== 0 && j !== m.rows - 1) p.y = +y.toFixed(2);
    set({ mesh: m });
  });
  const end = () => { dragging = -1; };
  meshOverlay.addEventListener('pointerup', end); meshOverlay.addEventListener('pointercancel', end);
}

// ---- Stage -----------------------------------------------------------------
function buildStage() {
  svgHost = h('div', { class: 'svg-host' });
  meshCanvas = h('canvas', { class: 'mesh-canvas', hidden: true });
  meshOverlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  meshOverlay.setAttribute('class', 'mesh-overlay'); meshOverlay.setAttribute('hidden', '');
  frame = h('div', { class: 'frame' }, svgHost, meshCanvas, meshOverlay);
  metaEl = h('div', { class: 'stage-meta' });
  playBtn = h('button', { type: 'button', class: 'btn ghost icon', 'aria-label': 'Pause', title: 'Pause / play (space)', onClick: togglePlay });
  setPlayIcon(true);
  pointsBtn = h('button', { type: 'button', class: 'btn ghost', 'aria-pressed': 'true', title: 'Show or hide mesh points (P)', hidden: true, onClick: togglePoints }, 'Points');
  const shuffleBtn = h('button', { type: 'button', class: 'btn ghost', title: 'Shuffle the composition (R)', onClick: shuffle },
    h('span', { html: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h2.5c1 0 1.8.5 2.4 1.3L9.1 10.7c.6.8 1.4 1.3 2.4 1.3H14"/><path d="M2 12h2.5c1 0 1.8-.5 2.4-1.3M9.1 5.3c.6-.8 1.4-1.3 2.4-1.3H14"/><path d="M12 2l2 2-2 2M12 10l2 2-2 2"/></svg>' }), 'Shuffle');
  stage.append(
    h('div', { class: 'stage-canvas' }, frame),
    h('div', { class: 'stage-bar' }, metaEl, h('div', { class: 'stage-tools' }, pointsBtn, shuffleBtn, playBtn)),
  );
  bindOverlay();
  new ResizeObserver(() => { fitFrame(); if (state.type === 'mesh') { drawMesh(); drawOverlay(); } }).observe(frame.parentElement);
}
function togglePoints() {
  showPoints = !showPoints; pointsBtn.setAttribute('aria-pressed', String(showPoints));
  meshOverlay.toggleAttribute('hidden', !showPoints || state.type !== 'mesh'); drawOverlay();
}
/** Randomise the composition of the current type within tasteful ranges. */
function shuffle() {
  const r = (lo, hi, d = 0) => +(lo + Math.random() * (hi - lo)).toFixed(d);
  if (state.type === 'curtain') setSub('curtain', { seed: r(1, 99) });
  if (state.type === 'mesh') { selectedPoint = -1; setSub('mesh', { seed: r(1, 99) }); }
  if (state.type === 'flow') setSub('flow', { seed: r(1, 99) });
  if (state.type === 'radial') setSub('radial', { cx: r(15, 85), cy: r(10, 100), rx: r(45, 110), ry: r(30, 80), rot: r(-60, 60) });
  if (state.type === 'linear') setSub('linear', { angle: r(0, 360), length: r(80, 140) });
  if (state.type === 'stripes') setSub('stripes', { rot: r(-30, 30, 1), dx: r(-4, 4, 2), x: r(-40, 10), y: r(-30, 10) });
  buildRight();
}
function togglePlay() {
  const paused = frame.classList.toggle('paused');
  if (paused) { clock.pause(); stopMeshLoop(); } else { clock.play(); if (state.type === 'mesh') startMeshLoop(); }
  setPlayIcon(!paused);
}
function setPlayIcon(playing) {
  playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  playBtn.innerHTML = playing
    ? '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3" y="2.5" width="3.5" height="11" rx="1"/><rect x="9.5" y="2.5" width="3.5" height="11" rx="1"/></svg>'
    : '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4.5 3.2v9.6c0 .8.9 1.3 1.6.9l7.2-4.8c.6-.4.6-1.4 0-1.8L6.1 2.3c-.7-.4-1.6.1-1.6.9z"/></svg>';
}

// ---- Left panel: type, looks, palette --------------------------------------
let lookButtons = [];
let rampEl = null;
let thumbRenderer = null;
function paintRamp() {
  if (!rampEl) return;
  const stops = expandStops(resolvedStops(state), { interp: state.interp, smooth: state.smooth / 100 });
  rampEl.style.background = `linear-gradient(90deg, ${stops.map(s => `${s.color} ${s.pos}%`).join(', ')})`;
}
/** Thumbnail for a look: SVG string, or a raster for mesh looks (shared WebGL canvas). */
function lookThumb(preview, uid) {
  if (preview.type !== 'mesh') return h('div', { class: 'look-thumb', html: renderSVG(preview, { animate: false, t: 0, width: '100%', height: '100%', uid }) });
  try {
    if (!thumbRenderer) { const c = h('canvas'); c.width = 300; c.height = 200; thumbRenderer = AcrossMesh.create(c, { preserve: true }); }
    thumbRenderer.draw(meshScene(preview, 300, 200, 0));
    return h('div', { class: 'look-thumb' }, h('img', { src: thumbRenderer.canvas.toDataURL(), alt: '' }));
  } catch { return h('div', { class: 'look-thumb' }); }
}
function buildLeft() {
  left.replaceChildren();

  // Picking a type loads its standard (palette, shape, motion). Canvas and a
  // partner accent carry over.
  const typeSeg = segmented(TYPES, state.type, v => {
    const next = typeState(v);
    next.canvas = state.canvas; next.accent = state.accent;
    selectedPoint = -1;
    state = next; set({ look: v }, { rebuild: true, structural: true });
  });
  typeSeg.el.classList.add('grid3');
  left.append(section('Type', [typeSeg.el]));

  lookButtons = LOOKS.map(look => {
    const preview = applyLook(defaultState(), look);
    preview.canvas = { ...preview.canvas, w: 600, h: 400 };
    return h('button', { type: 'button', class: 'look', 'aria-pressed': String(state.look === look.id), 'data-look': look.id, onClick: () => {
      // A look is a full recipe, palette included, over fresh defaults. Only the
      // canvas and a partner accent carry over from what was on screen.
      const next = applyLook(defaultState(), look);
      next.canvas = state.canvas; next.accent = state.accent;
      selectedPoint = -1;
      state = next; set({ look: look.id }, { rebuild: true, structural: true });
    } }, lookThumb(preview, 'lk-' + look.id), h('span', {}, look.name));
  });
  if (lookButtons.length) left.append(section('Presets', [h('div', { class: 'looks' }, ...lookButtons)]));

  const chips = PALETTES.map(p => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(state.palette === p.id), onClick: () => {
    set({ palette: p.id, stops: paletteStops(p.id) }, { structural: true });
  } }, h('span', { class: 'chip-swatch', style: { background: `linear-gradient(90deg, ${p.stops.map(([c, pos]) => `${c} ${pos}%`).join(', ')})` } }), p.name));

  const modeSeg = segmented([['light', 'Light'], ['dark', 'Dark']], state.mode, v => {
    // Dark mode puts the light end at the core so the edge melts into the page.
    set({ mode: v, reverse: v === 'dark' }, { structural: true });
  });
  const reverseBtn = toggle('Reverse', state.reverse, v => set({ reverse: v }));

  const stopRows = state.stops.map((s, i) => stopRow(s, i));
  const addBtn = button('Add stop', () => {
    if (state.stops.length >= 8) return toast('Up to 8 stops');
    const last = state.stops[state.stops.length - 1];
    const prev = state.stops[state.stops.length - 2] || last;
    const stops = [...state.stops, { color: mixHex(prev.color, last.color, 0.5), pos: clamp((prev.pos + last.pos) / 2 + 8, 0, 100) }];
    set({ stops }, { structural: true });
  }, 'text');

  rampEl = h('div', { class: 'ramp', title: 'Resolved ramp, core to edge' });
  const interpSeg = segmented(INTERPS, state.interp, v => set({ interp: v }), { small: true });
  const smooth = slider({ label: 'Smoothing', min: 0, max: 100, step: 1, unit: '%', value: state.smooth, onChange: v => set({ smooth: v }) });

  left.append(section('Palette', [
    // Curtain is Neon only: no palette chips, but the stops stay editable.
    state.type === 'curtain' ? h('div', { class: 'note' }, 'Curtain uses the Neon palette. Edit the stops below if you need to.') : h('div', { class: 'chips' }, ...chips),
    h('div', { class: 'btn-row', style: { marginTop: '6px' } }, modeSeg.el, reverseBtn.el),
    rampEl,
    h('div', { class: 'note' }, 'Stops run from the core (0%) to the edge (100%). Drag a row to move a stop; click its hex to edit.'),
    ...stopRows,
    addBtn,
  ], `${pageColor(state)} page`));
  left.append(section('Blend', [interpSeg.el, smooth.el], 'ramp'));
  paintRamp();
}

function stopRow(stop, i) {
  const s = slider({ label: '', min: 0, max: 100, step: 0.5, value: stop.pos, unit: '%', decimals: 1, onChange: v => {
    state.stops[i].pos = v; set({ stops: state.stops });
  } });
  s.el.classList.add('stop');
  const color = h('input', { type: 'color', value: stop.color, 'aria-label': `Stop ${i + 1} colour`, onInput: e => {
    state.stops[i].color = e.target.value.toUpperCase(); hex.value = state.stops[i].color;
    swatch.style.background = state.stops[i].color; set({ stops: state.stops });
  } });
  const swatch = h('span', { class: 'swatch', style: { background: stop.color } }, color);
  const hex = h('input', { class: 'hex', value: stop.color, spellcheck: 'false', 'aria-label': `Stop ${i + 1} hex`, onChange: e => {
    const v = normalizeHex(e.target.value);
    if (!v) { e.target.value = state.stops[i].color; return; }
    state.stops[i].color = v; color.value = v; swatch.style.background = v; e.target.value = v; set({ stops: state.stops });
  } });
  hex.addEventListener('keydown', e => { if (e.key === 'Enter') hex.blur(); });
  s.labelEl.append(swatch, hex);
  const remove = h('button', { type: 'button', class: 'stop-x', 'aria-label': 'Remove stop', title: 'Remove stop', onClick: () => {
    if (state.stops.length <= 2) return toast('Keep at least two stops');
    set({ stops: state.stops.filter((_, j) => j !== i) }, { structural: true });
  } }, '×');
  return h('div', { class: 'stop-wrap' }, s.el, remove);
}
function normalizeHex(str) {
  let v = str.trim(); if (!v.startsWith('#')) v = '#' + v;
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return null;
  if (v.length === 4) v = '#' + [...v.slice(1)].map(c => c + c).join('');
  return v.toUpperCase();
}
function updateLookSelection() {
  lookButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.look === state.look)));
}

// ---- Right panel: shape, finish, motion, canvas, export --------------------
let pointSection = null;
function buildRight() {
  right.replaceChildren();
  const T = state.type;
  const sub = (key, field, opts) => slider({ ...opts, value: state[key][field], onChange: v => setSub(key, { [field]: v }) });

  let shape = [], extra = null;
  if (T === 'curtain') {
    shape = [
      sub('curtain', 'bands', { label: 'Columns', min: 1, max: 8, step: 1 }),
      sub('curtain', 'balance', { label: 'Mint', min: 10, max: 90, step: 1, unit: '%' }),
      sub('curtain', 'wobble', { label: 'Bow', min: 0, max: 100, step: 1 }),
      sub('curtain', 'soft', { label: 'Softness', min: 0, max: 100, step: 1 }),
      sub('curtain', 'lean', { label: 'Lean', min: -30, max: 30, step: 0.5, unit: '°' }),
      sub('curtain', 'twist', { label: 'Twist', min: 0, max: 100, step: 1, unit: '%' }),
      sub('curtain', 'seed', { label: 'Seed', min: 1, max: 99, step: 1 }),
    ];
    extra = h('div', { class: 'note' }, 'Bands take the bright end of the ramp; the page is its edge. Mint sets how much of the frame they cover on every seed. Shuffle (R) rerolls the layout.');
  }
  if (T === 'radial') shape = [
    sub('radial', 'cx', { label: 'Center X', min: -50, max: 150, step: 0.5, unit: '%' }),
    sub('radial', 'cy', { label: 'Center Y', min: -50, max: 150, step: 0.5, unit: '%' }),
    sub('radial', 'rx', { label: 'Radius X', min: 1, max: 200, step: 0.5, unit: '%' }),
    sub('radial', 'ry', { label: 'Radius Y', min: 1, max: 200, step: 0.5, unit: '%' }),
    sub('radial', 'rot', { label: 'Rotation', min: -180, max: 180, step: 1, unit: '°' }),
    sub('radial', 'blur', { label: 'Blur', min: 0, max: 100, step: 1 }),
  ];
  if (T === 'linear') shape = [
    sub('linear', 'angle', { label: 'Angle', min: 0, max: 360, step: 1, unit: '°' }),
    sub('linear', 'length', { label: 'Length', min: 20, max: 300, step: 1, unit: '%' }),
    sub('linear', 'blur', { label: 'Blur', min: 0, max: 100, step: 1 }),
  ];
  if (T === 'mesh') {
    const regen = (field, v) => { selectedPoint = -1; setSub('mesh', { [field]: v }); refreshPointSection(); };
    shape = [
      slider({ label: 'Columns', min: 2, max: 6, step: 1, value: state.mesh.cols, onChange: v => regen('cols', v) }),
      slider({ label: 'Rows', min: 2, max: 6, step: 1, value: state.mesh.rows, onChange: v => regen('rows', v) }),
      slider({ label: 'Jitter', min: 0, max: 100, step: 1, unit: '%', value: state.mesh.jitter, onChange: v => regen('jitter', v) }),
      sub('mesh', 'contrast', { label: 'Contrast', min: 0, max: 100, step: 1, unit: '%' }),
      slider({ label: 'Seed', min: 1, max: 99, step: 1, value: state.mesh.seed, onChange: v => regen('seed', v) }),
    ];
    extra = h('div', { class: 'note' }, 'Drag the points on the canvas to bend the mesh. Click a point to give it its own colour.');
  }
  if (T === 'flow') {
    shape = [
      sub('flow', 'count', { label: 'Sheets', min: 1, max: 8, step: 1 }),
      sub('flow', 'size', { label: 'Size', min: 10, max: 140, step: 1, unit: '%' }),
      sub('flow', 'blur', { label: 'Blur', min: 0, max: 100, step: 1 }),
      sub('flow', 'warp', { label: 'Warp', min: 0, max: 100, step: 1 }),
      sub('flow', 'wash', { label: 'Wash', min: 0, max: 100, step: 1, unit: '%' }),
      sub('flow', 'seed', { label: 'Seed', min: 1, max: 99, step: 1 }),
    ];
    extra = segmented(BLENDS, state.flow.blend, v => setSub('flow', { blend: v }), { small: true }).el;
  }
  if (T === 'stripes') {
    shape = [
      sub('stripes', 'count', { label: 'Rows', min: 1, max: 64, step: 1 }),
      sub('stripes', 'rowH', { label: 'Row height', min: 0.5, max: 40, step: 0.1, unit: '%' }),
      sub('stripes', 'dy', { label: 'Step Y', min: -20, max: 20, step: 0.1, unit: '%' }),
      sub('stripes', 'dx', { label: 'Step X', min: -10, max: 10, step: 0.05, unit: '%', decimals: 2 }),
      sub('stripes', 'rot', { label: 'Rotation', min: -90, max: 90, step: 0.5, unit: '°' }),
      sub('stripes', 'x', { label: 'Origin X', min: -100, max: 100, step: 0.5, unit: '%' }),
      sub('stripes', 'y', { label: 'Origin Y', min: -100, max: 100, step: 0.5, unit: '%' }),
      sub('stripes', 'length', { label: 'Row length', min: 10, max: 300, step: 1, unit: '%' }),
      sub('stripes', 'opacity', { label: 'Opacity', min: 5, max: 100, step: 1, unit: '%' }),
    ];
    extra = h('div', { class: 'btn-row' },
      toggle('Flip', state.stripes.flip, v => setSub('stripes', { flip: v })).el,
      toggle('Mirror', state.stripes.mirror, v => setSub('stripes', { mirror: v })).el,
    );
  }
  const spread = slider({ label: 'Spread', min: 25, max: 250, step: 1, unit: '%', value: state.spread, onChange: v => set({ spread: v }) });
  const offset = slider({ label: 'Offset', min: -60, max: 60, step: 0.5, unit: '%', value: state.offset, onChange: v => set({ offset: v }) });
  right.append(section('Shape', [...shape.map(s => s.el), extra, spread.el, offset.el]));

  pointSection = T === 'mesh' ? h('div') : null;
  if (pointSection) { right.append(pointSection); refreshPointSection(); }

  const grain = slider({ label: 'Grain', min: 0, max: 100, step: 1, value: state.grain, onChange: v => set({ grain: v }) });
  right.append(section('Finish', [grain.el]));

  right.append(accentSection());

  const kinds = MOTIONS[T];
  const kindSeg = segmented(kinds, state.motion[T], v => set({ motion: { ...state.motion, [T]: v } }), { small: true });
  const speed = slider({ label: 'Speed', min: 0, max: 100, step: 1, value: state.motion.speed, format: v => `${duration(v)}s`, onChange: v => set({ motion: { ...state.motion, speed: v } }) });
  const amount = slider({ label: 'Amount', min: 0, max: 100, step: 1, unit: '%', value: state.motion.amount, onChange: v => set({ motion: { ...state.motion, amount: v } }) });
  right.append(section('Motion', [kindSeg.el, speed.el, amount.el]));

  const presetSeg = segmented(CANVAS_PRESETS.map(p => [p.id, p.name]), state.canvas.preset, v => {
    const p = CANVAS_PRESETS.find(p => p.id === v);
    set({ canvas: { preset: v, w: p.w, h: p.h } }); wIn.value = p.w; hIn.value = p.h;
  }, { small: true });
  const dim = (label, key) => {
    const input = h('input', { type: 'number', min: 64, max: 8192, step: 1, value: state.canvas[key], 'aria-label': label, onChange: e => {
      const v = clamp(Math.round(+e.target.value) || 64, 64, 8192); e.target.value = v;
      set({ canvas: { ...state.canvas, preset: 'custom', [key]: v } }); presetSeg.set('custom');
    } });
    return [h('div', { class: 'field' }, h('label', {}, label), input), input];
  };
  const [wField, wIn] = dim('W', 'w'); const [hField, hIn] = dim('H', 'h');
  right.append(section('Canvas', [presetSeg.el, h('div', { class: 'dims' }, wField, h('span', { class: 'x' }, '×'), hField)], 'px'));

  let scale = 1;
  const scaleSeg = segmented([[1, '1×'], [2, '2×'], [3, '3×']], scale, v => { scale = v; }, { small: true });
  const note = T === 'mesh'
    ? 'Mesh renders on a canvas: PNG is the frame on screen, SVG is a still, Copy HTML gives a self-contained animated canvas embed.'
    : 'PNG and CSS are frozen at the frame on screen. SVG carries the motion and fills any box.';
  right.append(section('Export', [
    scaleSeg.el,
    h('div', { class: 'btn-row' },
      button('Download PNG', () => exportPNG(scale), 'primary'),
      button('Download SVG', exportSVGFile),
    ),
    h('div', { class: 'btn-row' },
      button(T === 'mesh' ? 'Copy HTML' : 'Copy SVG', copySVG),
      button('Copy CSS', copyCSS),
    ),
    h('div', { class: 'note' }, note),
  ]));
}

/** Partner accent: one brand colour washed in from a corner, over any type. */
function accentSection() {
  const ac = state.accent;
  const on = /^#[0-9A-F]{6}$/i.test(ac.color || '');
  const current = on ? ac.color : '#FC72FF';
  const apply = patch => { setSub('accent', patch); };
  const enable = toggle('Partner accent', on, v => { apply({ color: v ? current : '' }); buildRight(); });
  if (!on) return section('Accent', [enable.el, h('div', { class: 'note' }, 'Wash a partner colour in from one corner. Keep it to one accent, at the edge, away from the logo.')], 'partner');
  const color = h('input', { type: 'color', value: current, 'aria-label': 'Accent colour', onInput: e => {
    const v = e.target.value.toUpperCase(); hex.value = v; swatch.style.background = v; apply({ color: v });
  } });
  const swatch = h('span', { class: 'swatch', style: { background: current } }, color);
  const hex = h('input', { class: 'hex', value: current, spellcheck: 'false', 'aria-label': 'Accent hex', onChange: e => {
    const v = normalizeHex(e.target.value); if (!v) { e.target.value = state.accent.color; return; }
    color.value = v; swatch.style.background = v; e.target.value = v; apply({ color: v });
  } });
  hex.addEventListener('keydown', e => { if (e.key === 'Enter') hex.blur(); });
  const anchorNow = (ACCENT_ANCHORS.find(a => a[2] === ac.x && a[3] === ac.y) || [''])[0];
  const anchor = segmented(ACCENT_ANCHORS.map(a => [a[0], a[1].replace('Top ', 'T ').replace('Bottom ', 'B ')]), anchorNow, v => {
    const a = ACCENT_ANCHORS.find(x => x[0] === v); apply({ x: a[2], y: a[3] });
  }, { small: true });
  const size = slider({ label: 'Size', min: 10, max: 150, step: 1, unit: '%', value: ac.size, onChange: v => apply({ size: v }) });
  const strength = slider({ label: 'Strength', min: 0, max: 100, step: 1, unit: '%', value: ac.strength, onChange: v => apply({ strength: v }) });
  const row = h('div', { class: 'field', style: { gridTemplateColumns: 'auto auto 1fr' } }, h('label', {}, 'Colour'), swatch, hex);
  const notes = [enable.el, row, anchor.el, size.el, strength.el];
  if (state.type === 'mesh') notes.push(h('div', { class: 'note' }, 'Mesh does not take the accent. Use Curtain or a radial look for partner art.'));
  return section('Accent', notes, 'partner');
}

/** Selected mesh point: colour well + hex + reset. Rebuilt in place on selection. */
function refreshPointSection() {
  if (!pointSection) return;
  pointSection.replaceChildren();
  const i = selectedPoint, pts = state.mesh.points || [];
  if (i < 0 || i >= pts.length) {
    pointSection.append(section('Point', [h('div', { class: 'note' }, 'No point selected.')], 'mesh'));
    return;
  }
  const p = pts[i];
  const current = meshPointColor(state, p);
  const color = h('input', { type: 'color', value: current, 'aria-label': 'Point colour', onInput: e => {
    p.color = e.target.value.toUpperCase(); hex.value = p.color; swatch.style.background = p.color; set({ mesh: state.mesh });
  } });
  const swatch = h('span', { class: 'swatch', style: { background: current } }, color);
  const hex = h('input', { class: 'hex', value: current, spellcheck: 'false', 'aria-label': 'Point hex', onChange: e => {
    const v = normalizeHex(e.target.value); if (!v) { e.target.value = meshPointColor(state, p); return; }
    p.color = v; color.value = v; swatch.style.background = v; e.target.value = v; set({ mesh: state.mesh });
  } });
  hex.addEventListener('keydown', e => { if (e.key === 'Enter') hex.blur(); });
  const rampPos = slider({ label: 'Ramp position', min: 0, max: 100, step: 1, unit: '%', value: Math.round(p.t * 100), onChange: v => {
    p.t = v / 100; p.color = null; set({ mesh: state.mesh }); const c = meshPointColor(state, p); color.value = c; hex.value = c; swatch.style.background = c;
  } });
  const row = h('div', { class: 'field', style: { gridTemplateColumns: 'auto auto 1fr' } }, h('label', {}, `Point ${i + 1}`), swatch, hex);
  const reset = button('Use ramp colour', () => { p.color = null; set({ mesh: state.mesh }); refreshPointSection(); }, 'text');
  pointSection.append(section('Point', [row, rampPos.el, reset, h('div', { class: 'note' }, p.color ? 'Custom colour. Palette and mode changes will not touch it.' : 'Colour follows the ramp; mode and palette changes recolour it.')], 'mesh'));
}

// ---- Exports ---------------------------------------------------------------
const fileBase = () => `across-${state.type}-${state.mode}${state.look ? '-' + state.look : ''}`;

/** Raster the mesh at an exact pixel size (fresh WebGL context, released after). */
function meshBlob(w, hh, t, type = 'image/png') {
  return new Promise((res, rej) => {
    const c = h('canvas'); c.width = w; c.height = hh;
    let r; try { r = AcrossMesh.create(c, { preserve: true }); } catch (e) { return rej(e); }
    r.draw(meshScene(state, w, hh, t));
    c.toBlob(b => { r.destroy(); b ? res(b) : rej(new Error('PNG encode failed')); }, type);
  });
}
const blobToDataURL = blob => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });

async function exportPNG(scale) {
  toast('Rendering…');
  try {
    const w = state.canvas.w * scale, hh = state.canvas.h * scale;
    const blob = state.type === 'mesh' ? await meshBlob(w, hh, currentT()) : await renderPNG(state, { t: currentT(), scale });
    download(blob, `${fileBase()}-${w}x${hh}.png`);
    toast(`PNG saved · ${w} × ${hh}`);
  } catch (e) { toast(e.message); }
}
async function exportSVGFile() {
  let meshImage;
  if (state.type === 'mesh') meshImage = await blobToDataURL(await meshBlob(state.canvas.w, state.canvas.h, currentT()));
  const svg = renderSVG(state, { animate: true, elapsed: 0, meshImage });
  download(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${fileBase()}.svg`);
  toast(state.type === 'mesh' ? 'SVG saved (still frame; use Copy HTML for motion)' : 'SVG saved');
}
async function meshEmbedHTML() {
  const src = (await (await fetch('src/mesh.js')).text()).replace(/^export default AcrossMesh;\s*$/m, '');
  const m = state.mesh; ensureMeshPoints(state);
  const scene = {
    bg: pageColor(state), cols: m.cols, rows: m.rows, seed: m.seed, grain: +(state.grain / 100 * 0.5).toFixed(3),
    points: m.points.map(p => ({ x: p.x, y: p.y, color: meshPointColor(state, p), ph1: p.ph1, ph2: p.ph2 })),
    motion: { kind: state.motion.mesh, amount: state.motion.amount / 100, duration: duration(state.motion.speed) },
  };
  return `<div class="across-gradient" style="position:relative;overflow:hidden;aspect-ratio:${state.canvas.w}/${state.canvas.h}">
  <canvas style="position:absolute;inset:0;width:100%;height:100%;display:block" aria-hidden="true"></canvas>
</div>
<script>
(function () {
${src.trim()}
var host = document.currentScript.previousElementSibling;
AcrossMesh.mount(host.querySelector('canvas'), ${JSON.stringify(scene)});
})();
</script>`;
}
async function copySVG() {
  if (state.type === 'mesh') {
    toast(await copyText(await meshEmbedHTML()) ? 'Canvas embed copied' : 'Copy failed');
    return;
  }
  const svg = renderSVG(state, { animate: true, elapsed: 0, width: '100%', height: '100%', uid: 'across-gradient' });
  const snippet = `<div class="across-gradient" style="position:relative;overflow:hidden;aspect-ratio:${state.canvas.w}/${state.canvas.h}">\n${svg}\n</div>`;
  toast(await copyText(snippet) ? 'Inline SVG copied' : 'Copy failed');
}
async function copyCSS() {
  if (state.type === 'mesh') {
    toast(await copyText(await meshEmbedHTML()) ? 'Mesh has no CSS form; copied the canvas embed instead' : 'Copy failed');
    return;
  }
  const { css, html, note } = toCSS(state);
  const text = html ? `${html}\n\n<style>\n${css}\n</style>` : css;
  const ok = await copyText(text);
  toast(ok ? (note ? `Copied. ${note}` : (html ? 'HTML + CSS copied' : 'CSS copied')) : 'Copy failed');
}

// ---- Top bar ---------------------------------------------------------------
document.getElementById('btn-share').addEventListener('click', async () => {
  history.replaceState(null, '', '#s=' + encodeState(state));
  toast(await copyText(location.href) ? 'Link copied' : 'Copy failed');
});
document.getElementById('btn-reset').addEventListener('click', () => {
  state = startState(); selectedPoint = -1; history.replaceState(null, '', location.pathname);
  buildLeft(); buildRight(); scheduleRender();
});
document.addEventListener('keydown', e => {
  if (e.target.matches('input, textarea')) return;
  if (e.key === ' ') { e.preventDefault(); togglePlay(); }
  if (e.key === 'r' || e.key === 'R') shuffle();
  if ((e.key === 'p' || e.key === 'P') && state.type === 'mesh') togglePoints();
});

// Console API, for tuning looks in devtools and for AI agents driving a browser.
// See AGENTS.md. Everything returns plain data so it survives a JSON hop.
window.acx = {
  get state() { return state; },
  /** Type standards and presets you can pass as `look=` / `type=`. */
  looks: () => [...Object.keys(TYPE_DEFAULTS).map(t => ({ id: t, kind: 'type standard', type: t })), ...LOOKS.map(l => ({ id: l.id, name: l.name, kind: 'preset', type: l.patch.type }))],
  apply(patch) { set(patch, { rebuild: true, structural: true }); return this.describe(); },
  /** Load a look (and optionally canvas, seed, accent) the same way the ?look= link does. */
  load(query) {
    const s = stateFromQuery(typeof query === 'string' ? query : new URLSearchParams(query).toString());
    if (!s) return 'Nothing to load';
    state = s; selectedPoint = -1; buildLeft(); buildRight(); scheduleRender();
    history.replaceState(null, '', '#s=' + encodeState(state));
    return this.describe();
  },
  describe: () => ({ look: state.look, type: state.type, palette: state.palette, page: pageColor(state), canvas: [state.canvas.w, state.canvas.h], accent: state.accent.color || null }),
  /** Frozen frame as an SVG string (raster-free, scales to any size). */
  svg: () => renderSVG(state, { animate: false, t: currentT() }),
  /** Frozen frame as a PNG data URL at 1x/2x/3x. */
  async png(scale = 1) {
    const w = state.canvas.w * scale, hh = state.canvas.h * scale;
    const blob = state.type === 'mesh' ? await meshBlob(w, hh, currentT()) : await renderPNG(state, { t: currentT(), scale });
    return blobToDataURL(blob);
  },
  download: (scale = 1) => exportPNG(scale),
  css: () => toCSS(state),
  link: () => location.origin + location.pathname + '#s=' + encodeState(state),
};

// ---- Boot ------------------------------------------------------------------
buildStage();
buildLeft();
buildRight();
render();
