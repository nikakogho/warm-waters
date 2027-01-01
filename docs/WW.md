# WW • quick experiments in a real game

Run from the project root with the normal dependencies and assets installed.
Use the same worktree and WW_SESSION environment value in both shells.
Set a unique value for concurrent agents on the same worktree. Different
worktrees have separate pipe names automatically. Coordinate GPU use with the
other agents. Use `node tools/gpu.mjs tools/check.mjs --only mission` to queue a job
across worktrees, and `node tools/gpu.mjs list` to inspect the queue. `node tools/gpu.mjs recent` shows wait and run times with the package revision or development HEAD at launch. An arrow flags a revision change during the run. A stable HEAD does not rule out uncommitted edits.
The shared lock is `$env:TEMP/ww-gpu-lock`. For a long-lived session
queue the start command, then send commands and stop without the wrapper.
The fleet, Rustaveli and mast probes already take the lock internally.
After interrupted tests check the exact temporary profile and PID before
cleaning up any stale lock. Do not stop unrelated Electron applications.

In the first shell, run `node tools/ww.mjs start baths` and wait for
`live`. This keeps a hidden, muted Electron game open with a temporary
profile. Only explicit steps advance its simulation. In the second shell run

```powershell
function Invoke-WarmWater { node tools/ww.mjs @args }
Invoke-WarmWater fresh rebel
Invoke-WarmWater inspect
Invoke-WarmWater inspect markers
Invoke-WarmWater goto alarmNorth flag
Invoke-WarmWater sheet shots/alarm.png
Invoke-WarmWater step 1 forward,sprint
Invoke-WarmWater inspect enemies
Invoke-WarmWater explain
Invoke-WarmWater shot shots/player.png
Invoke-WarmWater test mission
Invoke-WarmWater load stairs
Invoke-WarmWater fresh
Invoke-WarmWater perf 90
Invoke-WarmWater stop
```

Use a trusted local account. The pipe deliberately accepts arbitrary JavaScript.
Always stop a session after work to free GPU memory. Logs are from this
temporary game. They cannot show what the owner did in a separate profile.

## Choose a command

- `context stealth` scans current docs, source and tools, ranking filenames and matching lines. Runs offline.
- `load ID` reloads the page, using the latest sources. Targets include `city`, `city-stairs`, `survey` (Full-scale Baths), `survey-stairs` (Full-scale Stairs), `survey-new` (fresh Full-scale save), or any mission ID. Use `fresh [story|rebel|partisan]` to skip the opening, or `roam [hour]` in Full-scale Stairs to enter free roam holstered with live damage (`godMode=false`).
- `time HOUR` advances the city weather clock to `0..23.99`.
- `inspect [player|enemies|vehicles|interactables|markers|log|city|ID]` gives summary, player state, soldiers or vehicles sorted by distance, nearby enabled interactables, named targets, the last 12 current-run events or an individual record.
- `view x,y,z lx,ly,lz` places the player at exact coordinates aiming at `lx,ly,lz` without nav-snapping (for reproducible visual QA angles).
- `hold keys seconds` holds comma-separated actions (e.g. `interact 1.2`) at 60 Hz with rendering suppressed during inner ticks, then releases and renders.
- `strip out.png label:x,y,z->lx,ly,lz ...` renders up to 6 arbitrary world camera angles into one labeled contact-sheet PNG without mutating player pose.
- `explain [enemyID]` shows a confirmed sighting, including elevation, visible body fraction, distance, illumination and awareness rate if recorded. This cannot reconstruct earlier frames.
- `goto ID [faceID]` teleports to nearby navigation mesh. `face ID` turns towards an object. Targets accept a marker, enemy or quoted `"x,y,z"` triplet. These commands and `set` advance a few frames.
- `step 0.5 forward,sprint` advances at 60 Hz and releases the requested actions. Durations round to the nearest tick.
- `set player.pitch 0.1`, `set sun.intensity 2`, `set type.rifleman.range 65` and `set difficulty.detection 1` are in-memory experiments. Angles are radians. Never change saved difficulty based on logs without the owner's approval.
- `reload css` replaces the UI stylesheet. `reload types` or `reload difficulty` updates existing numeric fields in place. Run `fresh` for cached stats. Use `load ID` for structural changes.
- `test NAME [section] [difficulty]` starts a fresh mission on the current map, imports the latest src/player/tests/NAME.js and summarises check lines. The CLI exits nonzero for failures, runtime errors or no recognised checks. A passing scripted test may use developer privileges. Use the route tests and ordinary controls to establish feasibility separately.
- `run 'return g.world.map'` runs arbitrary renderer JS. The lower-level `node tools/live.mjs run --file experiment.js` client shares the same session.

