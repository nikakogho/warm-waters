# Imported characters

Source: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT, licence in `assets/people`), commit 0943055, `Professions/Military_Male_01` and `_05`.
The finished files in `assets/people` are committed; the sources (365 MB) are not.

1. Convert the textures to 1024 px JPG and put them with the `*_facial.fbx` files in `assets/rocketbox` (ignored by git).
2. `node tools/people/mesh.mjs assets/rocketbox/Military_Male_01_facial.fbx assets/people/rifleman.bin '{"body":[0,0.5,0.5,0.5],"head":[0.5,0.5,0.5,0.5],"helmet":[0,0,0.5,0.5],"equipment":[0.5,0.25,0.5,0.25]}'` fits the body to our skeleton, so all animation, ragdolls and hit zones work unchanged.
3. `python tools/people/tex.py assets/rocketbox assets/people` repaints the uniform and swaps the markings. Heads share one texture layout, so any Rocketbox face fits any body.
4. `node tools/people/poses.mjs rifleman` renders ten poses into `shots/poses.png`.

A recipe in `src/actors/types.js` uses a body with `body:'rifleman', skin:0`; its `extras(kit)` adds what is still built in code (gun, pack).
