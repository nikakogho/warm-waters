# WW • quick experiments in a real game

Run from the project root with the normal dependencies and assets installed.
Use the same worktree and WW_SESSION environment value in both shells.
Set a unique value for concurrent agents on the same worktree. Different
worktrees have separate pipe names automatically. Coordinate GPU use with the
other agents. Use `node tools/gpu.mjs tools/check.mjs --only mission` to queue a job
across worktrees, and `node tools/gpu.mjs list` to inspect the queue.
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
- `load ID` reloads the page, using the latest sources. Use `fresh [story|rebel|partisan]` afterwards to skip the opening. A fresh run retains live edits to difficulty and type constants. Reload the page for full isolation.
- `inspect [player|enemies|markers|log|ID]` gives summary, player state, soldiers sorted by distance, named targets, the last 12 current-run events or an individual record.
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

The Windows build writes a rolling play-log.json under the Electron user profile. Use node tools/review.mjs to list recent sessions locally. Pass the full path as first argument for a custom profile. Use node tools/review.mjs --run 0 --at 15 to see movement, last detection, nearby actions and health around second 15 of the newest session. Run numbers go backwards from 0. Phase durations use simulation seconds. The last 360 pose samples, 180 events and 400 input changes per run are retained, bounded to ten runs and a combined size budget. There is no microphone, general keyboard capture or network upload. Use g.journal.clear() in the relevant profile to clear diagnostics. Completed district summaries are separate.

Start a held live game on the same map and run fresh. Append --view observer to render the latest sighting at or before that time, or --view player for an approximate eye position from the sampled track. These are reconstructed viewpoints over current geometry. Positions of actors, objects, door states and player pose can differ. Use an F8 recording to check actual motion or sound. Do not assume an unseen event is absent from the full session.

## Packaged validation

Set $env:WW_PACKAGED='1' before node tools/check.mjs --only ghost,tactics,melee,ladderGrip,stairs,metro,vera or node tools/test-travel.mjs to run against the committed Windows build instead of the checkout. Unset with Remove-Item Env:WW_PACKAGED when finished. Both use temporary profiles. The travel harness simulates damage and a detection record to test persistence independently of the rules for combat.