## Visual QA and performance

- `shot shots/frame.png` captures the current game with UI. `sheet shots/area.png` makes four labelled views from the same position without the DOM overlay. It restores the camera. Rendering still updates temporal effects.
- `compare shots/before.png shots/after.png shots/changes.png` works offline via sharp. Use same-sized inputs. Reports RGB mean absolute error and up to five most changed regions with pixel coordinates. The optional PNG has one row per region showing before, after and 3× absolute difference. Identical images produce no new file. Check the returned crops path before opening an older file. Camera movement and animation count as changes.
- `perf 90` advances ten warmup frames plus 90 measured frames. Reports submission, blocking pixel readback and total step time, including the slowest frames. Use the same mission, position, quality and device for comparisons. Readback forces synchronisation and includes driver overhead. Use tools/perf.mjs with --vsync 1 in a visible session for presentation pacing.

Run `node --test tools/ww-test.mjs` for offline command and diff tests.
## Reviewing a real play session

The Windows build writes a rolling play-log.json under the Electron user profile. Use node tools/review.mjs to list recent sessions locally. Add --summary for deaths, sightings and time by mission and level; it is evidence for the owner, never a reason to change difficulty alone. Pass the full path as first argument for a custom profile. Use node tools/review.mjs --run 0 --at 15 to see movement, last detection, nearby actions and health around second 15 of the newest session. Run numbers go backwards from 0. Phase durations use simulation seconds. The last 360 pose samples, 180 events and 400 input changes per run are retained, bounded to ten runs and a combined size budget. There is no microphone, general keyboard capture or network upload. Use g.journal.clear() in the relevant profile to clear diagnostics. Completed district summaries are separate.

Start a held live game on the same map and run fresh. Append --view observer to render the latest sighting at or before that time, or --view player for an approximate eye position from the sampled track. These are reconstructed viewpoints over current geometry. Positions of actors, objects, door states and player pose can differ. Use an F8 recording to check actual motion or sound. Do not assume an unseen event is absent from the full session.

## Packaged validation

Set $env:WW_PACKAGED='1' before node tools/check.mjs --only ghost,tactics,melee,ladderGrip,stairs,metro,vera or node tools/test-travel.mjs to run against the committed Windows build instead of the checkout. Unset with Remove-Item Env:WW_PACKAGED when finished. Both use temporary profiles. The travel harness simulates damage and a detection record to test persistence independently of the rules for combat.

## Continuous city

Use `node tools/ww.mjs start city` or `node tools/ww.mjs load city-stairs`. Both use the campaign world and the isolated live profile. Run `inspect city` for the current objective, campaign phase, save eligibility, vehicle states, patrol warning and streaming counters. `inspect city.vera`, `goto city.liberty`, `face city.goal`, `goto car.baths-scout` work with live positions. Other landmark IDs include city.rustaveli, city.mast and city.cups. A goto is a debugging teleport. A full reload costs more than several probes on the same page.

Fast checks from the root

```powershell
node --test tools/*-test.mjs tools/test-uptown.mjs src/ai/test/tactics.mjs
node tools/gpu.mjs tools/bake-start.mjs city --verify
```

Use the second command after changing colliders, terrain, navigation or tile inputs. It writes local ignored caches which release.mjs copies into the Windows build. Clear WW_PACKAGED for baking. Source texture hashes include world/geo.js, so editing that file can invalidate the shared tile bake as well as map-specific nav. Always verify the full bake if the tile hash changed.

Select the cheapest applicable Electron check below. Prefix a command with `node tools/gpu.mjs`. Each script starts in a throwaway profile. Set WW_PACKAGED=1 to validate the release. Keep the build stationary while tests run.

