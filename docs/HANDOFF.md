> See [LOG.md](LOG.md) first for current release status, ownership and tests. This file preserves the earlier plan and findings.

# Handoff (updated 2026-12-27)
**Next work, ranked: docs/NEXT.md. Newest playtest notes: docs/FEEDBACK-2026-12-28.md.**
## What the user wants
A first-person stealth-action game in an alternate, occupied Tbilisi that looks like the ACTUAL city. Desktop only. RTX 5060 laptop. Title: Warm Water / თბილი წყალი. High-level, plain updates in chat; work split over helpers where it can run in parallel; pictures looked at before anything visual is called done.
## The story in order, and where it lives
| Mission | Files | Text |
|---|---|---|
| 1 Warm Water (baths) | missions/baths.js, world/maps/abanotubani.js | story/data.js, story/lines.js |
| 2 The Stairs (Sololaki) | missions/stairs.js, world/maps/sololaki.js | story/stairs.js |
| 3 Winter (`winter`) | missions/winter.js, src/winter, src/snow, player/ski*.js | docs/missions/second-winter.md |
| 4 Two Cups (`cups`) | missions/cups.js, world/cups*.js | docs/missions/two-cups-and-vera-script.md (wins over older texts) |
| 5 Vera Park (`vera`) | missions/vera.js, world/vera.js, world/bunker*.js | the same script, vera-bunker*.md |
All five are in main (2026-12-27), tested by script, not yet played by hand. Surrender: ai/surrender.js. Breakable objects: world/breakables.js. The winter mountain is real Gudauri (Copernicus GLO-30, origin 42.4804 N 44.48216 E, about 400 m west of the Shino chairlift): winter/heights.bin, made by tools/geo/winter.py, read by winter/heights.js; far mountains out to 31 km in snow/far-relief.js. winter/land.js moves the real ground only for the yards, road, gas house, gallery and part of the piste. Hotel, lift, road and gallery themselves are invented. Kazbek (bearing 7°, 24 km) is hidden by the ridge from here, so its spoken line is unused. Start one directly with `?mission=<id>`. Sandboxes: `?gym=bunker|snow|drive`.
Lore: docs/LORE.md, tone: docs/missions/captivity-lines.md (friendly and cruel guards side by side, nobody intervenes, traces and not acts, threads may stay open). Owner's playtest notes: docs/FEEDBACK-2026-12-26.md.
**Undecided, do not plant or hint at it:** the "unsigned treaty" idea.
## Voices
Lines: src/story/voices/*.js, `{who,en,say,dir}` (`en` = subtitle and must equal the text in the story files, `say` = Georgian or Russian). Cast: voices/cast.js. Player: src/audio/voice.js (`ctx.voice.say`; dialogue that only knows its subtitle finds its recording by itself). Recorder: `node tools/voices.mjs [--only baths] [--dry|--check|--prune]`, key `ELEVENLABS_API_KEY` in the git-ignored .env of the main folder; it records only what is missing, `--check` listens back.
The files made so far come from a FREE ElevenLabs plan: placeholders, to be recorded again on a paid plan before any release (delete assets/voice and run the tool). Only ready-made or designed voices, never a copy of a real person.
## Before a public release
Written permission for assets/music/anthem.mp3 (now only linked and credited); voices on a paid plan; credits complete (map attribution, scans, anthem, inspiration for the ski mission).
## Lighting
After changing world geometry, the sun or the sky run `node tools/bake-gi.mjs` (2-4 minutes). Without the file the game falls back to open-sky ambient.
## Playable copy
`node tools/release.mjs` builds `dist/Warm Water/Warm Water.exe` in the main folder from the committed state (close the game first); `node tools/tryrelease.mjs` opens it and starts every mission by the menu. The owner plays from there: refresh it after each merge. Still in the old coded bodies: heavy, sniper, Lyutov's escort (`named_section`), rebels. Winter voices: 187 lines left to record (`tools/voices.mjs --only winter`) when the ElevenLabs allowance is back.
## Speed (ultra, 1920x1080, laptop on Balanced, 2026-12-27)
Baths 80-88 fps, Sololaki 72-92, winter 73-84, Two Cups 114-148, Vera Park 63-66. Version 5185adb measured the same in the baths that day (80-88), so differences to older notes come from the machine. Use `perf.mjs --vsync 1` to judge stutter: without screen sync the driver queue makes every 7th frame look slow. A test copy left behind by a crashed script holds up to 5 GB of graphics memory: check for stray electron.exe with a temp profile (`ww-*`) before measuring.
## Known gaps
Heavy, sniper, officers and civilians still have the older coded bodies. Leaf transparency of some plant scans is missing (fern_02, shrub_01-04 unusable). Nobody has listened to the sound effects critically. `npm run dist:win` was never tried.
## Testing
- **Several experiments: open the game once.** `node tools/live.mjs start --page "?mission=vera"` in the background, then any number of `node tools/live.mjs run "js" --fresh rebel [--out shots/x.png]` (under a second each plus the experiment), `load ["?mission=cups"]` after changing game code or for another map (15-24 s), `stop` at the end.
- All tools open the game through tools/lib/open.mjs: straight on the wanted map, with the compiled shaders of the last run kept in %TEMP%/ww-shaders (WW_COLD=1 for a player's very first start, about 20 s longer). Put all suites in one `check.mjs --only a,b,c`: it loads each map once; all 16 take 3 minutes.
- Where a load goes (warm, 16 s, 2026-12-27): decoding and uploading scans about 5 s, generated textures 3 s, sound effects 2 s, navigation 1.8 s, soldiers' cloth 1.7 s. Next step if wanted: ready-made GPU-compressed textures and saved results for the rest.
- Start here, cheap: `node tools/gym.mjs <out> names` (sandbox contact sheet, no city) and `node tools/check.mjs` (text-only tests of the real game; `--views 1`, `--fps 1`). Plans: docs/ROADMAP.md.
- Real GPU: `node tools/perf.mjs` (fps; `--run "code"` runs a test), `node tools/views.mjs <prefix>` (fixed screenshots into shots/).
- `node tools/shot.mjs --q "auto=1" --size 1600x900 --js "g.step(2)" --out shots/x.png` (screenshot plus errors; make `shots/` first). It forces the software renderer: remove the swiftshader flags in the script to use the GPU.
- Suites: `node tools/check.mjs --only mission,missions,stairs,checkpoint,guns,melee,loot,traps,house,carry`; `node tools/bunker.mjs`, `node tools/snow.mjs`, `node tools/drive.mjs` (each also `--play`). In scripts for perf.mjs `--run` the real clock stands still: step with `g.step(s,1/60)`.
- Mission: `--js "return (await import('/src/player/tests/mission.js')).run(g)"`. Also src/player/tests/{arena,routes,climbs}.js, src/ai/test/checks.js, `node src/ai/test/bots.mjs`, `node src/audio/test/run.mjs`, `node tools/e2e.mjs` (real clicks; calls python3).
- Everything was written on Linux. Watch for path and `python3` vs `python` issues on Windows.
## Data and licences
Map: Overture Maps/OpenStreetMap (ODbL, attribution required), AWS terrain tiles; Gudauri heights: Copernicus WorldDEM-30 (notice in Credits is required); tools/geo regenerates src/world/geo-data.json. Scans: Poly Haven, CC0. Fonts: Noto, OFL (licences in assets/fonts). Scans are git-ignored; recreate with `npm run assets`.

## Open notes
- Rare slow spell: in 2 of about 13 test fights (once before batch 2, once after) frames took 50-70 ms for up to 6 s with the GPU at 100 %. Not smoke, not a burning barrel; not reproduced in 3 minutes of forced fighting. Cause unknown.
- Driving sandbox: `node tools/drive.mjs --play`. Numbers in src/vehicles/tune.js. It wraps player, ai and weapon methods at runtime (list in src/vehicles/index.js); renaming those breaks it. Mines do not react to cars yet.
- New objects that appear mid-game should go through src/core/warm.js once at load, otherwise the first sight of them freezes the game.
- Launcher and mine supplies follow each mission's papers and crates (src/player/traps.js); weapon finds are in src/weapons/finds.js.
- `carry` "settles on slopes and stairs" failed about 1 run in 10 (random spots). `guns` "checkpoint brings it all back" failed once and never again.
- Worktrees under .claude/worktrees share node_modules and most of assets through junctions: never delete recursively through them.
