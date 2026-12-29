# Cold water

After the Baths rescue and The Stairs, find Otar at the red rug on Lermontovi on the full city map. Stop within nine metres when the street is quiet. Use the horn (H) once, then keep the vehicle still while he walks to the passenger side. The same named actor boards. Tako can miss the square post by taking the south turn. The compass uses the existing driving guide up to Betlemi and the Old Town bends from there. Pull over near the baths and let the patrol lose sight before drop-off.

Tako’s father has a small answer to the detention record in the Baths. He gives it only after some travel, pausing the conversation under fire. There is no clock, fare, extra weapon or reputation penalty. The ride pays 55 XP once through `ride:otar`. A car wreck or leaving him behind keeps his original rescue intact. Luka was considered, but he already retrieves resistance equipment on the radio.

## Boundaries

- A short dismount leaves Otar at the actual exit. Return to the same vehicle, stop beside him and honk again. He waits within 36 m. Abandon the ride beyond that distance and the offer returns on Lermontovi. Keep fast travel and layout changes closed during the ride.
- The city checkpoint saves on foot. Its record contains the vehicle ID, waiting spot, road turn, conversation progress and distance travelled. Restore after the garage has applied parked transforms. There is no in-motion checkpoint. No saved actor geometry.
- The city owns one civilian. The vehicle API poses that actor while seated. His walk to the door uses short visibility-tested segments around the nearer bumper. At the baths he leaves through the vehicle’s clear exit and attempts a short navigation path along the street. Blocked paths can leave him beside the car. Doors do not animate.
- The seat hook remains inactive on builds without VEH-021. There are no new textures, sounds or model files. No permanent actor remains after leaving the area.

## Checks

- `node --no-warnings --test tools/father-ride-test.mjs tools/passenger-test.mjs tools/drive-guide-test.mjs tools/escape-routes-test.mjs tools/foot-courts-test.mjs tools/garage-test.mjs` passed 40 checks including interrupted boarding, reboarding, wrecks, alert gating, blocked exits, parked restore and duplicate prevention.
- `node tools/gpu.mjs tools/test-father-ride.mjs --drive` stages chapter progress, rescue and a taxi at the red rug. It uses driver entry, horn input, checkpoint restore, steering, braking and a real exit. Omit `--drive` to stage the final approach instead of steering through the whole city. Test profiles are isolated.
- Native development run with normal AI and no invulnerability passed at 100 health, calm and zero runtime errors. Otar boarded the square taxi, followed on dismount, resumed beside the taxi through a real city save and restart, boarded again and alighted once near the baths. The input driver followed 975 of 979 route samples, passing the parked survey scout, and stopped near (−125.61, −30.08). The first run rejected the walking route because the first grid centre was inside the taxi margin. Using the actual door position let him walk on to (−121.5, −23.5).
- Frames under `shots/milestones/ride-{waiting,seat,home}.jpg`. Residual issues in the initial seat capture include the very top of Otar’s hair meeting the roof and the headrest touching his neck. Reported to the seat owner on VEH-021. Otar remains a protected ambient actor. The test skips acquiring the taxi and finding the stop unaided.
