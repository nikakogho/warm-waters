# Rustaveli batteries

Full-scale only, after The Stairs. A staffed checkpoint, one local intel report and space for a tool open a small courier opportunity. Publishing the patrol schedule at Free Press or witnessing a change of watch can supply intel. The case waits behind the transport van in its original Rustaveli bay, south of Besiki. A yellow tie marks the tailgate. The street directory lists the opportunity under Courier.

Holster with 0 and hold E on the kerbside case. Drive this van up the avenue, through the checkpoint and on to the orange relay. Park within 14 m, step out and hold E at the rear. Stay clear of the radio cabinet while unloading. The local crew receives one tool and may spend it immediately. Full stores leave the case aboard until there is room. This is independent of the Roll call repeater repair.

An ordinary paperwork check exposes the load. The yellow bag can be recovered from the guard, the truck or its destination. An earlier seizure keeps priority until that bag is recovered or lost. During daylight, present a forged manifest while rolling at 3-15 km/h, then stop 5-10 metres before the arm. The visiting guard must clear the van before you cross. A receipt for an empty van cannot cover the case. A street blackout still leaves the checkpoint staffed. During curfew back away without crossing. A driver who runs the checkpoint still has to lose pursuit before unloading. A destroyed van loses the case. No money, bonus XP or time trial.

## Integration

- The original van is `east-transport` at 1375 m, the guard post is `camera`, and the existing relay is at 1600 m along the main road. Only a driver crossing the approach in this van counts. Stopping midway to save retains the last parked approach. A cancelled order or a vehicle moved past the guard while unoccupied requires another approach from the bay side.
- Later activities can take priority while a load is aboard. The opportunity never locks the story. Normal civilian checks and seizures continue. Pressure, identity and patrol AI remain the responsibility of the existing city systems.
- `node --test tools/smuggling-test.mjs tools/smuggling-prop-test.mjs tools/inspection-test.mjs tools/papers-test.mjs tools/survey-map-test.mjs tools/seizures-test.mjs tools/road-inspections-test.mjs` verifies receipts, capacity, vehicle continuity, route, inspection and recovery contracts.
- `node tools/gpu.mjs tools/test-smuggling.mjs` stages post-Stairs roaming, local demand, midnight, an approach on foot and the breaker timer. Three trips start from the same parking bay. The first checks a witnessed daytime seizure, the second checks a refusal during a midnight outage, and the third presents forged papers, stops and unloads a single tool. No injected steering outcome, vehicle speed, guard decisions or crossing credit.

## Native evidence

Development build 8118196b showed a confiscation at 8.7 m, a safe refusal during a blackout, then the sheet retained and the occupied van waved through with the case. The test stalled in opposing traffic 63 m past the line before unloading. The revised route approaches the relay near the centre of the road. A separate attempt lost pickup eligibility during the interaction. The fixture now stages an NPC courier cooldown at Camera as well as the other four posts, leaving the player inspection active.

The last native rerun at 5219d3b4 confirmed the routine seizure but lost pickup eligibility during the second load. The district had zero intel and a radio jam in progress, with no prior pass, seizure marker or pursuit. The fixture now stages two intel reports and the existing operation cooldown to prevent the crew spending its last lead mid-hold. This fixture adjustment has not been rerun. Final unloading and the single reward are verified in the CPU tests only for this revision.
