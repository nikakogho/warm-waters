# Patrols that look over a roof

Now and then one or both men of a street patrol turn in at a public stairwell, climb it, look over the roof and the street, come down and go on with their round. Code: `src/city/roof-check.js`. Full-scale city only.

## What the player notices

- The man in front points at the door and says a line when the player is near. Footsteps are the ordinary ones. On the roof they walk to the street edge, look out for about ten seconds at a place, and now and then look back across the roof.
- One check takes about two and a half minutes on five floors and six on twelve. Meanwhile the street has one or two men fewer. Nobody is added.
- On that roof they treat the player as the posted snipers do (`src/city/roof-watch.js`, taken out of `army-roofs.js` unchanged): a warning after about a second in sight, a report after about four more. On the street and the stairs he is a passer-by as before.

## Rules

- Only free roaming in an occupied district, nobody looking for the player, no chapter or job. One check at a time in the city.
- Only a complete pair from the beats of `army-presence.js`, both calm and unhurt, within 95 m of the door. The player is 20 to 110 m from the door, or on a roof above it, and not driving.
- 31 of the 40 stairwells. Left out: 45395 (hoist); 19584, 27387, 28011, 62450 (district base); 19161, 32951, 9500 (picket or other army place); 9148 (Vera chapter door).
- A noise, a sighting, a casualty, a freed district, a mission, a wanted player or a player over 230 m away ends it. Whoever has noticed something is the ordinary AI's; the others walk down. Once calm again, a man still up there walks down too. Every stretch has a time limit. If navigation fails him he follows the measured middle of the stairs.
- Nothing is saved. After a load the men are on their beat. Far from the player they are cleared away like any patrol.

## How often: waiting for the owner's word

`ROOF_CHECKS` in `src/city/roof-check.js`, chosen by `presence`. A weakened district has fewer, never more than the table.

| Level | On average, at the earliest | Both men go |
| --- | --- | --- |
| Story | every 25 min | 1 in 4 |
| Rebel | every 15 min | 1 in 2 |
| Partisan | every 9 min | 1 in 2 |

Only time in occupied streets counts, and a patrol and a stairwell must be near, so the real figure is lower.

## Checked

`node --test tools/roof-check-test.mjs`: real survey, collision and soldiers' AI, with a freshly built piece of navigation. 25 buildings with a beat near enough: door, stairs, edge, down, back on the beat, no jumps. Also start conditions, eleven interruptions on each part of the way, restart, failed navigation, camping, Compact, cost. With `WW_DESCENT_NAV=1` the same on the baked city navigation.

## Not checked

- Nothing was seen in the running game: poses, the turn at the door, how well they show on the edge, sound.
- The other 6 open stairwells have no beat within 95 m, so a check there is rare or never happens.
- From the sampled street points the men could hardly be seen, or not at all, on 8704 and 19074. One sees them go in.
- They cross the road without regard for traffic, as soldiers on an investigation do.

## Seen in the game (2026-12-30)
`tools/test-roof-check.mjs 39374`: two men from the Griboedov beat, sent from about 120 m, went up, stood on the roof edge and came down in 5 minutes. On the first run the second man reached the 150 s door limit a few steps short, so he now has 190 s.
Owner, 2026-12-31: the table is right if it counts per rooftop. It now does: with n roofs in reach the time runs n times faster. Before, it was one check for the whole city.
