# Survey plane trees

`src/city/street-trees.js` handles the avenue rows and the two Lermontovi garden plots. The locations, trunk cylinder, junction exclusions and game RNG sequence remain as before. A private seed per trunk varies the angle, branch height, width and foliage tint. The gardens still have decorative trees only.

Five tapered, bent branches carry clusters of leaf sprays, with a central leader and a shaded interior. The leaf texture, cutout shader, wind and bark remain shared with other plants. Sprays are crossed flat surfaces. Their construction remains visible at very close range, especially when looking straight up.

The 301 trees use 194 triangles each instead of 112. They share the existing opaque and cutout batches, with no new textures or per-frame code. Render cost depends on visible cells and shadow passes. The CPU checks cover deterministic generation, exact collision arguments, foliage clearance and total leaf-card surface area.

Run `node --no-warnings --test tools/street-trees-test.mjs tools/frontage-test.mjs`. For the full street comparison use the avenue and canopy views in `tools/test-street-art.mjs` with its light variant.
