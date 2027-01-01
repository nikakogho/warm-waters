# Street and workshop model review

All comparisons use geometry. The dimensions and draw counts below refer to particular meshes or passes, not a guarantee of total frame time. Source, authorship, licence terms, conversion notes and the catalogues screened without importing them are in the linked reports. Each report distinguishes a trial from an addition.

| Use | Decision and measured trade-off |
| --- | --- |
| [Buildings](asset-buildings.md) | The workshop façades use an adapted [Modular Factory Facade](https://polyhaven.com/a/modular_factory_facade) steel window. 64 triangles instead of the source module’s 947. One instanced draw for one or two windows per nearby workshop, 25,620 bytes on disk. They cover masonry and do not offer a sight line. |
| [Industrial props](asset-props.md) | An adapted [industrial pipe](https://polyhaven.com/a/modular_industrial_pipes_01) handwheel above each station uses 500 triangles. The complete assembly adds 583 triangles per site to existing batches and needs no new textures. The controls are on the bench below it. |
| [Plants](asset-plants.md) | Seven [Fern 02](https://polyhaven.com/a/fern_02) clumps sit beside the Park Nursery hatch. One draw at close range and 96,412 bytes. Kept the old roadside shrubs. A genuine geometry reduction of Searsia lost 16–18% of the silhouette at 9–13 m. |
| [Vehicles](asset-vehicles.md) | A second simplification of the credited [VAZ 2107](https://sketchfab.com/3d-models/old-car-vaz-2107-91270dab9d1a47c7ba7ffaaf8c8b0beb) reduces a distant parked body from 3,927 to 2,250 triangles. Driving or zooming in uses the original. |
| [Weapons](asset-weapons.md) | Keep the existing pistol. The adapted [Service Pistol](https://polyhaven.com/a/service_pistol) cut 13 draws to 8 but added 4 MiB of textures and lost contrast on the sights. |
| [Troops](asset-characters.md) | Retain the [Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) skeletons and bodies. Adding a modeled pack handle and elastic cost 216 triangles close up and changed little at normal range. The purported CC0 RTS soldier had conflicting licence metadata. |
| [Civilians](asset-characters.md) | Keep the existing scans. [Fishermans Hat](https://polyhaven.com/a/fishermans_hat) added 544 close triangles without an extra material group. Its brim covered an eye on the tested outfit. |

The three workshop assets use [CC0](https://polyhaven.com/license). Their credit lines are also in the game. The parked-car derivative remains under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [Rocketbox notice](../../assets/people/LICENSE-Rocketbox.txt) stays with the shipped models.
