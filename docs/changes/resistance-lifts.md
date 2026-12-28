# Resistance lifts

M opens the city map. Select a district using Left or Right. Press Enter twice for a lift. Changing selection, closing the map or becoming ineligible clears confirmation. Up or Down returns to the ordinary pin list.

The campaign must be in free roam. Both districts must be liberated. Leave the vehicle, holster with 0, finish active notice-board work and wait for the search to end. Existing physical transit keeps its own rules. The district guide explains the refusal and how to evade pursuit.

## Implementation

The trip moves the player only. It keeps the current session, vehicle positions, health, ammo and clock. The game checks the campaign save conditions, saves the departure, clears the old route after moving, then requests a destination save. This uses the existing autosave system. A new threat at the destination can delay that save. No new save fields.

The resolver checks a maximum of 36 nearby nav samples on confirmation, near each notice board or the park table in Vera. Checks include district, nav connection, ground height, headroom and nearby live soldiers. The full-scale northern stops also require pavement clearance. A blocked arrival can refuse the trip even when the district is liberated. No extra world models, simulation tick or textures. No spawn immunity. The nearby-enemy check does not predict approaching convoys or arbitrary vehicle parking.

## Checks

    node --test tools/passage-test.mjs tools/survey-map-test.mjs
    node tools/gpu.mjs tools/test-passage.mjs
    node tools/gpu.mjs tools/test-passage.mjs --compact

The Electron probe grants the six chapter receipts and four relay receipts, stages roaming and a holstered weapon, resolves all six arrival positions, and requests the Sololaki lift via actual keyboard events. It checks the map closes, the player arrives and the autosave records the new location. This uses an isolated profile. It does not complete six missions or drive through the checkpoints.

Nine focused CPU tests passed. Both layouts blocked the initial armed trial. After staging holstered, both resolved six landings and passed the keyboard transfer to Sololaki. Stored and live player positions agreed at [-361.5, 28.84, -103.5]. Zero runtime errors. The district-survey-reports.jpg capture includes the occupied pursuit tip, travel refusal and remaining work together.
