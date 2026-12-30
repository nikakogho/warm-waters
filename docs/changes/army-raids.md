# Arrests, and more of the army on the road at a higher difficulty

## The scene

In occupied districts an army truck now and then drives up in ordinary traffic and stops at the kerb (or in the second row, where cars are parked) beside a house door. Three or four soldiers get out, knock, warn, and break the door in with a shoulder; one time in four it is opened to them. Two go in and lead one or two adults out, hands up, to the truck. Everybody gets in and the truck drives off. Two neighbours stand by, one ducks, one may speak up; a young soldier among the four is kind about it. One time in four somebody is taken from the pavement instead of a house.

Watching costs and earns nothing. The player can step in at any stage:

| Guards gone | What happens |
|---|---|
| before anybody is led out | somebody comes to the door, says thank you, shuts it |
| on the way to the truck, or at the truck | [E] "Cut them loose", they run home or up the street |
| after the truck has left | hit it or block it: the guards get out and look for him; after that [E] at the tailboard |

The first [E] of a scene pays 60 xp, 1 reputation and 4 influence in the district, once (`raid:N`). If only the driver is left, he drives off with the prisoners after 15 seconds; he can be stopped again.

Prisoners and neighbours are plain civilian actors. They are in nobody's list of targets, bullets and blasts pass them by. While prisoners sit in the truck its hull cannot fall below 1, so it stands still but does not burn. Guards are ordinary street posts and fight with the ordinary AI; no difficulty number of a soldier has changed.

## Files

- `src/city/army-raids.js` the scene. `raidSites(u)` plans the places once on loading: right-hand side of a patrol's round, fairly straight, clear of checkpoints, forts, side streets, chapter places and churches.
- `src/city/street-door.js` a door that opens on a painted facade, shared with the soldiers' daily round. API in its header.
- `src/city/army-traffic.js` the call-only group `raid`, a stop at the kerb (`berth`), and levels.
- `src/city/life.js` steers to the berth and back; `life.raid` hands the truck out.

`g.city.armyRaids.begin(siteId, street)` starts one by hand (`street` true: from the pavement), `.why` says why the last attempt failed or why the truck drove on, `.tried` what is in the way at each door.

Between raids one door near the player is kept free with a lease (`raid-soon`, no soldiers). Without it checks and squads could fill every gap in a street where he stays, and no raid ever came. A truck that finds an alarm in the street on arrival drives on.

## District war (`war.js`)

- No working lockup in the district: no new arrests there. One that is under way goes on.
- Groups follow presence times `war.density(district)`, against the same `min`. From 2 on (partisan, untouched district) there is a third carrier.
- No working supply: no group with a lorry starts in that district, and the regular supply convoy skips it out of sight. Those on the road go on.
- Without `war.js` (compact city) everything is as before.

## How often

The first about 40 seconds after free roam begins, then a pause of 150 to 310 seconds, divided by `presence` of the difficulty (`armyDay.wait`). If the last scene was nowhere near the player the pause is 60 to 110 seconds.

Groups of `army-traffic.js` have a minimum level `min`:

| Level | On the road besides the supply convoy | Pause before a group returns |
|---|---|---|
| Story (.65) | convoy (from .5), one carrier | 1.5 times as long |
| Rebel (1) | also escort and a single truck, as before | 2 to 9 s |
| Partisan (1.6) | also a second convoy and a second carrier | 1/1.6 |

The level is read all the time. A group that is no longer wanted leaves out of sight only.

## Tests

`node --test tools/army-raids-test.mjs`, `tools/street-door-test.mjs`, `tools/army-traffic-test.mjs` (levels, no jams in twenty minutes on partisan). Live: `node tools/gpu.mjs tools/test-army-raids.mjs`, pictures in `shots/raids`.

## Measured

The scene costs .01 ms per frame on average in `army-raids.js` itself (worst single frame 4.6 ms, when a place is chosen). Three drives from Sololaki to Vera Park on partisan (`tools/test-scout-long.mjs` with `diff=partisan`) arrived without a jam; the longest waits behind traffic were 4.6, 9.7 and .7 s. On partisan 8 to 9 army vehicles of these groups are out at a time, on rebel 5, on story 3 to 4.
