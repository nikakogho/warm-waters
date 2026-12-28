# City route check

Branch cityqa. Run from the integrated checkout with the joined map and garage installed. Use node tools/gpu.mjs tools/test-city.mjs for a drive from the Baths to Sololaki, then an on-foot return. Add --walk to test walking west alone, --assist to suppress player damage for a geometry check. Uses the garage's g.cityRoute array of x,z pairs and baths-scout. The player is positioned beside the car once and inputs are applied through the game's real action interface. Drawing is suppressed. A pass demonstrates traversability along this road, excluding reaching the car from mission spawn, frame pacing and checkpoint persistence. No difficulty changes.
Use --spawn to replace staging with a navigation-guided walk from the actual start. This also checks whether the first parked scout is accessible.
Use --north to continue from Betlemi via the western ramp, Liberty Square and Rustaveli Avenue to Vera, then walk back the same way.

## Integrated runs, 28 December

- Found a wall at (-181,-94) in initial attempts and a static navigation approach through the parked hull. Old Town set back narrow corners. The test now walks to the rear before approaching the driver door.
- Integrated main with 6b1c03a and the graded road, --north passed from beside the scout to Vera and back via Betlemi, the west ramp, Liberty Square and Rustaveli. One starting teleport, damage enabled. The waypoint polyline is 827 m each way in XZ. Final scout at (-299.46,-513.91), player back at (-99.17,-1.20).
- --spawn passed from the ordinary Baths starting point. Walked to the car, drove the 329 m old-town route, exited, walked back. No staging or damage suppression. Final scout at (-367.92,-139.17), player back at (-99.10,-1.13).
- Both runs ended at 100 player HP, 320 vehicle HP, no vehicle flips or automatic route rescues, calm and no runtime errors. Peak speed 7.7 m/s. This checks one controlled road route at a moderate speed. It does not establish high-speed streaming performance or campaign balance.
