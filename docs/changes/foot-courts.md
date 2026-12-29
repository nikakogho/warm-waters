# Courtyard passages

Main, 986c196 and 528717a. The three covered routes connect existing pavements across formerly open grass. The houses and planted edges are authored. They do not reconstruct actual private yards. The vehicle graph has no new lane.

| Connection | Footpath | Road centre route between snapped endpoints |
| --- | ---: | ---: |
| Rustaveli to Besiki | 42 m | 84 m |
| Lermontovi bend | 48 m | 78 m |
| Kiacheli bend | 34 m | 155 m |

Each entry of u.courtyards has an id, Vector3 points, yaw towards the last point, and inside(x,z,width). The 2.2 m navigation margin follows the walk. u.courtResume returns safe ground coordinates for older saves inside new walls. Verify both directions using node --no-warnings tools/foot-courts-test.mjs and node --no-warnings tools/district-clearance.mjs. Check views with tools/test-street-art.mjs via the GPU queue. A 2.6 m garden reserve keeps the pre-existing wildflowers off the Lermontovi paving. Checked the revised walk in packaged 6311ef1. Garden edges and pots are cosmetic.

Static geometry is 23,044 triangles of which 10,388 use close detail, 1,570,340 bytes compact buffers. A fresh survey bake verified 484,914 nodes against a cached reopen, key nav-501df6101d9d. The packaging filter accepted the new graph and excluded nav-71edb9c. Rebuild if solids or navigable bounds change.

## Connecting the gardens

orchard.js adds paver aprons, short gravel paths and planted beds between the portals and neighbouring pavements. Trees branch out from the wall pillars where the trunks are embedded in existing masonry. Seven more plane trees echo the avenue planting beyond the fence. These are visual details with no new wall, actor or collision. The measured geometry above includes the garden work, an increase of 3,450 triangles or 234,600 bytes across the three sites. Recheck cover and street view if the kerb or street trees change.
