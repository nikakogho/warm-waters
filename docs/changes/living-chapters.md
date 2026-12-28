# Field operations

The living-chapters branch connects the five original chapters in story order once The Stairs releases the player to the city. Visit a blue board on foot and hold E for 1.2 seconds with no active search or recording. Each departure first commits a quiet campaign snapshot. The chapter runs in its own authored scene with its original cinematics, equipment and objectives. Select Return to city at the result screen. Death and pause also offer return without mission rewards. An interrupted operation may be re-entered at its board and uses its own field checkpoint. Completing an operation grants XP, lari, reputation and district influence after city play resumes. Roll call and Homecoming remain accessible as side objectives.

| Operation | Departure | x, z |
| --- | --- | --- |
| The Second Winter | Bus stop near Liberty Square | -291, -256 |
| Two Cups | Courtyard at Nanuli's | -354, -221 |
| Lamp Nine | Vera Park fountain | -343, -513 |
| Last Dispatch | Rustaveli dispatch office | -287, -387 |
| One More Turn | Mtatsminda tower | -449, -267 |

The campaign save ww.city.v1 holds chapters.done, chapters.away and chapters.pending. A trip has a short-lived ?trip=mission URL and a separate warm-water-trip-checkpoint: store. Original best ranks and the journal are still shared with standalone chapters. Reload restores campaign equipment and location without transferring scripted chapter inventories back to the city. This is a scene transition, not a seamless street or a continuous physical interior. Changes to src/city/systems.js should keep chapters last.

Offline validation runs with node --test tools/chapters-test.mjs. Run node tools/gpu.mjs tools/test-chapters.mjs from the integrated tree to stage the five positions, use the actual dispatch input and verify the first return. The test simulates chapter outcomes and does not establish combat feasibility.

Integrated trial on 28 December: all five board prompts appeared with the staged player grounded. Actual Hold E at Liberty Square opened Winter at intro, with a private checkpoint and no district travel controls. Simulated death offered a return. Restart and a forced result followed by the actual Return to city button restored Sololaki free roam, exactly [-291, 10, -254.55], wallet 335 to 545, one completed Winter, and the untouched standalone checkpoint marker. No errors were logged. The full other four chapter round trips have not been exercised in Electron.
