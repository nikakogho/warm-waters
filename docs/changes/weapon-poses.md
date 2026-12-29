# First person hand fit

Use node --test tools/weapon-grips-test.mjs for the production arm solver in Node. It checks seven weapon meshes and the resulting skinned bones, including how far the last finger segment comes from the trigger, sight drift, the pump stroke, sleeve colours and the return from a reload.

Use node tools/inspect-grips.mjs weapon-poses for shots/milestones/weapon-poses.jpg. Add --coat after the name for the uniform. This isolated Edge software renderer uses the real models and animation code. The five columns show support, firing finger, low ready, aiming and 38 percent into a reload or round insertion. No level, saves, hardware GPU or sound needed. The carbine scope overlay belongs to gameplay and does not appear here. For drive-by interactions use node tools/gpu.mjs tools/test-driveby.mjs.

In src/weapons/models, grip and support use local metres centred on the object in the hand. Rotation is YXZ and radius controls palm offset. The conversion to legacy animation targets happens before interpolation. The shotgun pump moves its anchor with the bolt. Adjust the pull in src/weapons/viewmodel.js for the shape of each guard. Wrist angles, thumb and trigger contacts are authored. A passing bone test cannot rule out local glove clipping between keyframes, especially during reload, bolt handling, a moving magazine or changing directly from one hand to two. No new meshes or draw calls for these grip changes.

# Room 01

After The Night Register and the guards' withdrawal, rent at reception. Before checking out, use the drawers to the left of the bed to find one abandoned army coat. Resting and travelling preserve the coat. The first confirmed enemy sighting or player shot burns the disguise for that save. It changes sleeve fabric in both first-person rigs. This is a first-person disguise only.

Against a calm fort guard more than 10 m away, a quiet holstered walk in the coat reduces visual awareness gain to 55 percent. No benefit for running, crouching, binoculars, carrying a body, alert or wanted play, snipers, officers, recent sightings or close inspection. No alteration to line of sight, hearing or torch detection. Check tools/posts-test.mjs and tools/guestbook-test.mjs. The visual walkthrough tools/test-lodging.mjs starts at a staged completed hotel and uses normal walking and interact inputs from the kerb.

## 29 December • support grips

902187f reshapes the glove and exposed thumb. 4372dc6 places the pad lengthwise on each fore-end and cups the pistol grip. The CPU grip test samples three points per thumb on seven poses. Check shots/milestones/thumb-release.jpg locally for the reverse side. Static contact does not prove every frame of a reload clears the mesh.

## 29 December • all eight weapon grips and reloads

The viewmodel selects finger angles in `src/weapons/grip-poses.js`. Fit contacts in weapon space for idle and firing, then in the moving part's frame for reloads. The static profiles add no render passes or per-frame mesh queries. Changes to grip anchors, trigger guards, cartridge origins or round tracks can invalidate these fits.

- `node --test tools/weapon-grips-test.mjs tools/reload-contact-test.mjs` covers grip return, under-guard clearance, slide travel, opposing fingertips at insertion, magazine rotation and wrist continuity.
- `node tools/inspect-grips.mjs contact-final --detail` gives six software studio angles per weapon.
- `node tools/gpu.mjs tools/test-hand-contact.mjs hand-contact-final` equips eight weapons in the city and captures low ready, aim and 720 ms into an empty reload. The carbine scope hides the gun in the aimed column. The last column samples different reload phases. Use `tools/test-revolver.mjs` through the GPU queue for a cylinder close-up.

These checks sample poses. Soft glove overlap, transitions between grips and the sling still need visual review if animation timing or attachments change.
