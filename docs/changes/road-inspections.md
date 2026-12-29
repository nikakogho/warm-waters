# Civilian papers checks

Main, a75b924. On the surveyed city map in free roam, a sentry on duty can signal an approaching civilian driver. The car brakes and the ordinary traffic system queues followers. The guard releases the car after 11 seconds in occupied territory or 7 in contested territory. Nearby gunfire, an explosion, a distracted sentry, liberation, a wanted player or a personal papers check interrupts the stop.

On foot, listen within 13 m for 1.4 seconds or keep binoculars fixed within 125 m for 0.85 seconds. Both require a clear view. Each stop supplies at most one patrol schedule to the district courier network.

One inspection can run at a time. Checks poll about eight times per second and filter by position and direction before testing visibility. No new assets, actors or routes. Saves retain cooldowns only. Brake requests expire individually and the whole stop times out after 14 simulation seconds. The current through traffic makes Rustaveli the practical place to see this. No animated paper handoff.

- Run `node --test tools/road-inspections-test.mjs` for six logic checks including disruption, surveillance and courier integration.
- Run `node tools/gpu.mjs tools/test-road-inspections.mjs` for a staged Parliament approach with live traffic, guards and a holstered player. The saloon and taxi came to a 5.61 m centre spacing, local intel rose from zero to one and both cars resumed above 10 m/s. Capture in `shots/milestones/papers.jpg`.
