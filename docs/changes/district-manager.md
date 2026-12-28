# District integration audit

This batch uses shared main with distinct ownership and explicit file commits. The integrator owns the GPU release, packaging, cleanup and push. Asset review requests, campaign contracts and QA reproductions now have [separate topics](../boards/README.md). Keep geometry interfaces on geography and performance data on performance.

## Commands

    node --no-warnings tools/district-clearance.mjs
    node --test tools/board-test.mjs tools/survey-resume-test.mjs
    node --test --test-concurrency=3 tools/*-test.mjs tools/test-uptown.mjs src/ai/test/tactics.mjs

Run the clearance script as a separate Node process. It substitutes file-only loading of the route data and a constant 8.52 m Old Town seam height, then builds the actual survey collision mesh and physics BVH. A failed check reports the first offending coordinate and count for each affected line.

The integrated checkout with six additional lanes and the 34 new side-street walks passed 80,230 static samples. Of those, 42,165 cover centre and ±1.35 m lane offsets, 32,010 cover 136 pedestrian tracks including companions, 4,383 cover painted crossings, 225 cover chapter approaches, 280 cover Metro landings and 45 cover breaker boxes. Other samples cover guard beats, parking centres, notice boards, relays, the Vera table, shops and relocated saves. Lines use spacing no greater than 0.2 m. Each point needs a walkable surface within the floor tolerance and room for a standing 0.35 m radius, 1.85 m capsule. The audit also checked all 378 unordered pairs between 28 representative map destinations. Each path was nonempty, with finite vertices on the centreline network.

This does not test turns with a long vehicle, actual traffic avoidance, moving actors, animated doors, GPU visual correctness or a normal combat playthrough. Use the driver, journey and territory probes separately. Staged checks can establish prompt, control, reward and save behaviour. Flag skipped travel or simulated completion in play reports. The initial frontage test exceeded its 8 MB stream threshold at 10.61 MB. Lanes reduced it to 7.83 MB and the original threshold now passes.

## Legacy saves and domain boundaries

- The two primary roads remain in the same order. The six new paths are on uptown.lanes. Each has a label and an ordered list of world-space metre pairs. Actual routing follows shared junction vertices only. The distance helper includes a 5.5 m kerb adjustment on narrower roads and is not a raw centreline distance there.
- District status comes from campaign receipts. The map and patrol system read the same territory API. Patrol relief, inspections and routine reserves change with liberation. Existing alerted, nearby or tagged soldiers may remain. High heat is still dangerous. Vake, Saburtalo and Avlabari are blocked destinations, with no drivable route supplied.
- The pre-district full-scale save has no cityLayout field. Version 3 introduces guards for the three new walk-in chapter shells and two new Metro stations. An old position overlapping a solid moves to the corresponding pavement. Tests preserve legitimate passages, roof heights, the Old Town seam and current-version positions. The same station shell supplies collision and the migration check. Extracting it left the ordered station triangles byte-identical in the flat-ground regression comparison. The guard only covers these new structures and only the player. It does not repair arbitrary old parking or novel terrain conflicts.
- Keep the home safehouse ledger and bakery receipt clear of physical wares. Keep the two Nardi neighbours and table pin stable. Chapter landing Y and street-facing yaw are shared with the collision harness. Separate authored operations still require a scene change.
