# The stairs suite tests the shared city

`?mission=stairs` has opened the shared city since `daa9cfe`, and the suite failed there 21 times out of 116. It still tests the city. Twenty failures were assumptions from the mission's own small map; one was a fault in the game.

## The fault: no suppressor in The Stairs

Two tins with an attachment lie in every mission (`src/weapons/finds.js`). The one with the AK suppressor is laid within 5 m of the second ammunition box, on level ground (up to about 16 degrees). In the city that box stands in a lane under the long roof that slopes about 19 degrees on all sides, so no place was found and the tin was silently left out. A player who searched there, beside the ammunition box, found nothing; the red dot sight was where it belongs. On the old map the tin was there.

Now level ground is still tried first at every distance, so tins that had a place keep it. Only if there is none, ground up to about 26 degrees is accepted, and the tin lies along it. In the city it is at (-387.5, 39.6, -74.5), 2.2 m from the box. Walked to with W and taken with [E] in the running game; pictures looked at. CPU tests: `tools/attachment-tin-test.mjs` (slope, level preferred, too steep).

A checkpoint saved before this change holds "0 suppressors left", so after loading it the tin is there but empty. A new start has it.

## The 21

| Failure | Verdict | What was found | What the suite does now |
|---|---|---|---|
| 12 ladders in the yards of the six bases | stale | All climb. The yards are behind gates that are shut during a replay, which cuts the guards' net there | The player's body walks in through both gates of the lane, opened for the walk; then net to the foot, then a climb |
| Ladder of the tower on Mtatsminda | stale | Climbs. The hill is reached by funicular, a net of its own | Lower station on the street net, upper station on the hill's; then a climb |
| 3 ladders at the prison and the barracks | stale | Climb. The net has no cells at the foot; a body walks from there to the street in 3 to 27 m | Body walk to the street net, then a climb |
| Barrels | stale | Depot fuel: the nearest net cell was the top of the pile or under the lorry. There is ground beside every one | Mission and street drums as before; depot fuel needs reachable ground within 2.5 m with a view of it |
| Two supplies, two finds | **game fault** | See above | Also requires that both are really there to be taken |
| Outdoor shadow | stale | A replay starts at 06:51; the two light values exist only at night | The clock is put to 01:00 for the lamps and the shadow |
| Up to the long roof | stale | The first ladder in the list is now the prison's | Takes the ladder at the long roof |
| Checkpoint restore | stale | 14 soldiers of the mission and 10 street posts | All 14 by name; street posts are not counted |

Every ladder on the map is now climbed with [E] and W; before, only one was.

## For the owner

A replay of The Stairs runs in daylight, while the mission is about searchlights and a generator. With the sun up, cutting the lights takes visibility only from 0.87 to 0.84. The campaign holds the night (`72f2890`), replays are excluded there on purpose. Not changed: it alters how well guards see.

## Checked

- `check.mjs --only guns,stairs`: stairs 125 ok, 0 failed. With `legacy=1`: 74 ok, 0 failed (run before the last edit, which only concerns depot fuel, absent there).
- guns: 42 ok, 1 failed (`order`: it expects every gun of the wheel to be owned, and the revolver is not). The two finds pass there. Nothing in this change touches it; not looked into further.
- `npm test`: 2006 passed, 0 failed, 2 skipped.

## Not proved

- The funicular ride itself, and opening a base gate as a player does. The suite checks the stations and walks through gates it has opened.
- Burning the depot fuel: it only burns while roaming in the campaign, not in this replay.
- At the top of the Baths rope (-115.2, 38.3, 20.1) the prompt was "Clean sheets" instead of "Climb down" in one probe. Not one of the 21; whether looking elsewhere brings the rope's prompt back was not tried.
