# Steam main above the annex workbench

Each prison and base has a steam main on the inside north wall. The red handwheel sits to the left in prisons and to the right in bases. It is scenery only, above the station and clear of the player. There is no interaction, collision, light, script or saved state.

## Selection and credit

Used [Modular Industrial Pipes 01 by Jorge Camacho on Poly Haven](https://polyhaven.com/a/modular_industrial_pipes_01), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Attribution is voluntary. Downloaded the [1k glTF and accompanying data](https://api.polyhaven.com/files/modular_industrial_pipes_01) and verified the downloaded files against the catalogue MD5s. glTF cb30fdf4d471374ba439bfd5a0c8105d, binary a18d063dc719e19b9c20d2f8c0a8bec4. The handwheel and gauge identify a working pressure line at bench height. Only the adapted mesh and baked colours ship.

Also reviewed [Modular Industrial Pipes by FJMachinations on Sketchfab](https://sketchfab.com/3d-models/modular-industrial-pipes-445077835b154ebf904fdac7f57323a2) (CC Attribution, about 3.1k triangles across the set). The catalogue did not establish an equivalent dial and wheel assembly. [Kenney's Conveyor Kit](https://kenney-assets.itch.io/conveyor-kit) (CC0) offers economical industrial props with a common palette but the conveyor equipment would need floor space on the maintenance route. Neither alternative was imported.

## Adaptation and cost

The downloaded set has 12,340 indexed triangles. Selected pipe08 (mesh 6) with 5,788 triangles. Welded positions at 0.01 mm and used meshoptimizer 0.24.0 simplify with a 500-triangle target, error limit .03 and Prune. Baked the diffuse colour with partial occlusion from the red ARM channel. Turned the valve 90 degrees, compressed depth to clear the bench and quantized positions to 0.1 mm. Added a readable dial, pointer, sleeves and end boxes in the existing paint and metal layers. The isolated CPU preview is in shots/asset-trials/props/output.png. No external loader or asset download runs in the game.

| Per site | Indexed triangles | Additional texture bytes | Additional draws |
|---|---:|---:|---:|
| Direct valve import, one primitive with its three 1024-square maps, before batching | 5,788 | 12,582,912 RGBA8 before mips | 1 per pass |
| Adapted valve | 500 | 0 | 0 |
| Complete main including valve | 583 | 0 | 0 |

The prop adds geometry compared with a bare wall. The three group02 JPEGs total 2,204,795 bytes in the catalogue. No original textures ship. The assembly spans 2.410 by 0.280 m, projects 0.1976 m and seats 2 mm into the wall. Each site uses 2,188 batch vertices at 31 bytes plus 1,749 16-bit indices, or 71,326 bytes. The twelve sites total 6,996 triangles and 855,912 bytes on that basis. A cell large enough for 32-bit indices doubles the index portion. Streamed opaque LOD 1 uses 44 m cells and participates in the existing shadow pass.

Compared the annex before and after adding the main with all twelve surveyed transforms. No additional batch keys were created. Counted geometry index lengths because Batch.tris() overcounts transformed triangles stored as collapsed quads. The CPU tests in tools/site-pipework-test.mjs check wall bounds, LOD and mesh cost. No GPU timing or gameplay benefit is claimed.
