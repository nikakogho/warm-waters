# Old Town geometry · city-oldtown

- Use ?city=1 on Baths or Stairs. The shared terrain, roads, two watchtowers, ten address-based interiors plus the custom Baths interior, both sets of landmarks, generator and climbs build in one coordinate frame. Standard chapters keep their original maps.
- Integration uses G.stairsTower and MAP.stairsFlag on the Stairs layout. The north edge at z = -180 depends on the uptown extension. The two standalone GI volumes are disabled for this combined footprint.
- Node probe verified two different deck heights and unobstructed street mouths at x = -405 and -149.6. The original old-town street is narrow at several bends. Vehicle and walking checks require the integrated game.
- Added CITY_LANES in src/world/maps/old-town-road.js for Betlemi and both northern links. Nine façades set back on these routes. Terrain filtering smooths intersections and grades the eastern link. The dry check node --test tools/city-geometry-test.mjs passed all four tests. Half-metre samples returned maximum grades of 30.5%, 26.2% and 29.5% with at least 2 m clearance to either side of the centreline, measuring footprints only. See cityqa for integrated controller trials.
