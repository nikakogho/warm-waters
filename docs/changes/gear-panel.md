# Prototype gear on pause

Main 9ac6f43 and 025d86a with runtime 05baf97. In full city campaign press Esc or P, then choose Gear under Resume. Recovered items show current field controls and conditions. The thermal switch refreshes in place. When available, pin the actual walker or a side bench at the nearest captured lab. The jammer recharge pin also requires that the lab prototype was recovered. These replace the current map pin using the regular foot route.

24/24 CPU menu cases passed in tools/replay-screens-test.mjs. For the hidden packaged check use WW_PACKAGED=1 WW_CANDIDATE=1 with node tools/gpu.mjs tools/test-gear.mjs. Uses an isolated temporary profile. The test stages free roam, extracted base receipts without a prototype inventory, a captured lab, night and player position. This checks the controls and restoration, not extraction difficulty or the ability to walk every route.

Candidate 025d86ad, shots/gear. Six restored, 1600 by 900 and 1024 by 600 had no horizontal overflow and 30 and 175 pixels of vertical scrolling. Back stayed visible. All three pins, the switch, binocular input and decoy cooldown passed. The initial view had no heat returns and subtitles overlapped the badge. Reported to the optics owner.

Candidate 025d86ad, shots/gear-sight. The gate officer did not stream when the player was placed at his post. Staging outside first and moving onto the approach put the real guard in view at 13.64 m. The binoculars showed one bracket, zero after O and one after O again. T started 45 s of decoy cooldown. A different guard behind cover at 19.03 m gave zero brackets. The probe never changed guard or optics state directly. The Dead Letter subtitle left 13.4 px below the badge at 1600 by 900. At 1024 by 600 the same two lines would overlap by about 32 px using the existing UI sizes. The initial three-line story subtitle also overlapped in the 900 px test. The follow-up moves the badge above the reticle. That placement was not in the packaged test.

## Workshop dossiers

503ca7f1 adds Esc → Gear or Field guide → Base & prison dossiers. The two sites in each district have independent Reveal solution buttons. Distances come from tunnelPlan. Back or Esc returns to the original screen. Opening dossiers again hides every solution. See site-puzzles.md for the routes.

25/25 CPU menu tests passed. Hidden development probe tools/test-gear.mjs passed at 622d0dcb. At 1024 by 600 the 12 entries opened collapsed, both Mast solutions fit together, and opening the Shoe Factory left Night Optics closed. No horizontal overflow. Inspected shots/gear-dossiers/dossiers-mast.jpg and dossiers-shoe.jpg. This run also verified the revised optics badge, with 400 px between its bottom and the free roam subtitle at 1600 by 900. Pins, thermal marks, cover and decoy passed again. Same staging as above.
