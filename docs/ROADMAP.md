# Roadmap (2026-12-26)

"Verified" means read in the code (nothing was run). "Estimate" and "assume" mean what they say. Sizes: S = under a day of agent work, M = a few days, L = a week or more (all estimates).

## 0. Build order (decided 2026-12-26)

Each batch ends playable and merged. Items inside a batch touch different files and can run in parallel; batches run in order.

| Batch | Parallel tracks | Why now |
|---|---|---|
| 1 (done) | Mines, tripwires, launcher (weapons) / checkpoints and saved results (story, ui, main) / carry and hide bodies (player, ai) / combat stutters (core, actors) | Improves the mission we have; every later mission reuses it |
| 2 (done, except faces for the other characters) | Missions as data (world, story; blocks everything after it): **done 2026-12-26, same map only** / imported character models (actors) / more guns and attachments (weapons) | Second mission needs the first; art and guns do not depend on it |
| 3 | Mission 2 "The Stairs" / one enterable house with breakable windows / radio operator and other enemy types | |
| 4 | Vehicle prototype in the sandbox (drive, shoot from, enemy drivers) / snow and ski prototype in the sandbox | Both need new movement and AI; prove the fun before building a map |
| 5 | Mission 3, winter: lift, skiing, snowmobile chase | |
| 6 | City tiles and streaming; vehicle mission on the wide embankment road; then free roam | Vehicles need long wide roads, which the old town lacks |

**Weapons by mission:** 1 suppressed pistol, rifle, scoped carbine, crossbow, grenades, molotov, mines and tripwires, one launcher to find; 2 shotgun, SMG, attachments found in the level; 3 bolt-action rifle, flare gun; vehicles: mounted machine gun.

**Traps and crafting:** kept, without a crafting menu. Traps are found ready to use or rigged from what is already in the pocket (a grenade plus a tripwire), placed with one key, few at a time. Collecting parts for snares and pit traps only in a forest mission, where it would be the core of that mission rather than a distraction here.

## 1. Feature scan (single-player only)

FC = Far Cry 3-6, CoD = Call of Duty campaigns, BF = Battlefield campaigns. The series column is general knowledge, not checked game by game.

