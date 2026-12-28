# Survey chapter gates

Main 396bdd6, 10b7133, aa4e116 and 3fc98fe. The compact campaign and replay menu retain their previous launch paths.

## Arrival

Finish The Stairs, then take the Gudauri trip before trying the first local operation. Follow the story star and walk all the way into the covered passage. Hold E at the back door if already inside. Before a lead is active, try the paper notice on the door. Once the chapter is complete, the entrance lets you pin the next rendezvous.

| Operation | Street address in game | Main road distance, side |
| --- | --- | --- |
| Two Cups | Sololaki kitchen courtyard | 46 m, left |
| Lamp Nine | Vera Park service gate | 2,901 m, left |
| Last Dispatch | Rustaveli dispatch office | 1,820 m, right |

Each entrance uses a fictional street elevation. The first site moved 22 m along the road because the old marker sat in the middle of a tight bend. The service gate leads to the park, where the player still needs to reach the shelter behind the bar. The game retains the rooftop approach and the kitchen cinematics in Two Cups. The shelter textures and gate hardware take cues from [the existing bunker review](../missions/vera-bunker-accuracy.md). The scenes keep their own checkpoints, local times and loadouts. Mission maps still load separately. The player returns with city equipment and position intact, facing back out toward the street.

## Technical details

- The doorway reference frame is shared by visible masonry, colliders, sign, interaction and entry trigger. The current street save carries a temporary exitYaw only when traveling from a gate. Completing or leaving the chapter consumes that value. No new persistent slot.
- An inward crossing through the 1.8 m opening and 2.16 m into the recessed passage invokes the existing travel path. Standing inside after a reload, driving past, entering during a job or recording, and failing a quiet save all keep the player in town. The original chapter order still applies.
- Across three static geometry batches the structures cost 6,402 triangles and 450,588 bytes of final vertex and index attributes measured in isolation. Each local gate replaces a phone plaque with a smaller 384 by 120 canvas. No new image or audio downloads. Upper galleries are exterior scenery.
- The next step for continuous map entry would require bringing the outdoor approaches, distinct mission navigation and spawn markers into the surveyed coordinate frame and deactivating unrelated systems on entry. Dropping the player inside the kitchen or underground would bypass required scenes and objectives.

## Checks

    node --test tools/doorsteps-test.mjs tools/chapters-test.mjs tools/survey-shops-test.mjs tools/survey-life-test.mjs tools/residents-survey-test.mjs
    node tools/gpu.mjs tools/test-gates.mjs
    node tools/gpu.mjs tools/test-gates.mjs --views

The offline probe includes gate guards against unwanted transitions, forward and return direction, capsule centre-line rays, no duplicate receipts and abort handling. The development Electron run staged story order and position and used movement input. Each pass through the three doors called the deliberately blocked departure save exactly once, then backed out onto the street. A subsequent live walk into the Sololaki gate actually loaded the Two Cups intro with its away receipt. Zero runtime errors. It did not play through combat or test every mission load. Initial inspection found open ceilings above the lamps. Closed all undersides, added elevated balconies and another prompt check.


21 focused tests passed. The second Electron capture at shots/milestones/chapter-gates.jpg verifies the ceilings and raised galleries on all three entrances. The same run verified the notice prompt, walk-through guidance and hold E fallback at each site. I then extended the lintel in Vera to cover the edge of an adjacent shop awning. The final adjustment passed 246 CPU ray checks and was made after the capture. The first and third entries still read as detached structures from the street. Their upper levels are decorative.

## Neighbouring upper floors

Runtime 58483ce connects the Dispatch Office to the second storey of footprint 18009 by a glazed iron gallery. The kitchen courtyard shares a clothesline with house 65417 and now has a tiled hip roof. Both links are fictional, decorative and non-walkable. The original gates and pavement colliders are unchanged. Bare grass is still visible behind both gates. The roof is mostly hidden from the road by the eaves.

The new doorsteps test checks that both upper links reach a neighbouring building and no outlying vertex sits below 3 m on the flat fixture. Six tests passed. A fresh Electron run of tools/test-gates.mjs --views captured shots/milestones/chapter-gates.jpg. All three notices, prompts, walk-in attempts and exits worked in the blocked-departure test. No new chapter load was attempted in this run. Reviewed all three street views. 7,348 triangles and 515,040 bytes of finished mesh buffers in isolation, an increase of 946 triangles and 64,452 bytes over the original. No extra texture, collider or update loop.
