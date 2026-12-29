# Free-roam ledges

Main, 17f512f. On Full-scale streets in free roam, face the edge and press Space within about a metre. Vault a low wall or climb onto a wide platform. Keep holding forward to maintain momentum or release it to settle. The old movement rules still apply to standalone missions, Compact city, active chapters and underground visits. Carrying someone or using both hands disables the new move.

The forward facing test covers narrow railings and adds a downward probe for balcony slabs between the side rays. A vault requires a lower landing no more than 65 cm below the player. Top landings need depth and lateral footholds. Two vertical capsule sweeps and horizontal samples at 14 cm intervals test clearance against the static collision BVH. The camera tucks down and hands plant in the old edge frame until release. There is no new geometry, nav data or save state.

Use node --no-warnings --test tools/street-ledge-test.mjs for the synthetic wall, balcony, void, bounds and collision fixtures. The live probe is node tools/gpu.mjs tools/test-street-ledge.mjs. It stages prior receipts, freezes enemy decisions and places the player before each obstacle, then presses jump. Review shots/milestones/street-ledge.jpg. It does not establish difficulty, player access under fire or dynamic collision safety when a moving vehicle crosses the landing during the move.

The direct Node survey collision probe found both routes at every post. Use site.at(-8,7.68) for the street barrier and site.at(8,2.78) for the cargo platform, both facing site.yaw. In a local repeated-probe sample, empty ground cost about .006 ms and typical edges about .03 to .05 ms per scan. Standing checks are throttled to about 12 Hz, with immediate checks on jump. These isolated measurements exclude rendering.

The staged live run passed both approaches at all five sites, with ten safe landings, no rescue teleports and no reported errors. The screenshot shows both hands on the concrete barrier and the raised timber platform. The geometry was tested before the final decorative trim.
