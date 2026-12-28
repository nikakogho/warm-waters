# Boulevard crews

Military traffic carries a driver plus a gunner or co-driver. Shoot through the truck windows or aim at exposed heads on the carrier. Direct hits damage the seat occupant independently of hull health. Two light hits or one hit of 20 damage suffice. A driver casualty stops the vehicle until the survivor takes the wheel six seconds later. The gun falls silent during the change and stays unmanned. Save and transfer preserve health and the remaining delay. Empty vehicles cannot identify the shooter. Hull destruction kills everyone remaining inside.

The crew uses four upper bodies sharing a single 472-triangle geometry (38,672 bytes of vertex and index buffers) and the existing vehicle material. No extra AI pathfinding. The seat change is implied below the hatch. Cab crew cannot dismount. Reinforcement passengers in the rear use the separate troop carrier system.

Run `node --test tools/crew-test.mjs tools/convoy-test.mjs tools/occupation-test.mjs tools/transfer-test.mjs` and `node tools/gpu.mjs tools/test-crew.mjs`. The latter stages an ambush and saves four views in shots/milestones.
