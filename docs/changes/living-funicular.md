# Mtatsminda funicular

Branch codex/funicular. Module src/city/funicular.js. The lower stop is immediately south of the westbound boulevard at (-431,-449). The upper stop is on the Mtatsminda shoulder at (-431,-344). Walk along the middle boarding ramp from the street and hold E at the ticket post. Mouse look is available on the move. Press E once stopped to step off. Both stops always have one car.

The route is a compressed, authored line in the open city. Two counterbalanced carriages move on a fixed grade, with level compartments, bogies following rail height and a wheel-noise signal through the game effects bus. No level switch or scene reload. The passenger remains in the active game world and cannot save during transit. Saves retain the car arrangement after arrival. There is no fare, and no NPC boarding. The vehicle is a scripted ride rather than a freely piloted rigid body.

Integration requires buildFunicular(B,C,ground) after the hill in buildUptown, installFunicular(g) before the first player reset and g.city.funicular.active blocking travel and quiet saves. Rebuild the campaign nav cache after moving the boarding ramps or rails.

Run node --test tools/funicular-test.mjs in the integrated checkout to verify surface support, locked boarding, paired travel, restoration, and both real Motor approaches. The integrated tests walked 10 m in and 10 m out at each station. All three passed. For end-to-end boarding run node tools/gpu.mjs tools/test-funicular.mjs. The script stages once on the lower approach with damage enabled, then uses the player controller. Three images are written to TEMP with names ww-funicular-station.jpg, ww-funicular-ride.jpg and ww-funicular-downhill.jpg.

Integrated Electron round trip passed with one placement ten metres from the lower station. No damage suppression, no movement rescues, both exits confirmed at 41.520 m and 23.057 m, 100 HP on return, no runtime errors. Inspected carriage, hillside track, passing car, platform and canopy. The station screenshot caught the spawn scope overlay on its first rendered frame. Ride and downhill views are clear. Audio was muted during verification.
