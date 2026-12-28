# Campaign Metro • codex/citymetro

Two signs on the west pavement at x=-312, z=-321 (Liberty Square) and -400 (Rustaveli). Each sign becomes usable on foot with E when the AI and checkpoint report a quiet street. The ride pauses world simulation and exits 1.8 m east of the destination sign in the same mission, with F8 recording allowed to continue. The original standalone map transfer path remains in place. The underground scene still uses separate geometry.

Standalone regression passed 10/10 with node tools/gpu.mjs tools/check.mjs --only metro. After uptown integration run node tools/gpu.mjs tools/test-city-metro.mjs. The campaign check stages the player on the pavement at Liberty Square once, then uses both real prompts and normal controls without damage suppression. Check the screenshots and road approaches separately.
