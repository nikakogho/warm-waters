# Campaign UI

Branch city-ui. Main menu offers New campaign and Continue campaign independently from standalone chapter replay. New campaign asks twice before replacing the existing save. A quiet pause allows Save campaign. Death and pause reload the last city save by URL. Quit to menu removes campaign parameters.

Local smoke check used a mocked gameplay context with real screens, CSS, assets and mission data in Playwright at 1280 × 720. Inspected campaign menu, difficulty and pause screenshots. Verified Partisan launch URL, save feedback, no Districts, quit to menu, confirmation, replay menu, continue to Stairs Rebel and death reload button. Verify in full Electron after integration. Save and restore internals are owned by the campaign code.

The M map and minimap cover the Old Town and northern extension. The latter uses world.uptown roads and footprints. Northbound streets and labelled locations are compressed. Turquoise cars skip occupied and destroyed vehicles. Metro badges use metro.stops, and city.target() takes priority during free travel. A mocked 1280 × 720 map screenshot used the actual roads and old city data with representative northern footprints, two stops, two cars and a Liberty Square target. Verify moving markers in the game. Reload sets city.reloading so pagehide cannot replace the destination save.
