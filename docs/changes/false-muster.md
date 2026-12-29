# A code for the next yard

Capture any of the five yards to recover one duty code. Find a different occupied yard and check its street barrier with binoculars. The blue field phone, red alarm and sabotage target can be identified separately. Sightings are recorded on M. You can also use the phone by walking up to it without scouting.

Stay on the street side of the barrier. Holster before approaching, wait until the search is over and hold E for 1.5 seconds. One or two eligible sentries walk to the far barrier and look out for twenty seconds after arrival. Each returns by the normal AI route. They can see or hear you the whole time. The preferred pair is the officer and the guard nearest the alarm. The sniper stays put. A refused call costs nothing.

A yard accepts only one successful coded order per save. Captured flags minus accepted orders give your balance. Legacy captures therefore count. Saving after the call and reloading preserves the spent code but resets the temporary diversion. Sabotage, alarm, repair, reinforcements, surrender, survivors, wanted state and capture rewards still use the regular rules.

## A call without a code

After The Night Register, rent Room 01 at Hotel Lile and take the army coat from the drawers before resting. Walking upright and holstered makes a distant rifleman hesitate. Crouching loses that benefit, but lets you stay below the barrier and use the low handset.

With no code and no ongoing diversion, hold E for two seconds at an unused phone while holstered and calm. One available rifleman goes to the far barrier for twelve seconds after arrival. The coat is spent when he answers. This leaves the yard eligible for a later coded order once the call is over. A real code always takes priority. If you stand in full view, recognition can burn the coat before you finish.

## Reproduce

Run from the repository root.

- `node --no-warnings --test tools/forts-test.mjs tools/operations-map-test.mjs tools/muster-test.mjs tools/fort-sites-test.mjs tools/fort-recon-test.mjs tools/hotel-recon-test.mjs`
- `node tools/gpu.mjs tools/test-false-muster.mjs` stages The Stairs complete, a previously captured depot and an intact Detention Yard. It then uses binoculars, walks in and calls the guard detail with normal perception active. The officer and patrol both walked away and back. Nobody was removed. A separate armed approach in development was detected and kept the code.
- `node tools/gpu.mjs tools/test-roof-entry.mjs` isolates climbing with AI decisions paused. `node tools/gpu.mjs tools/test-fort-views.mjs` records courtyard approaches.

The five sets of new paving, gate phones, yard fittings, roofs and existing site geometry together total 18,870 triangles, including 13,133 for nearby detail, and 1,315,400 bytes in raw buffers. The atlas and draw batches are shared. Geometry-only detailing leaves movement, cover and patrol collision unchanged.
