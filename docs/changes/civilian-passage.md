# Civilian passage in the old city

Claude diagnosed the difference between street posts and chapter garrisons in 82f4f09 and supplied the walking and driving probe in 8bfd271. The joined city now handles a narrow exception in f068fad. The independent chapter maps retain their previous rules.

## What the guard sees

On the Betlemi descent, north edge of Ascana Lane, connecting city roads and lower Data Gulua Ascent, an otherwise calm chapter guard tolerates an upright passer-by with a stowed weapon, or a civilian car with the sidearm concealed. Passing a soldier at arm’s length is allowed. Walk away from the public pavement, climb to a roof, approach the generator, enter Gomi’s garrison lane or approach the cages and the normal rules apply. A hidden weapon in a military vehicle does not make it a civilian car.

Only a guard on normal patrol or at his post can ignore a passer-by. He keeps his awareness and memory. Returning to a public street during a firefight, investigation, alarm or active search gives no protection. The exception covers normal footsteps and vehicle hum. A smashed window, a shot or a discovered body still matters. Street-post weapons warnings, inspections and identity checks are separate. Surprise sightings of a visible weapon can still start combat immediately among mission guards. A fresh replay can put that weapon in your hand. Press 0 to stow it.

## Reproducing the checks

Run on the main worktree, one command at a time.

```powershell
node --no-warnings --test tools/public-passage-test.mjs tools/occupation-test.mjs tools/body-sight-test.mjs tools/passage-test.mjs tools/baths-passage-test.mjs
node tools/gpu.mjs tools/test-civilian-passage.mjs --sim --matrix
node tools/gpu.mjs tools/test-civilian-passage.mjs --sim --matrix --replay
node tools/gpu.mjs tools/test-civilian-passage.mjs --sim --matrix --compact
node tools/gpu.mjs tools/test-civilian-passage.mjs --sim --matrix --compact --replay
```

Each matrix starts The Stairs through its ordinary city or replay URL in a fresh profile on Rebel. The first walk starts from the page’s own initial state. Later cases restart the mission in that profile. The city clock advances between cases. The harness logs the starting weapon state before selecting drawn or stowed. Invulnerability allows the observer to finish even under fire. Guards, patrols, traffic, collision, hearing and sight remain live. The test neither completes The Baths nor checks the handover save. The Baths exception is covered in CPU tests.

The pedestrian cases follow the game’s own nav path using forward input and yaw. A walk passes only when every waypoint is reached within 0.8 m. The Full exit ends beside the road at (-412.5,-189.5). The previous goal (-407,-194) overlapped the parked survey scout at (-408.39,-194.20), which is absent from static pathfinding. The old probe stalled against the car. The new stop leaves it in place.

The saloon is staged beside the road and entered through the actual driver controller. The test uses acceleration, braking and steering keys thereafter. It does not test stealing a car. The Full route travels from 12 to 480 m along the survey road. Compact travels from 4 to 94 m. The driver case is a traffic and concealment check, outside the chapter guard’s immediate sight. CPU tests independently exercise close engine noise.

To inspect one case, omit --matrix and use --to=road, --to=street, --to=kerb, or --drive. Add --drawn to compare with the weapon out or --hour=11 for a different start time. Single runs report reactions without judging them. --roaming is a separate synthetic comparison that deliberately omits the garrison and is never used for validation. --sim skips visual assets while retaining scene transforms. These are simulation checks, not screenshot or frame-time tests.

## Reading results

The JSON reports in shots/civilian-passage record the start, nearest distance to street1, unobstructed eye-line seconds within 32 m, approximate forward-facing seconds, peak awareness, sightings and heat. Two walkers can pass the same spot when the guard happens to be looking away. The paired kerb check therefore stands for 60–100 simulated seconds near (-416.5,-122.5) and requires at least one second of facing exposure in each case. The armed control must draw a report. A missed control fails the matrix even if all routes are traversable.

## Local verification, 2026-12-30

The five CPU suites passed all 50 tests. Four Electron simulation matrices reached all 20 destinations. All 16 unarmed or concealed cases ended calm without heat. Both drives in each layout had zero damage and no exposed sidearm. The following observations concern the kerb pair only. Guard timings vary on repeat runs.

| Mode | Holstered closest pass | Holstered facing time | Gun drawn, first report after launch |
| --- | ---: | ---: | ---: |
| Full campaign | 5.92 m | 20.3 s | 48.4 s |
| Full replay | 4.30 m | 22.1 s | 52.2 s |
| Compact campaign | 4.98 m | 18.0 s | 61.3 s |
| Compact replay | 4.89 m | 21.1 s | 12.4 s |

All four armed walks ended in combat. Compact campaign ran with a fixed 60-second kerb stop before the optional extension to 100 seconds was added. Its recorded exposure exceeded the current minimum. These measurements use the actual patrol route. The closer 0.91 m pass is a separate synthetic CPU case.
