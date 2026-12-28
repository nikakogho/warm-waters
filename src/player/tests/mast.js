// Start a fresh mission. Teleport to the ladder once and use invulnerability,
// then test every rung transfer, radio pickup and zip using ordinary key inputs.
export async function run(g){
 const {input:I,player:P,world:W}=g,m=W.markers,v=(...q)=>new g.THREE.Vector3(...q),out=[];
 const old=P.godMode,draw=g.render,hold=g.hold;
 const wait=(s,test)=>{for(let k=0;k<Math.ceil(s*30);k++){g.step(.01,1/30);if(test?.())return true}return false};
 function look(x,z,pitch=0){P.yaw=Math.atan2(P.pos.x-x,P.pos.z-z);P.pitch=pitch}
 function walk(x,z){
  look(x,z);I.set('forward',true);
  const ok=wait(10,()=>{if(Math.hypot(x-P.pos.x,z-P.pos.z)<.33)return true;look(x,z)});
  I.clear();wait(.16);if(!ok)throw Error('blocked to '+x+','+z)
 }
 function check(cond,label){if(!cond)throw Error(label);out.push('ok '+label)}
 function climb(i){
  const m=W.markers.climbs[i];wait(.5);I.tap('interact');wait(.07);check(P.mode==='climb','Climb '+(i+1));
  I.set('forward',true);I.set('sprint',true);wait(16,()=>P.mode==='walk');I.clear();wait(.4);
  check(P.mode==='walk'&&Math.abs(P.pos.y-m.top.y)<.12,'Landed at '+m.top.y+'m')
 }
 try{
  P.godMode=true;g.hold=true;g.render=()=>{};
  check(g.mission.id==='mast','correct mission');
  check(!!g.nav.path(m.playerSpawn.pos,m.climbs[0].bottom,{maxNodes:250000}),'approach linked');
  check(!!g.nav.path(v(-227,-3,18),m.extraction.pos,{maxNodes:250000}),'exit linked');
  P.teleport(m.climbs[0].bottom);wait(.7);
  climb(0);walk(7,7);walk(7,-3);walk(8.6,-3);climb(1);
  walk(6,-6);walk(-6,-6);walk(-7.6,-3);climb(2);
  walk(-5.8,-.5);look(-4.9,-.5,-.57);wait(.25);I.set('interact',true);wait(1.2);I.clear();wait(.4);
  check(g.story.phase==='out','take the relay');
  walk(-6.5,3);wait(.4);I.tap('interact');wait(.12);check(P.mode==='zip','ride west');
  wait(24,()=>P.mode==='walk');wait(.7);
  check(Math.hypot(P.pos.x+227,P.pos.z-18)<3,'landed by fairground');
  P.teleport(m.extraction.pos);wait(1);
  check(['outro','complete'].includes(g.state),'meet at wheel')
 }catch(e){out.push('FAIL '+e.message+' '+[P.mode,g.story.phase,P.promptText,...P.pos.toArray().map(n=>n.toFixed(1))].join(' '))}
 finally{g.render=draw;g.hold=hold;I.clear();P.godMode=old}
 return out
}
