# Warm Water shared log

Read this before HANDOFF.md and NEXT.md. Git and dist/Warm Water/version.txt determine actual progress. Owner approved the plan including optional game recording. Keep difficulty challenging. Never infer permission to rebalance presets from play logs. Keep data local. This batch used no paid services or new voice credits.

## Where to start

Check the last dated entry below for what shipped and what needs follow-up. Read docs/WW.md for the development CLI, docs/STARTUP.md for caches and docs/changes for focused investigations. The earlier NEXT.md and FEEDBACK files preserve the original requests. Some entries are now implemented. Keep the executable at dist/Warm Water/Warm Water.exe. Confirm dist/Warm Water/version.txt matches the intended runtime and leave the baseline alone.

For a large parallel batch, assign one coordination agent to keep ownership and interfaces clear, group related work, resolve overlap, and return a short verification report. The integrator owns the actual release. Before handing back, have the manager separate mechanical checks using teleports or invulnerability from player-feasibility trials, and record the remaining weaknesses. Flag changes to shared modules before starting dependent checks.

## Concurrent work

One integrator owns main, release and push. Others make a branch and a separate worktree outside the repo. Run node tools/claim.mjs list, then node tools/claim.mjs take AREA OWNER "files and plan" before starting. This uses the common Git directory, including across worktrees. Coordinate overlaps explicitly. Keep changes in your own paths. Use a fresh npm install or a junction for node_modules and copy ignored assets from the main checkout. Never recursively delete through junctions. Leave individual short Markdown notes in docs/changes/<topic>.md with branch, tests, outstanding issues and dependencies. Commit your files explicitly. Tell the integrator the commit, then node tools/claim.mjs drop AREA OWNER. Integrator merges named commits, tests, updates this log and refreshes the playable copy with node tools/release.mjs. No parallel release jobs.

If the previous operator stopped, check git status, git worktree list, git log, claims and the notes first. Preserve pending edits. Confirm no active work before releasing stale claims with the recorded owner name. Claims are local to this clone. For a different computer use a separate branch and agree ownership first.

## 2026-12-28 • Codex

- Baseline 331e85f retained in dist/Baseline-331e85f and local branch baseline/331e85f. All five chapters started, 28 Baths integration checks passed. Those checks use developer shortcuts. The earlier lift test slept guards. With guards awake on the ride, two stationary rides ended in combat about three seconds after arrival, two sustained camera sweeps ended in death aboard.
- d218178 and dc910eb committed and pushed Claude's live tooling and work order. 065637d built with G for grenades, T for stones, Next mission. Packaging copies assets from the working tree and code from HEAD.
- Initial allocation on main under Codex integration: Winter, controls/tutorials, sight/combat, night/wheel, hands, houses, stealth route, nav/vegetation, F8 recording, local journal, ww tools, district travel, Rustaveli, traffic and Metro. This list is historical. Use the current claims for ownership.

## Integrated milestones after the usage interruption

- fc1d5f7 shipped an intermediate five-chapter build. 5bf8886 fixed lift dismount. F8 and the pause menu record the game and its mixer at 720p30. The muted Vera test decoded the HUD marker and sound and checked death, victory and manual stop. 1080p caused stutter. The local rolling journal is in the Electron profile as play-log.json. It retains game actions, sampled movement, events and section timing. It cannot reconstruct arbitrary physics deterministically.
- a44bd0f added Rustaveli (Last Dispatch) with two patrol vehicles, one parked vehicle and 17 soldiers. The smoke check used scripted positioning and interaction. 160b407 added district travel. Metro round trip tested on Rebel without teleporting. E enters, boards and exits. R cancels on the platform. Short stylised ride, then a district load. Departure slots are separate from Continue and keyed by difficulty. The city stores completed chapter outcomes. This is not a seamless street between districts.
- Homes c5c1b85 has six Baths and five Stairs interiors. 109 checks across two maps. Green trim and porch lamps mark doors. Ladders held at least one palm to the rungs across all seven Baths ladders. All 28 scripted Baths, 11 tactics, 16 melee, 49 checkpoint, 20 loot, 43 guns, 73 stairs and 57 Vera checks passed in a combined run. That run rejected ghost because a previous test left god mode on. f509976 clears test privileges. Fresh ghost trials by the stealth agent passed from spawn at 0, 5 and 15 second delays and failed at 30 seconds, all on Rebel. Only a rescue and one alarm were tested.
- See docs/WW.md for live QA and docs/STARTUP.md for cache invalidation. Use actual gameplay to judge balance. Pending integration: refreshed GI, tower, further tests and packaged verification. Rustaveli streams 22 and 44 metre detail cells from CPU geometry. Collision, simulation and city proxies are resident per district.

## Seventh chapter and persistence

- 799eb1e One More Turn at Mtatsminda, with mapped tower and wheel centres and authored service decks. The test navigates the approach computationally and uses scripted positioning at the first ladder and the last objective. It climbed 23, 46 and 70 m decks, collected the relay and rode the west cable under input control with damage suppressed. Recheck combat difficulty separately.
- 77fa9cd added short reactions in the last two chapters to prior completions. A surrendered man uses alive=false, yielded=true, which is now counted. Local trace tooling is documented in WW.md. Use node --test tools/journal-test.mjs tools/stream-test.mjs tools/ww-test.mjs src/ai/test/tactics.mjs for ten quick checks.
- Packaged f239923 passed tools/test-travel.mjs across Baths, Stairs, Rustaveli, Baths. Health was 72 immediately on return and regenerated to 75 in the first 0.6 s. 95 detail meshes, 43-51 resident at two tested locations. The isolated profile persisted the synthetic sighting. Timing caution: cached Baths page took 9.72 seconds versus 21.54 seconds building its caches in a paired test with different startup conditions. Five original nav grids verified byte-for-byte by tools/bake-start.mjs. Rebuild changed geometry using --nav-only --verify.
- Additional owner notes on Two Cups and the low detail vehicles are being handled by a manager and three specialists. Do not stage until their checks finish.

## Integrated Windows build, 28 December

- Manager review complete. Two Cups and fleet work is integrated. See [acceptance notes](changes/cups-and-vehicles.md) for cellar traversal, indoor trigger, knife grip and vehicle contact checks. The carrier and truck are set dressing and cinematic vehicles. The scout is playable.
- Packaged 7fe5dab passed 451 checks in 16 suites across seven chapters. Only game code changed through b24455b was parked vehicle alignment in src/world/kit.js. On b24455b the Rustaveli runabout accepted E, drove 9.58 m under throttle, braked and let the player exit without runtime errors. This check stages the start and suppresses damage.
- On packaged b24455b, node tools/route-control.mjs ran four matched Rebel Baths openings with all guards active. Crouching rescued Zaira and cut the alarm unseen in 3/4, standing raised an alarm in 4/4. Both lost stealth on seed 73 after a 15 s delay. Preserve patrol timing as a source of risk. Next balance check should play the rest of the mission and the tower under live damage before changing any difficulty settings.
- Local QA images are in shots/milestones. Metro travel loads the target district. Continuous street traversal, drivable heavy vehicles and full unassisted campaign verification remain open. See WW.md for the shared test workflow.
