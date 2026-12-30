# Field pulse

Carry the prototype out of the Baths Pulse Lab on foot. Press J on foot inside a research compound to disable the nearby mounted gun and its radio link for 12 seconds. A pulse has a fixed 24 m radius at the activation point. Approach the service gate to get close enough. The main gate is outside that radius. Infantry can still fight.

One charge is available. Move over 18 m away from every known lab, then return within 3.5 m of a captured lab where a prototype has been recovered. Saving during the pulse preserves its remaining time. Trying to fire it from outside a facility keeps the charge.

See src/city/base-pulse.js for the local field, src/city/prototypes.js for unlocks and input, src/city/base-defense.js for guard and gun behavior. The isolated cases are in tools/base-pulse-test.mjs and tools/prototypes-test.mjs. Actual firing and power controls have a separate probe in tools/test-base-defense.mjs.
