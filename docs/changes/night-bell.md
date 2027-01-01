# Night Bell

An optional Full-scale job after The Stairs. The [selection notes](after-hours-selection.md) describe the two design pitches. This one uses the empty beds and working patrols of [West Clinic](west-clinic.md).

## Playing

On the Vera stairs, hold E at the drop board. In the basement compare the three spoons at the nurses’ desk. An arrival from the gallery can start at the desk instead. The strongest bounce matches the shaking pull in one of the three open wards. The route needs no access to the sealed rooms.

Test a healthy pull with E and its number drops on the board upstairs. At the jammed pull stand close, hold E, take a short step back and release E as the knot enters the green stripe. Crouching makes a small movement easier. Too short or too long leaves the fault in place. Instead, hold E at the adjacent red cutter for 1.3 seconds to disconnect that bed permanently. The snap can draw guards by normal hearing.

Both choices award 120 XP once and mark the board immediately. A repaired pull works on a later visit. The severed one stays silent. The numbered flags remain down until reset at the street board. Resetting the flags leaves the result and payment unchanged.

## Verification

`node --test tools/night-bell-test.mjs` uses the real interaction selector with staged positions, synthetic input and clear sightlines. Each ward is tested for mistaken calls, stationary holds, missed releases, interruption, repair, severance and restoration. A separate hearing check exercises the regular listener code with a nearby patrol and a distant one. The objective check uses the clinic ledger in both sealed rooms. A scope check archives the result on Compact and isolates replays.

These checks exercise controller restoration in memory. They do not establish the difficulty of an unassisted approach or persistence across a cold restart.
