# Two Cups in the survey city

The house is a raised flat above a street-level wine cellar. Enter from the covered entry, turn slightly right, and climb the timber stair to the gallery. The cellar also opens into the lane on the right, opposite the ceramic jars. The yard and the gallery connect the two floors. The windows are decorative.

The house uses the cups landing from doorsteps.js. Local negative Z goes into the yard. Use u.kitchen.at(x,z,h) for actors. Heights are relative to the landing ground, with 0.14 m in the cellar and 3.2 m upstairs. The kitchen mission owns the cast, tea service and knife. The collider ramp runs from local (1,-5) to (1,-10.8) beneath the visible treads. Changes to collision require the survey navigation bake.

The static batch adds 2,164 triangle slots for the shell and fittings and 2,130 in the fine detail tier for the interior. There are 410 collision triangles. The building uses shared texture layers and no separate update loop.

Run node --no-warnings --test tools/cookhouse-test.mjs tools/doorsteps-test.mjs for the BVH and player fit checks. Run node tools/gpu.mjs tools/test-cookhouse.mjs for a staged walk through the entry, up the stairs and out the side door. Inspect shots/milestones/cookhouse.jpg. The separate test-kitchen.mjs covers mission gameplay.
