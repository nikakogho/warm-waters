# Linden tree and Tbilisi doors

Two downloaded models made small. The doors are in the game since ART-034, with their graffiti as scanned: see art-034.md. The linden is not used yet.

| File | Built by | Source |
|---|---|---|
| assets/nature/linden.glb | tools/vehicles/build-linden.mjs | "Linden tree" by Georgeous (intice184), https://sketchfab.com/3d-models/linden-tree-c0c3aa73cc9945d2a36c01a0d8d6d4bb |
| assets/doors/tbilisi-doors.glb | tools/vehicles/build-door.mjs | "Random Tbilisi Doors" by Nik (nikska), https://sketchfab.com/3d-models/random-tbilisi-doors-a027c152e5ad4b9c866520ffe08a1d6b |

Both are CC BY 4.0. Credits text, needed as soon as either is shown:

> "Linden tree" by Georgeous and "Random Tbilisi Doors" by Nik (nikska), sketchfab.com, CC BY 4.0. Both were changed for this game.

The scripts read the raw files from Downloads, or from a path given as the first argument. Test: `node --no-warnings --test tools/nature-models-test.mjs`.

## Linden

10.5 m tall, crown 5.8 to 6 m wide, lowest leaf 2.25 m, y 0 at the road, 0.12 m of trunk below it for slopes. The root claws are under the road.

| | triangles | leaf cards | leaf area | draws |
|---|---|---|---|---|
| near | 8,585 | 1,160 | 546 m2 | 2 |
| mid | 2,906 | 480, larger | 435 m2 | 2 |
| far | 196 | 70 clumps | 427 m2 | 2 |
| game today (planeTree, 10 m) | 194 at any distance | 46 | 217 m2 | shared batch |

- File 1.31 MB. Textures: leaves 1024 png with alpha, bark 512 colour and relief. About 8 MB on the card with mips (calculated), once for all trees. Today's tree adds none, it uses shared layers.
- The game plants 300 of its trees along the avenue and gardens (counted by running buildFrontage in node), 58,200 triangles in all. Around a typical tree there are 8 within 45 m, 27 within 150 m and 58 within 300 m. There is no far version today.
- Estimate for a typical spot, 1 near, 7 mid, 50 far: about 39,000 triangles, against 11,000 for the same 58 trees now, before shadow passes. Leaf overdraw would be about twice today's at any distance, judging only by card area. No frame time was measured.
- The old planeTree is one of several trees. The first seven trees of the Baths are jacaranda scans at 51,549, 33,647 and 27,832 triangles. The linden is far cheaper than those.

For whoever puts it in:

- Bake each node's matrixWorld into its geometry, as src/core/props.js does. The nodes carry the scale of the packed positions.
- Use instances, not the world batch: it has its own two materials and vertex shade in COLOR_0.
- Give the leaves the leaf shader of props.js (light through leaves, alpha raised at small mips) and do not flip normals on back faces. The previews do this. props.js itself takes three files per model and keys leaves by name, so it needs a small change.
- far is for 45 m and more. At 25 m its flat clumps show.
- Rows stand 12.95 m from the road centre and walls start at 14.4 m. A 3 m crown radius from 2.25 m up goes through walls and shop awnings there, and hides shop signs. The old crowns touch walls too, but higher. Use it where the pavement is wide, or scale it.
- One model repeated down a row is recognisable. Turn it, scale it 0.85 to 1.1, and mix it with the old tree.

## Doors

Nodes door_a (left door, meter box and pipes, 2.13 m wide) and door_b (right door, 1.56 m wide), 2.42 m high, openings 1.33 x 2.24 m, 570 and 500 triangles. File 0.72 MB: colour 2048 x 1408, relief 1024 x 704, about 19 MB on the card with mips (calculated). Placed as authored they join into the original wall. Each pivot is the middle of its door on the pavement; `extras` holds the opening and the cut edges.

The mesh is new, not the scan slimmed down: the scan was photographed square on and laid over a flat mesh with real openings, leaves as deep as in the scan, padlocks, box and pipes. The size is a guess from a door height of 2.25 m, the scan has no scale.

Tags, phone numbers, stickers and poster text were covered with paint and plaster from elsewhere in the scan, or scrambled. No word was readable in the previews. The lower panels of door_a borrow from door_b.

- z 0 lies on the house wall and the wall face stands 0.17 m out, so it reads as a rendered surround. To sit flush it needs a hole in the wall.
- Set `material.shadowSide = THREE.DoubleSide`: the piece has no back and leaks light otherwise.
- Side by side, a faint dotted hairline is still visible where the halves meet, from about 1.4 m.
- Used alone, each half has a 12 mm slit behind its cut edge on the side where the other half would be.
- The shadow beside the meter box is in the photo, so with the sun from the right it has two.
- They are shut service doors. They do not open and should not stand where a player expects a way in.

## Verdict

- Linden: use it in some places, near the player and on wide pavements or in parks. Close up it is clearly better than planeTree, whose cards show. At 50 m the gain is small. Do not swap all 300.
- Doors: use in a few back streets and yards. They look better than the painted procedural doors in the street pictures under shots; the two were not rendered side by side. One pair is too distinctive to repeat within sight of itself.

Pictures, not in git: shots/nature/linden-lods.jpg, linden-distances.jpg, linden-close.jpg, linden-street.jpg, tbilisi-doors.jpg. The game's tree in them has its own geometry and leaf picture under a copy of its leaf shader, not the full game renderer.
