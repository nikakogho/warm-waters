# Three street posts with something of their own

`src/city/post-features.js`, from [post-ideas](post-ideas.md). No new solids, soldiers, navigation or saved state; a load sets all three afresh.

| Post | What | Rules |
| --- | --- | --- |
| Kostava (vera-3) | fuse box by the stairwell door | hold E: the lamp goes out and the nearest calm man comes and switches it back on. If he falls, another comes after 45 s, three at most. A fight or search ends it |
| Lermontov (stairs-2) | tin cans on a string over the low back wall | crossing, a stone or a shot rattles them (at most every 6 s) and one man within 16 m looks. Hold E on the string to cut it |
| Betlemi (stairs-1) | three army blankets at the side gap | sight stops, bullets pass (`clothBoards` in leaf-cover.js). They hide a crouching man, not the head of a standing one |

Each changes once the post is free: flowers in the cans, striped sheets, name plates and a lamp.

Checked: `tools/post-features-test.mjs` on the real survey; `test-war-outposts.mjs features` in the game at 01:30. One man answered at each post, reached the spot and went back; the others stayed calm; the fuse was on again after 8 s.
Lermontov's cans are the one thing that can work against the player: the quiet way now rattles unless the string is cut.
Not checked: a person playing them. The other eleven posts wait for the owner's opinion.
