# The glass hotel on the square

## What comes from Tbilisi

[GRAFT’s Iveria project record](https://graftlab.com/en/projects/hotel-iveria) shows the renovation of a Soviet-era slab. The recognisable pieces are a tall curtain wall, a generous public base and a distinct top with long views. The architect also mentions local balcony woodwork. The [Rose Square proposal](https://graftlab.com/en/projects/rose-square) helps explain how a forecourt can connect a steep approach to the hotel entrance. It is a proposal, so it cannot establish exact current paving or stairs. The [Biltmore’s own account](https://www.thebiltmorehotels.com/en/home/destinations/biltmore-tbilisi/) is a useful second Tbilisi example of a contemporary glass tower with a much lower street frontage.

The playable Iveria uses an original layout. It compresses the street edge and upper floors, adds an exterior scenic lift, gives floor 19 three suites and connects them with a shared viewing gallery. The roof bar, equipment, private paperwork and gameplay events are invented. The project makes no claim about the conduct or internal layout of any real operator.

## Asset review

The tower geometry, reception, roof, alphabet strokes and guest-room furniture in `src/city/hotel-architecture.js` are authored in code, using existing material layers. The sources above supplied visual references only. No models, photographs, logos, scans, texture pixels or drawings were taken from these sites. The [lobby seating credits](asset-lounge.md) record the two CC0 furniture sources actually used.

- [Tbilisi city model on Sketchfab](https://sketchfab.com/3d-models/tbilisi-georgia-city-and-urban-bdb9d9f4b2ba4636bcb434205aef191e) points to a whole-city product. Neither hotel interior access nor a suitable redistribution grant was established. Excluded.
- [Tbilisi theatre tower](https://sketchfab.com/3d-models/tbilisi-center-rezo-gabriadze-theater-tower-ad1bc9dd33cf4a908a01f94787cac987) depicts a different local landmark. Excluded.
- [Poly Haven Potted Plant 02](https://polyhaven.com/a/potted_plant_02), Rico Cilliers, [CC0](https://polyhaven.com/license), was considered for the lobby. At approximately 70k triangles before reduction it is too dense for incidental decoration. No copy in the architectural shell. [CC0 deed](https://creativecommons.org/publicdomain/zero/1.0/).

## Checks

Run `node --test tools/hotel-architecture-test.mjs`. The test uses a rotated 52 m pad, samples walking clearance and floor continuity from both entrances, checks the suite desk and rooftop viewer and rejects any rendered slab through the moving cab. The shaft is excluded from every upper floor. The lift owns the invisible standing pads and landing shutters. The 17 non-playable storeys share a single solid envelope split around the lift, and their windows use the existing room shader.
