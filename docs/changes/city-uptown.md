# Northern city extension

The branch codex/uptown supplied the terrain, streets and courtyard. codex/uptown-checks supplies repeatable verification. The integration branch uses the shared city map. Separate Rustaveli, Vera, Two Cups and Mtatsminda chapters retain their original geometry.

The city north of z = -180 is an authored compression. Entrances from the Old Town use x = -405 or -150. On the east-west lane at z = -232, turn north at x = -300. Cars go around the Liberty Square monument on either side. The hill road turns west at z = -463, then south at x = -456. Nanuli's two street doors are at x = -352 and -358 on the south side of the east-west lane. The kitchen leads west down a service ramp into the cellar.

Use `node --test tools/test-uptown.mjs` from the repo. The three offline checks passed. There are 2,469 points on the terrain join and 7,677 vertical raycasts along the roads, with a measured maximum gradient of 25.5 percent. The house test checks floor and headroom on both door paths, down the ramp and up to the crate. These tests cover northern static geometry in isolation. They cannot detect an Old Town object intruding into a lane, moving traffic or a blocked mission interaction. For live traversal use tools/test-city.mjs and tools/test-city-jobs.mjs.

Use `node tools/gpu.mjs tools/shot-uptown.mjs` for six staged first-person views in shots/milestones/uptown.png. The generated signs, trees, street furniture and silhouettes are batched into the existing world. Some side streets and the hill approach remain sparsely furnished. Civic interiors are closed. The separate chapters have more detailed encounters. Rebuild the city navigation cache after any ground or collider change.
