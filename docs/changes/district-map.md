# District map and route pins

Main runtime d087bca and 9898183. Open M in a campaign. The left margin lists the six playable sectors and three sealed districts. Press left/right to inspect each sector, its location and the receipts still missing. Up/down returns to the street index. Press up/down again to browse, Enter to pin, Backspace to clear, K to zoom and J for the geographic atlas. The overlay gives approximate directions toward Vake, Saburtalo and Avlabari. Those three are intentionally absent from the route index. These are campaign sectors and directional labels, not precise administrative boundaries.

Both layouts read g.city.territories.status directly. The UI writes no campaign state or additional progression flags. In Full-scale streets, the five major stops remain first. Rustaveli Square and the playable underground station are separate. The latter uses the Metro entrance location when that system is available. Street power entries read live from the grid. Each blue secondary street includes one pin near the middle of its OSM node list.

Side-street pins project onto the nearest segment and follow a minimum-distance road graph via exact shared vertices. An unconnected crossing is not a turn. Old Town walking paths still join at Betlemi. Routes are generated on pin, not continuously recalculated. They ignore one-way restrictions, patrols, traffic and parked vehicles. Index distances are straight-line metres. Route pins can guide you to the nearest road instead of the precise doorway. Side roads use one additional Path2D on the original map canvas. The control layer adds no textures and only draws on the open map.

## Testing

    node --test tools/district-map-test.mjs tools/survey-map-test.mjs
    node tools/gpu.mjs tools/test-district-map.mjs
    node tools/gpu.mjs tools/test-district-map.mjs --compact

Nine CPU tests passed. An extra Node sweep projected each of 366 sampled road points to the first and last graph vertices. All 732 requests returned connected routes in about 229 ms total on the development laptop. This measures the road planner alone. The GPU test grants synthetic receipts in an isolated profile to inspect all three states. It exercises arrow keys, and in survey mode also pins a side street. See shots/milestones/district-*.jpg. These views do not prove mission completion or patrol behaviour.
Final compact and survey Electron probes passed. The survey showed 29 street entries, a 107-point Kote Abkhazi pin and both operational station pins. Captures confirmed the starter arrow and subtitles clear the callouts and border. Later changes to cache labels may affect the list.
