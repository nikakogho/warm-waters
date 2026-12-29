# A stopped convoy

Park across a lane and leave the vehicle. Traffic measures the vehicle's orientation, brakes and attempts to pass where there is room. Only a genuine obstruction that keeps a military vehicle stopped for five seconds can bring its second crew member outside. This encounter runs near the player on the surveyed city after The Stairs, with a calm watch and a safe pedestrian route.

The gunner leaves the APC turret empty. The transport's co-driver leaves the driver and any replacement troops aboard. A dismounted soldier can hear a distraction, spot the player, fight or surrender. Removing the obstruction calls him back. Only his actual return restores that seat. If the driver is lost while he is out, he can take the wheel. A capture or wreck leaves him on the street.

The soldier steps into view at the door and walks from there. Vehicles have no exit animation. The driver waits for the investigation and then queues again if the obstruction remains. No towing or automatic removal of the player's barricade.

## The last driver

When only the truck driver remains, check the cab with binoculars. The same obstruction must hold the truck still for five seconds. A co-driver outside inspecting the barricade still counts as crew. Nearby active soldiers, an occupied escort, troops in back and confiscated batteries rule out this demand. It never applies to an APC.

Stand 2.5–9 m from the driver's face. Aim a loaded gun through the driver's side window, tap Y and keep him covered for half a second. Darkness, cover and approaching traffic can make the window hard to see. If the step is obstructed he stays in his seat. The shout can be heard and witnesses still react to a drawn gun. Existing enemy demands and prisoner questions have first priority.

The driver enters ordinary custody at the door. Secure him before trying to take the truck. He can be questioned and released normally. His custody, injury and question receipt are stored with the crew. The survey location stays archived while playing on the compact layout.

## Checks

- `node --test tools/roadblock-test.mjs tools/roadblock-geometry-test.mjs tools/roadblock-investigator-test.mjs tools/crew-test.mjs tools/convoy-test.mjs`
- `node tools/roadblock-investigator-test.mjs --survey` adds the actual Rustaveli navigation strip.
- `node tools/gpu.mjs tools/test-roadblock.mjs` places a crosswise van and an approaching truck on the real road. The probe removes the van after the co-driver reaches it. The truck brakes, the co-driver walks out and back, and traffic resumes under normal AI.
- `node --test tools/driver-demand-test.mjs tools/driver-exit-test.mjs tools/driver-prisoner-test.mjs tools/surrender-orders-test.mjs` covers target priority, pressure, nearby support, custody and saved state. Use `node tools/driver-exit-test.mjs --survey` for the actual truck, street and navigation mesh.
