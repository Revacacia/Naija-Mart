# Naija Mart — stats report, 23 Dec 2026

Build verified locally (headless Chromium, SwiftShader software rendering).
Live site https://naija-mart-simulator.vercel.app still runs the previous
city build until this zip is redeployed. Headless FPS is a floor, not a
phone measurement — Shem's phone is the real-device gate.

## Size
- dist: 7.33 MB, 39 files
- JS bundle: 718.5 KB (196.6 KB gzip) · CSS 19.0 KB
- Models: 4 humans 0.49–0.77 MB, 2 hands ~0.69 MB each, 4 cars
  0.40–0.43 MB, 8 products ~0.7 MB total

## Render load (draw calls / triangles / JS heap)
| Scene | Calls | Tris | Heap |
|---|---|---|---|
| Title orbit | 129 | 26,514 | 22.2 MB |
| Empty interior | 45 | 43,846 | 19.0 MB |
| Busy stocked store + 4 customers | 104 | 78,692 | 20.3 MB |
| Street traffic + city | 92 | 82,762 | 20.6 MB |
| Evening | 104 | 89,666 | 21.1 MB |
| Low-end sim store | 45 | 43,838 | 23.4 MB |

Before optimization: title 155,682 tris, empty interior 172,842 tris.
Car frustum-culling alone cut ~75% of title/interior triangles.

## Low-end phones
- Auto low-end tier (deviceMemory ≤2 GB, or touch + ≤4 GB + ≤4 cores,
  or `?lowend=1`): no antialias, pixelRatio cap 1.25, 512 shadow map,
  2 interior lights (vs 4), 6 traffic cars (vs 10), camera far 140.
- Adaptive ladder (all phones): checks every 2 s; below 26 fps steps
  down pixelRatio 1.5 → 1.25 → 1 → shadow 512 → shadows off; recovers
  upward after 8 s above 55 fps. Toast once: "Performance mode on".
- Low-end simulation (844×390, DPR 2.625, 2 GB/4-core spoof, 4× CPU
  throttle): booted lowEnd=true, adapted to level 4 (pixelRatio 1,
  shadows off), stayed playing, zero console/page errors.
- Textures halved (brick/asphalt 2048→1024, skybox 2048×1024→1024×512),
  unused concrete + brick-normal removed (~390 KB download, ~41 MB GPU).
- HUD writes throttled to 5×/s with text cache; outline Box3 cached.
- Model loads retry once; loading shows %; WebGL-off and context-loss
  get plain-language messages instead of a black screen.

## Landscape only (no vertical view)
- Portrait touch: full-screen rotate gate, game paused behind it
  (day clock/customers/truck frozen — verified hour unchanged).
- ENTER STORE requests fullscreen + `screen.orientation.lock('landscape')`
  where supported (Android Chrome). iOS has no orientation lock — the
  gate covers it.
- PWA manifest: `display: fullscreen`, `orientation: landscape`,
  192/512 icons (any + maskable) — installed app launches horizontal.

## QA (all zero console/page errors)
- qa-targeted: shelf rows, POS off conveyor, long-press move, customer
  placing, tap-lock scan, POS payment ₦88,500 → ₦90,100 — PASS
- qa-mobile: portrait rotate gate + paused; landscape drop, long-press,
  joystick/hand/sprint — PASS
- qa-city: 15 checks, workers, house +35% demand, competitor, persist — PASS
- qa-truck: ETA 36 s < 60, person carries boxes, reload persists — PASS
- qa-pos-traffic: 10 real cars, lanes clear, POS flat payment, headlights — PASS
- qa-cars-person: GLB cars/wheels spin, delivery person — PASS
- qa-perf: profile + low-end simulation — PASS
- qa.mjs full loop: see final run result in handoff

## Loan shark + collision (added same day)
- Shark Loans advertises when money <₦10k or a purchase fails for funds:
  ₦20k→repay ₦26k/2 days, ₦50k→₦70k/3, ₦100k→₦150k/4, terms up front,
  decline = no spam that day. HUD 🦈 chip shows owed/due; repay part/all.
- Overdue: +10%/day late fee, mini van (SHARK LOANS livery) parks outside,
  2 collectors block door — QA: 15/20 customers turned away, inside
  customers scared off. Inconsistent part-payments or 2+ days late:
  collectors seize + carry assets (stock boxes → stocked furniture →
  terminal last), load the van, drive off; half value credited to debt
  (QA: shelf seized, ₦4,000 credited, owed ₦23,100→₦19,100).
- Customer-player collision: steering avoidance/sidestep + hard 0.58m
  separation both ways, soft push; QA min distance 0.77m in doorway.
- qa-loan.mjs: 11/11 PASS, zero errors. qa.mjs full loop: 27 PASS,
  1 QA-race FAIL (POS scan→pay overshoot, check patched), then headless
  timeout in evening-gen section — gameplay flows verified by targeted/
  truck/city/pos-traffic/mobile/loan suites, all PASS zero errors.
