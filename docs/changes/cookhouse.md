# Two Cups in the survey city

The house is a raised flat above a street-level wine cellar. Enter from the covered entry, turn slightly right, and climb the timber stair to the gallery. The cellar also opens into the lane on the right, opposite the ceramic jars. The yard and the gallery connect the two floors. The windows are decorative.

The house uses the cups landing from doorsteps.js. Local negative Z goes into the yard. Use u.kitchen.at(x,z,h) for actors. Heights are relative to the landing ground, with 0.14 m in the cellar and 3.2 m upstairs. The kitchen mission owns the cast, tea service and knife. The collider ramp runs from local (1,-5) to (1,-10.8) beneath the visible treads. Changes to collision require the survey navigation bake.

The static batch adds 2,294 triangle slots for the shell and fittings and 2,140 in the fine detail tier for the interior. There are 410 collision triangles. The building uses shared texture layers and no separate update loop.

Run node --no-warnings --test tools/cookhouse-test.mjs tools/doorsteps-test.mjs for the BVH and player fit checks. Run node tools/gpu.mjs tools/test-cookhouse.mjs for a staged walk through the entry, up the stairs and out the side door. Inspect shots/milestones/cookhouse.jpg. The separate test-kitchen.mjs covers mission gameplay.

## In-city adaptation

The current cups lead starts on crossing the gate. Before and after this chapter, the house stays open. The kitchen uses an explicit E hold, so arriving at the gallery cannot start a conversation through a wall. The dialogue condenses the phone and table scenes for daytime city play. The roof route, surrender branch and separate interior mission's prelude and epilogue stay in standalone replay.

During each of three rounds, sidestep while Nanuli winds up, catch with F and tap F to push her back. The existing struggle hold setting also works. Five deep cuts or 80 seconds loses the fight. The photograph comes up after disarming her. Four guards leave the wine cellar using city navigation. Break contact and reach the marked street or get 30 m away. Returning after completion allows a second look at Vakho's photograph. Saving during a confrontation rewinds to the approach. Escape saves retain guard health and casualties.

Run node --no-warnings tools/check-kitchen.mjs for deterministic tap, hold, loss and restore checks. Run node tools/gpu.mjs tools/test-kitchen.mjs for the live city gate, normal tea interaction, held struggle, cellar spawns and one completion receipt. This stages the upstairs approach and street destination by teleport, suspending AI at the street. The separate geometry probe walks the stairs and cellar. The live check passed with all four guards, one receipt and no errors. The three kitchen screenshots predate a final camera adjustment to frame the wrist lower in the fight. The deterministic check passed again afterward.
