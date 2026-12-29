import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {thinkCalm} from '../src/ai/calm.js';
import {move} from '../src/ai/move.js';
import {installForts} from '../src/city/forts.js';
import {lodging} from '../src/city/lodging.js';

function trial(state={},coat='worn'){
 const offers=new Map();
 const forts=['radio','depot','prison'].map((id,i)=>{
  const x=i*52,at=(a,b,y=0)=>new Vector3(x+a,y,b);
  return {id,x,z:0,at,yaw:0,phone:at(-14,7.24,.87),alarm:at(-12,.77,1.25),
   guards:[at(1,3),at(-15,1),at(14,4),at(-4,-4.8),at(16,-4.7)],
   patrol:[at(-14,4),at(-4,4)],flag:at(0,-1.86,1),console:at(11,-2.54,1),
   inside:()=>true,mute(){},sabotage(){},liberate(){}}
 });
 const p={pos:forts[0].at(-14,8),grounded:true,mode:'walk',alive:true,addInteractable:i=>offers.set(i.id,i)};
 const g={player:p,bus:new Bus(),world:{MAP:{city:true},uptown:{forts}},weapons:{holstered:true},
  physics:{lineOfSight:()=>false,raycast(){},depenetrate(){}},ui:{toast(){}},difficulty:{enemyHealth:1},
  mission:{id:'stairs'},story:{roaming:true},city:{life:{},occupation:{}},
  actors:{spawn:()=>({root:{position:new Vector3(),rotation:{}}})}};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:p=>p.clone(),cancel(){},ok:()=>true,request:(e,from,to,send)=>send([to.clone()])};
 const room=g.city.guestbook=lodging(g,{},()=>true,()=>true,()=>true);
 room.restore(false,coat);
 const f=installForts(g);f.restore(state);g.bus.emit('reset');f.update(.5);
 const phone=(id='radio',kind='bluff')=>offers.get('fort-'+id+'-'+kind);
 const duties=()=>ai.enemies.filter(e=>e.duty);
 return {g,p,A,f,room,ai,phone,duties,bluff:phone(),code:phone('radio','phone')}
}

test('one rifleman walks out, looks around for 12 seconds and rejoins the original patrol',()=>{
 const {A,f,room,duties,bluff,code}=trial();
 assert.equal(bluff.hold,2);assert.match(bluff.text,/spend one army coat/i);
 assert.ok(bluff.enabled()&&!code.enabled());bluff.onUse();bluff.onUse();
 assert.equal(room.coat,'spent');assert.equal(duties().length,1);
 const [e]=duties(),route=e.route,home=e.home.clone();
 assert.equal(e.id,'fort-radio-1');assert.equal(e.type,'rifleman');
 assert.ok(!f.sites[0].musterUsed&&!f.sites[0].muted&&!f.sites[0].sabotaged);
 assert.equal(f.sites[0].remaining,5);assert.equal(f.codes,0);
 let arrival=0,end=0;
 for(let i=1;i<1500;i++){
  const prev=e.pos.clone();A.frame++;
  thinkCalm(A,e,.05);move(A,e,.05);f.update(.05);
  assert.ok(e.pos.distanceTo(prev)<.12);
  if(e.arrived&&e.duty&&!arrival)arrival=i;
  if(!e.duty&&!end)end=i;
  if(end&&e.state!=='return')break
 }
 assert.ok(arrival&&Math.abs((end-arrival)*.05-12)<.2);
 assert.equal(e.route,route);assert.ok(e.home.equals(home)&&e.pos.distanceTo(route[0])<.3);
 const saved=structuredClone(f.snapshot());
 saved.depot.captured=true;
 const resumed=trial(saved,room.coat);
 assert.ok(!resumed.bluff.enabled()&&resumed.code.enabled());
 assert.equal(resumed.f.codes,1);resumed.code.onUse();assert.equal(resumed.duties().length,2)
});
test('a code wins, never spends the coat, and keeps the other bluff offline during a live call',()=>{
 const {ai,p,f,room,bluff,code,phone,duties}=trial({prison:{captured:true}});
 assert.ok(!bluff.enabled()&&code.enabled());bluff.onUse();assert.equal(duties().length,0);
 code.onUse();assert.equal(f.codes,0);assert.equal(duties().length,2);
 assert.equal(room.coat,'worn');assert.ok(!bluff.enabled());
 p.pos.x+=52;const second=phone('depot');assert.ok(!second.enabled());
 second.onUse();assert.equal(room.coat,'worn');
 ai.alert='combat';f.update(.1);assert.equal(duties().length,0);
 ai.alert='calm';assert.ok(second.enabled())
});
test('stale interaction, alarm, combat or failed coat exchange leaves the coat and roster intact',()=>{
 const {g,ai,p,f,room,bluff,code,duties}=trial();
 for(const [who,key,value] of [[g.weapons,'holstered',false],[p,'sprinting',true],
  [p,'grounded',false],[p,'handsBusy',true],[p.pos,'z',6],[p.pos,'z',11],[g.city.occupation,'wanted',true],
  [g.city.life,'alerted',true],[ai,'alert','combat'],[f.sites[0],'musterUsed',true],[f.sites[1],'captured',true]]){
  const was=who[key];assert.ok(bluff.enabled());who[key]=value;bluff.onUse();who[key]=was;
  assert.equal(room.coat,'worn');assert.equal(duties().length,0)
 }
 const spend=room.spendCoat;room.spendCoat=()=>false;bluff.onUse();
 assert.equal(duties().length,0);assert.equal(f.codes,0);
 room.spendCoat=spend;
 g.bus.emit('ai:sighting',{enemyId:'fort-radio-1'});bluff.onUse();
 assert.equal(duties().length,0);assert.equal(room.coat,'worn');
 assert.ok(!code.enabled())
});
test('the bluff leaves repair crews, prisoners, sentries in combat, officers and snipers at their jobs',()=>{
 const {ai,bluff,room,duties}=trial({radio:{muted:true,fix:{id:'fort-radio-1',left:6}}});
 const guards=ai.enemies.filter(e=>e.fortGuard==='radio');
 guards[0].yielded=true;guards[3].state='combat';
 bluff.onUse();assert.equal(duties().length,0);assert.equal(room.coat,'worn');
 guards[0].yielded=false;guards[0].disarmed=true;bluff.onUse();assert.equal(duties().length,0);
 guards[0].disarmed=false;bluff.onUse();assert.deepEqual(duties(),[guards[0]])
});
test('newly earned code cannot stack on the same yard until duty is interrupted',()=>{
 const {ai,f,bluff,code,duties}=trial();
 bluff.onUse();const [e]=duties();f.sites[1].captured=true;
 assert.equal(f.codes,1);assert.ok(!code.enabled());code.onUse();assert.equal(f.codes,1);
 e.state='combat';ai.alert='combat';f.update(.1);
 assert.equal(e.state,'combat');assert.equal(duties().length,0);
 ai.alert='calm';assert.ok(code.enabled())
});

test('stay below the barrier to dial without gaining visual cover from the coat',()=>{
 const {p,room,bluff,duties}=trial();
 p.crouched=true;
 assert.ok(!room.blends()&&room.canCall()&&bluff.enabled());
 bluff.onUse();
 assert.equal(room.coat,'spent');assert.equal(duties().length,1);
 assert.equal(room.canCall(),false)
});
