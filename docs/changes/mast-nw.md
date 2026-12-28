# Campaign mast relocation

The campaign TV mast now sits at (-486,-315), west and slightly north of Liberty Square. This is a compressed landmark arrangement. A 19 m leg spread clears the road, with one footing outside the playable fence. The road, fairground and funicular remain in place. The approach runs to the departure board at (-475,-313) and the ladder at (-483,-305.25). Chapter replay still loads its own map.

City checkpoints now carry layout version 2. The loader translates older deck saves by the same offset as the tower and moves ground saves inside the new support footprints to the apron. The original checkpoint on disk remains unchanged until the next save.

Integrated tests on 64e2f87

- `node --test tools/test-uptown.mjs` passed all seven checks including the ladder decks, hill activity targets, access to the departure board and old-save position rules.
- `node tools/gpu.mjs tools/test-city-mast.mjs` staged the two eye-level views, then used normal movement and interaction inputs from the road with rendering skipped during traversal. Landed at y = 63, 86 and 110 with 100 HP, zero rescues and zero errors. A simulated legacy checkpoint resumed grounded on the last deck at (-491.9,110,-318). Local views are shots/milestones/mast-liberty.jpg and mast-road.jpg.
