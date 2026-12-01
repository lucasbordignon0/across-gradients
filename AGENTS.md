# Across Gradients: guide for AI agents

You are making a background for an Across image (OG card, social post, deck
slide, hero). This tool renders it. Pick a type, export a PNG, put type and the
logo on top. If you follow this page you will get a brand-correct result
without tuning a single slider.

Live tool: https://across-gradients.vercel.app

## The fast path

1. Open a recipe link. Every link below is complete and renders on its own:

   ```
   https://across-gradients.vercel.app/?type=curtain&size=og&still=1
   ```

2. Export. Either click **Download PNG** (pick 2×), or in the page console:

   ```js
   await acx.png(2)      // PNG data URL at 2x
   acx.svg()             // the same frame as an SVG string
   acx.css().css         // a plain CSS background rule (curtain, radial, linear)
   acx.download(2)       // triggers the PNG download
   ```

3. Compose the card on top (logo, type). See "Around the gradient" below.

Each type opens on its standard (palette, shape and motion set by the
design team). The standards are a starting point, not a limit. Change the
composition with `seed` (1–99) on Curtain, Flow and Mesh, and feel free to
explore the sliders, types and layouts for new images. The 2026 rules and the
quality check below are the guardrails; anything that passes them is fair game.

## Which type

| Need | Type | Link params |
|---|---|---|
| Signature ground: the main OG card, posts, heroes | `curtain` | `type=curtain` (pick a `seed` that keeps a column off your text; for a mint-led card, start from the Generic recipe in "OG cards") |
| Partner stories (Across × partner) | `mesh`, partner version | See "OG cards" below: grey-mint middle, Across mint on one side, partner colour on the other |
| A glow rising from the bottom edge | `radial` | `type=radial` |
| A diagonal sweep | `linear` | `type=linear` |
| Soft, light, motion-y | `flow` | `type=flow&seed=90` |
| Organic colour field | `mesh` | `type=mesh` |
| Developer surfaces (docs, dashboard) | **no gradient** | flat `#151518`, ink `#E0F3FF` |

