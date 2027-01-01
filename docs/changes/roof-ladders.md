# Fire escapes and return routes across the survey roofs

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

## Every other roof one can land on

`node tools/roof-ways.mjs` starts on every roof with stairs or a ladder and sends the real movement code across every gap and off every edge that a player survives. It lists each roof that cannot be left without damage. A drop that hurts does not count as a way off: health only refills to the next 25, so the 52 points of a two-storey drop can kill someone who landed hurt.

In this sampled search, before the extra ladders, 143 of 444 roofs could be reached and 57 of them kept the player. Now 143 can be reached and none does. That took 24 more ladders, named `off-` and the block they free.

- **13 between roofs**, back up to an open roof next door: 1326, 23634, 40695, 30668, 2245, 58109, 28791, 9138, 53825, 27386, 29049, 13097, 30664. They open nothing from the street.
- **11 down to the street**, where no open roof is next door: 57214, 18012, 10602, 53839, 21505, 32569, 53827, 64481, 47065, 60174, 55189. These roofs, and the ones linked to them, can now be climbed from the street too.

One ladder often frees a whole row: the one on 57214 frees eleven roofs of the Old Town.

Three roofs are left only by a wide sprint jump of 6.3 to 6.7 m, the same way they are reached: 60425, 38098, 16723. No ladder there.

The graph treats each roof as connected and samples crossings at intervals. Its counts do not guarantee an escape from every possible landing. The tool knows the survey houses only. The hand-built Old Town houses, the forts and the bases are not in it.

## Checks

- `node --test tools/roof-entry-test.mjs`. The count is now 35. The limit is 15,000 triangles, was 2,400: a ladder costs about 50 triangles a metre, and 48 m became 288 m (2,184 became 14,856). New: each ladder climbed both ways by the real movement code with no damage, each street foot reached on foot from the pavement, no way over the end of the solid ground within 9 m of it, the walk down from 40683, and the jump back from 53823.
- `node tools/gpu.mjs tools/test-roof-ladders.mjs` climbs all 31 new ones with the normal prompt and W and S, and writes `shots/milestones/ladder-*.jpg`. Enemy decisions are off, so how soldiers see and answer a player on these roofs is not tested.
