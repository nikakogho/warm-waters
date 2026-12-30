// A weathered PA horn on the front of the gate lintel. No gameplay
// sensor or additional lights, and no overhead in simulation-only probes.
export function buildPrisonPA(G,u){
 for(const t of u.prisons){
  const p=t.at(0,30.33,4.52);
  G.scan?.put('yard_horn',p.x,p.y,p.z,t.yaw,1,{range:74,shadow:false})
 }
}
