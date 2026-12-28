# Nardi in Vera Park

Runtime commits b3cad6c, b87ea91 and 52df771. The table and player positions in both layouts are unchanged. The 3D scene uses the ordinary game canvas, camera, sun, lighting, shadows and post-process pipeline. Look at the table and press E. Keep the street quiet, enter on foot while Vano is present and finish timed work before starting. Press Esc to stand up again. Play a quick race or choose Full game. Each mode remembers its own match in the city save. Select a highlighted ivory stone then a teal drop point, click the corresponding move button or use a listed number key. The first win awards 40 XP once across modes. No wager or doubling cube.

The long version uses short-backgammon movement. Fifteen pieces a side, hit lone checkers, re-enter from the bar before moving others, use the maximum possible dice, play the high die if only one value is playable, bear off only from home and overshoot only on the highest remaining point. Vano uses a simple heuristic, not a trained engine. The human starts. Local clock, NPC simulation and combat pause for the match. The spectator bodies stay in the scene. Pieces move by short arcs, with no reaching hands or seated character animation. Tumbling dice settle on the assigned legal rolls via scripted transforms.

## Design and cost

- [Walnut burl set reference](https://www.farrar-tanner.com/inlaid-walnut-burl-backgammon-set-medium) informed the wood grain, contrasting inlays, side racks and brass details. Visual review also used a [Tbilisi market board](https://commons.wikimedia.org/wiki/File:2025-04-19_Backgammon_board_at_the_Dry_Bridge_Market_in_Tbilisi.jpg) and [park players](https://www.flickr.com/photos/ika6/8007237123/). No outside art or textures were copied.
- nardi-board.js builds the table only when first within 38 m. It uses a 1024 by 768 procedural grain canvas plus a 64 by 64 shadow map, two instanced sets of turned checkers, one shared die mesh, one static merged table and one inlay plane. A close-up reuses the resident table. Retained resources stay in the current city until unload. No recurring allocations for board geometry or extra renderer.
- The three initial visual findings were frozen subtitles, literal null panel labels and hard-to-read point numbers. The patch hides the street subtitle while playing, removes empty controls and increases label size. See local shots/milestones/nardi.png and nardi-full.png.

## Tests

    node --test tools/residents*-test.mjs tools/nardi-test.mjs tools/consequences-test.mjs
    node tools/gpu.mjs tools/test-nardi.mjs

19 CPU tests passed including six simulated contact games, legal openings, malformed save rejection and point alignment. The first staged Electron probe switched into a full game, played a move, resumed the quick race and won via keyboard. It returned to the street with 40 XP and zero game errors.

Final development Electron test after 36c6360 staged beside the surveyed park, opened with E, switched to Full game, selected a 3D checker and target using the mouse, resumed the quick race, lost to Vano via numbered moves, returned on Esc at 0 XP and confirmed the saved full board equalled the partial turn. The test did not reload the game. Both revised shots passed visual review. Dice can still obscure a point label at this angle. The move list explicitly shows the numbers.

The six-stone frame has seven table meshes, four materials, 20,670 triangles including instances, 1,436,184 bytes of geometry and instance buffers and 3,162,112 raw texture bytes before mipmaps and driver overhead. This is an asset audit, not a VRAM measurement. It does not include DOM or general game costs.
