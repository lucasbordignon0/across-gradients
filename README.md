# Across Gradients

A small gradient builder for the Across brand. Pick a gradient type, tune it,
give it motion, and export it as a PNG, an animated SVG, an inline HTML element
or a plain CSS rule.

No build step. Any static server works:

```bash
npx --yes http-server -p 8093 -c-1 .
```

## What it does

- **Types** — Radial (the `radial-gradient(54.48% 45.4% …)` the site uses),
  Linear, Mesh (a real control-point mesh), Flow (warped sheets) and Stripes
  (the duplicated-and-offset rows from the social artwork, with a Mirror option
  for the two-stack ribbon).
- **Palette** — the Across stops plus four variations in the same aqua family.
  Stops are editable (colour, position, add/remove). Light mode sits on
  `#D6E2E0`, dark mode on `#08201A`; switching mode flips the stop order so the
  edge always melts into the page. Spread and Offset stretch/shift all stops at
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
- **Looks** — eight scene presets modelled on the reference images.
- **Motion** — type-specific movements (drift, pulse, rotate, sweep, shift,
  spin, swirl, slide, wave, fan) with Speed (loop length) and Amount.
  Space pauses the preview.
- **Canvas** — 16:9, √2, 4:3, 1:1, 9:16 or custom pixel size.
- **Export**
  - *Download PNG* — the frame currently on screen, at 1×/2×/3×.
  - *Download SVG* — animated, self-contained, no JS. Works as `<img src>` or inline.
  - *Copy SVG* — an inline `<div>` + `<svg>` snippet that fills any box
    (`preserveAspectRatio="xMidYMid slice"`) and honours `prefers-reduced-motion`.
  - *Copy CSS* — a static `background` rule for Radial/Linear, or a div-based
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
styles.css      UI tokens (dapp light theme) + Sombra-style scrubbable rows
src/color.js    OKLCH math, stop expansion / smoothing
src/state.js    palettes, looks, defaults, stop resolution, URL state
src/render.js   scene -> SVG (animated or frozen), PNG raster
src/mesh.js     WebGL mesh gradient (also inlined into the HTML embed)
src/css.js      scene -> static CSS / HTML translation
src/ui.js       DOM helpers, slider, segmented control, toast, clipboard
src/main.js     panels, stage, exports
```
