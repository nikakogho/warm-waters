# One man covers the back way

Street posts, 2026-12-30. Tactics only, agreed with Codex on the board. Seen in the running game on claude/lead, see the end.

Once shooting started, every picket rifleman hunted alike and no layout mattered. Now, in a fight and in the search that follows it:

| Layout | Who stays | What it means |
| --- | --- | --- |
| camp | nobody | open ground, everybody comes out |
| box | nobody | the back of the container is the way in and out |
| kiosk | man 3 | sees 66% of the quiet way from his station |
| yard | man 2 | sees 35%: the inside of the low back wall, not the way round |

He stands at his own station, faces the last step of `quiet`, shoots what he sees, does not hunt or flank and ignores noises over 14 m away. So at most one hunter fewer, and the back is no longer free.

He goes back to the ordinary rules when he sees the player (and for 6 s after), when the last known place is within 14 m of his station, when wounded and falling back, for grenades and burning fuel, when fewer than three of the crew are left, when lent to another post, when the flag changes. A search that did not come from his own fight (a street report, a body) takes him along as before.

`rear` in `outpost-plan.js` names the slot. `war-outposts.js` gives the soldier `e.rear` when it places him; nothing is saved. `keepsRear` in `ai/combat.js` is the whole rule; `assign`, `startSearch` and the facing in `ai/index.js` ask it. Soldiers without `e.rear` take the old path. No new men, health, armour, range or rays.

Tests: `tools/picket-keeper-test.mjs` (7), one more in `tools/war-outposts-test.mjs`. The climb over the yard wall is checked as clearance and a free landing, not as a played jump.

## In the running game

`node tools/gpu.mjs tools/test-war-outposts.mjs keeper [ids]`: the player is staged at a street corner by day with god mode on, fires over the post, steps back out of sight for 32 s, then is staged at the back wall and climbs in.

| Post | Layout | Result |
| --- | --- | --- |
| liberty-outpost-2 | kiosk | man 3 stayed all 32 s while two others went 45 m and more; saw the player at the wall at once |
| rustaveli-outpost-1, vera-outpost-2 | yard | man 2 stayed all 32 s; saw the player at the wall or on the climb |
| stairs-outpost-2 | yard | man 2 stayed all 32 s; saw the player after the climb |
| mast-outpost-2, vera-outpost-1 | kiosk | man 3 kept seeing the player from his station, so he was released and fought like the others, as the rule says |
| liberty-outpost-1 | box | no keeper; everybody left and the back was free |

So on open ground a kiosk's back can still be emptied by letting its keeper see you in front. The probe asserts that he never leaves without one of the listed reasons. It says nothing about how hard the posts feel: the player could not die.
