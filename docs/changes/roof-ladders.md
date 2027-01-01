# Ladders on two tall blocks, and ways off three roofs

2026-12-31. The first step of docs/changes/tall-blocks-survey.md.

`roofLadder()` in `src/city/roof-entry.js` now builds one fire escape on any wall, and a table lists the places. Ladders have no collider, so there is no collision or navigation bake. The four old ladders are unchanged: same climb data and the same drawing calls, compared with the old code.

| Name | Block | Foot (x, z) | Climb | What it is for |
| --- | --- | --- | ---: | --- |
| `rustaveli` | 12415 | -861.6, -827.8 | 21.3 m | roof over the Rustaveli base and the avenue picket |
| `vera` | 29047 | -1765.5, -1806.5 | 20.4 m | roof over the Vera mast |
| `off-37118` | 37118 | -1195.5, -1040.1 | 22.8 m | way off, to the street |
| `off-40683` | 40683 to the roof of 40681 | -1693.9, -2033.9 | 6.8 m | way off, first of three |
| `off-40681` | 40681 to the roof of 40700 | -1702.2, -2031.7 | 5.6 m | second. Stands 0.48 m off the wall to pass the cornice |
| `off-40700` | 40700 to the street | -1698.3, -2017.6 | 6.4 m | third |
| `off-64292` | the roof of 64292 up to 53826 | -1418.6, -865.5 | 2.9 m | way back, see below |

All of them work both ways, so 37118, 40683, 40681 and 40700 can now be climbed from the street as well.

The Rustaveli foot stands on the pier between two garage doors. The city's solid ground ends about 3 m to the side of it, behind a yard fence. The fence is solid and a test holds it to that: if it ever moves, move the ladder.

## The three possible traps

- **53823: not a trap.** Sprint back at 21507 and hold Space: 5.2 m across, 1.2 m down, no damage. The jump can start anywhere from 0.2 m before the edge to 0.6 m past it, and 21507 has an open stairwell. No ladder added.
- **37118: a trap.** 6.1 m across and 4.4 m up to get back; the least drop is 11 m. One ladder.
- **40683: a trap.** 3.4 m up to get back, and the easiest drop costs 63. No wall of its own reaches walkable ground. The roofs step down to the street, so three short ladders do it. One ladder from 40681 into the back yard would be longer, end 105 m from the street on foot, and leave 40700 and 40682 closed.
- **64292: found on the way.** It is a harmless step down from 53826, or 5 damage from 53823. The way back is 2.9 m up, just too high to climb, and the least drop costs 75. One short ladder back up.

## Still closed

These cost health to reach and have no way back. Nothing was added.

| Roof | Reached from | Damage |
| --- | --- | ---: |
| 53825 | 53826, a running jump | 19 |
| 53827 | 64292, a drop | 75 |
| 40695, then 40689 | 40682, a drop | 8 |
| 29049 | 29047, a drop | 58 |

40695 matters most, because the new ladders lead to 40682. A 3.9 m ladder on 40682 would close it.

## Checks

- `node --test tools/roof-entry-test.mjs`. The count is now 11. The limit is 6,200 triangles, was 2,400: a ladder costs about 45 triangles a metre, and 48 m became 134 m (2,184 became 6,080). New: each ladder climbed both ways by the real movement code with no damage, each street foot reached on foot from the pavement, no way over the end of the solid ground within 9 m of it, the walk down from 40683, and the jump back from 53823.
- `node tools/gpu.mjs tools/test-roof-ladders.mjs` climbs all seven with the normal prompt and W and S, and writes `shots/milestones/ladder-*.jpg`. Enemy decisions are off, so how soldiers see and answer a player on these roofs is not tested.
