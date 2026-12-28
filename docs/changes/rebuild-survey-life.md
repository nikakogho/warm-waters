# Survey traffic and neighbours

The long avenue uses the same convoy meshes, weapon raycasts, damage events, wreck saves, return fire, collision response and radio logic as the compact layout. The road input, initial spacing and civilian routes differ. There is no second copy of the compact speed camera on the surveyed map. The shared dispatch flag lets the occupation system send a crew once from the transport.

The five vehicles patrol a 2,242 m return circuit between the two broad portions of Shota Rustaveli Avenue. They occupy opposite lanes about 5.2 m either side of the centre and check for oncoming traffic before turning around. They do not simulate one-way restrictions or drive every surrounding street. A stranded vehicle can still block traffic when there is insufficient passing room.

The survey selects 42 pavement walks across both roads, excluding junctions, chapter signs and shop counters. A small pool of civilian rigs services the currently visible stretches. The route phase pauses far away and resumes as the player returns. While stepping the camera through every surveyed waypoint for 11 ticks each at 30 Hz, four actor allocations sufficed. That figure is a sample, not a fixed upper bound. The pool retains its peak for the session. Walkers avoid parked cars and run when shots are fired.

Run node --test tools/survey-life-test.mjs tools/convoy-test.mjs tools/citylife-test.mjs. All 14 checks passed. The tests include three round trips of over 5.7 km with active traffic, starting 2, 17 and 75 seconds after the patrol started. The steering, vehicle body and traffic are real. The tyre test uses level support and offsets the body height for the traffic check, so it cannot validate grades, actual terrain collisions or soldiers. Use node tools/gpu.mjs tools/test-survey.mjs for the full game.

Integrated Electron verification by RouteQA on the shared tree passed a 5,851 m round trip. The moving carrier changed path distance from 74 to 464 m and the truck from 56 to 446 m. All five traffic hulls and the 320 HP player scout retained full health. No convoy hits or wanted incidents were reported. This was an ordinary crossing with a stowed weapon.
