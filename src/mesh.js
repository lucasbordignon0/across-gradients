// True mesh gradient (control-point grid, Catmull-Rom surface, OKLab colour),
// rendered with WebGL. Self-contained so the same source can be inlined into
// the HTML embed: no imports, one export line at the bottom (stripped on embed).
const AcrossMesh = (() => {
  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  const VS = `attribute vec2 aPos;attribute vec3 aLab;varying vec3 vLab;uniform vec2 uRes;
void main(){vLab=aLab;vec2 p=aPos/uRes*2.0-1.0;gl_Position=vec4(p.x,-p.y,0.0,1.0);}`;
  const FS = `precision highp float;varying vec3 vLab;uniform float uDither;uniform float uGrain;uniform float uSeed;
vec3 oklab2lin(vec3 c){float l=c.x+0.3963377774*c.y+0.2158037573*c.z;float m=c.x-0.1055613458*c.y-0.0638541728*c.z;float s=c.x-0.0894841775*c.y-1.2914855480*c.z;l=l*l*l;m=m*m*m;s=s*s*s;return vec3(4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s);}
vec3 lin2srgb(vec3 c){c=clamp(c,0.0,1.0);return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(0.0031308,c));}
float hash(vec2 p){return fract(sin(dot(p+uSeed,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=lin2srgb(oklab2lin(vLab));float nz=hash(gl_FragCoord.xy)-0.5;c+=nz*uDither;c+=nz*uGrain*(1.0-abs(2.0*c-1.0));gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}`;

  // ---- colour -------------------------------------------------------------
  const toLin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  function hexToLab(hex) {
    const h = hex.replace('#', ''); const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    const [R, G, B] = [0, 2, 4].map(i => toLin(parseInt(v.slice(i, i + 2), 16)));
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  function hexToRgb01(hex) {
    const h = hex.replace('#', ''); const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255);
  }

  // ---- geometry -----------------------------------------------------------
  /** Catmull-Rom between b and c, with neighbours a and d. */
  const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };

  /** Sample the surface at patch (i, j), local (u, v). `points` are row-major {x, y, lab}. */
  function surface(points, cols, rows, i, j, u, v) {
    const P = (a, b) => points[clamp(b, 0, rows - 1) * cols + clamp(a, 0, cols - 1)];
    const xs = [], ys = [], L = [], A = [], B = [];
    for (let jj = -1; jj <= 2; jj++) {
      const p0 = P(i - 1, j + jj), p1 = P(i, j + jj), p2 = P(i + 1, j + jj), p3 = P(i + 2, j + jj);
      xs.push(cr(p0.x, p1.x, p2.x, p3.x, u)); ys.push(cr(p0.y, p1.y, p2.y, p3.y, u));
      L.push(cr(p0.lab[0], p1.lab[0], p2.lab[0], p3.lab[0], u));
      A.push(cr(p0.lab[1], p1.lab[1], p2.lab[1], p3.lab[1], u));
      B.push(cr(p0.lab[2], p1.lab[2], p2.lab[2], p3.lab[2], u));
    }
    return [cr(xs[0], xs[1], xs[2], xs[3], v), cr(ys[0], ys[1], ys[2], ys[3], v), cr(L[0], L[1], L[2], L[3], v), cr(A[0], A[1], A[2], A[3], v), cr(B[0], B[1], B[2], B[3], v)];
  }

  /** Grid curves (for the editor overlay): arrays of [x, y] polylines, rows then columns. */
  function gridCurves(points, cols, rows, S = 12) {
    const out = [];
    for (let j = 0; j < rows; j++) {
      const line = [];
      for (let i = 0; i < cols - 1; i++) for (let a = 0; a <= S; a++) { const s = surface(points, cols, rows, i, Math.min(j, rows - 2), a / S, j === rows - 1 ? 1 : 0); line.push([s[0], s[1]]); }
      out.push(line);
    }
    for (let i = 0; i < cols; i++) {
      const line = [];
      for (let j = 0; j < rows - 1; j++) for (let b = 0; b <= S; b++) { const s = surface(points, cols, rows, Math.min(i, cols - 2), j, i === cols - 1 ? 1 : 0, b / S); line.push([s[0], s[1]]); }
      out.push(line);
    }
    return out;
  }

  // ---- renderer -----------------------------------------------------------
  function create(canvas, { preserve = false } = {}) {
    const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: preserve, premultipliedAlpha: false, alpha: false });
    if (!gl) throw new Error('WebGL is not available');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const aPos = gl.getAttribLocation(prog, 'aPos'), aLab = gl.getAttribLocation(prog, 'aLab');
    const uRes = gl.getUniformLocation(prog, 'uRes'), uDither = gl.getUniformLocation(prog, 'uDither'), uGrain = gl.getUniformLocation(prog, 'uGrain'), uSeed = gl.getUniformLocation(prog, 'uSeed');
    const vb = gl.createBuffer(), ib = gl.createBuffer();
    let indexKey = '', indexCount = 0, verts = null;

    function ensureIndices(cols, rows, S) {
      const key = `${cols}x${rows}x${S}`; if (key === indexKey) return;
      const per = (S + 1) * (S + 1), patches = (cols - 1) * (rows - 1);
      const idx = new Uint32Array(patches * S * S * 6); let k = 0;
      for (let p = 0; p < patches; p++) {
        const base = p * per;
        for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
          const o = base + b * (S + 1) + a;
          idx[k++] = o; idx[k++] = o + 1; idx[k++] = o + S + 1;
          idx[k++] = o + 1; idx[k++] = o + S + 2; idx[k++] = o + S + 1;
        }
      }
      gl.getExtension('OES_element_index_uint');
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      indexKey = key; indexCount = idx.length; verts = new Float32Array(patches * per * 5);
    }

    /**
     * points: row-major [{x, y, lab}] in canvas pixels. bg: [r,g,b] 0..1.
     * dither ~0.02 breaks banding; grain 0..1 is visible texture.
     */
    function draw({ cols, rows, points, bg = [0, 0, 0], dither = 0.02, grain = 0, seed = 1, S = 16 }) {
      const W = canvas.width, H = canvas.height;
      gl.viewport(0, 0, W, H);
      gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
      ensureIndices(cols, rows, S);
      let k = 0;
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++)
        for (let b = 0; b <= S; b++) for (let a = 0; a <= S; a++) {
          const s = surface(points, cols, rows, i, j, a / S, b / S);
          verts[k++] = s[0]; verts[k++] = s[1]; verts[k++] = s[2]; verts[k++] = s[3]; verts[k++] = s[4];
        }
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(aLab); gl.vertexAttribPointer(aLab, 3, gl.FLOAT, false, 20, 8);
      gl.uniform2f(uRes, W, H); gl.uniform1f(uDither, dither); gl.uniform1f(uGrain, grain); gl.uniform1f(uSeed, seed);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_INT, 0);
    }
    function destroy() { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    return { gl, draw, destroy, canvas };
  }

  /**
   * Resolve a scene {W, H, cols, rows, points: [{x%, y%, color, ph1, ph2}], motion: {kind, amount, t}}
   * into pixel points with lab colours, with motion applied at loop time t (0..1).
   */
  function resolve(scene, { ghost = true } = {}) {
    const { W, H, cols, rows, points, motion } = scene;
    const a = (motion && motion.amount) || 0, t = (motion && motion.t) || 0, kind = motion && motion.kind;
    const cx = W / 2, cy = H / 2;
    const rot = kind === 'swirl' ? a * 10 * Math.sin(TAU * t) * Math.PI / 180 : 0;
    const sc = kind === 'breathe' ? 1 + a * 0.12 * Math.sin(TAU * t) : 1;
    const pts = points.map(p => {
      let x = W * p.x / 100, y = H * p.y / 100;
      if (kind === 'drift') { x += a * 0.09 * W * Math.sin(TAU * (t + p.ph1)); y += a * 0.09 * H * Math.sin(TAU * (t + p.ph2)); }
      if (rot || sc !== 1) { const dx = x - cx, dy = y - cy; x = cx + (dx * Math.cos(rot) - dy * Math.sin(rot)) * sc; y = cy + (dx * Math.sin(rot) + dy * Math.cos(rot)) * sc; }
      return { x, y, lab: hexToLab(p.color) };
    });
    if (!ghost) return { points: pts, cols, rows };
    // Ghost ring: one extra row/column extrapolated past the edge points so the
    // surface always covers the canvas even when boundary curves bow inward.
    const C = cols + 2, R = rows + 2, out = new Array(C * R);
    const at = (i, j) => pts[clamp(j, 0, rows - 1) * cols + clamp(i, 0, cols - 1)];
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      const ii = i - 1, jj = j - 1;
      const e = at(ii, jj);
      const di = ii < 0 ? -1 : ii > cols - 1 ? 1 : 0, dj = jj < 0 ? -1 : jj > rows - 1 ? 1 : 0;
      if (!di && !dj) { out[j * C + i] = e; continue; }
      const inner = at(ii - di, jj - dj);
      const k = 0.9;
      out[j * C + i] = { x: e.x + (e.x - inner.x) * k + di * W * 0.08, y: e.y + (e.y - inner.y) * k + dj * H * 0.08, lab: e.lab };
    }
    return { points: out, cols: C, rows: R };
  }

  /** Mount an animated embed on a canvas. Used by the exported HTML. */
  function mount(canvas, scene) {
    const r = create(canvas);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const fit = () => { const b = canvas.getBoundingClientRect(); canvas.width = Math.max(2, Math.round(b.width * dpr)); canvas.height = Math.max(2, Math.round(b.height * dpr)); };
    fit(); new ResizeObserver(fit).observe(canvas);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    const frame = () => {
      const t = reduce || !scene.motion || scene.motion.kind === 'none' ? 0 : ((performance.now() - start) / 1000 / scene.motion.duration) % 1;
      const W = canvas.width, H = canvas.height;
      const g = resolve({ W, H, cols: scene.cols, rows: scene.rows, points: scene.points, motion: { ...scene.motion, t } });
      r.draw({ cols: g.cols, rows: g.rows, points: g.points, bg: hexToRgb01(scene.bg), dither: 0.02, grain: scene.grain, seed: scene.seed });
      if (!reduce && scene.motion && scene.motion.kind !== 'none') requestAnimationFrame(frame);
    };
    frame();
    return r;
  }

  return { create, resolve, mount, surface, gridCurves, hexToLab, hexToRgb01 };
})();
export default AcrossMesh;
