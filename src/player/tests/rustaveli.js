// Stage the interactions and verify the actual prompt, input and objective paths.
// Enemy damage is disabled in this fixture. Use ghost.js for a real infiltration.
export function run(g){
 const checks=[],draw=g.render,P=g.player,old=P.godMode,M=g.world.markers;
 const check=(label,v)=>checks.push((v?'ok ':'FAIL ')+label);
 try{
  g.render=()=>{};P.godMode=true;
  check('three vehicles',g.vehicles?.cars.length===3);
  const start=g.vehicles.cars.map(k=>k.body.pos.clone());
  g.step(7,1/30);
  check('patrol advances',g.vehicles.cars.filter((k,i)=>k.body.pos.distanceTo(start[i])>2).length>=2);
  check('active render cells',g.world.stream?.stats.loaded>0);
  const phases=[g.story.phase];
  for(const m of [...M.intel,...M.radios]){
   check('path to '+m.id,g.nav.path(M.playerSpawn.pos,m.pos,{maxNodes:250000})?.length);
   const q=m.pos.clone();q.z+=1.3;q.y=g.world.groundAt(q.x,q.z)+.09;
   P.teleport(q);P.yaw=0;P.pitch=-.45;g.step(.2);
   check('prompt '+m.id,P.promptText);
   g.input.set('interact',true);g.step(1);g.input.clear();g.step(.2);phases.push(g.story.phase);
  }
  check('lists and radio '+phases.join(),phases.join()==='intel,intel,radios,out');
  P.teleport(M.extraction.pos.clone());g.step(1);
  check('extraction',g.state==='outro'||g.state==='complete');
 }finally{g.input.clear();g.render=draw;P.godMode=old}
 return checks;
}
