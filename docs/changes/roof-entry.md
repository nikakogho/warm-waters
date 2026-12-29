# Two full-scale rooftop approaches

The three-storey building on the east side of the Detention Yard and the four-storey building west of the Garrison each have two metal ladders. Look for yellow grab rails above the roof. Press E at the foot, hold W to climb, cross the roof, then press E by the second rail and hold S to go down. A player can observe the yard and leave along the same path. Alert and fall damage still apply. The ladders open into the spaces beside the compounds. The player must still get inside.

For a staged start, the outer ladder bases are near (-574.19, -276.83) and (-1899.77, -1993.09) in X/Z. Clearance follows the frontage footprints in src/world/frontage-data.js. Check both routes if the survey changes. The rails use the existing material atlas and batch. Combined geometry is under 2,400 triangles. Both roofs already had solid collision. The ladders use the existing climb controller. No new patrol links or navigation bake.

- Run node --test tools/roof-entry-test.mjs for the full survey clearance test. It checks the street approaches and the vertical climb with a standing player capsule and samples roof support along both crossings.
- Run node tools/gpu.mjs tools/test-roof-entry.mjs to check both round trips with movement inputs. Each route begins at a staged approach with enemy decisions paused. Both return to street level with unchanged health and no recovery. This tests traversal only. Screenshots go to shots/milestones/roof-*.jpg.
