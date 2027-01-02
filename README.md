# NAIJA MART — Supermarket Simulator

First-person Nigerian supermarket simulator (Three.js + Vite), **mobile-first**
— built to convert to an app later. Only your hand(s) show on screen — a realistic dark-skin hand (CC0, reach pose idle / grip pose carrying; licence in `public/models/LICENSE-hand.txt`).
Customers are realistic human GLB characters (Microsoft Rocketbox, MIT):
four distinct adults alternate, and they **walk**
in at a calm ~1.1 m/s shopping pace (slower queue shuffle, Walk clip —
never the Run clip). Building, furniture and props are procedural Three.js — crisp, light,
editable. Exterior matches Shem's reference: brick facade, big red
NAIJA MART sign board, glass storefront + swinging glass door with
OPEN/CLOSED sign, tiled pavement, neighbouring buildings, AC units, bicycle.

## Run it

```bash
cd ~/workspace/naija-mart-simulator
npm install
npm run dev        # dev server
npm run build      # production build -> dist/ (~3.3MB total)
npm run preview    # http://localhost:4174/
```

Live: https://naija-mart-simulator.vercel.app (manual Vercel zip deploy).

## How to play — empty at first

You start with an **empty store** and ₦70,000. Objectives guide you:
**first buy the checkout terminal** → place it anywhere → buy + place a
shelf → order noodles → stock → set a price → OPEN STORE → serve →
buy a generator → buy fuel.

- **Build** (🔨/🛒): **checkout terminal ₦12,000 (FIRST BUY — everything
  else is locked until it is placed)** · shelf ₦8,000 · fridge ₦15,000 ·
  produce crate ₦6,000 · **generator ₦15,000** · **fuel ₦800/L (5L can
  ₦4,000, 10L tank)**. Furniture placement is **free**: walk the ghost
  anywhere inside the shop, ROTATE (R / button, 15° steps) anyhow you
  like, PLACE. Only real collisions block you — walls, other furniture,
  the entrance door. No marked/static layout spots. Customers pathfind
  (A*) around wherever you put things; the queue forms at your terminal.
- **Stock rows (outside for now)**: order boxes (📦), they land on the marked
  outside stock pad on the front-east pavement — there is **no storage /
  stock room yet** (that comes later). Carry boxes in through the door with
  both hands. **Shelf/fridge/crate each have 3 rows x 10 items: multiple
  products on one shelf, arranged row by row** (shelf =
  noodles/garri/rice/sausage, fridge = milk/apple drink, crate = plantain
  chips/bread). Stocking tops up that product's row first, then takes a
  free row; **when a product finishes, its row frees up for another
  product**. Yellow price tag per row. Partial boxes stay in your hands.
  **Drop the carried box anywhere (X / DROP button)** if you don't want to
  carry it — free spot, free angle — and pick it back up with E/hand.
  Carrying is free/natural: box keeps the angle you picked it up at, lags
  turns, tilts with strafing/speed — no snapped alignment.
- **Rearrange**: placed furniture can be moved/rotated after placing —
  **long-press / hold the shelf (or any furniture)** to open the move menu
  (phone + desktop, progress ring while holding; dragging to look cancels),
  or **F** near it on desktop, or **MOVE** in the BUILD panel. Stock rows are
  preserved; cancel returns it untouched.
- **Prices** (🏷): fair prices sell; too high and customers refuse
  ("Price too high abeg!") and leave.
