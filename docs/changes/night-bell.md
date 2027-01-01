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
