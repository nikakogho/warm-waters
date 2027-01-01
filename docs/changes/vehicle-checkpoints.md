# Vehicle checkpoints

Full has eight occupied road checkpoints and two independent arms per road. Square, Parliament, Camera, Park and Hill share the five existing paper posts. Theatre, Metro and Climb have their own sentries. Compact has the same five paper posts and no moving arms. The two decorative boom props at the Baths belong to the scripted mission. Base, prison and fort security gates keep their own access rules.

Checks run in street free roam, including neighbourhood jobs. Scripted chapters, mission deployments, replays and metro transitions retain their own controls. War control overrides normal district control. Liberated and unstaffed roads impose no order. Foot checks, disguises and investigative AI continue separately.

Stop 5-10 metres before the line until a soldier walks over and faces the window. Civilian vehicles including motorcycles can pass from 06:00 to 22:00. During curfew back away without crossing. Recognised plates and deliveries retain their papers, courier and passenger events. Military vehicles including temporary patrol rides require the daily answer. Leaving without answering is safe. A witnessed wrong answer or crossing without clearance goes to the occupation watch desk.

A clearance lasts up to 20 simulation seconds for one car, one direction and one lane. It ends on use, retreat, reset, loss of the inspecting guard, new pursuit, civilian curfew or military day rollover. The boom may remain open for the back of the vehicle or for other traffic. The swept crossing check is independent of its animation, even on reverse crossings or when a frame spans the entire approach.

Run node --test tools/vehicle-checkpoint-test.mjs for the controller with real calm AI and movement against a flat test road. Native proof uses tools/test-checkpoint-drive.mjs through the GPU queue.

With WW_DESCENT_NAV=1, run node --test tools/checkpoint-guard-nav-test.mjs to walk 144 guard routes on the shipped Full graph against the real survey colliders.

The older blackout crossing described in Carbon Copy, Rustaveli batteries and VEH-029 no longer bypasses a staffed vehicle stop. Street lighting and plate detection still affect stealth. The historic second run of tools/test-smuggling.mjs expected unchallenged night passage and does not establish clearance under these rules. The updated tools/test-papers.mjs separates rolling presentation from stopped clearance.
