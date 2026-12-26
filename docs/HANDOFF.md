# Handoff (written 2026-12-26 by the cloud session)
## What the user wants
A Far Cry 4-style outpost mission (not open world yet) in an alternate-reality occupied Tbilisi, looking like the ACTUAL city. Desktop only, mouse and keyboard. Latest request: much better visuals, as a downloadable desktop game. Their laptop has an RTX 5060. They asked for separate subagent teams per department (plot, cinematography, art, mechanics, weapons, difficulty...), coordinated by a lead, with only HIGH-LEVEL updates in chat. Approved title: Warm Water / თბილი წყალი.
## State of `main`: runs, mission completable
Complete: story, mission director, UI, audio, characters v1, weapons v1, player, AI and three difficulties, level from real map data, cutscenes. Last check (software renderer): loads without errors; scripted mission test passes to the flag. Commit `fa0e133` (called "v1-web" in the notes; run `git tag v1-web fa0e133`) = the finished first version before the visual upgrade (use it for before/after).
## Visual upgrade v2: in progress, all five teams stopped mid-way by a usage limit
- LIGHTING (src/cine): `main` holds the OLD working renderer. The redesign is on branch `wip/lighting-v2` and does NOT run: sky.js, csm.js (4-cascade shadow atlas), gi.js (irradiance volume patched into ShaderChunks), post.js/grade.js (TAA, DOF, auto-exposure), mirror.js (river reflection), shafts.js exist, but src/cine/index.js was never switched to them. It still calls `lights.size/follow`; the new API is `lights.casc.config/update/bind`. `tools/bake-gi.mjs` and `assets/gi.bin` were announced on the BOARD but were never written. three does not export LightShadow (fixed in csm.js on that branch).
- WORLD (src/world): scanned materials are connected (material.js, surface.js, lod.js), water.js and new foliage have begun. In the current overlook view the fortress stone looks too dark and shiny, grass and terrain have white streaks, and the cartoon leaves are still there. Still to do: building depth and detail, trees, grass, scanned props in the level, street life, waterfall.
- CHARACTERS: the game still uses v1 models. New sculpting pipeline started in src/actors/test/bake (Python + C++, uses the CC0 MakeHuman base mesh from github.com/makehumancommunity/makehuman, path in env MH). Nothing is connected yet.
- WEAPONS: textures and simulated fire/smoke sheets are baked in src/weapons/tex (scripts in src/weapons/bake) but nothing in the game loads them yet.
- UI: Ultra level, render scale, fps counter, quit, fonts, credits: written, final checks unfinished. An Electron quit after switching full screen off once failed in a test: recheck. renderScale is saved but the renderer does not apply it yet.
## Do first on the laptop
1. Run it on the RTX 5060 and MEASURE fps (never measured on any GPU) at the overlook, the bath square and in a firefight.
2. Listen to the audio: nobody ever has.
3. Finish lighting (biggest visual win), then world, characters, weapons. Keep the game running after every step.
4. Have the user playtest: Rebel stealth may be too hard (bots were detected in every run), dropped guns and some ragdolls settle badly, Georgian menu words and building fronts need the user's eye.
5. `npm run dist:win` builds a zip in dist/ (never tried). Consider merging lib/ copies if three is upgraded.
## Testing
- `node tools/shot.mjs --q "auto=1" --size 1600x900 --js "g.step(2)" --out shots/x.png` (screenshot plus errors; make `shots/` first). It forces the software renderer: remove the swiftshader flags in the script to use the GPU.
- Mission: `--js "return (await import('/src/player/tests/mission.js')).run(g)"`. Also src/player/tests/{arena,routes,climbs}.js, src/ai/test/checks.js, `node src/ai/test/bots.mjs`, `node src/audio/test/run.mjs`, `node tools/e2e.mjs` (real clicks; calls python3).
- Everything was written on Linux. Watch for path and `python3` vs `python` issues on Windows.
## Data and licences
Map: Overture Maps/OpenStreetMap (ODbL, attribution required), AWS terrain tiles; tools/geo regenerates src/world/geo-data.json. Scans: Poly Haven, CC0. Fonts: Noto, OFL (licences in assets/fonts). Scans are git-ignored; recreate with `npm run assets`.
