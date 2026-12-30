# City regression checks

Run the CPU suite with `npm test`. Use the native checks for changes that require actual actors, saves, rendering or movement.

- Preview affected routes with `node tools/city-check.mjs --since 6a48246 --list`. Supply a baseline commit or tag. The selection includes current tracked and untracked changes. It is a heuristic, so add explicit checks when a shared system changes.
- Run `node tools/city-check.mjs --packaged rescue explore` against a stable build. Omit --packaged for the development tree. Use --all for a longer pass or --since SHA to run the preview. These checks use temporary profiles and the shared GPU queue. Do not replace a package during its run.
- Results under shots/city-check/package or dev include report.json and one log per scenario. Compare results to the queue in the report to spot an interrupted run. Reports replace the previous pass. A nonzero exit indicates a failed check or changed revision. Keep the development tree stable for reproducibility.
- rescue and rush follow the same cable route to Zaira and the north alarm. explore follows Clean Sheets. The runner requires a new report from the right build and checks ordered actions, prompt failures and a live finish. An exposed rescue is a signal to investigate, since movement and detection can vary. Do not rebalance from this alone.
- routes checks both entrances at every outpost. capture and telephone exercise taking and reinforcing one. depots covers four kinds of sabotage and a reload. district samples occupied through liberated Rustaveli. presence and raids exercise ordinary soldiers and arrests. alarms and bunker cover damage, restore and response. These are staged scenarios and can teleport or set receipts. They do not prove an entire campaign is finishable.

- courtyards stages two liberated neighbourhoods, then uses the projector and Maia's key hook. street captures four street-prop views. Inspect the pictures under shots/picture-show and shots/visual/street-props-review. A successful render alone does not grade art quality. See [visual comparisons](../visual-loop.md).

## Fresh-start rescue trials

Run `node tools/rescue-rate.mjs 5 night-a --packaged` from the repo root, outside the GPU queue. Each attempt takes its own turn through gpu.mjs, with an independent app and temporary profile. Optional `--wait=4` waits four simulation seconds at the cable before riding. Never combine different delays, builds, or restart types. Use a new label each time. The package must stay unchanged until the series ends.

Read shots/rescue-rate/night-a/summary.json after each attempt. The report counts exposure, alarm, objective completion, survival failure and strict quiet success separately. Wilson intervals describe sampling uncertainty only. A few trials test the automation and cannot establish a change in game balance. Preserve the strict rescue check for individual trajectories. A completed series exits nonzero on broken prompts, invalid reports or tool errors. Exposure and death are measured outcomes. Invalid attempts are excluded and reported separately. Each attempt keeps its own JSON and only lane, outcome or stopped frames, leaving the standard session untouched.

### Compare two opening tactics

Run `node tools/rescue-rate.mjs 3 direct-a --packaged` and then `node tools/rescue-rate.mjs 3 decoy-a --packaged --stone` on the same build. Use fresh labels. Each attempt uses its own campaign and enters the GPU queue independently. The stone variant holds T after landing and logs where it actually bounced. A missing impact on a surviving run invalidates the trial. Use `--wait=4` separately to test a delayed departure. Small batches check the harness, not balance. Never replace the strict rescue check with this study.

### Freedom Square stall

Use the full default route in `tools/test-first-arrival.mjs` once integrated, with a new label, without profiling. Check that label via `node tools/arrival-check.mjs shots/arrival/LABEL.json`. Both passes must visit all 86 waypoints, with no recovery teleport and no frame of 250 ms or more. This is a gross stall check, not an FPS target. Review the reported frame distribution separately. Keep the development and packaged results distinct. A successful capture process alone is insufficient. The original 79/86 reports ended at the time limit despite a zero exit code.

### Washhouse approach

Keep the ordinary explore test. Run `node tools/gpu.mjs tools/test-play-session.mjs --explore --scout` separately. It takes the same request, crouches at the linen basket, sweeps the street through binoculars, walks down, and presses M then C to check the porter's landmark. Route following uses the navigation graph. The final pin uses the map itself. Check shots/session-scout/explore.json for detection, tags and health, as a completed errand can still end in combat.

### Continuous porter rescue

Run `node tools/city-check.mjs --packaged tip` on a new campaign profile. The walker takes Clean Sheets, scans at the linen basket, delivers the key, presses M and C, and copies the plotted path. It follows these points even when the final line becomes a compass hint. The final short walk west to the cage and north to the alarm uses known level coordinates, not autonomous sight recognition. The test checks that the hint appears and clears, and fails on a sighting, alarm, missed objective or death. See shots/session-tip. One quiet run demonstrates feasibility only.

Use `node tools/city-check.mjs --packaged bearing` to turn west at the first plotted point where the search instruction is visible. This is a separate route. It does not replace the full landing test. Check shots/session-bearing for evidence. Both tests require a quiet finish.

After freeing Zaira, bearing checks M then F, the transition from the porter tip to the earned Kiacheli shortcut, pin and clear. Inspect explore-shortcut.jpg for caption collisions. Run node tools/gpu.mjs tools/test-escape-routes.mjs separately for 720p previews and actual walks through all three courtyards. This stages cage events and entrance positions, then uses normal movement. It does not test reaching each entrance across the city.
