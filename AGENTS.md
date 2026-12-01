# Across Gradients: guide for AI agents

You are making a background for an Across image (OG card, social post, deck
slide, hero). This tool renders it. Pick a look, export a PNG, put type and the
logo on top. If you follow this page you will get a brand-correct result
without tuning a single slider.

Live tool: https://across-gradients.vercel.app

## The fast path

1. Open a recipe link. Every link below is complete and renders on its own:

   ```
   https://across-gradients.vercel.app/?look=curtain&size=og&seed=7&still=1
   ```

2. Export. Either click **Download PNG** (pick 2×), or in the page console:

   ```js
   await acx.png(2)      // PNG data URL at 2x
   acx.svg()             // the same frame as an SVG string
   acx.css().css         // a plain CSS background rule (curtain, radial, linear)
   acx.download(2)       // triggers the PNG download
   ```

3. Compose the card on top (logo, type). See "Around the gradient" below.

Change the composition by changing `seed` (1–99). Every curtain seed is
calibrated to the same neon / grey-mint split as the 2026 board, so none of
them comes out washed out. Do not touch other params unless a rule below tells
you to.

## Which look

| Need | Look | Link params |
|---|---|---|
| Signature ground: the main OG card, posts, heroes | `curtain` | `look=curtain&seed=7` (any seed works; pick one that keeps a column off your text) |
| Quieter ground under a lot of text | `veil` | `look=veil&seed=21` |
| Logo or lockup dead centre | `halo` (light heart, mint edge) | `look=halo` |
| Product / website hero with a soft glow | `glow` | `look=glow` |
| Something with a corner bloom | `horizon` | `look=horizon` |
| Motion-y, softer | `current` | `look=current&seed=11` |
| Graphic / editorial | `ribbon`, `ledger` | `look=ribbon` |
| Partner story (Uniswap, MetaMask…) | `curtain` + accent | `look=curtain&seed=7&accent=FC72FF&anchor=tr` |
| Developer surfaces (docs, dashboard) | **no gradient** | flat `#151518`, ink `#E0F3FF` |

Avoid:

- `core`: it reproduces the across.to CSS and has a near-black core. Site
  parity only. Never put it behind a logo or under type on a light card.
- `aurora`, `dusk`: dark artwork only, never for link previews.

Different looks, one palette. In a set of cards (all OG images for a site, a
campaign), give each kind of card its own look so they're easy to tell apart.
Every light look shares the same mint palette, so the set still reads as one
brand. Keep the look per kind of card stable: every chain page uses the same
look.

## Link parameters

| Param | Values | Notes |
|---|---|---|
| `look` | `curtain` `veil` `glow` `halo` `horizon` `current` `wash` `ribbon` `ledger` `core` `aurora` `dusk` | Loads the full recipe, palette included |
| `size` | `og` (1200×630) `wide` (1920×1080) `sheet` `slide` `square` (1200×1200) `story` (1080×1920) | |
| `w`, `h` | pixels, 64–8192 | Custom size; overrides `size` |
| `seed` | 1–99 | Rerolls curtain, flow and mesh layouts |
| `mint` | 10–90 | Curtain only: % of the frame in neon mint. Default 62; keep 55–72 |
| `accent` | hex without `#`, e.g. `FC72FF` | Partner colour. On curtain/veil it's one more leaning column of light fading from the anchor corner; on other looks a corner wash |
| `anchor` | `tr` `tl` `br` `bl` | Accent corner, default `tr` |
| `palette` | `neon` `glow` `across` `aqua` `deep` `mint` `mono` | Overrides the look's palette. Rarely needed |
| `grain` | 0–100 | Default 3. Keep it at 0–4 |
| `still` | `1` | Turns motion off (exports are still frames anyway) |

The `#s=…` hash from **Copy link** wins over these. In the console,
`acx.load('look=veil&size=square&seed=9')` takes the same string, and
`acx.looks()` lists every look.

## The 2026 rules

These come from the Across Brand Evolution 2026 board, which is the standard.

1. **High-key.** Light images stay in the mint and grey-mint range. Nothing
   darker than aqua 500 `#60D5B9` anywhere near the middle, and no near-black
   (`#08201A`, `#0F2F27`, `#041410`) on a light image at all. A dark blob
   behind a light card is the most common way these go wrong.
2. **Two tones lead.** Neon mint `#60FFDA` and grey-mint `#B5D6CE` (or Mist
   `#D6E2E0`). Mint covers roughly half to two thirds of the frame. A card that
   is 80% grey with mint in the corners looks unfinished.
3. **One accent, at the edge.** A partner colour only washes in from one corner
   (strength 60–70; lower than that and warm colours go muddy over mint). Never a full background, never behind the logo, never two
   partner colours at once.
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
- **Glass.** If you need cards or pills on top (route cards, token pairs), use
  white at 35–50% with a 1px white 60% stroke and no shadow, and keep them off
  the brightest band.
- **Icons.** Use the dapp's own assets. A token with its chain is drawn like
  the dapp's `TokenAndChainLogo`: the token is masked with
  `assets/icons/token-chain-mask.svg` and the chain badge (14/32 of the token,
  offset -1/32) sits in the notch. No white ring around the badge. Route
  arrows are `assets/icons/arrow-right.svg`. Chain logos come from
  `assets/chain-logos`.
- **Let the content lead.** On cards with content (a route, a chain, a
  transfer), the content is the biggest thing and the logo is a small
  sign-off (about 46–52px tall on 1200×630).
- **Safe area.** On 1200×630 keep logo and text inside the middle 1000×470.
  Social crops eat the edges.

## Quality check before you ship

Look at the exported image at 25% size (that's how it shows in a feed):

- Can you still tell it's mint and light? If it reads grey or dark, change look
  or seed.
- Is any area darker than the type? If so, wrong look.
- Is there a hard edge, step or staircase anywhere? Change seed; if it stays,
  you're on a stripes look with JPEG compression, export PNG.
- Side by side, do the cards share one palette (mint, light, calm)?
