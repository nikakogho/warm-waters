# Betlemi Pump House: survey

2026-12-31, branch claude/pump. A survey only: nothing under `src` has changed. Numbers come from `tools/survey-pump-house.mjs` as of commit 0abfbbb (removed when the place was built; `tools/subsurface-pump-test.mjs` now measures the real thing). It uses the real terrain, houses, posts, colliders and the baked navigation.

**It can be built.** A branch leaves the foot of the Lermontov stair, runs under the street past the detention yard and ends in a room under the road west of Two Cups. It has two new street stairs and never leaves the street mesh. The ravine is not on the way.

![Plan](pump-house-plan.svg)
![Long section](pump-house-section.svg)

## Route

Metres, y up. Earth = street minus tunnel ceiling, every metre, across the full width.

| Stretch | Course (x, z) | Length | Floor y | Steepest | Least earth |
| --- | --- | ---: | --- | ---: | --- |
| Trunk | new landing (-747, -344), (-663, -345), (-641, -333), (-625, -290), fork (-602, -264) | 186 | 6.6 to 3.4 | 2.0 % | 4.10 at the start |
| To the room | fork, (-588, -245), (-566, -215), (-549, -206), (-516, -213) | 112 | 3.4 to 2.2 | 1.4 % | 4.55 at (-566, -215) |
| Upper stair | fork, (-563, -264) | 37 | 3.4 to 4.3 | 2.3 % | **3.91 at (-564, -264), the worst point** |
| Lower stair | room (-484, -213), (-481, -213), (-481, -184), (-487, -184) | 38 | 2.2 to 4.3 | 5.9 % | 4.06 at (-481, -185) |
| Pump room | 32 x 22 m, middle (-500, -213) | | 2.2 | | 4.83 |

The West Clinic has 3.9 m at its thinnest.

- **Ravine:** the Leghvtakhevi stream is 411 m from the nearest point. The lowest street over the route is y 10.16, near the room.
- **Not on to the baths:** at this depth 61 m of the 568 m to the bath square would have too little earth. The street falls to 3.7 there and the stream bed to -9.3. That tunnel would also cross the seam at z = -180, where the ground cannot be cut with today's stair cells.

## Clearances

| From | Distance |
| --- | --- |
| Footings, walls and props above | 2.90 m over the ceiling at the least, at (-564, -264); nothing within 8 m sideways at tunnel depth |
| Other galleries | 65.8 m, apart from the landing where it joins |
| Detention yard perimeter | 17.1 m in plan at (-612, -277); no opening within 48 m |
| Two Cups house | 5.8 m in plan |
| The Stairs: meeting place / exit / nearest guard | 53 / 61 / 78 m; its way down is untouched |
| Shoe Factory prison / Sololaki research base | 176 / 56 m |
| Betlemi bell tower / Betlemi church | 93 / 97 m; other churches over 100 m, the mosque far to the east |

## Street stairs

Both use today's 6 m stair cell (4 m between the walls, 12 m long, 6.6 m down).

| | Upper stair | Lower stair |
| --- | --- | --- |
| Door | (-561, -252), y 10.86, facing south | (-489, -198), y 10.91, facing north |
| Street | the bend below the detention yard | the Betlemi road, west of Two Cups |
| Free space | nothing solid within 4.1 m, nothing visible within 2.9 m | 4.7 m and 5.1 m |
| Slope over the cell | 0.14 m | 1.07 m, rising behind the door |
| On foot from the road and both sides | passes | passes |
| Baked navigation | reaches the door; road 15 m | reaches the door; road 13 m |
| Way to the Betlemi meeting place | 233 m | 132 m |
| Nearest men | roof post 44 m, yard 55 m | roof post 46 m, Betlemi picket 49 m |
| Who can see the door | the roof post | the roof post and the picket |

- Rejected: (-423, -210), a house footing reaches into the headroom of the flight. (-441, -240), 10 m from the picket. (-477, -204), 4 m from Two Cups.
- No usable cell near Betlemi is hidden from every post and also reachable from both sides.
- The new stair house will stand 3 m from a line civilians walk by the lower stair. Check the crowd there.

## The room: the water gives you away

![Room](pump-house-room.svg)

The clinic asks which door you can open and Relay No. 6 which man you lure from the switchboard. Here you change the floor. No pass, no charge, no locked door.

- **Street to street** is always open: 49 m along the pipe walk, behind waist-high pipes.
- **Quiet way in:** a culvert, 1.4 m high, from the west lobby to the office. It stands under water, and water already makes steps 1.5 times as loud as stone. Wheel A drains it. The needle at gauge B drops and the hall rifleman walks over to look. After about 90 s the culvert fills again.
- So the player sends the man away himself and has one filling of the tank to get through. Or he wades slowly and touches nothing.
- **Office:** hold E on the tap register, open the main valve. Leave by the east lobby (nearest street), or back by the culvert.
- **Reward:** 150 XP and up to two unknown Sololaki sites, as at the clinic. A dry street tap by the lower stair runs again, for good. That fits Soso's story at the baths ("The army chained the public taps").
- **Men:** three, as in the clinic: two riflemen, one officer. Nobody can be shut in.

Checked with a capsule in plain boxes: culvert crouched yes, standing no; pipe walk standing yes; office to the stair yes. Soldiers cannot follow into the culvert, because navigation needs 1.8 m. They must search both ends instead.

## Cost

- **Navigation must be baked again**, and collision changes: two street cells cut, one wall of today's gallery opened. 22 of 411 sampled metres lie outside today's navigation area, mostly by the lower stair. District notes also ask for new texture tiles after such changes.
- About 1,300 triangles for 373 m of gallery and 3,000 to 3,500 for the room (clinic rooms 3,138, Relay No. 6 2,848), plus two stairs.
- New: `subsurface-pump.js` (geometry, signs), `pump-house.js` (men, water, register), two tests.
- Changed: `subsurface.js` (two cells, split the first Lermontov passage, `covers`), `subsurface-spine.js`, `systems.js`, `campaign.js`, `occupation.js`, `ai/perception.js`, `ui/tunnel-map.js`, `ui/yard-map.js`, `ui/directory.js`, and the gallery tests, which count five street doors.

## Risks

- `u.ground` knows nothing south of z = -180. The lower landing ends 2 m before it; do not move it further south.
- The lower stair stands on the steepest cell used so far. Look at its side walls and paving in the game.
- The water has to switch a floor between wet and dry, for the player's steps only. No other place does this yet.
- The galleries map frames everything east of Vera in one view. It grows by 240 m, so labels get smaller or it needs a fourth part.
- Two Cups is a main mission 16 m from the lower door. The stair gives its player one more escape.
- Already so today: soldiers cannot walk round to the front of the Lermontov stair. The navigation area ends at z = -331, just short of its door. The bake for this site could widen it.

## Not checked

The game was not run. No branch geometry was built, so walking the tunnels, light, sound, traffic at the doors and real guards are open. The baked navigation was used as found; it matches the ground at both doors.

## Questions for the owner

1. **Difficulty:** three men, as in the clinic, and one of them leaves his round when the water drops. Is that right?
2. **Difficulty:** is a culvert that soldiers cannot enter acceptable, if they search both ends?
3. **Difficulty:** both doors are in view of a post 44 to 49 m away. Fair, or should a screen hide the lower one?
4. May the lower stair serve as an escape during Two Cups, or stay shut until that mission is done?
5. PLAN lists the site under Baths, but it lies in Sololaki. Should it count there?
6. Should the running tap be the visible change on the street, or something else?
