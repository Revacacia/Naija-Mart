# Naija Mart photoreal asset pipeline

Rule (Shem, 2026-12-27): real models + PBR textures, fetched on cloud/CLI,
**no login anywhere, no payment**. Procedural code = layout/systems only.

## CLI

```sh
node scripts/fetch-assets.mjs sources                 # licence/login verdicts
node scripts/fetch-assets.mjs search "steel shelf"    # Poly Haven + ambientCG
node scripts/fetch-assets.mjs fetch steel_frame_shelves_01 --name gondola-real [--res 1k|2k]
node scripts/fetch-assets.mjs fetch-texture Bricks097 [--res 1K|2K]
node scripts/fetch-assets.mjs optimize public/models/hero/jacaranda-real.glb --ratio 0.1 --texture 1024 --meshopt
node scripts/fetch-assets.mjs manifest                # licence manifest summary
```

- `fetch` downloads the Poly Haven glTF set (1k textures default = mobile),
  packs it into a single `.glb` under `public/models/hero/`, and records
  source/id/licence/page/hash in `assets-manifest.json`.
- `optimize` runs `@gltf-transform/cli` via npx: weld/prune/dedup, texture
  resize, simplify ratio, optional meshopt compression. The game loader sets
  `MeshoptDecoder`, so meshopt GLBs load directly.
- Draco: possible via gltf-transform `--compress draco`, but needs the Draco
  decoder wasm hosted + `DRACOLoader` wiring; meshopt gives similar wins with
  a pure-JS decoder, so meshopt is the default. KTX2 (etc1s/uastc) needs the
  Basis transcoder hosted + `KTX2Loader.detectSupport(renderer)`; not wired
  yet — 1k JPG textures + meshopt geometry is the current mobile budget.
- New binaries must also be base64-encoded into `assets-src/` for the GitHub
  snapshot push (UTF-8 only), same as existing models:
  `base64 -w0 public/models/hero/x.glb > assets-src/models__hero__x.glb.b64`
  (`scripts/decode-assets.sh` restores them at prebuild).

## Sources (verified 2026-12-27)

| Source | Licence | Login | Style | Verdict |
|---|---|---|---|---|
| Poly Haven | CC0, commercial, no attribution | none, free API + User-Agent | photoreal scanned props/furniture/plants/facades, PBR, HDRI | **PRIMARY models** |
| Mint free 3D models | CC0 1.0, commercial, no attribution | none, direct GLB download | realistic footwear/clothing, embedded PBR | **PRIMARY footwear** (`fetch-mint <slug>`) |
| ambientCG | CC0, commercial, no attribution | none, public API v3 | photoreal PBR surfaces | **PRIMARY textures** |
| Kenney | CC0 | none | low-poly flat cartoon | reject: style |
| Quaternius | CC0 | none | low-poly stylised | reject: style |
| Sketchfab | per-model CC0/CC-BY/CC-BY-SA/Standard | **OAuth required to download** | huge, incl. supermarket props | excluded by no-login rule |
| Hugging Face | per-repo | none for public | mixed (Danfo Classic CC BY 4.0 came from here) | case-by-case, check card |
| GitHub | per-repo (Rocketbox MIT humans already in game) | none for public | people/tools/samples | case-by-case, licence file required |
| OpenGameArt | per-asset mix | none | mostly 2D/low-poly | case-by-case |

## Gaps with no CC0 photoreal source found

- Supermarket gondola with price strips: `steel_frame_shelves_01` is the
  closest real shelving; stocked-product rows/price tags stay game-side.
- Display fridge/freezer: existing `fridge-display.glb` stays.
- Checkout conveyor: no CC0 model; proof uses real cash register + desk.
- Nigerian buildings: `modular_urban_apartments_facade` is generic urban;
  Lagos character still needs signage/colour/material work on top.
- Footwear: Mint CC0 sneaker/oxford/slipper/boot fetched 2026-12-27 for first-person body; legs/trousers = Rocketbox Male_Adult_07 (MIT) clipped at waist.
- People: Rocketbox (MIT) already real; vehicles: Danfo Classic (CC BY) +
  CC0 cars/truck/van already in game.

## Budget rules

- 1k textures hero props, 2k only for facade/ground close-ups.
- Simplify trees/facades hard (jacaranda 312k tris raw -> ratio ~0.08).
- Deferred streaming only; never essential-load hero props.
- Every asset in `assets-manifest.json` before it ships.
