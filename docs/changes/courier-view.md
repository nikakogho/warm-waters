# Watching a courier leave Camera

Run `node tools/gpu.mjs tools/test-courier-view.mjs` from the repository root. Keep the full HUD visible. In the five JPEGs under `shots/milestones/courier-view-*`, follow the same driver from the papers check to the first flash, pause, second flash and ordinary driving. At 960 px the cues should still be readable without enlarging the car.

The probe walks through the Last Dispatch trigger after restoring earlier progress. It stages the player on a solid street frontage roof (39371), an outbound car, one piece of local intel and an ongoing Rustaveli radio jam. The check, guard movement, binocular observation, acceleration, delivery and reward run normally. The camera tracks the car via player yaw and pitch. No map, free camera, AI freeze, invulnerability or synthesized delivery event.

This checks one viewing angle. It skips getting onto the roof, earning the radio jam and finding the right driver unaided. The lamp assertions sample the actual traffic car. A passing assertion alone says nothing about the legibility of the vehicle or the meaning of the signal.

## Observed on the development build

At (−1165, 46.27, −1321.6) with 7× binoculars I could see the examiner at the driver's window, although foliage partly hid the blue saloon. The range briefly read the nearer trunk. Two amber lamps were visible as the car emerged. Both went dark and then lit together again, clearest on the second flash. Both were dark again at 1.25 seconds. The delivery message supplied the meaning. The lamps alone could mean a warning.

The car stopped, the binocular check registered, the guard let the driver go, and the same moving saloon earned one kit. Both actual lamp channels read 1, 0, 1 at 0.15, 0.45 and 0.70 seconds after delivery. Dispatch remained active with calm guards, 100 health and no runtime errors. At the nearer end of the same roof (−1134.75, 46.27, −1287.5) a separate run ended with a cancelled inspection and player death.

The jam hint still sounded hypothetical while the jam was running. Say that cover is active and let the player watch the departure. The fresh-profile mouse tutorial also appeared above the sight during departure.
