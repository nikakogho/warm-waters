# Escape routes from rescued locals

In Full-scale streets, each Baths rescue reveals a different entry in the M street index. Otar marks the red rug at Lermontovi, Luka the blue rugs on the Besiki crossing and Zaira the green rug at Kiacheli. The one, two or three stripes also distinguish the passages without relying on colour. The rugs hang on both faces of each gate. The short Kiacheli cut has only one gate.

Enter pins the mouth nearest in a straight line when you choose the note. The map appends the whole crossing to the street route. Within 3 m the compass switches to the far exit. Backspace or another pin cancels tracking. A rescue never overwrites the active pin. The notes come from the existing Baths rescue receipts, including those in prior saves. The routes remain physically open to anyone who finds them.

No changes to the search, vehicle plate, AI routes or road graph. Leaving a car and crossing a courtyard can break sight. A guard can follow or report the player again. No automatic safety at the exit. The decorative rugs reuse the existing cloth layer without adding colliders.

- node --no-warnings --test tools/escape-routes-test.mjs tools/foot-courts-test.mjs tools/occupation-test.mjs exercises the ledger, both directions, a simulated guard watching the exit, changes of car, plate history, geometry budget and clearance.
- node tools/gpu.mjs tools/test-escape-routes.mjs stages the three cage interactions in a temporary Baths profile, selects Lermontovi on the real map and teleports to each end to check the compass. See shots/milestones/escape.jpg. No god mode or suspended guards. This does not test an actual chase.

Confirmed in development with all 22 checks and the staged M run above. The courtyard-only geometry totals 23,800 triangles and 1,621,748 bytes across all three passages.
