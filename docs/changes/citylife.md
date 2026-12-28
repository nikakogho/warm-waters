# Rustaveli street life

Branch codex/citylife. Install installLife(g) after garage and before initial reset. Feed update(dt) gameplay time. Include snapshot() and restore(s) in campaign saves. No mission soldier or civilian list changes.

- Rustaveli Avenue x=-300, z=-325 to -526 has a moving carrier, canvas transport, three local saloons and up to twelve pedestrians. At the east kerb (-292,-349), hold E at the striped barrier to disconnect the speed camera. Shooting its yellow box also works and can attract attention.
- Above 30 km/h through the camera, nearby gunfire or city:transmission causes a 35 s radio alert. The carrier tracks the player and fires bursts with the existing ballistics system within 85 m and line of sight. Explosives close to the carrier permanently disable its gun. Both disabled states persist.
- Run node --test tools/citylife-test.mjs. Two tests use real fleet meshes, movement and event code with mock visibility, player, actor and weapon endpoints. They verify speed, sabotage, cover, response, explosives, reloading and civilian allocation. Full Electron drive and visual QA still needed.
- Traffic follows a shared paced circuit and slows for the player. Contact uses approximate oriented clearance, without ballistic cover or full car physics. These moving vehicles cannot be commandeered. Pedestrians are scenery that react to noise. No persistent citywide pursuit.
