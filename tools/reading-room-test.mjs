// No renderer. The real furniture, lure logic, reset registration, receipts and retries.
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {installReadingRoom} from '../src/city/reading-room.js';
function fixture({replayId,roaming=false}={}){
 const events={},items={},awards=[],claims=new Set(),upper={alive:true,id:'upper',state:'patrol',
  pos:new Vector3(-454,42,-79),stim:new Vector3(),awareness:0};
 const player={mode:'walk',grounded:true,alive:true,pos:new Vector3(),addInteractable(i){items[i.id]=i}};
 const city={progression:{claimed:id=>claims.has(id),award(id,data){assert.ok(!claims.has(id));claims.add(id);awards.push(data);return true}}};
 const g={world:{breakables:{doors:{get:()=>({pos:new Vector3(-464.91,41.88,-77.16)})}},groundAt:()=>42},city,
  scene:new Scene(),story:{roaming},mission:{id:'stairs'},player,replayId,bus:{on(key,fn){events[key]=fn}},
  ai:{enemies:[upper],alert:'calm'},ui:{subtitle(){},toast(){}}};
 const api=installReadingRoom(g);events.reset?.();api.update?.();
 const use=(id,dz=0)=>{const i=items[id];player.pos.copy(i.pos);player.pos.z+=dz;i.onUse()};
 return {g,api,awards,use,upper,events,items}
}
assert.deepEqual(fixture({replayId:'stairs'}).items,{});
assert.deepEqual(fixture({replayId:'stairs'}).api.locations,[]);
{
 const {api,use}=fixture({roaming:true});use('overdue');assert.equal(api.snapshot().stage,'open')
}
for(const noisy of [true,false]){
 const {g,api,awards,use,upper,events,items}=fixture();
 assert.equal(g.scene.children.length,3);
 const count=g.scene.children.reduce((n,m)=>n+m.geometry.index.count/3,0);assert.ok(count<=300);
 g.city.activities={summary:()=>({id:'errand'})};use('overdue');assert.equal(api.snapshot().stage,'open');
 g.city.activities=null;use('index',1);use('return');assert.equal(awards.length,0);
 const pin=g.city.pin={request:'errand'};assert.match(api.locations[0].label,/Book box/);
 use('overdue');assert.equal(api.snapshot().stage,'search');
 assert.equal(g.city.pin,pin);assert.match(api.locations[0].label,/West door/);g.city.pin=api.locations[0];
 use('chute',.45);assert.ok(!upper.curious);
 upper.state='combat';use('chute',-1);assert.ok(!upper.curious);
 upper.state='post';use('chute',-1);assert.ok(upper.curious&&upper.stim.equals(api.street));
 upper.curious=false;use('chute',-1);assert.ok(!upper.curious);
 if(noisy)events['ai:sighting']({enemyId:'upper'});
 use('index',-.5);assert.equal(api.snapshot().stage,'search');
 use('index',1);assert.equal(api.snapshot().stage,'carrying');
 assert.equal(g.city.pin,null);assert.match(api.locations[0].label,/Post/);
 const s=api.snapshot();api.restore(null);api.restore(s);events.reset();assert.deepEqual(api.snapshot(),s);
 g.story.roaming=true;g.ai.alert='combat';use('return');assert.equal(awards.length,0);
 g.ai.alert='calm';use('return');api.restore(s);use('return');
 assert.deepEqual(api.locations,[]);assert.equal(awards.length,1);assert.equal(awards[0].xp,noisy?115:210);
 assert.equal(api.snapshot().stage,'done');assert.ok(!items.overdue.enabled())
}
console.log('Overdue · guard eligibility, saved drawer and chute, active jobs, one payout, replay exclusion OK')