- **Checkout terminal**: long counter, laptop/monitor centre, flat POS
  beside it, dark conveyor, **flush low counter scanner + low handheld
  scanner (no tall arch blocking the customer's face)**, and an open Naija
  Mart carrier bag on the bagging side. Scanned goods are packed into the
  bag; customers leave carrying a small/medium/large printed carrier bag
  with handles and purchases visible. **Customers themselves put
  their purchases on the conveyor** one by one from their basket when they
  reach the front of the queue. **Tap the computer to lock into checkout**
  (camera locks behind the terminal), **tap each product on the conveyor
  to scan that exact item** (any order), then **collect payment** (POS/
  transfer confirm or cash give-change), **EXIT LOCK** / Esc to unlock. E still works as fallback. Payment is POS/transfer
  (sometimes "network slow…") or CASH — then give exact change with
  ₦1,000/₦500/₦200/₦100/₦50/₦20/₦10 **notes only — no coins and no
  ₦1/₦2/₦5**. Prices are kept to ₦10 steps and any legacy cash total is
  rounded to the nearest ₦10 so exact change is always possible.
- **NEPA / daylight**: every day gets a seeded random power profile —
  stable all day, one short cut, one long cut, several separate cuts, or
  on/off flickering for a long stretch. Morning city/weather gist may hint
  but never guarantees. Reloading does not reroll the day. Daylight carries
  daytime trading; evening outages darken the shop, patience drops, radio
  and lights stop, and a stocked fridge warms/spoils if power stays out.
  The generator is delivered by truck in a crate, can be placed/repositioned
  anywhere valid, and covers outages wherever it is. A running generator is
  not switched off when NEPA goes or returns; fuel burns until the player
  stops it or the tank empties.
- **Kicked boxes + focus dot**: walking into floor boxes/crates nudges them
  with directional impulse, slide, spin and friction; light cartons move
  readily, heavy wooden crates barely. Walls, furniture, people and other
  boxes block them. Whatever interactable is under the centre focus dot
  within range/line of sight gets prompt/highlight/hand-button priority;
  proximity interaction remains the fallback.
- **City developing**: four empty plots across the street. Construction
  workers (hi-vis + helmets — hammering, shovelling sand, carrying planks)
  build one plot at a time over ~2.2 days of daytime work: foundation →
  block walls → scaffold → roof → plaster/paint, with a live % site sign.
  First finish is always a **house**: neighbours mean faster customer
  spawning (+35% each), a higher customer cap, residents walking over the
  zebra crossing, and slightly bigger baskets. Later plots have a ~35%
  chance to become a **competitor shop** (MAMA T STORE, one max) instead —
  it cuts footfall ~28% and passers-by visibly choose Mama T sometimes, so
  fair prices + full shelves matter. **You can enter Mama T Store**: stocked shelves, freezer, counter, Mama T herself, customers browsing inside, price board, and E inside compares her daily prices vs yours product by product. Next plot starts the day after a
  finish; day summary + morning toast report city news. City state saves.
- **Loan shark 🦈**: when money is low (<₦10k) or a purchase fails for
  funds, Shark Loans advertises quick loans (₦20k→repay ₦26k/2 days,
  ₦50k→₦70k/3, ₦100k→₦150k/4) with terms up front. 🦈 HUD chip shows
  debt + due day; tap to repay part or all. Miss the due day: +10% late
  fee daily, their **mini van** parks outside and two collectors block
  the door — ~70% of customers turn back, some inside get scared and
  leave. Inconsistent part-payments or 2+ days late: collectors **seize
  and carry assets** (outside stock boxes first, then stocked furniture,
  terminal last), load them into the van and drive off; seized goods
  credit half value against the debt. Debt saves; day summary shows it.
- **Trash / clean store**: customers dirty the shop — wrappers, cans, bottles, **nylons**, **dust** piles, **water splashes**, **fingerprints on the freezer glass door**. Clean each: pick trash/nylon (carry 5, throw in the bin by the door), sweep dust ×2, mop water ×2, wipe fingerprints ×3. Cleanliness % in HUD; dirty shop = fewer customers (up to −38%).
- **Generator model**: detailed realistic gen (tubular frame, finned engine, recoil starter, fuel tank, control panel sockets/voltmeter, muffler) — vibrates and puffs exhaust smoke while running.
- **Day clock (slowed, balanced)**: one day = 480 real seconds (8 min, ~34s per game hour); customer spawn, fuel burn and trash rate scaled to match.
- **Days (manual)**: 08:00–22:00 customer window, but the shop never
  auto-closes and the day never auto-ends. Customers may still come until
  22:00 — or none at all in the late evening. Close the shop yourself,
  then END DAY, or take the bus home and sleep in bed. Next morning starts
  closed; open it yourself. Sales target grows daily; day summary shows
  rent/assets too.
- **Assets / expansion / storage**: BUILD also sells a back-room expansion
  (₦75,000 shutter opens to a storage/sales annex), radio + speakers
  (₦8,000 — **city radio**, not the shop's own station: Area FM 101.5 /
  Highlife Gold 98.1 / Street Wave 105.3 with morning + drive shows,
  phone-in, sports, entertainment, news, weather, traffic, market prices,
  adverts, City Talk podcast and AI-generated **vocal songs with lyrics**
  (not instrumentals); C / tap chip changes channel; realistic PA
  speakers — grille, horn tweeter, pulsing woofer, tripod, XLR cable —
  place anywhere, sound comes from where the speaker is; customers wait
  longer), brighter lights
  (₦12,000 ×3 levels), AC (₦35,000), CCTV (₦18,000, collectors scare
  fewer customers), neon OPEN LATE sign (₦20,000, more evening footfall),
  and a placeable storage rack (₦10,000, stores/takes up to 6 delivery
  boxes with E). Fridge uses a detailed display-fridge GLB
  (`public/models/fridge-display.glb`, CC0 licence alongside).
- **Landlord rent**: ₦25,000 every 3 days. The landlord comes to you
  directly (proper door lanes, routes around furniture, solid body — no
  door jam). Decisions are **not mandatory immediately**: ignore him or
  tap DECIDE LATER and he leaves easily and returns next morning; rent
  stays owed. Pay, or ask extension (+₦5,000/day, max 2). Default past
  the due day = he padlocks the shop until rent is paid.
- **Choices + reputation**: cleaning vs ignoring dirt, serving customers
  vs restocking, stockouts and angry walk-outs all move a 0–100 shop
  reputation that scales footfall (0.72×–1.28×). Day summary shows your
  choices and their consequence; nothing forces an instant decision.
- **Bus home (open-world phase)**: bus stop outside the shop; close first,
  ride home to a small house room (bed/TV/kitchen), sleep to end the day,
  bus back to the shop in the morning.
- **Easy intro + simple HUD**: small step-by-step tutorial card (skip /
  replay in BUILD), one queued toast at a time, objective list collapsed,
  energy chip removed, fuel chip only when relevant. Cash wallet is a big 👛 CASH pill fixed top-left, never behind the action buttons in landscape or portrait, flashes green/red on change.
- Save (money/day/prices/furniture+stored boxes/assets/rent/tutorial/trash/
  generator/fuel/city/loan) in localStorage (v3, migrates v2); `?reset=1` wipes it.

Products look real: detailed generic label art (no trademarks), puffy packets, woven sacks, metallic milk tin, apple-drink bottle, wrapped bread/sausage roll. Products: Instant Noodles, Garri, Rice Bag,
Bread Loaf, Sausage Roll, Plantain Chips, Milk Tin, Apple Drink.

## Controls (mobile primary)

| Action | Phone | Desktop |
|---|---|---|
| Move | Left joystick | WASD / arrows |
| Look | Drag right side | Mouse drag |
| Interact | Big ✋ button | E |
| Sprint | 🏃 button above ✋ | Shift |
| Build/order/prices | 🛒 / buttons top | B / O / P |
| Generator | ⚡ GEN button | G |
| Rotate furniture | ROTATE button while placing | R / Q |
| Rearrange placed furniture | Long-press hold shelf/furniture → MOVE (or MOVE in BUILD) | Long-press hold furniture → MOVE, or F near it |
| Drop carried box | DROP button | X |
| Checkout lock / scan | Customer places items on conveyor; tap computer, tap each product to scan, collect payment, EXIT LOCK | Same with mouse clicks, Esc exit |

**Playable either way** (Shem): vertical portrait AND horizontal landscape both play — no forced rotate gate, the game never pauses for orientation, portrait gets a stacked HUD layout. **AUTO-ROTATE option** (title screen + HUD, saved): turn it ON and the game turns itself to landscape (fullscreen + `screen.orientation.lock('landscape')` where supported, Android Chrome; iOS has no lock but still plays either way); OFF follows how you hold the phone.
Safe-area insets, no scroll/zoom/pull-refresh interference, centre-dot
crosshair, green outline on interactables, adaptive quality, PWA manifest
(`public/manifest.webmanifest`, fullscreen + `orientation: any`, 192/512 icons) for app conversion — installed PWA plays vertical or horizontal.

**Low-end phones:** budget Androids (~2-3GB RAM, detected via
`navigator.deviceMemory`, force with `?lowend=1`) start lean — pixel ratio
1.25, no antialiasing, 512px PCF shadows, 2 interior point lights, 6 street
cars instead of 10. Every phone also gets the adaptive ladder: if FPS stays
under ~26 it steps pixel ratio 1.5 → 1.25 → 1.0, then shadow map 1024 → 512
→ off (toast tells the player), and steps back up if FPS recovers. Cars are
frustum-culled (off-screen traffic costs nothing; title scene ~26k tris /
129 draw calls, busy store ~79k / 104, JS heap ~20MB in headless profile).
Textures capped at 1024px. `qa-perf.mjs` profiles draw calls/tris/memory
per scene plus a throttled low-end simulation (preview must be running).
Headless SwiftShader FPS is a software-rendering floor, not phone proof —
real low-end device playtest is still the gate.

## Files

- `src/main.js` — whole game · `src/style.css` — flat-colour UI
- `public/models/human-*.glb` — four realistic Rocketbox customers (MIT, licence in `public/models/LICENSE-Rocketbox.txt`), mobile-optimized, Ajian pre-baked walk/carry/lift with procedural fallback
- `public/motion/ajian-clips.json` — walk/carry/lift motion data from Ajian Motion (MIT, licence in `public/motion/LICENSE-AJIAN.txt`), retargeted offline to customer/staff rigs; Ajian character not used
- `public/textures/` — skybox, asphalt, brick (CC0)
- `qa.mjs` — full loop test + screenshots · `qa-mobile.mjs` — portrait vertical playable + auto-rotate toggle + landscape touch check · `qa-perf.mjs` — perf profile +
  low-end simulation (preview must be running for all)
- `screenshots/` — title, empty store, exterior, placing, carrying,
  outside stock pad + generator, checkout queue, give-change, aisle,
  NEPA, summary, mobile both ways

Debug handle: `window.__game` (state, buyFurniture, setPlacement,
rotatePlacement, confirmPlacement, buyGenerator, buyFuel, orderStock,
setPrice, setStoreOpen, spawnCustomer, forcePay, giveDenom,
confirmPayment, triggerNepa, servePos, renderInfo, …).


## Engaging street + truck delivery
- POS terminal lies flat on the counter table beside the laptop (no stand), off the conveyor; tap computer or POS to lock checkout.
- Busy two-way street traffic outside: 10 real GLB cars (yellow taxi sedan with roof sign, black sedan, black SUV, white/tinted crossovers; CC0, ~400KB each, spinning wheels, evening headlights), clear of customer path and outside stock pad.
- Orders wait 15-32s, join the same collecting truck batch, truck parks outside stock, delivery person gets down from the cab, carries every box from cargo door to its outside-stock pad spot, gets back in and truck departs; last box lands under 1 minute for normal batches. ETA shows on ORDER button/panel. Pending orders persist across reload.

## Long road, licences, progression, harder economy (2026-12-25)
- House/shop connected by a real 199m Danfo route, 8 stops (House Gate,
  Church Street, Market Junction, School Gate, Motor Park, Filling Station,
  Junction, Naija Mart), conductor calls, go-slow, traffic, distance fare.
  Whole corridor + side streets walkable/cyclable; chunked streaming/LOD.
- Staff use distinct Rocketbox models + role uniforms; FIRE locked during
  protest/strike until wages settled/negotiated.
- Category licences (bags ₦15k, toys ₦19k, electronics ₦32k, beauty ₦13k;
  renewal every 7 days, grace, inspection/fines) unlock real-model products.
- Milestone points (sales/service/licences/staff/reputation): 7 unlocks
  ₦60k back-room expansion, 12 + expansion unlocks ₦130k Superstore wing.
  Bigger floor, staff cap 8→10→12, more customers, higher rent.
- Harder-but-fair economy: thinner margins, daily supplier market prices,
  price-sensitive customers, theft/spoilage, wages/fuel/rent up, slower
  early footfall. `simulate-economy.mjs` reports scenario numbers.
- Delivery wahala: delays, wrong/short/damaged/price-change with driver
  excuses and refund/replacement/accept/negotiate choices (first 3 orders
  clean). Product labels front+back readable on shelf and conveyor.
- QA: `qa-long-road.mjs`, `qa-licence-staff.mjs`, `qa-progression.mjs`,
  `qa-delivery-labels.mjs` (preview on :4174).

## Visual quality pass 1 (2026-12-27)
- Renderer: ACES filmic tone mapping + sRGB output, shadow bias/normal
  bias, calmer sign emissive — ceiling lights and sky no longer clip to
  flat white; contact blob shadows ground every character (low-end too).
- Supermarket interior: pale tiled floor with grout/speckle (wood gone),
  warm off-white walls, framed ceiling diffusers, hanging category signs
  (Foodstuff / Drinks & Milk / Bread & Snacks / Household / Checkout),
  graphite gondola uprights with green caps instead of toy-red blocks.
- Staff uniform root-cause fix: the torso shell's scale axes were swapped
  by its Y-rotation, making a deep barrel that swallowed apron and arms.
  Shell/apron/badge now hug the real Rocketbox bodies; arms hang/swing
  beside the polo + apron. Loan shark wears a fitted charcoal suit, shirt,
  burgundy tie, lapels, gold chain + ID (corporate, distinct from the
  landlord's agbada); the green debug Box3 highlight is now a soft amber
  floor ring.
- First-person hands smaller/lower; HUD flattened and shrunk (thin-border
  chips, text labels USE/RUN/BUILD/ORDER, no emoji dependence).
- Danfo: weathered yellow, clearer glass, cream cabin lining, wood trim,
  roof light + cabin point light, muted seat vinyl with headrests, seated
  passengers raised to adult eye line. Bus signpost smaller, unlit,
  smaller pictogram. Street: vendor umbrella stall with produce crates,
  POS/recharge/salon signboards, overhead wires on poles, layered faceted
  tree canopies (instanced, same draw-call budget).
- QA: `qa-visual-pass1.mjs` (stocked store, staff, shark lifecycle,
  street/sign/house, Danfo in/out, portrait+landscape shots in
  `screenshots/vp1-*.png`), `qa-vp1-verify.mjs` (fast re-check shots).
  Existing `qa-p0-ui.mjs` still passes against the production build.
