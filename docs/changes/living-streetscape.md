# Liberty Square and Rustaveli street references

The continuous city uses a compressed road loop. City Hall now faces the column across the existing southern road. The two-floor arcade, cream banding, clock and lantern sit on the existing pharmacy block. The front follows the [Liberty Square view by Александр Сигачёв](https://visit-tbilisi.com/images/commons/rustaveli-avenue-4.jpg). The game keeps the pharmacy counter accessible and omits the real building’s full side wings.

The avenue’s east-side Opera has narrow striped piers, a tall ivory portal, paired corner domes, repeated pointed openings and a balustrade. The reference is the [Opera facade by Francisco Anzola](https://visit-tbilisi.com/images/commons/opera-theatre-tbilisi.jpg). Both images were inspected as architectural references via [Visit Tbilisi](https://visit-tbilisi.com/rustaveli-avenue/). No photo data is shipped. Shapes use the original game’s procedural architecture and materials.

The streetscape pass preserves the collision envelopes of both street blocks. The clock and rooftop ornaments are decorative. The game’s Opera side wings are taller and narrower than the real ones to fit the existing structure. Neither building has an interior.

Run node --test tools/test-uptown.mjs to verify the terrain and drive lanes. All five checks passed at the time of the facade change. Run node tools/gpu.mjs tools/shot-streetscape.mjs to render six campaign views to shots/milestones/streetscape.png. The views use staged positions.
