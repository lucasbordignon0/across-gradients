// Small DOM helpers and the control primitives used by both panels.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function section(title, body, hint) {
  const head = h('div', { class: 'section-head' }, h('span', { class: 'section-title' }, title), hint ? h('span', { class: 'section-hint' }, hint) : null);
  return h('div', { class: 'section' }, head, h('div', { class: 'section-body' + (body.grid ? ' grid2' : '') }, ...(body.grid ? body.items : body)));
}

/**
 * Scrubbable row: the whole pill is the track. Drag anywhere to scrub, click
 * the value to type. Mirrors sombra.design's control.
 */
export function slider({ label, min, max, step = 1, value, unit = '', decimals, onChange, format }) {
  const dec = decimals ?? (String(step).includes('.') ? String(step).split('.')[1].length : 0);
  const fmt = format || (v => `${Number(v).toFixed(dec)}${unit}`);

  const range = h('input', { type: 'range', class: 'row-range', min, max, step, value, 'aria-label': label });
  const num = h('input', { type: 'number', class: 'row-num', min, max, step, value, 'aria-label': `${label} value`, tabindex: '-1' });
  const fmtEl = h('span', { class: 'row-fmt' });
  const row = h('div', { class: 'row' },
    h('span', { class: 'row-surface', 'aria-hidden': 'true' }),
    h('span', { class: 'row-marker', 'aria-hidden': 'true' }),
    h('label', { class: 'row-label' }, label),
    range,
    h('div', { class: 'row-value' }, num, fmtEl),
  );

  const paint = v => {
    row.style.setProperty('--p', `${((v - min) / (max - min)) * 100}%`);
    fmtEl.textContent = fmt(v);
  };
  const commit = (v, fire = true) => {
    v = Math.min(max, Math.max(min, Number.isFinite(+v) ? +v : min));
    range.value = v; num.value = v; paint(v);
    if (fire) onChange(v);
  };

  range.addEventListener('input', () => commit(range.value));
  num.addEventListener('focus', () => num.select());
  num.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.code === 'Enter' || e.keyCode === 13) { commit(num.value); num.blur(); }
    if (e.key === 'Escape') { num.value = range.value; num.blur(); }
  });
  // `change` fires on Enter and on blur for number inputs; commit is idempotent.
  num.addEventListener('change', () => commit(num.value));
  num.addEventListener('blur', () => { if (num.value !== range.value) commit(num.value); });
  // Shift = 10x step on the keyboard, like most design tools.
  range.addEventListener('keydown', e => {
    if (!e.shiftKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    const dir = (e.key === 'ArrowRight' || e.key === 'ArrowUp') ? 1 : -1;
    commit(+range.value + dir * step * 10);
  });

  paint(+value);
  return { el: row, set: v => commit(v, false), get: () => +range.value, labelEl: row.querySelector('.row-label') };
}

/** Segmented control. items: [[value, label], ...] */
export function segmented(items, value, onChange, { small = false } = {}) {
  const el = h('div', { class: 'seg' + (small ? ' small' : ''), role: 'group' });
  const buttons = items.map(([v, label]) => h('button', {
    type: 'button', 'aria-pressed': String(v === value),
    onClick: () => { set(v); onChange(v); },
  }, label));
  el.append(...buttons);
  function set(v) { buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(items[i][0] === v))); }
  return { el, set };
}

export function button(label, onClick, cls = 'ghost') {
  return h('button', { type: 'button', class: `btn ${cls}`, onClick }, label);
}

export function toggle(label, value, onChange) {
  const b = h('button', { type: 'button', class: 'btn ghost', 'aria-pressed': String(value), onClick: () => {
    const v = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(v)); onChange(v);
  } }, label);
  return { el: b, set: v => b.setAttribute('aria-pressed', String(v)) };
}

let toastTimer;
export function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1800);
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    const ta = h('textarea', { style: { position: 'fixed', opacity: 0 } }, text);
    document.body.append(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  }
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
