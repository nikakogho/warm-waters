# Survey upper floors

Street-facing walls in the existing facade batch set bit 3 of the flags byte. On medium quality and up, the shader reuses the existing weather samples to add damp below the jambs, stone bands, joints and edge shading above the ground floor. The windows reflect a stylised strip of roofs and sky. This is a view-dependent approximation. It cannot reflect passing people. Blank rear walls and the skyline retain their previous shading. Low quality skips the extra shader blocks.

Near detail uses street cells for projecting cornices, stone sills and selected rainwater pipes. Sills follow the same window dimensions as the shader on the first upper storey, sometimes on the second. No light, collider, material slot, texture or per-frame job was added. The combined frontage and sign fixture uses 7,748,016 bytes of vertex buffers after including the new trim, up from 6,990,128. Frontage collision is unchanged at 13,810 triangles.

Run `node --no-warnings --test tools/frontage-test.mjs` for bit packing, walk clearance and stream budget. The additional elevated cameras in tools/test-street-art.mjs cover arched brick openings, plaster, shutters and daylight reflections. The street tree implementation moved to street-trees.js for parallel development.
