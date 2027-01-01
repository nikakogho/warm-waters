# Night Bell

An optional Full-scale job after The Stairs. The [selection notes](after-hours-selection.md) describe the two design pitches. This one uses the empty beds and working patrols of [West Clinic](west-clinic.md).

## Playing

Lamara, a retired orderly, plans to shelter families here after the war. She can cover three wards on her own at night if the signals still work. Hold E at the Vera stair board to read her note. In the basement compare the three spoons at the nurses’ desk. An arrival from the gallery can start at the desk instead. The strongest bounce matches the shaking pull in one of the three open wards. The route needs no access to the sealed rooms.

Test a healthy pull with E and its number drops on the board upstairs. At the jammed pull stand close, hold E, take a short step back and release E as the knot enters the green stripe. Crouching makes a small movement easier. Too short or too long leaves the fault in place. Instead, hold E at the adjacent red cutter for 1.3 seconds to disconnect that bed permanently. The snap can draw guards by normal hearing.

Both choices award 120 XP once and mark the board immediately. A repaired pull works on a later visit. The severed one stays silent. The numbered flags remain down until reset at the street board. Resetting the flags leaves the result and payment unchanged.

After repair the adjacent control turns green and reads RING. Hold E there for 1.3 seconds to sound the bell at the nurses’ desk. Nearby guards can investigate through ordinary hearing. A spring takes 12 seconds to rewind. A normal flag test or a repair stays quiet. The bell costs no supplies and gives no extra reward.

## Verification

`node --test tools/night-bell-test.mjs` uses the real interaction selector with staged positions, synthetic input and clear sightlines. Each ward is tested for mistaken calls, stationary holds, missed releases, interruption, repair, severance and restoration. A separate hearing check exercises the regular listener code with a nearby patrol and a distant one. The repaired signal was exercised on each ward, including an interrupted hold and a restored cooldown. With the actual clinic walls and ordinary hearing, a patrol on the open hall route reacted. The nearer listener in records remained unaware behind masonry. The objective check uses the clinic ledger in both sealed rooms. A scope check archives the result on Compact and isolates replays.

These checks exercise controller restoration in memory. They do not establish the difficulty of an unassisted approach or persistence across a cold restart.

### Guarded playthroughs

The survey collision test in `tools/subsurface-clinic-test.mjs` walks from Vera to the desk and each of the six handles with the three inner doors locked. It checks standing and crouched clearance in the wards, a full 0.8 m retreat, sight to the controls and the cabinet’s cover across the central hall. All 12 clinic tests passed.

The native probe uses `node tools/gpu.mjs tools/test-night-bell.mjs fixed`, with `cut` and `quiet` as alternate arguments. Each run stages completion of The Stairs and places the player once on the pavement outside Vera. It then sends movement, look, crouch and interaction inputs. The script reads patrol positions and the randomly chosen fault to guide the route. It keeps all three guards, health, collisions, hearing and sight active. This measures whether the route and controls work with opposition. It cannot measure how readily a new player identifies the spoon.

Local evidence is under `shots/night-bell/`. The two development attempts informed adjustments to the timing and the approach to the cabinet.

| Build | Ward | Observed result | Local trace |
| --- | --- | --- | --- |
| Development 91bec839 | 01 | The hall guard saw the player waiting at the spoon comparison point. The run timed out there with 23 HP. | `hall-interrupted.json` |
| Development 29150161 | 02 | A 41.2 cm E + S pull repaired the bell. The player died on the way back to admissions. | `ward-two-interrupted.json` |
| Packaged a04ccf3f | 03 | Guards stayed on patrol through the desk comparison, then detected the crossing. The 41.2 cm pull succeeded. The player returned with 50 HP and saw flag 03 and the green REPAIRED strip. | `a04ccf3f-03-fixed.json` |
| Packaged candidate 5622a6ff | 02 | The separate 1.3 s cutter hold disconnected the bed and earned the receipt. The player returned with 50 HP and saw flag 02 and the red DISCONNECTED strip. The alarm preceded the cut, so this run cannot attribute detection to the snap. | `cut.json` |
| Live package 5622a6ff | 03 | One paced attempt crossed the hall unseen. The ward guard spotted the player just inside the doorway. The player died 23 cm into the pull, short of the green band. No flag dropped and no outcome was recorded. | `quiet.json` |

| Development 606853f7 | 03 | A crouched approach and a return through Ward 02 left all three guards on patrol. Repair succeeded with 100 HP at the street board. | `quiet-1798793077161/quiet.json` |

All three successful round trips needed no player rescue and reported no game errors. The street-board captures for the first two are `a04ccf3f-03-fixed-receipt.jpg` and `cut-receipt.jpg`. No run tested the optional RING control or a cold restart.

### Returning quietly from Ward 03

Crouch in admissions. Let the hall guard walk west past the middle ward before approaching the spoons. After comparing, tuck in against the cabinet until he nears Ward 01. Round the east end of the cabinet and cross diagonally toward Ward 03. On this pass the guard between the beds had turned west and cleared Ward 03. At the cord, hold E, back up and release in green. Avoid RING. Follow the guard at a distance through the connecting doorway into Ward 02. By then the hall guard had crossed east past the middle ward. Leave through the middle door, turn west toward admissions and take the stairs back up.

The development probe sampled all three guards about every half second. Across 164 samples and interaction checkpoints, every guard was on patrol, the alert stayed calm and peak recorded awareness was 0.21. The 41.2 cm pull dropped flag 03. The board showed REPAIRED at 93.03 seconds. The event log recorded no sighting, alarm, damage or kill. No stones, screens or changes to guards were needed.

This is one timed route on the randomly drawn Ward 03. The probe reads guard positions, and the relative timing of the two patrols can vary. Quiet returns from Wards 01 and 02 are unverified. New runs print a timestamped subdirectory under `shots/night-bell/` so the original failures remain available for comparison.
