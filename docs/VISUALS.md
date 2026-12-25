# Visual upgrade (v2): brief
The game is now a DOWNLOADABLE DESKTOP GAME (Electron shell in desktop/, Chromium WebGL2). The web budget and the "no assets" rule are lifted. Target machine: laptop RTX 5060, 1440p, 60+ fps on ULTRA; high/medium/low must remain for weaker machines. Rough ULTRA budget: 5-6M triangles in view, <1200 draws, 2K material scans, ~6 GB VRAM. No GPU in this container: verify looks by screenshot, reason about cost, never claim an fps.
Look target: believable, richly lit, filmic; closer to Far Cry 4 than to a toy. Kill the toy tells: flat uniform walls, hard perfect edges, repeating textures, big plain polygons, cartoon foliage leaves, blobby hair, flat-lit faces, empty streets. Keep gameplay, colliders, nav, markers, interfaces, story and dawn palette working: all existing tests must still pass.
## Material library: ctx.mats (src/core/matlib.js)
Real CC0 scans land in assets/materials with assets/manifest.json. They may NOT be there yet: call ctx.mats.has(slot)/get(slot)/apply(mat,slot,{tint}) and keep a good procedural fallback; UVs in metres (or triplanar). Test the scan path now by adding temporary generated textures in a private folder of yours, never in assets/. Slots:
cobble paving brick_old brick_dome plaster_worn plaster_clean stone_wall fortress_stone cliff_rock roof_tile tin_rust wood_planks wood_painted wood_beam dirt_path grass_ground gravel concrete burlap bark metal_painted metal_worn fabric_camo fabric_wool leather carpet. HDRI: ctx.mats.manifest.hdri.dawn (equirect .hdr, optional).
ORM = R occlusion, G roughness, B metalness; normals are OpenGL (Y+).
## Quality
ctx.settings.quality: low | medium | high | ultra. 'ultra' is the desktop default. React to the 'settings' bus event.