Curtain is Neon only. Radial and Linear use the Across palette with its dark
core pushed off the bottom edge; keep it there (don't move the centre up).

Presets (named recipes on top of these) will be listed by `acx.looks()` and
load with `look=<id>`. The old looks (`veil`, `glow`, `halo`, `horizon`,
`current`, `wash`, `ribbon`, `ledger`, `core`, `aurora`, `dusk`) are retired;
their ids still load but open their type's standard.

Different types, one palette family. In a set of cards (all OG images for a
site, a campaign), give each kind of card its own type so they're easy to tell
apart. Keep it stable: every chain page uses the same type.

## Link parameters

| Param | Values | Notes |
|---|---|---|
| `type` | `curtain` `radial` `linear` `mesh` `flow` `stripes` | Loads that type's standard, palette included |
| `look` | a preset id, or a type id | Same as `type` for type ids; retired look ids map to their type |
| `size` | `og` (1200×630) `wide` (1920×1080) `sheet` `slide` `square` (1200×1200) `story` (1080×1920) | |
| `w`, `h` | pixels, 64–8192 | Custom size; overrides `size` |
| `seed` | 1–99 | Rerolls curtain, flow and mesh layouts |
| `mint` | 10–90 | Curtain only: the Mint slider. Default 31 |
| `accent` | hex without `#`, e.g. `FC72FF` | Partner colour. On curtain it's one more leaning column of light fading from the anchor corner; on other types a corner wash |
| `anchor` | `tr` `tl` `br` `bl` | Accent corner, default `tr` |
| `palette` | `neon` `glow` `across` `aqua` `deep` `mint` `mono` | Overrides the type's palette (ignored on curtain). Rarely needed |
| `grain` | 0–100 | Default 3. Keep it at 0–4 |
| `still` | `1` | Turns motion off (exports are still frames anyway) |

The `#s=…` hash from **Copy link** wins over these. In the console,
`acx.load('type=flow&size=square&seed=9')` takes the same string, and
`acx.looks()` lists the type standards and presets.

## The 2026 rules

These come from the Across Brand Evolution 2026 board, which is the standard.

1. **High-key.** Light images stay in the mint and grey-mint range. Nothing
   darker than aqua 500 `#60D5B9` anywhere near the middle. The Radial and
   Linear standards keep the Across palette's dark core at the very edge; a
   dark blob behind the logo or type is the most common way these go wrong.
2. **Two tones lead.** Neon mint `#60FFDA` and grey-mint `#B5D6CE` (or Mist
   `#D6E2E0`). Keep the curtain's Mint at its standard; a card that is
   mostly grey with mint only in the corners looks unfinished.
3. **One accent, at the edge.** A partner colour only comes in from one edge or
   corner, never as a full background, never behind the logo, never two
   partner colours at once. For partner stories use the partner mesh (see "OG
   cards"), not a partner-coloured column on Curtain; that combination was
   tried and rejected. As a corner wash on other types, use strength 60–70
   (lower and warm colours go muddy over mint).
4. **Grain 0–4.** More turns into mush once an OG image is recompressed.
5. **Export at 2×.** If the destination needs JPEG, use quality ≥ 90. Low
   quality JPEG steps soft bands into visible blocks.
6. **Melt, don't frame.** The page colour is the ramp's edge, so gradients
   never end in a hard line. Don't add vignettes, borders or drop shadows.

## Around the gradient

The gradient is the ground. These keep the card on brand:

- **Type.** Supreme only. No serif: IvyPresto is an Adobe Fonts (Typekit)
  font, so it stays out of generated images. Statements ("Bridge to Base",
  "12 seconds") in Supreme 500–600 with tight tracking (-3% to -4.5%). Small
  labels: Supreme, uppercase, tracked +4–8%. Size and weight contrast does the
  work a second typeface would.
- **Ink.** Near Black `#151518` on light grounds; Bright Gray `#E0F3FF` on
  `#151518`. Don't use pure black or grey text on mint.
- **Logo.** The full Across logo (mark + wordmark) in Near Black on light. In a
  lockup with a section name ("Docs", "Business") the mark alone plus a thin
  divider is cleaner than the full logo plus a second word.
- **Centring.** Centre the whole lockup optically. Do not pin the divider to
  the card's centre line: the group ends up visibly off to one side.
- **Glass.** Pills and cards on top (route, token pairs) are white at 60%
  with a 2px white 85% inner stroke and no shadow. Keep them off the brightest
  band. Secondary text inside them (a chain name) is ink at 70%.
- **Icons.** Use the dapp's own assets. A token with its chain is drawn like
  the dapp's `TokenAndChainLogo`: the token is masked with
  `assets/icons/token-chain-mask.svg` and the chain badge (14/32 of the token,
  offset -1/32) sits in the notch. No white ring around the badge. Route
  arrows are `assets/icons/arrow-right.svg`. Chain logos come from
  `assets/chain-logos`.
- **Let the content lead.** On cards with content (a route, a chain, a
  transfer), the content is the biggest thing and the logo is the sign-off:
  72px tall, bottom centre, 56px from the bottom edge on 1200×630. Smaller
  than that and it disappears in a feed.
- **Show the real card.** When comparing grounds, always judge them with the
  card's logo, type and icons on top. A bare gradient tells you nothing about
  whether the card works.
- **Refine, don't replace.** When improving an existing card, keep its
  structure (what's on it and in what order) and refine type, spacing and
  assets inside it. New structures are welcome as separate options, shown
  next to the current card, not swapped in for it.
- **Safe area.** On 1200×630 keep logo and text inside the middle 1000×470.
  Social crops eat the edges.

## OG cards

The Across link previews, one type per kind of card. These are the current
picks from the design team: start here, and treat the layout notes as the
structure to keep, not as pixel specs you can't touch.

| Card | Ground | Layout |
|---|---|---|
| Generic (across.to) | Curtain, mint-led (link below) | Full logo centred, nothing else |
| Route link | `?type=mesh&size=og` | Two fixed-size white glass pills centred as a pair (masked token + chain, symbol, chain name in ink at 70%), the dapp arrow in its own gap between them, logo signs off at the bottom |
| Chain page | `?type=radial&size=og` | "Bridge to [chain logo] Base" as one centred line, logo signs off at the bottom |
| Business | `?type=stripes&size=og` | Mark + thin divider + "Business", centred as a group |
| Transfer share | `?type=mesh&size=square` | Centred column: logo, "TRANSFER FILLED IN", "12 seconds" as the hero, then the route as two named chain pills |
| Uniswap / MetaMask story | Partner mesh (links below) | Full logo + divider + partner mark, centred as a group |
| docs / dashboard | Flat `#151518`, no gradient | Mark + divider + word in `#E0F3FF`, centred as a group |

Generic, the mint-led Curtain (8 bowed columns, Mint 64, spread 81, seed 85).
The default Curtain reads mostly grey; this one leads with neon mint:

```
https://across-gradients.vercel.app/#s=eyJ0eXBlIjoiY3VydGFpbiIsIm1vZGUiOiJsaWdodCIsInBhbGV0dGUiOiJuZW9uIiwicmV2ZXJzZSI6ZmFsc2UsInN0b3BzIjpbeyJjb2xvciI6IiM2MEZGREEiLCJwb3MiOjB9LHsiY29sb3IiOiIjNkNGOUQ4IiwicG9zIjozMH0seyJjb2xvciI6IiM4RkU4RDMiLCJwb3MiOjYyfSx7ImNvbG9yIjoiI0I1RDZDRSIsInBvcyI6MTAwfV0sInNwcmVhZCI6ODEsIm9mZnNldCI6MCwiaW50ZXJwIjoib2tsY2giLCJzbW9vdGgiOjUwLCJncmFpbiI6MywiY2FudmFzIjp7InByZXNldCI6Im9nIiwidyI6MTIwMCwiaCI6NjMwfSwiY3VydGFpbiI6eyJiYW5kcyI6OCwid2lkdGgiOjEwMCwic29mdCI6NDIsImxlYW4iOjAuNSwidHdpc3QiOjg4LCJ3b2JibGUiOjkxLCJiYWxhbmNlIjo2NCwic2VlZCI6ODV9LCJyYWRpYWwiOnsiY3giOjUwLCJjeSI6MTUwLCJyeCI6MTAxLCJyeSI6MTQzLCJyb3QiOjAsImJsdXIiOjB9LCJsaW5lYXIiOnsiYW5nbGUiOjEwNywibGVuZ3RoIjoxODksImJsdXIiOjB9LCJtZXNoIjp7ImNvbHMiOjYsInJvd3MiOjQsImppdHRlciI6MTAwLCJjb250cmFzdCI6ODMsInNlZWQiOjEzLCJwb2ludHMiOlt7IngiOjAsInkiOjAsInQiOjAuNDUzLCJjb2xvciI6bnVsbCwicGgxIjowLjc5MywicGgyIjowLjY4NX0seyJ4IjoxNC4zNywieSI6MCwidCI6MC41NDksImNvbG9yIjpudWxsLCJwaDEiOjAuOTM3LCJwaDIiOjAuMDM1fSx7IngiOjMxLjU0LCJ5IjowLCJ0IjowLjU1OSwiY29sb3IiOm51bGwsInBoMSI6MC4xNDksInBoMiI6MC41MDZ9LHsieCI6NjUuOTYsInkiOjAsInQiOjAuNjM5LCJjb2xvciI6bnVsbCwicGgxIjowLjg0OSwicGgyIjowLjQ2NH0seyJ4Ijo3OC42NSwieSI6MCwidCI6MC43MTYsImNvbG9yIjpudWxsLCJwaDEiOjAuMDY0LCJwaDIiOjAuNDc3fSx7IngiOjEwMCwieSI6MCwidCI6MSwiY29sb3IiOm51bGwsInBoMSI6MC4yNjQsInBoMiI6MC4yNTN9LHsieCI6MCwieSI6MjguNjksInQiOjAuMjY4LCJjb2xvciI6bnVsbCwicGgxIjowLjk2OCwicGgyIjowLjk2MX0seyJ4Ijo5LjEzLCJ5Ijo1Mi4wNywidCI6MC40NzEsImNvbG9yIjpudWxsLCJwaDEiOjAuMjU3LCJwaDIiOjAuMTk2fSx7IngiOjM3LjkxLCJ5IjoyOS45NywidCI6MC40NDMsImNvbG9yIjpudWxsLCJwaDEiOjAuNzQyLCJwaDIiOjAuMjE5fSx7IngiOjU3LjEzLCJ5IjozMi4yOCwidCI6MC42NDIsImNvbG9yIjpudWxsLCJwaDEiOjAuNjYsInBoMiI6MC4yNjV9LHsieCI6ODIuNTMsInkiOjEzLjY3LCJ0IjowLjkxMiwiY29sb3IiOm51bGwsInBoMSI6MC43MjcsInBoMiI6MC41OTd9LHsieCI6MTAwLCJ5Ijo0NS4wMywidCI6MC45MTgsImNvbG9yIjpudWxsLCJwaDEiOjEsInBoMiI6MC43Mn0seyJ4IjowLCJ5Ijo3OC4xMSwidCI6MC4xMzksImNvbG9yIjpudWxsLCJwaDEiOjAuMzA5LCJwaDIiOjAuOTYzfSx7IngiOjMwLjgyLCJ5Ijo2OS4xNiwidCI6MC4wNzcsImNvbG9yIjpudWxsLCJwaDEiOjAuODQ3LCJwaDIiOjAuNzE3fSx7IngiOjQ5LjMyLCJ5Ijo2OC41OCwidCI6MC40LCJjb2xvciI6bnVsbCwicGgxIjowLjgwNywicGgyIjowLjU4OX0seyJ4Ijo1OC41NywieSI6NjguMDgsInQiOjAuNDAxLCJjb2xvciI6bnVsbCwicGgxIjowLjEzNSwicGgyIjowLjQ3MX0seyJ4Ijo5MS4zNCwieSI6NDguODgsInQiOjAuNDg2LCJjb2xvciI6bnVsbCwicGgxIjowLjA5NywicGgyIjowLjMyNn0seyJ4IjoxMDAsInkiOjYyLjg3LCJ0IjowLjc4MywiY29sb3IiOm51bGwsInBoMSI6MC42NjcsInBoMiI6MC43NjN9LHsieCI6MCwieSI6MTAwLCJ0IjowLjAzNCwiY29sb3IiOm51bGwsInBoMSI6MC43NTksInBoMiI6MC43NDV9LHsieCI6MjcuMzcsInkiOjEwMCwidCI6MCwiY29sb3IiOm51bGwsInBoMSI6MC4wNCwicGgyIjowLjkzMX0seyJ4Ijo0MC40OSwieSI6MTAwLCJ0IjowLjMyOSwiY29sb3IiOm51bGwsInBoMSI6MC4xNTgsInBoMiI6MC45MDd9LHsieCI6NTIuNTMsInkiOjEwMCwidCI6MC4zNjcsImNvbG9yIjpudWxsLCJwaDEiOjAuMjIzLCJwaDIiOjAuNTMxfSx7IngiOjczLjQ0LCJ5IjoxMDAsInQiOjAuNTksImNvbG9yIjpudWxsLCJwaDEiOjAuNTY5LCJwaDIiOjAuMjI2fSx7IngiOjEwMCwieSI6MTAwLCJ0IjowLjcxNCwiY29sb3IiOm51bGwsInBoMSI6MC44OSwicGgyIjowLjc1M31dLCJrZXkiOiI2eDR4MTAweDEzIn0sImZsb3ciOnsiY291bnQiOjYsInNpemUiOjExNiwiYmx1ciI6NTIsIndhcnAiOjI5LCJ3YXNoIjo1MCwic2VlZCI6OTAsImJsZW5kIjoiYXV0byJ9LCJzdHJpcGVzIjp7ImNvdW50Ijo1Niwicm93SCI6OS4zLCJkeSI6Ny40LCJkeCI6My4xNSwicm90IjoxNywieCI6MzAsInkiOi0zMy41LCJsZW5ndGgiOjcxLCJvcGFjaXR5IjoxMDAsImZsaXAiOnRydWUsIm1pcnJvciI6dHJ1ZX0sImFjY2VudCI6eyJjb2xvciI6IiIsIngiOjkyLCJ5Ijo4LCJzaXplIjo2MCwic3RyZW5ndGgiOjY1fSwibW90aW9uIjp7ImN1cnRhaW4iOiJub25lIiwicmFkaWFsIjoibm9uZSIsImxpbmVhciI6Im5vbmUiLCJtZXNoIjoibm9uZSIsImZsb3ciOiJub25lIiwic3RyaXBlcyI6Im5vbmUiLCJzcGVlZCI6MzAsImFtb3VudCI6NTB9LCJsb29rIjpudWxsfQ
```

Partner mesh: the Mesh standard with grey-mint through the middle, Across mint
on the left and the partner colour down the right edge. Uniswap pink:

```
https://across-gradients.vercel.app/#s=eyJ0eXBlIjoibWVzaCIsIm1vZGUiOiJsaWdodCIsInBhbGV0dGUiOiJnbG93IiwicmV2ZXJzZSI6ZmFsc2UsInN0b3BzIjpbeyJjb2xvciI6IiNGM0Y3RjciLCJwb3MiOjB9LHsiY29sb3IiOiIjQkRGQ0VEIiwicG9zIjoyNH0seyJjb2xvciI6IiM2Q0Y5RDgiLCJwb3MiOjU2fSx7ImNvbG9yIjoiIzYyRTlDOCIsInBvcyI6ODB9LHsiY29sb3IiOiIjNEZDRkIwIiwicG9zIjoxMDB9XSwic3ByZWFkIjoxMDAsIm9mZnNldCI6LTQsImludGVycCI6Im9rbGNoIiwic21vb3RoIjo1MCwiZ3JhaW4iOjMsImNhbnZhcyI6eyJwcmVzZXQiOiJjdXN0b20iLCJ3IjoxMjAwLCJoIjo2MzB9LCJjdXJ0YWluIjp7ImJhbmRzIjo3LCJ3aWR0aCI6MTAwLCJzb2Z0IjozMCwibGVhbiI6MSwidHdpc3QiOjg3LCJ3b2JibGUiOjI1LCJiYWxhbmNlIjozMSwic2VlZCI6NzJ9LCJyYWRpYWwiOnsiY3giOjUwLCJjeSI6MTUwLCJyeCI6MTAxLCJyeSI6MTQzLCJyb3QiOjAsImJsdXIiOjB9LCJsaW5lYXIiOnsiYW5nbGUiOjEwNywibGVuZ3RoIjoxODksImJsdXIiOjB9LCJtZXNoIjp7ImNvbHMiOjYsInJvd3MiOjQsImppdHRlciI6MTAwLCJjb250cmFzdCI6ODMsInNlZWQiOjEzLCJwb2ludHMiOlt7IngiOjAsInkiOjAsInQiOjAuNDUzLCJjb2xvciI6bnVsbCwicGgxIjowLjc5MywicGgyIjowLjY4NX0seyJ4IjoxNC4zNywieSI6MCwidCI6MC41NDksImNvbG9yIjpudWxsLCJwaDEiOjAuOTM3LCJwaDIiOjAuMDM1fSx7IngiOjMxLjU0LCJ5IjowLCJ0IjowLjU1OSwiY29sb3IiOm51bGwsInBoMSI6MC4xNDksInBoMiI6MC41MDZ9LHsieCI6NjYuNCwieSI6MCwidCI6MC42MzksImNvbG9yIjoiI0Q3RTVFNSIsInBoMSI6MC44NDksInBoMiI6MC40NjR9LHsieCI6NzkuMDcsInkiOjAsInQiOjAuNzE2LCJjb2xvciI6IiNGQzcyRkYiLCJwaDEiOjAuMDY0LCJwaDIiOjAuNDc3fSx7IngiOjEwMCwieSI6MCwidCI6MSwiY29sb3IiOiIjRkQ3NUZGIiwicGgxIjowLjI2NCwicGgyIjowLjI1M30seyJ4IjowLCJ5IjoyOC42OSwidCI6MC4yNjgsImNvbG9yIjpudWxsLCJwaDEiOjAuOTY4LCJwaDIiOjAuOTYxfSx7IngiOjkuMTMsInkiOjUyLjA3LCJ0IjowLjQ3MSwiY29sb3IiOm51bGwsInBoMSI6MC4yNTcsInBoMiI6MC4xOTZ9LHsieCI6MzcuOTEsInkiOjI5Ljk3LCJ0IjowLjQ0MywiY29sb3IiOm51bGwsInBoMSI6MC43NDIsInBoMiI6MC4yMTl9LHsieCI6NTcuMTMsInkiOjMyLjI4LCJ0IjowLjY0MiwiY29sb3IiOiIjRjNGN0Y3IiwicGgxIjowLjY2LCJwaDIiOjAuMjY1fSx7IngiOjgyLjUzLCJ5IjoxMy42NywidCI6MC45MTIsImNvbG9yIjoiI0ZDNzJGRiIsInBoMSI6MC43MjcsInBoMiI6MC41OTd9LHsieCI6MTAwLCJ5Ijo0NS4wMywidCI6MC45MTgsImNvbG9yIjoiI0ZCMUFGRiIsInBoMSI6MSwicGgyIjowLjcyfSx7IngiOjAsInkiOjc4LjExLCJ0IjowLjEzOSwiY29sb3IiOm51bGwsInBoMSI6MC4zMDksInBoMiI6MC45NjN9LHsieCI6MzAuODIsInkiOjY5LjE2LCJ0IjowLjA3NywiY29sb3IiOm51bGwsInBoMSI6MC44NDcsInBoMiI6MC43MTd9LHsieCI6NDkuMzIsInkiOjY4LjU4LCJ0IjowLjQsImNvbG9yIjpudWxsLCJwaDEiOjAuODA3LCJwaDIiOjAuNTg5fSx7IngiOjU4LjU3LCJ5Ijo2OC4wOCwidCI6MC4wMSwiY29sb3IiOm51bGwsInBoMSI6MC4xMzUsInBoMiI6MC40NzF9LHsieCI6ODIuODgsInkiOjQ5LjA2LCJ0IjowLjQ4NiwiY29sb3IiOiIjRjRFQ0Y0IiwicGgxIjowLjA5NywicGgyIjowLjMyNn0seyJ4IjoxMDAsInkiOjYyLjg3LCJ0IjowLjc4MywiY29sb3IiOiIjRkZFNUZGIiwicGgxIjowLjY2NywicGgyIjowLjc2M30seyJ4IjowLCJ5IjoxMDAsInQiOjAuMDM0LCJjb2xvciI6bnVsbCwicGgxIjowLjc1OSwicGgyIjowLjc0NX0seyJ4IjoyNy4zNywieSI6MTAwLCJ0IjowLCJjb2xvciI6bnVsbCwicGgxIjowLjA0LCJwaDIiOjAuOTMxfSx7IngiOjQwLjQ5LCJ5IjoxMDAsInQiOjAuMzI5LCJjb2xvciI6bnVsbCwicGgxIjowLjE1OCwicGgyIjowLjkwN30seyJ4Ijo1Mi41MywieSI6MTAwLCJ0IjowLjM2NywiY29sb3IiOm51bGwsInBoMSI6MC4yMjMsInBoMiI6MC41MzF9LHsieCI6NzMuNDQsInkiOjEwMCwidCI6MC41OSwiY29sb3IiOiIjRkZFNUZGIiwicGgxIjowLjU2OSwicGgyIjowLjIyNn0seyJ4IjoxMDAsInkiOjEwMCwidCI6MC43MTQsImNvbG9yIjoiI0YzRjdGNyIsInBoMSI6MC44OSwicGgyIjowLjc1M31dLCJrZXkiOiI2eDR4MTAweDEzIn0sImZsb3ciOnsiY291bnQiOjYsInNpemUiOjExNiwiYmx1ciI6NTIsIndhcnAiOjI5LCJ3YXNoIjo1MCwic2VlZCI6OTAsImJsZW5kIjoiYXV0byJ9LCJzdHJpcGVzIjp7ImNvdW50Ijo1Niwicm93SCI6OS4zLCJkeSI6Ny40LCJkeCI6My4xNSwicm90IjoxNywieCI6MzAsInkiOi0zMy41LCJsZW5ndGgiOjcxLCJvcGFjaXR5IjoxMDAsImZsaXAiOnRydWUsIm1pcnJvciI6dHJ1ZX0sImFjY2VudCI6eyJjb2xvciI6IiIsIngiOjkyLCJ5Ijo4LCJzaXplIjo2MCwic3RyZW5ndGgiOjY1fSwibW90aW9uIjp7ImN1cnRhaW4iOiJub25lIiwicmFkaWFsIjoibm9uZSIsImxpbmVhciI6Im5vbmUiLCJtZXNoIjoibm9uZSIsImZsb3ciOiJub25lIiwic3RyaXBlcyI6Im5vbmUiLCJzcGVlZCI6MzUsImFtb3VudCI6MzV9LCJsb29rIjoibWVzaCJ9
```

MetaMask orange:

```
https://across-gradients.vercel.app/#s=eyJ0eXBlIjoibWVzaCIsIm1vZGUiOiJsaWdodCIsInBhbGV0dGUiOiJnbG93IiwicmV2ZXJzZSI6ZmFsc2UsInN0b3BzIjpbeyJjb2xvciI6IiNGM0Y3RjciLCJwb3MiOjB9LHsiY29sb3IiOiIjQkRGQ0VEIiwicG9zIjoyNH0seyJjb2xvciI6IiM2Q0Y5RDgiLCJwb3MiOjU2fSx7ImNvbG9yIjoiIzYyRTlDOCIsInBvcyI6ODB9LHsiY29sb3IiOiIjNEZDRkIwIiwicG9zIjoxMDB9XSwic3ByZWFkIjoxMDAsIm9mZnNldCI6LTQsImludGVycCI6Im9rbGNoIiwic21vb3RoIjo1MCwiZ3JhaW4iOjMsImNhbnZhcyI6eyJwcmVzZXQiOiJjdXN0b20iLCJ3IjoxMjAwLCJoIjo2MzB9LCJjdXJ0YWluIjp7ImJhbmRzIjo3LCJ3aWR0aCI6MTAwLCJzb2Z0IjozMCwibGVhbiI6MSwidHdpc3QiOjg3LCJ3b2JibGUiOjI1LCJiYWxhbmNlIjozMSwic2VlZCI6NzJ9LCJyYWRpYWwiOnsiY3giOjUwLCJjeSI6MTUwLCJyeCI6MTAxLCJyeSI6MTQzLCJyb3QiOjAsImJsdXIiOjB9LCJsaW5lYXIiOnsiYW5nbGUiOjEwNywibGVuZ3RoIjoxODksImJsdXIiOjB9LCJtZXNoIjp7ImNvbHMiOjYsInJvd3MiOjQsImppdHRlciI6MTAwLCJjb250cmFzdCI6ODMsInNlZWQiOjEzLCJwb2ludHMiOlt7IngiOjAsInkiOjAsInQiOjAuNDUzLCJjb2xvciI6bnVsbCwicGgxIjowLjc5MywicGgyIjowLjY4NX0seyJ4IjoxNC4zNywieSI6MCwidCI6MC41NDksImNvbG9yIjpudWxsLCJwaDEiOjAuOTM3LCJwaDIiOjAuMDM1fSx7IngiOjMxLjU0LCJ5IjowLCJ0IjowLjU1OSwiY29sb3IiOm51bGwsInBoMSI6MC4xNDksInBoMiI6MC41MDZ9LHsieCI6NjYuNCwieSI6MCwidCI6MC42MzksImNvbG9yIjoiI0Q3RTVFNSIsInBoMSI6MC44NDksInBoMiI6MC40NjR9LHsieCI6NzkuMDcsInkiOjAsInQiOjAuNzE2LCJjb2xvciI6IiNGRjVDMTYiLCJwaDEiOjAuMDY0LCJwaDIiOjAuNDc3fSx7IngiOjEwMCwieSI6MCwidCI6MSwiY29sb3IiOiIjRkY2QTJBIiwicGgxIjowLjI2NCwicGgyIjowLjI1M30seyJ4IjowLCJ5IjoyOC42OSwidCI6MC4yNjgsImNvbG9yIjpudWxsLCJwaDEiOjAuOTY4LCJwaDIiOjAuOTYxfSx7IngiOjkuMTMsInkiOjUyLjA3LCJ0IjowLjQ3MSwiY29sb3IiOm51bGwsInBoMSI6MC4yNTcsInBoMiI6MC4xOTZ9LHsieCI6MzcuOTEsInkiOjI5Ljk3LCJ0IjowLjQ0MywiY29sb3IiOm51bGwsInBoMSI6MC43NDIsInBoMiI6MC4yMTl9LHsieCI6NTcuMTMsInkiOjMyLjI4LCJ0IjowLjY0MiwiY29sb3IiOiIjRjNGN0Y3IiwicGgxIjowLjY2LCJwaDIiOjAuMjY1fSx7IngiOjgyLjUzLCJ5IjoxMy42NywidCI6MC45MTIsImNvbG9yIjoiI0ZGNUMxNiIsInBoMSI6MC43MjcsInBoMiI6MC41OTd9LHsieCI6MTAwLCJ5Ijo0NS4wMywidCI6MC45MTgsImNvbG9yIjoiI0YwNTAwQSIsInBoMSI6MSwicGgyIjowLjcyfSx7IngiOjAsInkiOjc4LjExLCJ0IjowLjEzOSwiY29sb3IiOm51bGwsInBoMSI6MC4zMDksInBoMiI6MC45NjN9LHsieCI6MzAuODIsInkiOjY5LjE2LCJ0IjowLjA3NywiY29sb3IiOm51bGwsInBoMSI6MC44NDcsInBoMiI6MC43MTd9LHsieCI6NDkuMzIsInkiOjY4LjU4LCJ0IjowLjQsImNvbG9yIjpudWxsLCJwaDEiOjAuODA3LCJwaDIiOjAuNTg5fSx7IngiOjU4LjU3LCJ5Ijo2OC4wOCwidCI6MC4wMSwiY29sb3IiOm51bGwsInBoMSI6MC4xMzUsInBoMiI6MC40NzF9LHsieCI6ODIuODgsInkiOjQ5LjA2LCJ0IjowLjQ4NiwiY29sb3IiOiIjRjZFRUVBIiwicGgxIjowLjA5NywicGgyIjowLjMyNn0seyJ4IjoxMDAsInkiOjYyLjg3LCJ0IjowLjc4MywiY29sb3IiOiIjRkZFOERDIiwicGgxIjowLjY2NywicGgyIjowLjc2M30seyJ4IjowLCJ5IjoxMDAsInQiOjAuMDM0LCJjb2xvciI6bnVsbCwicGgxIjowLjc1OSwicGgyIjowLjc0NX0seyJ4IjoyNy4zNywieSI6MTAwLCJ0IjowLCJjb2xvciI6bnVsbCwicGgxIjowLjA0LCJwaDIiOjAuOTMxfSx7IngiOjQwLjQ5LCJ5IjoxMDAsInQiOjAuMzI5LCJjb2xvciI6bnVsbCwicGgxIjowLjE1OCwicGgyIjowLjkwN30seyJ4Ijo1Mi41MywieSI6MTAwLCJ0IjowLjM2NywiY29sb3IiOm51bGwsInBoMSI6MC4yMjMsInBoMiI6MC41MzF9LHsieCI6NzMuNDQsInkiOjEwMCwidCI6MC41OSwiY29sb3IiOiIjRkZFOERDIiwicGgxIjowLjU2OSwicGgyIjowLjIyNn0seyJ4IjoxMDAsInkiOjEwMCwidCI6MC43MTQsImNvbG9yIjoiI0YzRjdGNyIsInBoMSI6MC44OSwicGgyIjowLjc1M31dLCJrZXkiOiI2eDR4MTAweDEzIn0sImZsb3ciOnsiY291bnQiOjYsInNpemUiOjExNiwiYmx1ciI6NTIsIndhcnAiOjI5LCJ3YXNoIjo1MCwic2VlZCI6OTAsImJsZW5kIjoiYXV0byJ9LCJzdHJpcGVzIjp7ImNvdW50Ijo1Niwicm93SCI6OS4zLCJkeSI6Ny40LCJkeCI6My4xNSwicm90IjoxNywieCI6MzAsInkiOi0zMy41LCJsZW5ndGgiOjcxLCJvcGFjaXR5IjoxMDAsImZsaXAiOnRydWUsIm1pcnJvciI6dHJ1ZX0sImFjY2VudCI6eyJjb2xvciI6IiIsIngiOjkyLCJ5Ijo4LCJzaXplIjo2MCwic3RyZW5ndGgiOjY1fSwibW90aW9uIjp7ImN1cnRhaW4iOiJub25lIiwicmFkaWFsIjoibm9uZSIsImxpbmVhciI6Im5vbmUiLCJtZXNoIjoibm9uZSIsImZsb3ciOiJub25lIiwic3RyaXBlcyI6Im5vbmUiLCJzcGVlZCI6MzUsImFtb3VudCI6MzV9LCJsb29rIjoibWVzaCJ9
```

For a new partner, open the Uniswap link and recolour the pink mesh points
with the partner's colour family.

## Code-generated cards

Route link, chain page and transfer share are rendered from data, so they get
every token and chain name there is. Design for the longest name, not the
example in the mockup.

- **Fixed containers, truncating text.** Route pills are one size for every
  route (456×184 on 1200×630). The symbol and chain name truncate with an
  ellipsis inside the pill. Never size a pill to its text: two different
  pill widths throw the pair off centre.
- **Scale down to fit.** A line that has to stay whole ("Bridge to [logo]
  Arbitrum Nova", "120 seconds") shrinks its font to fit the safe width
  (1000px on 1200×630) instead of wrapping or overflowing. Pick a floor (about
  60% of the design size); past it, truncate.
- **Nothing moves but the content.** Logo position, safe area and centring
  stay fixed at every length.
- **Test the worst case before shipping.** Render with the longest real
  names (e.g. "Polygon zkEVM Mainnet", "USDC.e", "World Chain"), a 1-digit
  and a 3-digit time, and a missing icon. If any of them breaks the layout,
  the template isn't done.

## Quality check before you ship

Look at the exported image at 25% size (that's how it shows in a feed):

- Can you still tell it's mint and light? If it reads grey or dark, change type
  or seed.
- Is any area darker than the type? If so, wrong type.
- Is there a hard edge, step or staircase anywhere? Change seed; if it stays,
  you're on stripes with JPEG compression, export PNG.
- Side by side, do the cards share one palette (mint, light, calm)?
