# Delivery No. 38 | prototype handoff

[Independent vetting](showroom-vetting.md) selected the [gallery proposal](showroom-proposals.md) and the [Number 38 critique](showroom-critique.md). The visit is registered in Full free roam after The Stairs.

## What a player can try

A family has waited two winters. The delivery portraits show one officer collecting a car nearly every month. A paid fleet invoice matches the dashboard of the dark green saloon. Granit owns that one. A child's drawing identifies the family's car. A blue demonstrator is for sale. No story dependency or shared actors with The Second Key or In Person.

Enter the civilian dealership during Full-scale free roam. Use E at the counter, W and S to browse, Enter to pay, Escape to leave. The blue coupé costs ₾420 or ₾357 with Bargain. The separate V12 Goblin order costs ₾1,800 or ₾1,530. Its delivery point is outside, left past the fleet shutter. An occupied space blocks purchase until it clears. No purchase, prior mission or disguise is required to help the family. The military vehicle is never stock for sale.

For quiet play, read the two delivery tags and match them in order at the red cloth and blue leather samples. The salesperson corrects mistakes. Call ticket 38 into the pedestrian alcove and see the family receive keys. The guard checks the ticket behind the divider. Staff open the preparation exit. Hold E at the fleet saloon and drive through the shutter under ordinary guard vision and hearing. Allow another inspection without giving out another car. A completed handover advances the queue to 39.

Use the emergency release at any time for the loud route, even halfway through tag matching. Staff retreat to safety. Leave the shutters open over stopped cars. Only the actual stolen car crossing into the street resolves the job. Preserve garage ownership, damage and local alarm consequences. No civilian targets, difficulty changes, temporary patrol slots, automatic immunity or teleportation.

## Site and staff

The frame at road 0 arc 1875 uses metres m along the avenue and offset o toward the street. Adapt footprint 19223. Two openings centred at m=-6 and 0 give the demonstrator and fleet car independent straight exits. The customer door is at m=-11. Both approaches release the military bay. No rear street or cross-bay turn is needed.

- tunnels owns showroom-site.js and showroom-shell.js, physical routes, shutters, collision and navigation.
- ideas owns showroom-art.js, signs, portraits, the family car, protected visitors and visible handover.
- ideascritic owns showroom-cars.js, the real showroom-fleet and showroom-demo cars, driver interactions, garage records and threshold crossing.
- studiojudge owns showroom-sale.js, the custom market, civilian sale and counter checks.
- propart owns showroom-watch.js, the actual guard, sight checks, repeat inspection and alarms.
- designer owns the shared visit, E interactions, map entry, integration and combined checks. Unlinked modules only until release clearance.

Factories take (g,site,s), with cars as the fourth argument for sales and watch. All site points are Vector3. The shared record keeps tags (0, 1 or 2), repeat, handover, delivered, service, alarm, sold, stolen and escaped. Four private JSON records hold art, cars, sale and watch. Preserve the shared object's identity on restore. Compact archives the visit without spawning occupants.

## Proof

Compare an honest sale, insufficient balance, no intervention, unseen departure, witnessed theft, a partial match followed by alarm and immediate alarm. Check the stopped shutter, a previously captured patrol, repair, old saves, Compact and chapter return. Save before entry, during interruption and after the threshold. Verify The Second Key and In Person still work. Report staged mechanics separately from continuous native walks and drives.

The first 23 focused CPU checks passed across the visit, car, watch, sales and integration suites. The combined check uses the real controller, doors and vehicle records with simulated occupants, driver entry and liberation. A save during the handover retained the ticket, completed the transfer after restore and kept the separate demonstrator locked until payment. A second check switched to alarm after red cloth. Neither verifies native walking or driving.

## Runtime evidence

At f25faa80, run `node tools/gpu.mjs tools/test-showroom.mjs quiet --reload`. The probe stages The Stairs completion and a starting pavement position, then walks from the public entrance. It matched red and blue in order, called ticket 38 and watched the handover advance the board to 39. The guard walked from (3.41, −24.10) to (−8.75, −27.42) in room coordinates. Service stayed shut until he arrived. Holding E at the saloon changed entry only. Driving out earned the receipt with 100 health, calm alert and no witness. Another job, The Night Register, appeared independently nearby. Saving on foot and reloading produced one saloon at offset +5.69, zero errors and an unsold demonstrator. The [handover](../../shots/showroom/quiet-handover.jpg) and [exit](../../shots/showroom/quiet-exit.jpg) are local QA captures.

The optional V12 adds six focused checks for price, refusal, kerb occupancy, wear and rollback. All 29 focused checks passed. Restoring a pre-purchase receipt removes the V12 and interaction callbacks. Restoring the paid receipt twice leaves one car at the saved pose and health.

At b30953cd, the same native probe with `switch` walked to red cloth and then pressed the emergency release. The guard entered combat and identified the vehicle at the driver’s seat. Health went from 100 to 89 at the door and 78 at the seat. The [drive out](../../shots/showroom/switch-exit.jpg) ended with an alarm, a witnessed report, one checked sample and zero errors. There was no sale or family key transfer.

At aa330313, `goblin --reload` staged an empty wallet, tried the order, then credited exactly ₾1,800. The second counter row refused the unfunded purchase, accepted payment and ignored a second confirmation. The driver walked to the [green V12](../../shots/showroom/goblin-delivery.jpg), entered its [cabin](../../shots/showroom/goblin-cabin.jpg), drove approximately 12.84 m along the kerb and saved on foot. A cold reload showed one V12, no demonstrator sale and no theft. Reverting the visit to before payment then restoring the paid state twice left one car with matching health and position within 1 cm. No runtime errors were reported.