| Feature | Series | Have it? (file under src/) | Value | Effort | Notes |
|---|---|---|---|---|---|
| Gun pickup, ammo looting | all | Yes (player/loot.js, amounts in weapons/defs.js LOOT) | - | - | Added 2026-12-26 |
| Attachments, customisation | FC, CoD | No (weapons/defs.js is fixed; pistol is suppressed, carbine scoped) | med | M | Suppressor or scope found in the level beats a menu |
| Crafting, upgrades, skills | FC | No | low-med | M | Three or four unlocks at most; one mission cannot feed a tree |
| Takedown variety | FC, CoD | Partial: chain takedown (player/combat.js) | med | M | No ledge or drop takedown (target must be within 1.5 m in height), no thrown knife |
| Body carry and hide | FC (some) | No. AI finds bodies; hidden ones only within 3.5 m (ai/perception.js) | high | M | The AI half already exists |
| Distraction | FC, CoD | Thrown rock (player/gadgets.js) | med | S | Add a radio or a water valve that draws a guard |
| Alarms, reinforcements | FC | Yes (ai/calm.js, ai/index.js, core/difficulty.js) | - | - | |
| Enemy archetypes | all | rifleman, heavy, sniper, officer (ai/types.js) | high | M | Add radio operator, dog handler, shield, flare man |
| Companions, allies | FC, CoD, BF | No; Nanuli is radio only, captives do not fight (story/civilians.js) | med | L | Start with one scripted ally action, not follower AI |
| Vehicles, boats | FC, BF, CoD | No; the truck is a static prop (world/kit.js) | low now, high for open world | L | Old-town lanes are too narrow; reinforcements arriving by truck is a cheap visual |
| Mounted guns | all | No | low-med | S | One on the embankment for loud play |
| Traversal | FC | Sprint, slide, mantle, ladders, zipline, wading (player/movement.js, view.js, world/climbs.js) | med | M | Missing: swimming, grapple, roof routes |
| Drones, recon | FC, CoD | Binoculars with tagging, map (player/gadgets.js, ui/map.js) | low | M | Binoculars suit the tone better |
| Destruction | BF, FC | Explosive props only (world/interact.js) | med | L | See section 5 |
| Enterable buildings | all | No (world/buildings.js) | high | L | See section 5 |
| Day/night, weather | FC, BF | Fixed dawn (cine/look.js) | med | M-L | Each time of day needs its own GI bake |
| Side activities | FC | Optional objectives only (story/index.js) | med | M | |
| Collectibles | FC | Five papers (world/level.js) | low | S | Enough |
| Dynamic events, patrols | FC | Patrols and soldiers' chats (ai/calm.js); no random events | med | M | Shift change, supply drop, inspection |
| Liberating areas | FC | Flag and outro (story/index.js); nothing persists | high for open world | M | Neighbours return to the square |
| Saves, checkpoints | all | No; only settings persist (ui/settings.js) | high | M | Death restarts the mission |
| Fast travel | FC | No | open world only | S | |
| Killcam, photo mode | CoD, FC | Takedown slow-motion only | low-med | S-M | Photo mode is cheap and suits the city |
| Accessibility | all | Sensitivity, FOV, invert, subtitles, head bob, volume, quality (ui/settings.js) | med | S-M | Missing: rebinding (core/input.js is a fixed table), subtitle size, colour-blind markers, aim assist |
| Replay challenges | FC | S to C rank, three difficulties (story/index.js, core/difficulty.js) | med | S | Best results are not stored. FC4 lets you replay outposts ([Far Cry Wiki](https://farcry.fandom.com/wiki/Outposts/FC4), via search summary) |
| Dynamic music | all | Yes, mood-based (audio/music.js, audio/events.js) | - | - | Nobody has listened to it yet (HANDOFF.md) |
| Night vision, lights out | CoD | No | low | M | Modern Warfare 2019 built missions on it ([PC Gamer](https://www.pcgamer.com/games/fps/so-far-the-battlefield-6-campaign-is-satisfied-being-a-call-of-duty-cover-band)); needs a night setting first |

## 2. Ten best next features 

1. **Mid-mission checkpoints.** HANDOFF says Rebel stealth may be too hard. Restarting everything on each detection makes that worse.
2. **Body carry and hide.** The core stealth verb that is missing; the AI already treats hidden bodies differently.
3. **Stored results and replay goals.** Best rank and time per difficulty, plus "no alarm" and "takedowns only". Cheapest replay value.
4. **Radio operator enemy.** Calls reinforcements unless dealt with first. New decision, reuses alarm code.
5. **Breakable windows and doors.** Small, visible, and the groundwork for houses.
6. **A few enterable houses.** New routes, hiding places and fights. Biggest gain per district, also the biggest cost here.
7. **Drop, ledge and water takedowns.** Rewards the vertical map and the stream channel.
8. **Outpost replay variants.** Shuffled patrols and posts, later dusk or rain. Far more play from one map.
9. **Rebinding and readability options.** Expected of a downloadable PC game.
10. **Freed captives do something.** Otar opens the hot main (steam cover), Zaira rings a bell (distraction). Ties story to play without follower AI.

## 3. Second mission

All concepts keep the rules: fictional 4th "Granit" Brigade only, civilians never targets, no objectives in the mosque or any church or other place of worship, map attribution stays. Positions are approximate, from memory; check them on the map before committing.

**A. "The Stairs" (Sololaki, around the Betlemi stairs, about 0.5 km west). Recommended.**
Night into dawn. The Brigade has put a listening post and searchlights above the courtyards. Cut the generator, recover the confiscated radios, get out over the roofs. Reuses stealth, alarms (the generator), ziplines, ladders, papers and the flag or an exfil point. The churches and the old fire temple nearby are scenery only.
Why: it adjoins the current map, so it is also the first open-world seam. Wooden courtyards are the natural home for enterable houses. The current data fetch (tools/geo/fetch.py, west edge 44.8040) probably already covers it.

**B. "Lost Property" (Dry Bridge and its park, about 1.5 km north-west).**
The flea market has been closed and its goods hauled to a depot by the river. Recover them. Open sightlines, bridge and embankment, river. Needs new data, stall props and many civilians, which raises the risk of failing by crossfire and costs AI and draw calls.

**C. "Off the Air" (Mtatsminda funicular, about 1.5 to 2 km west).**
Take back the loudspeaker and jamming relay at the top; climb the slope or the track. Great views and sniping. Needs much more terrain, mostly empty hillside, and a new funicular system.

### What assumes one hard-coded mission and map (verified)

**Done 2026-12-26:** a mission is data (`src/missions`, how-to in CONTRACT.md): placements, objectives, words, goals, loadout, saves and results per mission, mission select. The rows for world/level.js, story/* and the menu half of ui/screens.js are solved for missions on this map. The map itself is still the only one, so the other rows stand. Also open: player/traps.js places the launcher and spare mines once per session from the first mission played; the fixed dawn (cine/look.js, gi.bin) is not a mission setting.

| File | Assumption | Must become |
|---|---|---|
| world/index.js | Loads './geo-data.json'; literal play-area, lid and border boxes; calls landmarks, narikala, props, level directly | `missions/<id>/` config: geo file, bounds, builder modules |
| world/level.js | Every spawn, alarm, cage, crate, anchor | Per-mission markers data |
| world/geo.js, terrain.js, far.js | Ground edits, gorge, rock and town regions as x,z tests | Per-district terrain rules |
| world/landmarks.js | Buildings picked by **array index** (`by(621)`, `by(625)`, `by(1343)`); a re-fetch of map data silently moves them | Stable source ids: tools/geo/prep.py currently drops them |
| world/narikala.js, props.js, climbs.js, nature.js | Hand placement for this quarter | District content modules |
| story/index.js, data.js, lines.js | One objective flow, radio lines, PLACES coordinates, "bath square" | Mission script plus data: objective list, triggers, text |
| ui/map.js, ui/screens.js | Fixed map VIEW window; single mission in the menu | From mission config; mission select |
| cine/shots.js, setdress.js, backdrop.js, far-data.js | Named anchors and a far city baked around this origin | Per-mission shots; one shared city frame |
| cine/index.js, tools/bake-gi.mjs | One assets/gi.bin | One file per district |
| tools/geo/fetch.py, prep.py | One bbox and origin; Linux certificate paths | Arguments; shared city origin |
| tools/views.mjs, player/tests/*, ai/test/* | Coordinates of this map | Read markers, or keep per mission |

## 3b. Snow chapter (idea, not started)

Prompted by a friend's game, "Thin Air" / "Half Breath" (https://half-breath.kviskr.workers.dev/, also three.js + three-mesh-bvh + Electron). He allows us to use his asset list with credit. We take the lessons and sources, not his mission: no drone-and-sniper climb.

**Why it looks so good (from 16 frames of the clip and its credits):** real measured terrain and aerial photos (swissALTI3D, SWISSIMAGE) rebuilt by hand near the path; one narrow route, so all detail goes where the player looks; distant scenery painted over their own renders; a low sun with blue shadows on snow; real-model hands and gear filling the screen; strong sound. Little of it is engine technology we lack.

**Ours, proposal: "The Second Winter", Kazbegi.** A flashback: the game opens in the third spring of the occupation, so this is the winter before. Tako carries a radio over a closed stretch of the military road, at dusk, past a Granit Brigade snow post. Snow drives the play: footprints that patrols follow, wind that covers sound, whiteouts to move in, warmth from stoves and engines as short safe stops. Gergeti church is on the skyline only, never an objective. Alternative: Kus Tba or Tskneti, snowy pine woods; closer to our stealth but needs a convincing forest, and gives up the mountain view.

**Skiing (requested by the owner 2026-12-26; do it together with this mission, it is required to finish it).** Gudauri, the ski resort on the same military road, is the natural place.
- Lift up: walk to the loading spot, the chair arrives, [E] to sit, look around freely while riding, get off at the top with a push. The garrison uses the lift too, so the ride is a scouting or exposed moment, and it can be stopped with you on it. The zipline code (player/movement.js) is a starting point for riding a cable.
- Skiing: downhill acceleration, edge carving (turning costs speed), tuck, snowplough and hockey stop, small jumps and landings, falls after hard landings or hits, deep snow slower than piste. A new movement mode next to climb and zip in player/movement.js; body lean and camera roll in view.js with a comfort setting.
- Fighting on skis: one-handed pistol while moving; the rifle needs a glide or a stop; wide sway while carving; soldiers on skis or snowmobiles who chase, overtake and crash. Needs downhill path-following AI, since nav.js is for walking.
- Sequence idea: lift up quietly, take the post at the top, then a chased descent to the road.
- Research first: how SSX, Steep, Alto's Odyssey and the Call of Duty snow chases handle carving, speed feel and aiming. Real ski physics only as far as it feels good.
- First step: a plain slope with skis in the sandbox, tuned until it is fun with no enemies. Size (estimate): L.

**What it takes (sizes are estimates, same scale as section 1)**
| Piece | Size | Notes |
|---|---|---|
| Mission as data (M0 below) | M | Required first |
| Snow look: sparkle, blue shadow, drifts, spindrift, breath, dusk light | M | Prototype in the sandbox |
| Terrain from height data, hand-shaped near the path | M-L | Copernicus GLO-30 is about 30 m per sample, far coarser than the Swiss data; near ground must be sculpted and covered with rock and snow scans. Check that the Georgian tiles are released |
| Painted or photo-based distant peaks | S-M | |
| Footprints and trails that the AI can follow | M | |
| Winter clothing, gloves, gear | M | Easier after the character change below |
| Snow sounds and wind | S | |

**Order:** (1) one-view snow prototype in the sandbox at any time, to judge the quality; (2) M0; (3) "The Stairs"; (4) this chapter as mission 3. It needs neither open world nor enterable houses, so it can swap places with "The Stairs" if the prototype impresses.

**Useful now, before any snow:**
- Microsoft Rocketbox (MIT, 115 rigged characters, shared skeleton): candidate base for soldiers and civilians. The biggest quality gain on the list.
- Vehicles (Sketchfab, CC BY 4.0): PAZ-3205, ZiL-130, KamAZ 5330, VAZ 2107, GAZ, UAZ "Buchanka", IZH-2715. Right for Tbilisi streets. Remove plates and brands, as he did.
- Sandbags, brick and roof rubble, mattress, antennas, satellite dish, metal door (Sketchfab, CC BY 4.0): dressing and future destruction.
- Free Firearm Sound Library (CC0), Freesound snow steps and choughs.

**Licence rules**
- CC BY 4.0: name each original author, link, licence and changes in our Credits. His permission does not replace theirs. Credit him too.
- Sonniss GDC bundle: read its licence first; do not commit raw files to the repository.
- Swiss data: only if we use it (credit swisstopo). Copernicus DEM and Sentinel need their own credit lines.
- Kimodo (motion): some model versions are research-only; use one released for commercial use.
- Autozak and other real police or army markings: remove; the occupying unit stays fictional.

## 4. Open world across Tbilisi

**Today (verified).** geo-data.json is 739 KB: 1409 buildings and 1169 road pieces over a 1.1 km terrain square. Only the part about 310 x 257 m (157 buildings) is built as play area. Everything is generated at startup: batch.js merges geometry into 22/44/66 m chunks, lod.js toggles them by distance, physics.js builds one BVH from all colliders, nav.js builds a 1 m layered grid by raycasting the whole area, tools/bake-gi.mjs writes one 10.2 MB light volume (2 m probes). Nothing loads or unloads.

Each milestone leaves a playable game.

- **M0. Mission as data (M).** The table above. Stable building ids. Same game, nothing visible changes.
- **M1. Second district as a separate mission (L).** Parameterised fetch and prep, one city-wide origin, per-district geo and GI files, mission select.
- **M2. Tiles (L).** 132 m tiles (a multiple of the 22, 44 and 66 m chunks). Each tile owns its meshes, collider BVH, prop list and markers, with `load()` and `dispose()`. Keep the two current districts resident while proving it.
- **M3. Offline bakes (M).** Precompute nav per tile to a file (compact column grid, stitched edge links) instead of raycasting at load. Physics queries walk the tiles a ray or capsule touches. Bake GI per tile with a one-tile margin for seams. Consider 3 m probes and fewer height layers.
- **M4. Streaming (L).** Load a ring of about 3x3 tiles, preload ahead, generate geometry in a worker or prebuild it to binary, upload a few meshes per frame. Districts connect: walk from the baths to Sololaki.
- **M5. World state (M).** Save what changed: liberated outposts, dead enemies, taken pickups, broken objects, player position. Store a change list per tile, not the world.
- **M6. Simulation by distance (M).** Full AI within about 80 m, slow ticks to 200 m, beyond that only data (post, alive or dead, route progress). No ragdolls or grenades outside the near ring.
- **M7. More districts, travel (L each).** Fast travel between liberated flags; vehicles only if wide roads are in.

**Floating origin:** assume not needed. Within 5 km of the origin, 32-bit float precision is below a millimetre. Keep the baths as origin and revisit past that.

**Budgets (estimates, to be measured at M2).** Light: 10 MB for 0.08 km² is about 125 MB per km², so keep only nearby tiles in memory, and coarser probes are worth trying for the install size. Geometry: hold the resident set to what runs today plus one ring of low-detail stand-ins. Loading: first load under 20 s, streaming work under 4 ms per frame. Keep ULTRA within VISUALS.md (5-6M triangles, under 1200 draw calls).

**Biggest risks.** (1) Startup generation (textures, geometry, nav) may not slice into small enough steps, causing hitches; combat already has 0.1 s ones. (2) Hand-made landmarks are what make it look like Tbilisi, and they do not scale: each district needs real art work. (3) Map data quality for heights, floors and roofs varies, and steep streets may break generation or nav. (4) Seams in light, terrain and nav. (5) Repo and download size: about 1 GB of scans already. (6) ODbL attribution must stay, and derived map data carries its terms.

## 5. Enterable and destructible houses

**Today (verified).** `house()` in world/buildings.js builds each footprint edge as wall cells with a recessed window quad using a painted interior (`L.window`), no floors inside, and one full-height collider quad per edge. All of it is merged into shared chunk meshes.

| Choice | Option A | Option B | Verdict |
|---|---|---|---|
| Which houses | 4 to 8 hand-picked per district | All 157 | A. All means interiors, nav and light for every odd footprint, plus triangles you never see |
| Destruction | Breakable windows, doors, marked wall panels, a few pre-fractured sections | Free destruction of anything | A. B means runtime fracture, no batching, nav rebuilds and invalid baked light |

Effects of option A:
- **Geometry:** an `opt.enterable` path in `house()`: inner wall faces, floor, ceiling, real openings, stairs later. Keep the fake shader everywhere else.
- **Colliders:** split the edge quad around openings. physics.js has one static BVH, so add a small dynamic list (one BVH per breakable) that raycast, lineOfSight and moveCapsule also check.
- **Nav:** nav.js already supports stacked floors. A 1 m grid with 0.35 m clearance will often miss a 1.25 m doorway, so add explicit door links that can be switched on and off.
- **Batching:** draw breakables as InstancedMesh or separate meshes, not merged into chunks. Broken pieces: swap to a stand-in, pooled debris, no persistent rubble.
- **AI:** sight and cover follow colliders, so glass needs a "see through, stops nothing" flag. markers.cover is static: add window and doorway cover points, remove them when a panel breaks. Guards need to search rooms.
- **Light:** 2 m probes will leak through 0.2 m walls and leave odd interiors. Use an interior flag per room with its own ambient and a few baked or fake lamps. Destruction does not re-bake; keep breakable holes small enough that nobody notices.

**Recommended first step:** one ground-floor house beside the bath square with two doorways and two breakable windows, built on the dynamic collider layer and door nav links. Done when a guard walks through it, sees through a broken window, a test asserts the path and sight lines, and draw calls barely move. Then decide how many more.

## 6. Making development cheaper in tokens

**In place since 2026-12-26:**
- **Sandbox** (`?gym=names`, src/stubs/gym.js): a flat courtyard with the real materials, lighting, scans, plants and soldiers, no city, navigation or missions. `node tools/gym.mjs <out> crate,bags,rifleman` writes ONE labelled contact sheet and prints triangles and errors. Try new looks here first; add an exhibit with one line in SHOW.
- **Text check:** `node tools/check.mjs` loads the real game once, runs the mission and loot tests and prints only failures. `--views 1` compares seven fixed views with tools/views-ref.json and names the ones that changed (unchanged views score about 0.6; over 6 is worth a look; `--save 1` accepts the new look). `--fps 1` adds frame rates.

Ideas not done yet:


Verified: about 1.1 MB of source and tools, of which 210 KB is src/cine/far-data.js on 6 lines; 1361 of 5464 lines in src exceed 200 characters, the longest about 1000. Token figures below are estimates.

1. **Assert state in text.** Extend player/tests/mission.js, routes.js, climbs.js, ai/test/checks.js into one `tools/check.mjs` that loads once on the real GPU, runs them all and prints only failures plus one summary line (triangles, draw calls, errors). Add asserts for every new feature (door path exists, pickup raises reserve, body hidden).
2. **Compare images by number.** Keep reference shots for tools/views.mjs. Downscale new and old (for example to 160 x 90), report mean and worst-tile difference per view, and open only views over a threshold. Make views repeatable first: fixed time, frozen random seed, settled TAA.
3. **One contact sheet.** src/world/sheet.py already exists. Twelve views at 1280 x 720 cost roughly 14k tokens; one sheet of 320 px thumbnails roughly 1k. Move it to tools/, call it from views.mjs, open a full view only to inspect a problem. Never screenshot at 1440p just to check that something loads.
4. **Shorter lines.** One formatting pass (width about 140) over src, in its own commit, when no other agent is editing. It will make files much longer in lines but partial reads, grep hits and edits far smaller. Exclude data files (far-data.js, plants-data.js) from searches.
5. **A code map.** docs/MAP.md, about 60 lines: one line per file, plus "to change X, edit Y". Also fix stale parts of CONTRACT.md (it still says no external assets and a hosted page).
6. **Quiet tools.** shot.mjs and views.mjs: dedupe and cap console output, no full stacks unless `--verbose`. Fix `python3` in tools/e2e.mjs for Windows. Run long bakes in the background and print one line.
7. **Parallel agents with owned folders.** The CONTRACT ownership rule works: world, ai, player, weapons, ui can run side by side. Give shared files (main.js, core, level.js) one owner, use worktrees for risky work, require reports under 150 words. Parallelism saves time, not tokens: each agent re-reads context, so split only where the work is large.
8. **Fresh session per task.** Keep HANDOFF.md short and current, move finished notes out of BOARD.md, commit after each working step so a new session starts from `git log` and the map.

## Batch 3 status (branch `batch-3`, 2026-12-26)
**Merged to `main` on 2026-12-26:** mission 2 "The Stairs" (Sololaki, own map file in `src/world/maps`), the enterable house with breakable glass, detailed faraway buildings, varied fronts, doors and posters, ladders held by the rungs, no music in fights (22 s of quiet after; the `combat` mood in `score.js` waits for a real fight score), one paper map per world (`world.sheets` in `src/ui/map.js`, may be unknown until found).
Still in their own branches: `winter` (ski sandbox, story), `bunker` (torch, dark, cameras, broadcast). Next steps and the owner's notes: `FEEDBACK-2026-12-26.md`; story: `LORE.md`, `missions/two-cups-and-vera-script.md`.

Owner's wishes added: more detailed faraway buildings outside the play area; cheap variety among play-area houses (walls, doors, windows); correct door heights; posters never across doors.
- Done: doors stand on the highest ground across their width with a step below, heads level with the windows (`house()` in buildings.js). Each entry of `G.faces` now has `open`, `clear(u0,u1,y0,y1)` and `door(u,r)`: use them for anything hung on or stood against a wall.
- Done: house variety (per-house character from `hash` in `house()`), steps under doors that follow the slope, windows with a room behind the glass.
- Done: first enterable house (building 622 at the south post, `houseOpts` in landmarks.js; `interior.js`, `glass.js`; test `tests/house.js`). `physics.shot()` is for things that fly through glass, `physics.setPart()` switches a named collider, `lineOfSight` passes glass, `nav.link()` joins the two sides of a doorway.
- In progress by helpers: faraway buildings; Mission 2 "The Stairs" with per-map modules.
- Then: supplies or a guard inside the house, full checks, new view references, merge.

## Owner's next mission: Vera Park and the bunker (2026-12-26)
Soldiers hold Vera Park. Take out a few quietly, find the ordinary-looking, barely locked door in the bar, climb down a very long ladder in the middle of the park into a dark Soviet bunker, and liberate it. Realistic-ish look; the player gets a flashlight. Reference and layout: docs/missions/vera-bunker.md (being written from the owner's video). Comes as the third mission; the winter and skiing mission follows. Needs its own map data download (ask first).
