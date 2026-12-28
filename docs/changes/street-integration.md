# Street life, shop interiors and Homecoming

Play instructions are in [CITY](../CITY.md). Main runtime through 99f610c. Do not mix the full-scale and compact coordinates. This batch reused the existing renderer, actor pool and campaign save. No extra downloaded asset packs.

## Reproduction

Run one launcher at a time through the GPU queue. Each script uses a disposable profile.

    node tools/gpu.mjs tools/test-rooms.mjs
    node tools/gpu.mjs tools/test-home.mjs --survey
    node tools/gpu.mjs tools/test-home.mjs
    node tools/gpu.mjs tools/test-nardi.mjs
    node tools/gpu.mjs tools/test-chapters.mjs --survey
    node tools/gpu.mjs tools/test-survey.mjs --map --views
    node tools/gpu.mjs tools/budget.mjs --survey

- Shop counters are now 13 m from the surveyed road centre, 1.6 m further out than before. The shared shell supplies the collider and visible mesh. The entrance and counter fit inside the pavement. Signs, chalkboards and woodwork share two draws per nearby shop. The clock updates 48 existing vertices once per in-game minute. In package f69f4c0 all five staged approaches walked in, received the correct E prompt and backed out using movement input. The later clock change has a separate CPU test. Inspect shots/milestones/shop-rooms.jpg.
- Homecoming starts after Roll Call in The Stairs free roam. Both layouts share home.phase and the original progression award. The full-scale prompt takes priority when looking at the correct document. Players can still use the counter by looking up. Both development flows took a wrong page, tried the other, played the last line, saved, then reloaded phase 5 with one Nanuli and no errors. The compact flow walks from a staged street spawn. Full-scale stages the player outside each doorway, then walks in. Travel between the two stops needs a continuous playthrough. See ww-home-nanuli.jpg, ww-home-ledger.jpg and ww-home-bakery.jpg under shots/milestones.
- The Vera Park activity uses Nardi bearing-off rules only. The player opens, Vano prefers to take stones off, then reduce remaining pips. Six stones each, no stakes, one 40 XP award under resident.nardi. It temporarily uses the existing shopping state to release mouse capture and pause simulation. Leaving abandons the current round. Available during quiet hours when Vano is present. The integrated test stages the player facing the board, opens it via E, plays numbered moves through win or loss, then checks XP and control return. CPU coverage includes legal opening rolls, overshoot, doubles and die precedence.
- [Journeys](street-journeys.md), [pavement](street-pavement.md), [architecture](street-facade.md), [crowd](street-people.md), [render changes](street-cine.md) and [cache selection](street-manager.md) have independent notes. One superseded survey graph was removed after verification. Other historical graphs remain local for older branches. New survey bake verified 396,909 nodes, 17.934 s uncached and 10.082 s cached on this run.
- Packaged Nardi 99f610c completed the loss path, zero XP and control restored. The hidden Electron window uses native capturePage for this screenshot. Verify the first win and duplicate reward behaviour during a normal playthrough.
