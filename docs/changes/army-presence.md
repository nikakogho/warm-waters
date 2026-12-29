# The occupation seen from a car

The owner drove through occupied and liberated districts and could not tell them apart. Measured: the whole city had one carrier
and one truck on a six kilometre round, five "checkpoints" of two men each at the kerb, no flags, and almost no civilian cars.

**Occupied district**
- Eight checkpoints across the avenues: a sign over the road, two barrier arms, sandbags, concrete blocks, guard hut, warning
  signs, two guards. The arm lifts for traffic and for anybody who drives up below 11 m/s. Driving through a closed arm breaks it,
  does no damage and is reported as "Checkpoint reported your plate" if a guard saw the car.
- Seven patrol vehicles (a convoy of three, a pair, two singles) on rounds inside the district, near the player.
- Carriers and trucks parked at the kerb, pairs of soldiers on foot, Russian flags and curfew orders on the street lamps.

**Liberated district**
- The arms lie at the kerb, the guard hut is a tea stand, a hand-painted sheet covers the sign. Georgian flags and posters.
- Resistance people and neighbours at the old checkpoint, a resistance pair on the pavement, five more civilian cars.
- The regular supply convoy skips free districts when it is empty and out of sight.

Things change only where the player cannot see them. State comes from `territories.js`; a save adds only casualties among the guards.
A solid is switched on only while its model is on and near enough to be drawn (`drawn` in `army-sites.js`); the live test compares both.

| File | What |
| --- | --- |
| `src/city/army-sites.js` | plan: checkpoints, parked vehicles, foot beats, patrol rounds; clear of traffic, crossings, walkers |
| `src/city/army-kit.js` | instanced signs, huts, arms, flags, prints |
| `src/city/army-presence.js` | occupied/free switch, guards, arms, people in free districts |
| `src/city/army-traffic.js` | patrol groups and extra civilian cars in the traffic of `life.js` |

Checks: `tools/army-traffic-test.mjs` (in `npm test`), `tools/district-clearance.mjs`, live `node tools/gpu.mjs tools/test-army-presence.mjs`.

No difficulty number changed, but there are more soldiers on the road, so an alarm near a checkpoint has more men close by.
