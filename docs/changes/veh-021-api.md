# Passenger API (src/vehicles/passenger.js, reached through g.vehicles)

Status: implemented as written here, uncommitted on claude/vehicles. CPU tests and a run on the driving ground pass;
not run in the live city. Notes and gaps: docs/changes/passenger.md.

`car` is an entry of g.vehicles.cars or its id. One passenger per vehicle, always on Tako's right (or behind her).

| call | returns |
| --- | --- |
| canBoard(car, actor, {far}) | null when he can, otherwise a reason string |
| board(car, actor, {who, far}) | true / false. who: your own id, repeated in the events. far:true skips the distance check (after loading) |
| alight(car, {force}) | true / false. false: nobody there, rolling above 1.5 m/s, or no room. force:true always sets him down |
| passenger(car) | {actor, who, car, leaving} or null |
| riding(actor) | the car he sits in, or null |

Reasons, in the order checked: 'seat' (unknown car, or no passenger seat: apc), 'actor' (no rig, dead or disposed),
'wreck', 'fire', 'taken', 'aboard' (already in some car), 'crew' (soldiers mounted), 'over' (on its side),
'moving' (above 1 m/s), 'rider' (motorcycle without Tako on it), 'far' (more than 7 m away).

Events on g.bus
- vehicle:board {id, who, actor}
- vehicle:alight {id, who, actor, why, pos}; why: 'asked' 'left' (Tako got out) 'far' (Tako over 60 m away) 'thrown' 'wreck'
  'reset' 'removed' 'gone' (actor died or was disposed; he is not moved)

Kinds: sedan, taxi, compact, bus, truck, shuttle (cab), sand/green/courier scouts, bike. Not the apc.

Sides and positions
- Forward is local -Z, right is local +X. The passenger door is on the RIGHT, which is the curb side in right-hand traffic.
  This is the car's side; the module does not look up where the pavement is.
- Boarding is immediate: he is placed in the seat, there is no walk to the door and no door animation. Bring him to the
  door first: car.body.world(new Vector3(1.5, 0, 0), out), then use the ground height there. Only the 7 m limit is checked.
- Getting out: right door, then behind the car, then the left side, then in front. Each spot needs level ground, standing height,
  a clear line from the seat, and no car, traffic, person or Tako on it. He faces away from the car. No spot: he stays in and
  alight returns false. When Tako leaves he follows once the car stands, for 4 s at most, then he is set down by force.
  Forced without a free spot: at Tako's feet if she is within 8 m, otherwise on the ground at the car.

Existing actors (e.g. civilian Otar, look 'otarwell')
- Any actor from g.actors.spawn can be attached. The module never spawns, disposes, hurts or saves. It is the same object,
  look and scale before and after.
- Restored on getting out: rig functions, weapon visibility, look target, and the mode he had (normal, sit, bound ...).
  NOT restored: position and facing (he is at the exit), stride, and a clip that was playing. root.visible is left true.
- While he rides his owner must not write actor.root or play stances, and must not dispose of him by distance.
  src/city/residents.js does both today, so a resident needs this at the top of his per-frame work:
    if (q.actor && g.vehicles.riding?.(q.actor)) return   // inside a forEach; use continue in a loop
  and must take q.pos from vehicle:alight pos afterwards. aimAt(point) and play('talk') are fine in a car.

Saving: the module stores nothing. The owner saves {car id, aboard:true} and his own position. After the final 'reset' of a load:
  board(id, actor, {who, far:true}); for the motorcycle put him beside it instead, since Tako is on foot after loading.
A reset sets him down first ('reset'); place him in your own 'reset' handler, which runs later.
