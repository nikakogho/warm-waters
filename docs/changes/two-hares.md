# Two Hares at Iveria

## Play

In Full Scale city free roam after Stairs, come to the Iveria forecourt in Vera when things are calm. Automatic headlights switch on around 19:32 and off around 05:47. At midday you can still find the cloth. Bring your own car to the vacant bay beside the saloon to avoid the usual theft consequences.

* For **Together**, face the cloth with both headlights working. L toggles blackout. Ease forward with W to spread the shadows or reverse with S to close them. Stop with Space when the hares sit in the moons. Stay parked through the short hold and the ten-second chase.
* For **Star Catcher**, walk to the lever after dark and press E to close one shutter. Aim the remaining beam at the single moon. With the executive saloon, a little right steering on approach followed by a left correction works. One broken lamp also gives a solo. With both lamps out there is no projection.
* Reverse at least 65 cm and realign to replay. The frame folds away when you pull through. Look for a print just inside the lobby. A new map entry also leads to the puppet maker's workshop. Turn right through the partition to find the signed print at the carving bench.

## Evidence

Run `node --test tools/two-hares-test.mjs tools/two-hares-art-test.mjs tools/hare-workshop-test.mjs`. The 11 checks cover real vehicle profiles, disabled lamps, obstruction, shutter choice, save/restore, departure clearance, print visibility and resource cleanup. Separate Full Scale CPU checks swept both bays against built Iveria colliders. Executive eye rays reached both moon centres from the stop, about 10.7 m away.

* Development run at `80a92b07` with `node tools/gpu.mjs tools/test-two-hares.mjs`. E adopted the parked executive. The actual forward and brake inputs moved it from hotel-local z 30.00 to 28.56. Shadows spread from ±0.46 to ±0.62 m. Blackout cleared them. The paired chase finished and the lobby pin appeared. S reversed to z 29.38. This initial run preceded workshop and HUD checks.
* Packaged candidate `5622a6ff`, with `WW_PACKAGED=1` and `WW_CANDIDATE=1` set in the environment, ran `node tools/gpu.mjs tools/test-two-hares.mjs --solo`. E closed the shutter and E took the executive, holstered. The untouched car stayed idle with no playback. L removed and restored its projection. W plus 22 frames of right steering followed by 20 frames of left counter-steering at 60 Hz and Space brought the car to (−17.680, 28.586). The shadow went from 46 cm to 1.3 cm off the horizontal centre. The entire solo ran, S reversed to z 29.40 and E exited. The lobby pin and Star Catcher map lead appeared. The signed proof loaded in north home 30667 and unloaded when leaving. No runtime errors.

## Limits

These are isolated, staged free-roam sessions with time advances, invulnerability and on-foot teleports to the forecourt, lobby and workshop. The car moves through actual driving input. An earlier solo probe nudged the car sideways before driving and accidentally qualified as movement. The corrected run above removes that staging and keeps the idle assertion. Travel between buildings and persistence through a real desktop restart were not exercised. CPU tests cover saved print flags. Paired mode was tested in development, solo in the package.

Local evidence sits in `shots/two-hares/pair` and `shots/two-hares/solo`, including `native.json`. In the solo folder, `lever-ui.jpg` shows the E prompt, `chase-ui.jpg` the seated view, `lobby-ui.jpg` the pin and `signed.jpg` the workshop print. The existing waypoint crosses the upper edge of the title when standing next to the lever and the fresh-profile binocular tutorial is visible at the right. Both the action prompt and moons are readable. The close workshop view shows the label more clearly than the wide view.
