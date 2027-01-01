// A patrol hull has no permanent plate. Guards still treat it as military
// during the current ride, independently of its occupied traffic slot.
export const temporaryRide=id=>id==='patrol-ride-apc'||id==='patrol-ride-shuttle';
export const armyRide=id=>temporaryRide(id)||id==='frame-truck'||id==='showroom-fleet'||id==='seized-boulevard-truck'||id==='seized-boulevard-apc';
