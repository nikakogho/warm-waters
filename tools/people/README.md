# Imported characters

Source: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT, licence in `assets/people`), commit 0943055, `Professions/Military_Male_01` and `_05`.
The finished files in `assets/people` are committed; the sources (365 MB) are not.

1. Convert the textures to 1024 px JPG and put them with the `*_facial.fbx` files in `assets/rocketbox` (ignored by git).
2. `node tools/people/mesh.mjs <body>` (`rifleman` or `man`, described in `bodies.mjs`: which pieces of the source, where in the texture sheet, face shapes, moustaches, distance versions) fits the body to our skeleton, so all animation, ragdolls and hit zones work unchanged.
3. `python tools/people/tex.py assets/rocketbox assets/people` repaints the uniform and swaps the markings. `python tools/people/civil.py man assets/rocketbox assets/people` makes the townsman: grey cloth and hair plus a mask, so the game can dye each person differently. Heads share one texture layout, so any Rocketbox face fits any body.
4. `node tools/people/poses.mjs rifleman` renders ten poses into `shots/poses.png`; `node src/actors/test/sheet.mjs --set men --out shots/men.jpg` a line-up; `node tools/people/shots.mjs out.jpg vera verasquare:1,2` moments of a cutscene.

A recipe in `src/actors/types.js` uses a body with `body:'rifleman', skin:0`; its `extras(kit)` adds what is still built in code (gun, pack, hats). Townsmen: `body:{set:'man',parts:[...],tint:{top,legs,hair,skin}}`; a list of such objects mixes bodies. A mission's `people:[...]` names the sets its map loads.
