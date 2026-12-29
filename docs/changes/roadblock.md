# A stopped convoy

Park across a lane and leave the vehicle. Traffic measures the vehicle's orientation, brakes and attempts to pass where there is room. Only a genuine obstruction that keeps a military vehicle stopped for five seconds can bring its second crew member outside. This encounter runs near the player on the surveyed city after The Stairs, with a calm watch and a safe pedestrian route.

The gunner leaves the APC turret empty. The transport's co-driver leaves the driver and any replacement troops aboard. A dismounted soldier can hear a distraction, spot the player, fight or surrender. Removing the obstruction calls him back. Only his actual return restores that seat. If the driver is lost while he is out, he can take the wheel. A capture or wreck leaves him on the street.

The soldier steps into view at the door and walks from there. Vehicles have no exit animation. The driver waits for the investigation and then queues again if the obstruction remains. No towing or automatic removal of the player's barricade.

## Checks

- `node --test tools/roadblock-test.mjs tools/roadblock-geometry-test.mjs tools/roadblock-investigator-test.mjs tools/crew-test.mjs tools/convoy-test.mjs`
- `node tools/roadblock-investigator-test.mjs --survey` adds the actual Rustaveli navigation strip.
- `node tools/gpu.mjs tools/test-roadblock.mjs` places a crosswise van and an approaching truck on the real road. The probe removes the van after the co-driver reaches it. The truck brakes, the co-driver walks out and back, and traffic resumes under normal AI.
