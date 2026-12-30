# Replay and campaign geography

Mission selection now loads the same world as the chosen campaign layout. Previously a direct mission could construct an older, smaller world. Apart from different buildings, 1,106 of 80,238 common ground samples differed between the old Baths replay and the joined street grid. The largest change was 0.749 m. See [the three old layouts](baths-layouts.md).

## Which world opens

| Mission | Full-scale | Compact |
| --- | --- | --- |
| Baths, The Stairs | Survey streets with their real city systems | Joined lower city and Compact streets |
| The Second Winter | Gudauri excursion | Gudauri excursion |
| Two Cups, Lamp Nine, Last Dispatch, One More Turn | The in-city kitchen, shelter, dispatch and summit operations | The same separate mission sets that Compact campaign uses |

The title defaults to Full-scale. A Compact campaign preselects Compact. Choose the other layout on the mission difficulty screen. A direct mission URL defaults to Full-scale unless survey=0 is explicit. A developer can still ask for legacy=1 to open an isolated set for camera, geometry and old asset tests. Those captures do not verify the player-facing map.

The route is chosen before world modules load. The first two replays use the joined city's actual terrain, buildings, streamed details, collision, parked vehicles, depots, gates and navigation. They keep the mission director's original ending instead of entering campaign free roam. Campaign mission progress and side-state are not imported. Counts and positions of people can differ from a progressed save.

The other four city operations enter the shared streets in an isolated post-Stairs state. Previous chapters are treated as visited for access, with no simulated kills or campaign payouts. Walk through the actual kitchen or shelter entrance, contact dispatch or take the lower funicular as in the campaign. The operation uses its own loadout and the selected difficulty. New replay profiles have no war receipts, so using normal campaign pressure would have doubled a garrison. The replayed operation uses its authored roster. Actual campaign locks, difficulty and occupation logic are unchanged.

## Progress and evidence

Replay checkpoints and results use separate storage per mission and layout. Profiles share preferences. A local-operation replay saves the full operation inside its own profile, while the opening missions save their story checkpoints. Fresh replay clears just the selected replay. Completion returns to results and offers the next mission. Hosted operations have no comparable standalone rank, so results show their actual outcome and elapsed time.

The map checks below use isolated Electron profiles. The opening benchmark uses native rendering. The faster probes use fixed simulation steps with rendering disabled. These checks do not constitute seven complete playthroughs.

- tools/test-replay-city.mjs compares mapped mesh data, terrain, nav, static and working collision, initial patrol paths and first objective transitions for both lower-city missions. An earlier build did load identical map data but omitted city controllers. Parked cars and gate solids could be invisible. Repeating with all city systems installed resolved this.
- tools/test-replay-chapters.mjs with and without --vera exercises the two walk-in entrances, alarm state, equipment and isolated saves.
- tools/test-replay-summit.mjs exercises dispatch and the funicular. Active and saved guard multipliers were checked at 1.
- tools/test-replay-screens.mjs --sim starts Two Cups via the menus, saves, restarts, quits, resumes at a deliberately different health value, triggers the finish, opens Play again and launches the next mission. It stages the opening gesture and the completion trigger. Campaign and legacy save sentinels remain unchanged.
- tools/test-replay-scenes.mjs checks authored opening and closing lines against the city cameras. These are newly framed views of the actual campaign locations. They do not reproduce the old actor staging. The live city uses its own encounters and routes. In particular the kitchen exits via stairs, Vera starts at the shelter approach and Rustaveli includes the street countersign.

## Visual check

Under shots/benchmark, openC is the 10f0899 reference. Open the 52c9878 same-build comparison in openC-vs-openD/replay-campaign.jpg for replay on the left and campaign on the right. Each pair belongs to the same map choice. Use replay-campaign-river.jpg for the hotel and east bank at the original pixel scale. For old versus new look at opening.jpg, walk.jpg, river.jpg and ridge.jpg, which compare versions rather than modes. The old standalone capture is retained so mismatched geography can be investigated without confusing it with a current replay.

To repeat this test, set WW_PACKAGED=1 and run node tools/gpu.mjs tools/test-opening-views.mjs newLabel openC --compact with a fresh output label. Use python tools/opening-sheets.py openC newLabel to create the comparisons. On another monitor or without the baseline, omit openC during capture. The original comparison requires the same display and settings.

The campaign's own location and encounter scripts take precedence over geography from earlier stand-alone maps. The old kitchen gun-retrieval setup, opening park perimeter and Vera's three silent insert scenes are not part of the joined operation. Do not replace campaign doors, paths or ground to recreate those sequences. Keep the current story ending and save isolation under test when improving them.
