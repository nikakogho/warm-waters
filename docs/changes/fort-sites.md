# Five street garrisons

Main, 811668e and 3bdf512. Full-scale city only. Site data in src/city/fort-sites.js uses lane arc length and signed offsets, districtAt measured at each pole. The traffic network and occupied footprints are unchanged. A positive local Z points towards traffic. Front gates, left and right flank doors and a break in each back fence provide four approaches. Street ledges allow vaulting the front concrete barrier and climbing the freight pallet. The pallet is available at all five sites.

| District | Site | Local landmark |
| --- | --- | --- |
| Sololaki | Detention yard | Brick and steel cells |
| Freedom Square | Supply depot | Corrugated freight containers |
| Rustaveli | Signals station | Red and white aerial |
| Vera | Garrison | Twin open shelters |
| Mtatsminda | Fuel yard | Three storage tanks |

The sites are invented installations in free plots within the survey. The cells are sealed, the mast is scenery and the storage tanks are solid cover. Alarm and control lights respond to mute and sabotage. The animated Russian flag changes to a Georgian flag on capture. The old city flag and each street standard use the same texture pair and shader clock, with independent state. The nearby brigade plaque and warning signs stay in place.

Run node --no-warnings tools/fort-sites-test.mjs for ground routes, patrol and guard clearance, district membership, sight to the three controls and geometry budget. Run node --no-warnings tools/district-clearance.mjs to catch other site conflicts. node tools/gpu.mjs tools/test-fort-views.mjs writes shots/milestones/forts.jpg with staged views and a forced flag change. Gameplay is tested separately by tools/test-forts.mjs.

The five static yards together add 10,339 triangles and 718,862 bytes of compact geometry including indices, with 6,840 triangles behind the existing detail threshold. The two indicator boxes share one mesh per site and each flag adds one cloth mesh. No added texture layers or dynamic light sources.

The survey window must include u.inFort to retain the field guard navigation component. Any change to solids needs a fresh survey bake. Keep u.fortResume for earlier saves in occupied plots.
