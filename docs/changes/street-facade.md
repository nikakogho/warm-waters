# Surveyed street architecture

Revisions 51ca7d6, 5ebf09c and 44546e9. The 416 OSM-based blocks retain the previous footprints, materials, collision hulls and navigable space. See [source and licence](rebuild-frontage.md). Treatments are procedural interpretations rather than surveyed elevations or businesses. The ornamental doors remain closed. Actual interactive rooms are a separate system.

The street pass uses the same 44 m detail cells as other mid-distance ornament. It adds projecting timber galleries, fretwork, shutters, sills, glazed displays, roller shutters, projecting Georgian signs, awnings and contrasting carved portals. The window atlas, interior shader and foliage array already exist in the base build. A two-sided fabric canopy is drawn with separate underside lighting. Decorative panels have no interaction prompts. The detailed simulation and the analytic test can split sloping facades at slightly different points. The count was 388 front runs in the test and 389 in Electron.

The survey-only background terrain now feathers large elevation cuts into the surrounding DEM triangles. This reduces the abrupt grade behind Vera. The blend fades out approaching Old Town to keep the separate foreground hillside edge hidden. The survey has a stylised skyline with repeated upper windows and simple, occasionally tall distant foundations.

## Verification

    node --test tools/frontage-test.mjs tools/survey-skyline-test.mjs
    node tools/gpu.mjs tools/shot-frontage.mjs
    node tools/gpu.mjs tools/shot-survey-landmarks.mjs --skyline

Six offline checks passed. Clearance exceeds 12.9 m from the road centre for every streamed trim vertex. Tests also check that the compact DEM retains its original Vera ridge and that no new survey terrain rises above the compact terrain. Static mesh buffers remain at 3,087,504 bytes and the collision contribution stays at 10,939 triangles. Mid-distance vertex payload grew from 2,370,260 to 7,246,932 bytes. These CPU buffers exclude live indices and GPU copies. No additional texture files or materials are needed.

Local image sheets in shots/milestones are survey-architecture-before.jpg, survey-architecture.jpg and survey-skyline.jpg. The trials stage the player at street height. Other team changes to pavement, people and lighting were present in the later run. Treat these as visual checks, not isolated performance comparisons.
The final nine street views and nine skyline views returned zero game errors. Street views showed 27 to 95 active detail cells of 527 and zero pending after each settle. Scene-pass draws ranged from 678 to 1,081 and triangles from 973,375 to 4,205,389. These counts cover the whole visible scene. The slope change initially exposed the edge of a foreground hillside in Old Town. The final capture at Betlemi confirmed the restored overlap.
