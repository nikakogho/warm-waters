# City route check

Branch cityqa. Run from the integrated checkout with the joined map and garage installed. Use node tools/gpu.mjs tools/test-city.mjs for a drive from the Baths to Sololaki, then an on-foot return. Add --walk to test walking west alone, --assist to suppress player damage for a geometry check. Uses the garage's g.cityRoute array of x,z pairs and baths-scout. The player is positioned beside the car once and inputs are applied through the game's real action interface. Drawing is suppressed. A pass demonstrates traversability along this road, excluding reaching the car from mission spawn, frame pacing and checkpoint persistence. No difficulty changes.
Use --spawn to replace staging with a navigation-guided walk from the actual start. This also checks whether the first parked scout is accessible.
Use --north to continue from Betlemi via the western ramp, Liberty Square and Rustaveli Avenue to Vera, then walk back the same way.
