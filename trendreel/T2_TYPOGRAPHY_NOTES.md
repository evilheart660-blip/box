# T2 Typography Notes — 3D Puffy Clay (mrdoob/three.js)

Rewritten: `scenes_t2.js` (1-4), `scenes_t2b.js` (5-8), `scenes_t2c.js` (9-11).
Slugs unchanged, so `timeline.json` was not touched.

## Shared system

- `MAT` = paper / ghost / faint / muted greys only (`#FFFFFF`, `#F5F3EF`, `#D8D3CA`,
  `#A8A29A`, `#6B6B6B`). No new hues; green stays `#22C55E` and is used only as
  hairlines, readouts and one rule.
- `glyphRow()` builds a display word as individual glyph DOM nodes so type can be
  dropped, squashed and sprung like clay instead of fading in.
- `clayBall()` / `clayPlate()` are the only shape primitives; both are pure CSS
  (radial gradient + inset rim), no dependency on three.js at runtime.
- `eyeBlock()` / `capLine()` / `microTag()` keep the eyebrow (18px/500/0.34em),
  caption (30px/300) and micro (14px/400/0.34em) tiers identical across scenes.
- Every enter starts at a **negative** local `t` (`seg(t,-0.34,…)`) so the t=0
  pre-warm in `t2.html` and the 0% capture are already composed.

## Per scene

| # | slug | concept | tiers | frame-0 state |
|---|------|---------|-------|----------------|
| 1 | macro_open | Real repo page seen through a circular lens that pulls back from 22x and squares off into a frame | DISPLAY 168/900 `CLAY` · 96/300 `not plastic.` · EYE 18/500 · CAP 30/300 · MICRO 14/400 | Lens is deep inside the page (scale 22) — colour + micro-detail already on screen, `C` of CLAY mid-cascade |
| 2 | claymorph | Square plate rounds out under tension, stretches 3:2, opens a radial mask onto the page | DISPLAY 132/900 `SQUARE` · 66/300 `becomes round.` · EYE 18/500 · CAP 30/300 | Plate already deformed (~rounding, tilted), `S` glyphs mid-drop |
| 3 | drop | Ball falls from before frame 0 onto a repo-tree plane in perspective; restitution rings | DISPLAY 156/900 `WEIGHT` · MID 72/500 `9.81` + 14/400 unit · EYE 18/500 (light) · CAP 30/300 (light) | Ball already mid-air, tilted tree plane + horizon rule visible |
| 4 | orbit | 70° camera arc on a clay box, three depth planes (blurred page / tree window / box) | DISPLAY 168/900 `TURN` · 96/300 `it around.` · EYE 18/500 · CAP 30/300 · READ 20/400 | Box already rotated -14°, far + mid planes composed, first glyphs falling |
| 5 | press | Clay ram presses a clay slab over the real tree shot; green skeleton is squeezed out and stays | DISPLAY 150/900 `HOLDS` · 88/300 `its shape.` · MID 48/500 live load number · EYE 18/500 · CAP 30/300 | Ram already descending (y≈-500), desaturated tree bed visible, load readout live |
| 6 | macro_close | Dolly through the page into a crisp iris window onto the tree; crosshair reticle | DISPLAY 156/900 `DEPTH` · 92/300 `is the detail.` (green) · EYE 18/500 (light) · CAP 30/300 (light) · READ 20/400 | Page already at 1.15x inside the vignette — no blank ink field |
| 7 | assemble | Eight irregular page wedges shear in and lock into one seamless page | DISPLAY 150/900 `WHOLE` · 88/300 `from parts.` · EYE 18/500 · CAP 30/300 · MICRO 14/400 | All eight fragments already in flight at ~60% travel |
| 8 | carve_clay | Three grooves cut into clay are windows onto the tree shot; shards eject | DISPLAY 168/900 `CUT` · MID 64/300 `the excess.` · EYE 18/500 · CAP 30/300 · MICRO 14/400 | Block on the page already visible; blade entering from above |
| 9 | tension | A typographic band (three strips of type) is stretched between clay posts and tears | DISPLAY 104/900 `SURFACE` + 104/300 `TENSION` (stacked, heavy/light) · 42/500 `×10` · DISPLAY 168/900 `SNAP` · 88/300 `is the point.` · EYE 18/500 · CAP 30/300 | Band already loaded ~30%, type displaced, posts visible |
| 10 | gravity_cta | Four clay beams fall and stack into a frame around the real page, corner dots land | DISPLAY 150/900 `BUILT` · MID 72/300 `from weight.` · EYE 18/500 · CAP 30/300 · CTA 34/700 | First beam already falling through frame, eye + tick mid-wipe |
| 11 | cta | Ball falls, flattens, and is registered into a green rule under the closing line; proof shot lands bottom-right | DISPLAY 168/900 `THREE` · 96/300 `claims.` · EYE 18/500 · CAP 30/300 · MICRO 14/400 | Ball already mid-fall, `T` of THREE started (t0 = -0.10) |

## Type inventory (all three files)

Sizes: 14, 18, 20, 30, 34, 42, 48, 64, 66, 72, 88, 92, 96, 104, 132, 150, 156, 168.
Weights: 300, 400, 500, 700, 900.
Ink levels: `INK.full #111`, `INK.body #2E2E2E`, `INK.muted #6B6B6B`,
`INK.faint #A8A29A`, `INK.ghost #D8D3CA`, `LIGHT.full #F5F3EF`, `LIGHT.body #D6D1C9`,
`LIGHT.muted #8C8C8C`, `LIGHT.faint #5A5A5A`, plus `C.green #22C55E`.

- **Mid tier (32-88px) present:** 42, 48, 64, 66, 72, 88 in scenes 2, 3, 5, 6, 7, 8, 9, 10.
- **300 weight present:** every scene (11/11), always on the light second line of a stacked headline.
- **Heavy/light stacked headline:** scenes 1, 2, 4, 6, 7, 9, 10, 11 (8 of 11).
- **Empty-frame bug:** every scene's first enter starts at t ≤ -0.06; earliest at -0.72.

## Motion vocabulary used (no slide-ins)

Camera dolly on a real screenshot (1, 6), morph of a rectangle into a rounded frame (2),
gravity with squash-stretch restitution (3, 10, 11), 3-plane parallax + rotateY (4),
compression revealing internal structure (5), polygon clip-path assembly (7),
subtractive windows onto a real page (8), typographic band shear/tear (9),
iris/mask reveals and clip-path wipes on all type (1-11).

All update functions are pure in `t`: no rAF, no Date.now, no Math.random at update time
(fragment angles and shard vectors are baked as literal arrays).
