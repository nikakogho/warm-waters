# Full-scale relief circuit

The APC and shuttle run a continuous 6.08 km loop through Freedom Square, Rustaveli, Vera and the funicular road. All five survey posts have kerb access on both sides. The same truck carries each load. A full circuit takes over ten minutes even before stops, obstructions or crew losses. A permanent roadblock can prevent deliveries. Compact patrols keep their previous circuit.

The route in `src/city/supply-road.js` smooths sampled road offsets and sets speed limits at bends during setup. Unversioned military traffic and pending stops project from the old Rustaveli loop on restore. New saves use life.supplyRoute 1. A new road layout needs another migration or old saves can place vehicles at the wrong point.

Run `node --test tools/survey-life-test.mjs tools/posts-test.mjs tools/convoy-test.mjs tools/sidecars-test.mjs`. The driving test sends the truck to each post with parking and traffic, checks bend angles, and restores at each stop. It does not verify a guard's walking path after disembarking.