| Script | Coverage and staging |
| --- | --- |
| tools/test-city-menu.mjs | New, Rebel, Resume, save, menu, Continue and restored inventory context |
| tools/test-city.mjs --spawn --north | Real controller from spawn to car, drive to Vera, walk back, with rendering suppressed |
| tools/test-city-switch.mjs | Scripted garrison defeat and teleport, then flag hold, meeting, Stairs and reload |
| tools/test-city-metro.mjs | One placement by Liberty Square, both full rides and exits on the same map |
| tools/test-city-jobs.mjs | Staged Stairs with frozen defenders, live Roll call with damage suppressed, saves, speeding offence and dispatch |
| tools/test-home.mjs | Stage prior progress and initial position, walk the kitchen and cellar, check ledger and reload |
| tools/shot-uptown.mjs | Contact sheet with six staged street views |

Campaign save `ww.city.v1` has an active story checkpoint plus prior liberation, traffic, radio and kitchen records. The two story missions share terrain, drivers, colliders and nav. Only one authored garrison is active at a time. Keep Chapter Replay as a separate path. NPC traffic travels a fixed loop. Camera-relative detail meshes prefetch in the vehicle velocity direction. The base mesh, collision and navigation grid stay in memory.

## Living city diagnostics

The controller guide is in CITY.md. Start the city with the existing ww tool and use inspect city to see the active story and pin, wallet, district influence, street index, pressure, recognised vehicle, activities, chapter state, clock, vehicles and save eligibility. Developer state is read from the same map and campaign objects as the HUD.

Run the fast tier before queuing an Electron test.

    node --test tools/*-test.mjs tools/test-uptown.mjs src/ai/test/tactics.mjs
    node tools/sim-economy.mjs 1000
    node tools/gpu.mjs list

Prefix each script with node tools/gpu.mjs. Run these serially across worktrees. Do not run a second software renderer alongside the queue on this machine. It can starve game launch and cause timeouts. Check console shader errors even if the final suite summary passes.

| Script | What it checks |
| --- | --- |
| tools/test-city.mjs --spawn --north --map --render | Pins, zoom and atlas captures, civilian drive to Vera, walk back. Sparse readbacks include shader warmup and GPU synchronisation. These are not average FPS. |
| tools/test-living-save.mjs | Two reloads of a previous campaign fixture with a legacy vehicle roster and partial progress |
| tools/test-chapters.mjs | Staged departures, Winter round trip, replay isolation |
| tools/test-activities.mjs | All board targets and job stages, staged positions and optics |
| tools/test-occupation.mjs and tools/test-convoy.mjs | Directed firefights, wanted level, returns, hull damage, wreck state |
| tools/test-fieldbook.mjs and tools/shop-live.mjs | Purchases, ledger and inventory with staged funds |
| tools/test-transport.mjs and tools/test-funicular.mjs | Enter, travel and exit controls |
| tools/test-residents.mjs and tools/test-weather.mjs | Scheduled interactions and time of day |
| tools/shot-deda.mjs and tools/shot-streetscape.mjs | Visual evidence of the skyline and northern facades |

The latest save format still uses ww.city.v1. Systems in src/city/systems.js install before initial reset, restore from one shared envelope and snapshot together. Keep upgradeCity() idempotent. Replaying city events at load can double-pay a receipt. Keep live street soldiers out of scripted garrison counts. Do not turn a chapter replay into a campaign by sharing its checkpoint key. See changes/living-manager.md for the previous-build fixture and changes/tbilisi-reference.md for street sources.

## City integration and hardware checks

Run from the main checkout. Keep the release unchanged during a packaged run. GPU jobs share a queue.

    node tools/board.mjs read all --limit 10
    node --test --test-concurrency=3 tools/*-test.mjs tools/test-uptown.mjs src/ai/test/tactics.mjs
    node tools/gpu.mjs tools/test-transfer.mjs
    node tools/storage.mjs --audit --json

In PowerShell, use a fresh shell for these packaged trials.

    $env:WW_PACKAGED='1'
    node tools/gpu.mjs tools/test-survey.mjs --map --views
    node tools/gpu.mjs tools/budget.mjs
    node tools/gpu.mjs tools/budget.mjs --survey

See [budget notes](changes/rebuild-budget.md) for sampling caveats and [the boards](boards/README.md) for interface changes.
