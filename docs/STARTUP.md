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
