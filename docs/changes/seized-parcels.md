# Batteries at a papers check

In the full-scale city after The Stairs, guards at an occupied or contested post can flag down a passing civilian car. Listen within 13 m or hold binoculars on it within 125 m. The first overheard stop supplies local intelligence. When a district already has information and fewer than two tools, a saloon or taxi can carry batteries. Only one confiscated case can be tracked at once.

Try a radio jam, a forged manifest, a well-placed rock or a car horn from a distance. The inspector must actually hear the diversion and leave the check. The courier still needs to drive 9 m clear without taking damage. Shooting up the stop cancels the delivery. A passing driver can spot a stop without receiving free intelligence.

At an unobstructed curb an inspector walks up to the near window and faces the cabin. If a suitable guard cannot approach without crossing traffic, the inspection can proceed from the pavement. A witnessed confiscation creates one yellow case. Watch the guard carry it back, then hold E for 1.25 seconds at the case. Recovering it in sight can draw a search. An interruption during a carry drops the case at the last safe step. Loading a save taken mid-carry also puts the bag there.

If you leave it, the existing supply truck can collect it on the next pass. It takes roughly ten minutes for a full circuit. You can follow the moving marker on M, take it at the rear while stopped, or pursue it to a receiving yard. The depot, radio and fuel yards have direct truck access. Captured sites and the originating district are excluded. Without a destination the case stays on board. Destroying that truck loses its cargo. Replacement troop orders outrank the stop, and the bag never takes a troop seat.

Recovery sends one tool to the original district's radio network. A compact trip archives the case without spawning a second one. Ordinary checks remain available while the bag is in play.

## Verification

- `node --no-warnings --test tools/inspector-test.mjs tools/parcel*-test.mjs tools/road-inspections-test.mjs tools/seizures-test.mjs tools/seizure-map-test.mjs tools/papers-test.mjs tools/resistance-test.mjs`
- `node --no-warnings tools/inspector-sweep.mjs` and repeat with `--rock` and `--horn`. These use the actual street, nav, AI and car braking, with staged traffic and sound events.
- `node --no-warnings tools/parcel-sweep.mjs` stages a truck approach on each route, with real guards for loading and unloading. Repeat with `--foot` for the other shoulder.
- `node tools/gpu.mjs tools/test-parcel.mjs` stages prior progress, information, traffic and player pose. Observe the stop and recover the case by hand.
- `node tools/gpu.mjs tools/test-road-inspections.mjs` checks the queue and a thrown rock.
- `node tools/gpu.mjs tools/test-parcel-truck.mjs` stages a witnessed confiscation and truck starting position. Guards, braking, handoff, player approach, E and departure run in the city.
