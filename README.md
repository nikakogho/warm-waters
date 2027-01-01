# Warm Water / თბილი წყალი

![The sulphur baths and the Tbilisi skyline, captured in the game](assets/cine/title.jpg)

A first-person stealth and action game set in a fictional occupation of Tbilisi. Start in the sulphur baths of Abanotubani, follow a missing radio through the city and climb the TV tower above Mtatsminda Park. The streets follow real map data. The characters, military positions and operations are fictional.

[Mission register](docs/MISSIONS.md) lists playable stories, how to start them, and what remains on the drawing board. [Gameplay ideas](docs/IDEAS.md) tracks proposals, reviews and implementation.

## Play on Windows

Install [Node.js](https://nodejs.org) 22 or later and [Python 3](https://www.python.org/). Allow several GB for dependencies, downloaded scans and build files. From the repository root run

```powershell
npm ci
npm run assets
npm start
```

The asset step downloads Poly Haven materials and objects. Run it once before playing. Use `npm run windowed` for a window or F11 to toggle fullscreen.

Choose **New campaign → Full-scale streets** for connected districts, the Metro, street patrols and the funicular. **Compact city** uses less memory and shorter routes. You can change layouts from Pause during free roam. Both share one campaign save. The mission menu lets you replay individual chapters.

| Key | Action |
| --- | --- |
| M | Open the map and pin a destination |
| I | Check equipment, skills and neighbourhood progress |
| B | Scout and tag |
| 0 | Stow or draw your weapon |
| E | Interact or board a vehicle |
| L | Switch vehicle lights between automatic and blackout |
| X | Cut or restart the engine while driving |
| Esc | Pause, save or read the illustrated field guide |

See the [city guide](docs/CITY.md) for stealth routes, district control and travel. The game is in active development.

## Development

Run `npm test` for the offline suite. For a live check of the van at Vera Park, run `node tools/gpu.mjs tools/test-night-checkpoint.mjs`. Desktop probes share a queue and use temporary profiles.

- [Development log](docs/LOG.md) and [handoff](docs/HANDOFF.md)
- [Testing and inspection](docs/WW.md)
- [Optional startup caches](docs/STARTUP.md)

On Windows, `node tools/release.mjs` packages the latest committed revision and local runtime assets into `dist/Warm Water/Warm Water.exe`. Close any running copy first.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Overture Maps Foundation](https://overturemaps.org/). Terrain uses AWS terrain tiles and Copernicus GLO-30 for Gudauri. Scans by [Poly Haven](https://polyhaven.com/) (CC0). Characters adapted from [Microsoft Rocketbox](assets/people/LICENSE-Rocketbox.txt) (MIT). Noto fonts use the SIL Open Font License. See the in-game credits for the full list and [the recording notes](assets/music/README.md) for the bunker sequence.
