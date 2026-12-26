# Handoff (written 2026-12-26 by the cloud session)
## What the user wants
A Far Cry 4-style outpost mission (not open world yet) in an alternate-reality occupied Tbilisi, looking like the ACTUAL city. Desktop only, mouse and keyboard. Latest request: much better visuals, as a downloadable desktop game. Their laptop has an RTX 5060. They asked for separate subagent teams per department (plot, cinematography, art, mechanics, weapons, difficulty...), coordinated by a lead, with only HIGH-LEVEL updates in chat. Approved title: Warm Water / თბილი წყალი.
## State of `main`: runs, mission completable
Complete: story, mission director, UI, audio, characters v1, weapons v1, player, AI and three difficulties, level from real map data, cutscenes. Last check (software renderer): loads without errors; scripted mission test passes to the flag. Commit `fa0e133` (called "v1-web" in the notes; run `git tag v1-web fa0e133`) = the finished first version before the visual upgrade (use it for before/after).
## Visual upgrade v2: in progress, all five teams stopped mid-way by a usage limit
- LIGHTING (src/cine): DONE on branch `lighting-v2` (2026-12-26): cascaded soft shadows, baked bounce light, reflections, TAA, DOF, auto exposure, AgX grade. `wip/lighting-v2` is superseded. After changing world geometry, the sun or the sky run `node tools/bake-gi.mjs` (2-4 minutes, writes assets/gi.bin). Without that file the game falls back to open-sky ambient.
- WORLD (src/world): scanned props are placed (scans.js: `G.scan.put(id,x,y,z,ry,scale,opts)`, instanced with three detail levels), trees, bushes, grass and rocks replaced (nature.js `plants()`). The scans' leaf transparency was lost in conversion; core/props.js rebuilds it for the ones with a black background (LUMA). fern_02 and shrub_01-04 cannot be used until their alpha maps are fetched. Still to do: building depth, street life, waterfall.
- CHARACTERS: soldiers rebuilt in code (cloth.js scans, folds, gear; 28-42k triangles near). Riflemen now use an imported body (Microsoft Rocketbox, MIT) fitted to our skeleton: src/actors/people.js, tools/people/README.md. Heavy, sniper, officer and civilians are still the coded ones, with weak bare faces. An unused sculpting pipeline started in src/actors/test/bake (Python + C++, uses the CC0 MakeHuman base mesh from github.com/makehumancommunity/makehuman, path in env MH). Nothing is connected yet.
- WEAPONS: textures and simulated fire/smoke sheets are baked in src/weapons/tex (scripts in src/weapons/bake) but nothing in the game loads them yet.
- UI: Ultra level, render scale, fps counter, quit, fonts, credits: written, final checks unfinished. An Electron quit after switching full screen off once failed in a test: recheck. renderScale is applied.
## Do first on the laptop
1. Measured on the RTX 5060 laptop, ULTRA at 2560x1440: about 105 fps at the overlook and square, 100 in a firefight, with ~0.1 s hitches in combat still to fix.
2. Listen to the audio: nobody ever has.
3. Next: world, characters, weapons. Keep the game running after every step.
4. Have the user playtest: Rebel stealth may be too hard (bots were detected in every run), dropped guns and some ragdolls settle badly, Georgian menu words and building fronts need the user's eye.
5. `npm run dist:win` builds a zip in dist/ (never tried). Consider merging lib/ copies if three is upgraded.
## Testing
- Start here, cheap: `node tools/gym.mjs <out> names` (sandbox contact sheet, no city) and `node tools/check.mjs` (text-only tests of the real game; `--views 1`, `--fps 1`). Plans: docs/ROADMAP.md.
- Real GPU: `node tools/perf.mjs` (fps; `--run "code"` runs a test), `node tools/views.mjs <prefix>` (fixed screenshots into shots/).
- `node tools/shot.mjs --q "auto=1" --size 1600x900 --js "g.step(2)" --out shots/x.png` (screenshot plus errors; make `shots/` first). It forces the software renderer: remove the swiftshader flags in the script to use the GPU.
- Mission: `--js "return (await import('/src/player/tests/mission.js')).run(g)"`. Also src/player/tests/{arena,routes,climbs}.js, src/ai/test/checks.js, `node src/ai/test/bots.mjs`, `node src/audio/test/run.mjs`, `node tools/e2e.mjs` (real clicks; calls python3).
- Everything was written on Linux. Watch for path and `python3` vs `python` issues on Windows.
## Data and licences
Map: Overture Maps/OpenStreetMap (ODbL, attribution required), AWS terrain tiles; tools/geo regenerates src/world/geo-data.json. Scans: Poly Haven, CC0. Fonts: Noto, OFL (licences in assets/fonts). Scans are git-ignored; recreate with `npm run assets`.

## Open notes (2026-12-26)
- Rare slow spell: in 2 of about 13 test fights (once before batch 2, once after) frames took 50-70 ms for up to 6 s with the GPU at 100 %. Not smoke, not a burning barrel; not reproduced in 3 minutes of forced fighting. Cause unknown.
- Driving sandbox: `node tools/drive.mjs --play`. Numbers in src/vehicles/tune.js. It wraps player, ai and weapon methods at runtime (list in src/vehicles/index.js); renaming those breaks it. Mines do not react to cars yet.
- New objects that appear mid-game should go through src/core/warm.js once at load, otherwise the first sight of them freezes the game.
- Launcher and mine supplies follow each mission's papers and crates (src/player/traps.js); weapon finds are in src/weapons/finds.js.
