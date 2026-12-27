# Imported characters

Source: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT, licence in `assets/people`), commit 0943055, folder `Assets/Avatars`.
The finished files in `assets/people` are committed; the sources (365 MB for the soldiers, 637 MB for the townspeople) are not.

| set | avatar | used for |
|---|---|---|
| rifleman | Professions/Military_Male_01 and _05 | the soldiers |
| man | Professions/Military_Male_05, head only | the young neighbour |
| otar | Adults/Male_Adult_03 | Otar; the old neighbour's jacket |
| luka | Adults/Male_Adult_06 | Luka; the young neighbour's jumper |
| gia | Adults/Male_Adult_14 | Gia; Vazha's and the old neighbour's face; Otar's and the bearded neighbour's shirt |
| gela | Professions/Gardener_Male_01 | Gela; Vazha's jacket; the bearded neighbour's face |
| boy | Children/Male_Child_01 | the boy with the bicycle |
| nanuli | Adults/Female_Adult_09 | Nanuli; Maro's trousers; a neighbour's cardigan |
| zaira | Adults/Female_Adult_02 | Zaira; three neighbours |
| maro | Professions/Business_Female_03 | Maro; a neighbour's face |
| eteri | Professions/Business_Female_02 | Eteri |
| tako | Adults/Female_Adult_07 | Tako |
| officer | Male_Adult_03, repainted | the service tunic of every officer but Lyutov (his is the gela jacket, white) |
| belsky, lyutov, vetrov, ostrovoy, sedov, lieutenant, kruchin, vazha | heads only, each mixed from two of the men above | the named officers; lieutenant: ordinary officers and the adjutant; Vazha |
| nco | Military_Male_01, without head and helmet, pictures of rifleman | Sergeant Kruchin |

1. Per avatar only `Export/*_facial.fbx` and `Textures/*_color.tga`, `*_normal.tga` are needed. `python -I tools/people/conv.py <downloads> assets/rocketbox` makes 1024 px PNGs (the folder is ignored by git).
2. `node tools/people/mesh.mjs <set>` fits the body to our skeleton, so all animation, ragdolls and hit zones work unchanged. `bodies.mjs` says which pieces a set has: jacket, trousers, face shapes, moustaches, bare forearms, three distance versions.
3. Soldiers: `python tools/people/tex.py assets/rocketbox assets/people` repaints the uniform and swaps the markings. Townspeople: `python -I tools/people/civil.py assets/rocketbox assets/people [set ...]` writes the pictures, ages some faces and writes a mask of what may be dyed.
   Officers and Vazha: `python -I tools/people/officers.py <PNGs of step 1> assets/rocketbox assets/people [name ...]`; `mix` in `bodies.mjs` blends the shapes the same way.
4. Look: `node src/actors/test/sheet.mjs --set men --out shots/men.jpg [--faces 1]` a line-up, `node tools/people/shots.mjs out.jpg vera verasquare:1,2` moments of a cutscene, `node tools/people/poses.mjs rifleman` ten poses.

Who wears what is one table, `LOOK` in `src/actors/types.js`, so a person looks the same in every mission: `body:[{set,parts,tint:{top,legs,hair,skin}},...]` and `extras(kit)` for what is still built in code (skirts, hats, scarves, glasses, guns). Pieces of several sets can be mixed. What `tint` does not name keeps its photographed colour. A mission's `people:[...]` names the sets its map loads.
