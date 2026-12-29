# A stopped convoy

Park across a lane and leave the vehicle. Traffic measures the vehicle's orientation, brakes and attempts to pass where there is room. Only a genuine obstruction that keeps a military vehicle stopped for five seconds can bring its second crew member outside. This encounter runs near the player on the surveyed city after The Stairs, with a calm watch and a safe pedestrian route.

The gunner leaves the APC turret empty. The transport's co-driver leaves the driver and any replacement troops aboard. A dismounted soldier can hear a distraction, spot the player, fight or surrender. Removing the obstruction calls him back. Only his actual return restores that seat. If the driver is lost while he is out, he can take the wheel. A capture or wreck leaves him on the street.

The co-driver steps into view at the passenger door and walks from there. The driver waits for the investigation and then queues again if the obstruction remains. No towing or automatic removal of the player's barricade.

## Rustaveli paperwork

Look for the portable red PAPERS board on the outbound kerb. While roaming after The Stairs, a close formation may split here. A free sentry checks the empty truck for three seconds and waves it on. His post, alert state, other jobs, civilian searches and cargo take precedence. An escort already more than 28 m ahead means no new check. The board goes away after liberation. The stop never pauses an active mission, attaches a passenger or spends a reserve.

A native run at the original 18 m spacing measured 6.57 seconds between the rear of the carrier and front of the truck at avenue metre 1660, compared with about one second at cruising speed. Allow room for braking and getting out. Binoculars read “Checking in” at the stop. A free sentry is required, so a truck can pass without stopping.

### Set up the blockade

1. On the Full-scale avenue, head from Freedom Square toward Vera. Continue about 150 m past the PAPERS board. This is avenue metre 1660. Start with an empty transport van perpendicular to the road at the right kerb, facing the centre line. The probe places the centre of the van 10 m to the right of the road centre.
2. Holster and use E to enter. Wait for the rear of the carrier to pass and confirm there is a gap before the truck. If it stays close, skip the attempt. A civilian or active inspection can also spoil the window.
3. About half a second after the carrier clears, press W. Drive approximately four metres, then press S to brake and Space for the handbrake. Aim to stop broadside in the truck lane, van centre about 4–5 m right of the avenue centre. Press E to get out. Keep the gun holstered.
4. Move a few metres away from the van door to clear the E prompt. Wait by the passenger side of the truck. If it cannot pass the van and remains stopped for five seconds, the co-driver gets out. Keep the door and his path to the van clear.

## A quiet ambush

Let the carrier get clear. Watch the passenger walk up to the obstruction. When he stops to inspect it, get behind him within four metres, aim at his back with a loaded weapon and tap Y. Keep him covered while he turns. The shout carries, so choose a place away from infantry. He cannot radio in your drawn weapon while you have him covered during this order. Other witnesses can still report you. Surprise only works during the brief inspection. An alert soldier follows the regular surrender rules. Taking your eyes off him during the order breaks the attempt.

Secure him and keep the truck blocked. The binocular readout distinguishes a nearby escort, troop support and the need to maintain an obstruction. Tied investigators keep their own custody record alongside the driver's. Neither occupied seat is duplicated by a save.

## The last driver

When only the truck driver remains, check the cab with binoculars. The same obstruction must hold the truck still for five seconds. A co-driver outside inspecting the barricade still counts as crew. Nearby active soldiers, an occupied escort, troops in back and confiscated batteries rule out this demand. It never applies to an APC.

Stand 2.5–9 m from the driver's face. Aim a loaded gun through the driver's side window, tap Y and keep him covered for half a second. Darkness, cover and approaching traffic can make the window hard to see. If the step is obstructed he stays in his seat. The shout can be heard and witnesses still react to a drawn gun. Existing enemy demands and prisoner questions have first priority.

The driver steps out from beside the wheel as his hands rise. Where the pavement is too uneven he appears directly at the safe landing. The cab door itself stays fixed. Secure him before trying to take the truck. He can be questioned and released normally. His custody, injury and question receipt are stored with the crew. The survey location stays archived while playing on the compact layout.

## Checks

- `node --test tools/roadblock-test.mjs tools/roadblock-geometry-test.mjs tools/roadblock-investigator-test.mjs tools/crew-test.mjs tools/convoy-test.mjs`
- `node tools/roadblock-investigator-test.mjs --survey` adds the actual Rustaveli navigation strip.
- `node tools/gpu.mjs tools/test-roadblock.mjs` places a crosswise van and an approaching truck on the real road. The probe removes the van after the co-driver reaches it. The truck brakes, the co-driver walks out and back, and traffic resumes under normal AI.
- `node --test tools/driver-demand-test.mjs tools/driver-exit-test.mjs tools/driver-prisoner-test.mjs tools/surrender-orders-test.mjs` covers target priority, pressure, nearby support, custody and saved state. Use `node tools/driver-exit-test.mjs --survey` for the actual truck, street and navigation mesh.
- `node tools/gpu.mjs tools/test-driver-surrender.mjs` follows an unsupported single driver from a staged approach through braking, the Y demand, custody and E takeover. Native Rustaveli capture measured his grounded step from 1.81 to 2.48 m off the centre line and ended at 100 HP with no alert.
- `node tools/gpu.mjs tools/test-driver-surrender.mjs --crew` starts with both crew members alive, the escort already clear and the van already parked. From the curb, walk up to the investigating co-driver, challenge him, secure him, walk through the gap behind the truck, secure the driver and take the truck. The probe checks two distinct prisoners and one vehicle handover. It does not test parking between the moving escort and truck.

- `node --test tools/truck-check-test.mjs tools/convoy-optics-test.mjs` checks formation spacing, alert, obstruction, jobs, cargo, relief, observer position, reload and invalidation.
- `node tools/gpu.mjs tools/test-convoy-window.mjs` stages a healthy approach with an 18 m starting gap. Observe the sentry, the binocular readout and the gap at the downstream crossing.
- `node tools/gpu.mjs tools/test-convoy-window.mjs --block` stages the van only at the kerb, before the player gets in. The player then drives by ordinary input. Both the simulation and rendered run parked 2.97 s after the carrier cleared, stopped the approaching truck at 7.90 s and saw the co-driver leave at 12.93 s, with full health and no report. The separate two-prisoner test starts with the van already in the lane.
