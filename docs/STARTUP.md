# Startup caches

Run these at the repository root after installing assets.

```powershell
node tools/bake-sfx.mjs
node tools/bake-start.mjs baths stairs cups vera winter rustaveli mast --verify
```

The first command runs in Node without a GPU. It bakes every existing sound effect variant into planar Float32 samples and verifies the samples and gains byte-for-byte. The second opens a muted game with a temporary Electron profile. It builds the common procedural surface and foliage arrays once and writes navigation for each named mission. To update one revised level use `node tools/bake-start.mjs --nav-only --verify mast`. For a quicker check use `node tools/bake-start.mjs baths --check`. This reports wall times for work in the renderer. The audio bank loads concurrently with other systems, so don't add its time to the others.

The caches go in ignored `assets/baked/`. `tools/release.mjs` includes them when present. Unbaked installations remain playable. A missing or corrupted file falls back to generating the same data at startup. A change in procedural texture or sound sources invalidates the affected bank automatically. Navigation keys include collision positions, surfaces, bounds and the winter inclusion mask. Increment `version` in `src/core/nav.js` if the navigation algorithm or layout changes. Dynamic doorway links are computed after restoring the static grid.

For debugging use `?mission=vera&uncached=1` to bypass all three caches. Inspect `(await import('/src/core/baked.js')).timings` from the live game to see hits and elapsed times. Verify navigation after changing collision generation. The verification compares grid heights, blockage, neighbour ordering, link node coordinates and connectivity against the fresh build in the same session.

A complete bake adds around 220 MiB locally. Old keyed files may remain after source changes. Include only the latest keys returned by the game when preparing a size-sensitive distribution.

## Packed navigation and texture banks

Release packaging compresses only copies of the selected nav and tile banks. A WWZ1 prefix and little-endian uncompressed length precede a gzip stream. The reader bounds the output and verifies the same payload digest as a development load. Sound effect banks remain raw because the space savings there were small. Use node tools/release.mjs --raw-banks for comparison or fallback. Changes to the collision grid still require node tools/gpu.mjs tools/bake-start.mjs --nav-only --verify survey before publishing a fast survey build.

## Native logic probes

Use the shared GPU queue and a fresh disposable Electron profile for each independent result. Even a logic probe initializes WebGL.

```powershell
node tools/gpu.mjs tools/test-plate-watch.mjs --sim
node tools/gpu.mjs tools/test-last-call.mjs --sim
node tools/gpu.mjs tools/test-plate-watch.mjs --pair
```

The first two commands opt in to a held simulation with `&hold=1&sim=1`. It keeps the normal mission, procedural fallback materials, world and prop placement, collision, navigation, UI and gameplay systems. It skips material JPEG loading, decorative scan instancing and the final scene draw on each fixed step. A step still updates scene transforms. The cache baker ignores the flag. A bare `sim=1` has no effect.

Use this for input, route, AI and save assertions after a probe has passed normally. Keep the default launch for any screenshots, animation or camera checks, scan coverage, package validation, texture or lighting work, audio/visual sync, renderer callbacks, transitions between pages and performance measurements. Last Call skips screenshots in simulation mode. For a new probe, pass both query flags explicitly to `open` only on a requested simulation run and assert `window.__game.simOnly` before using speedup results. The flag is local to one page and never changes settings or an owner's save.

The paired plate check opens a full survey and a separate simulation profile. It compares the packed navigation digest, initial position and rosters, followed by the inspection events, vehicle positions and shot timings. Boot timing starts before Electron launch and ends when the game reports ready. The scripted check is timed separately. Use `node tools/gpu.mjs recent` for queue delays and total run durations.

A paired Full-scale run on the development checkout on 29 December measured 21.729 s to ready and 3.136 s for the check with normal rendering. The logic run took 7.409 s and 0.787 s. Both had the same graph digest across 536,591 nodes and identical inspection events and four shots. These are single-pair observations on a shared laptop and exclude queue wait and digest computation. Last Call also passed in simulation mode with routes of 69, 73 and 75 points and both departure outcomes.
