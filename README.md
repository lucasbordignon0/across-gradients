# Across Gradients

A small gradient builder for the Across brand. Pick a gradient type, tune it,
give it motion, and export it as a PNG, an animated SVG, an inline HTML element
or a plain CSS rule.

No build step. Any static server works:

```bash
npx --yes http-server -p 8093 -c-1 .
```

**AI agents:** read [AGENTS.md](AGENTS.md). It has recipe links
(`?type=curtain&size=og`), the `window.acx` export API and the 2026
brand rules, so an agent can get an on-brand image without tuning anything.

## What it does

- **Types** — Curtain (the 2026 look: a neon mint field with a few soft
  grey-mint columns that lean, taper and fade along their length; Columns,
  Mint, Bow, Softness, Lean, Twist, Seed), Radial (the `radial-gradient(54.48% 45.4% …)` the site uses),
  Linear, Mesh (a real control-point mesh), Flow (warped sheets) and Stripes
  (the duplicated-and-offset rows from the social artwork, with a Mirror option
  for the two-stack ribbon).
- **Palette** — Neon (the 2026 two-tone, `#60FFDA` → `#B5D6CE`), Glow
  (high-key mint with a white heart), the Across stops and four variations in
  the same aqua family. Stops are editable (colour, position, add/remove). The
  page is always the ramp's edge colour (`#D6E2E0` / `#08201A` with the Across
  palette), so every type melts into its page; switching mode flips the stop
  order. Spread and Offset stretch/shift all stops at
  once and clip like CSS does. A ramp strip shows the resolved gradient.
- **Blend** — stops are interpolated in OKLCH (perceptual, keeps chroma; sRGB is
  available for exact parity with hand-written CSS) and eased with Smoothing so
  transitions never band. Every frame is dithered with tiled noise to break
  8-bit steps on slow ramps; Grain adds visible texture on top.
- **Mesh** — a grid of control points (2–6 × 2–6) on a Catmull-Rom surface,
  colours interpolated in OKLab on the GPU. Drag points on the canvas; click one
  to give it its own colour or move it along the ramp. Jitter roughs up the grid,
  Contrast sets how far toward the core colour the mesh reaches, Seed rerolls.
  Points (P) hides the editor overlay. Rendered with WebGL (`src/mesh.js`), so
  the PNG is a canvas raster, the SVG is a still, and Copy HTML gives a
  self-contained animated `<canvas>` embed with the renderer inlined.
- **Flow** — long, warped, blurred sheets sharing one flow direction over a soft
  directional wash, blended multiply (light) or screen (dark). Warp, Wash, Blur,
  Size, Sheets, Seed and Blend are all exposed; Shuffle (R) rerolls the layout.
- **Type standards** — picking a type loads its standard: palette, shape,
  spread/offset and motion (Curtain: Neon, 7 columns; Radial and Linear: Across;
  Flow and Mesh: Glow). Every type opens still; motion is opt-in. Canvas and
  accent carry over. Curtain is Neon only: no palette
  chips, the stops stay editable. Radial and Linear have a Blur slider that melts
  the stop transitions.
- **Presets** — whole-scene recipes on top of the standards (`LOOKS` in
  `src/state.js`). Empty for now; the panel shows up once there are some. The
  old looks (Veil, Glow, Halo, Horizon, Current, Wash, Ribbon, Ledger, Core,
  Aurora, Dusk) are retired; their ids still load, mapped to their type's
  standard, so old links don't break.
- **Accent** — wash one partner colour in from a corner (all types but Mesh),
  for partner stories.
- **Motion** — type-specific movements (sway, drift, breathe, pulse, rotate,
  sweep, shift, spin, swirl, slide, wave, fan) with Speed (loop length) and
  Amount. Space pauses the preview.
- **Canvas** — OG (1200×630), 16:9, √2, 4:3, 1:1, 9:16 or custom pixel size.
- **Links** — `?type=radial&size=og&seed=9&accent=FC72FF&anchor=tr&still=1`
  loads a recipe; Copy link gives a `#s=` hash with the full state.
- **Export**
  - *Download PNG* — the frame currently on screen, at 1×/2×/3×.
  - *Download SVG* — animated, self-contained, no JS. Works as `<img src>` or inline.
  - *Copy SVG* — an inline `<div>` + `<svg>` snippet that fills any box
    (`preserveAspectRatio="xMidYMid slice"`) and honours `prefers-reduced-motion`.
  - *Copy CSS* — a static `background` rule for Curtain/Radial/Linear (with the accent as a layer), or a div-based
    HTML + CSS element for Mesh/Stripes.
- **Copy link** — the whole state lives in the URL hash.

## How it renders

One SVG renderer drives everything. The live preview is the same SVG with CSS
keyframes generated from the motion functions; the PNG is that SVG frozen at a
point in the loop and rasterised through a canvas; the embed is the SVG again.
So what you see is what you export.

## Structure

```
index.html      shell
AGENTS.md       guide for AI agents: recipes, link params, acx API, brand rules
llms.txt        pointer to AGENTS.md for crawlers and agents
styles.css      UI tokens (dapp light theme) + Sombra-style scrubbable rows
src/color.js    OKLCH math, stop expansion / smoothing
src/state.js    palettes, type standards, presets, stop resolution, curtain layout, URL state
src/render.js   scene -> SVG (animated or frozen), PNG raster
src/mesh.js     WebGL mesh gradient (also inlined into the HTML embed)
src/css.js      scene -> static CSS / HTML translation
src/ui.js       DOM helpers, slider, segmented control, toast, clipboard
src/main.js     panels, stage, exports
```
