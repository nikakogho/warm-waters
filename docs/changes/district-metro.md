# M1 at Liberty Square and Rustaveli

Main changes 9ead20b, 55fb138, 7b13c0e and 8a9d602. In Full-scale streets use **M** to pin one of the two Metro entrances. Travel on foot while the guards are calm. Face the doors and hold **E**. Walk on the platform with **WASD**, use **R** to return before boarding, press **E** to board near the centre car and press **E** again at the destination. The ride takes place inside the running city session and requests a save after returning to the pavement.

## What is modeled

- Both concrete entrances sit on the west pavement of the playable avenue. The Liberty Square entrance is integrated with a facade at (-852.41, -690.93). Rustaveli has its own circular station hall at (-1713.61, -1730.38). These are designed access points. Coordinates refer to the front of the doors, not to the underground platforms.
- Used [Liberty Square](https://mapcarta.com/N289358479) and [Rustaveli](https://mapcarta.com/N289358478) station locations as district references. The respective doors are about 17 and 56 metres from those station pins. Rustaveli's articulated drum and relief are a stylised interpretation of the building described in [Tatia Ghvineria's Metro study](https://tpa.fund/img/cms/Tatia%20Ghvineria%20Tbilisi%20Metro.pdf#page=8). Materials, individual facade sections and lettering are authored for the game.
- Reuses the original platform, train, audio and door animation. The entrance switches to the interactive platform scene, without a physical escalator. Tunnel distance is compressed. Exterior simulation including mission timers stays frozen while underground. Restricted stations and other lines have no entry. Compact city keeps its original two signs. Its Rustaveli stop moved six metres south, away from the parliament guard post that blocked the return trip.
- The reversible train is created once on demand. Origin and destination swap positions, and the coach displays change. Coach meshes and platform tile and arrow textures are shared. The eighteen moving leaves still have independent transforms.

## Resource checks

Run node --no-warnings --test tools/metro-test.mjs. Two offline checks cover roadway clearance, exits, shared train buffers, direction and doors. Full survey integration checks are in tools/district-clearance.mjs. The portal geometry adds 3,810 triangles and 257,928 bytes in static batch buffers. Both illuminated door signs total 786,432 raw RGBA bytes. The 1a2a65f baseline was measured by summing unique geometry attributes and four bytes per canvas pixel. These counts exclude index arrays, mipmaps, driver and JS overhead, and unrelated city assets.

| After a round trip | Mesh attributes | Texture pixels in bytes | Unique train and station textures |
| --- | ---: | ---: | ---: |
| 1a2a65f | 3,415,296 | 18,677,760 | 14 |
| 7b13c0e | 1,189,824 | 5,537,792 | 5 |

## Trial

Run node tools/gpu.mjs tools/test-city-metro.mjs --survey and omit --survey to exercise compact mode. The harness stages the starting point once outside Liberty Square, uses interaction input at both ends and checks the player is grounded, the mission and world identities remain intact, and both metro arrival events fire. The survey trial also backs away and walks back to each door. Local captures go to shots/milestones/survey-metro.jpg.

The first survey round trip completed both directions without errors. Visual inspection found a narrow grass strip across the thresholds and an open underside below the circular canopy. 7b13c0e added flush paving, a closed cornice and distinct station colours. The first compact return stopped at the guard-post exclusion. Ten compact approach and sign positions were checked against the collision mesh after relocation.
After the revisions both Electron round trips passed with two arrival events, no errors and no world or mission swap. The final survey capture confirms continuous paving, closed canopy and opposite destination text in both directions. These are development tests, not packaged runs.
