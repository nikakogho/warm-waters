import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';

function fixture(){
 const prompts=new Set(),events=[];
 const g={bus:new Bus(),stats:{},mission:{},difficulty:{enemyHealth:1},world:{MAP:{city:true},markers:{enemySpawns:[]}},
  actors:{spawn:()=>({root:new Group(),play(clip){this.clip=clip},setWeaponVisible(on){this.weapon=on}})},
  player:{addInteractable(q){prompts.add(q);return ()=>prompts.delete(q)}}};
 g.bus.on('*',type=>events.push(type));
 const ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:p=>p.clone(),cancel(){}};
 const e=ai.placePost({id:'driver-truck',type:'rifleman',pos:new Vector3(3,0,4)});
 e.health=36;
 return {g,ai,A,e,events,prompts}
}

for(const state of ['surrender','tied','released'])test('Recover a '+state+' driver without replaying rewards',()=>{
 const {g,ai,A,e,events,prompts}=fixture();
 const q={asked:true,prisonerHurt:true,tied:state!=='surrender',released:state==='released'};
 assert.equal(A.yields.restorePrisoner(e,q),true);
 assert.equal(A.yields.restorePrisoner(e,q),false);
 assert.equal(e.state,state);assert.ok(e.asked&&e.prisonerHurt&&e.disarmed&&e.yielded);
 assert.equal(e.tied,state==='tied');assert.equal(!!e.released,state==='released');
 assert.equal(e.actor.weapon,false);assert.equal(e.health,36);
 assert.equal(A.alive,0);assert.equal(A.enemies.length,1);assert.equal(g.stats.spared,1);
 assert.equal(A.bodies.length,state==='released'?0:1);
 assert.equal(prompts.size,state==='surrender'?1:0);
 assert.deepEqual(events,[]);assert.deepEqual(A.yields.later(),[]);
 assert.deepEqual(ai.snapshot().men,[]);
 if(state==='surrender'){
  const [prompt]=prompts;assert.ok(prompt.enabled());prompt.onUse();
  assert.equal(prompts.size,0);assert.ok(e.tied);assert.deepEqual(events,['enemy:tied'])
 }
});
test('Willingness honours mission rules, a personal override and prior refusal',()=>{
 const {g,ai,A,e}=fixture();
 assert.equal(A.yields.will(e),1);g.mission.surrender=false;assert.equal(A.yields.will(e),0);
 g.mission.surrender=1;e.surrender=.7;assert.equal(A.yields.will(e),.7);
 ai.restore({refused:[e.id]});assert.equal(A.yields.will(e),0)
});
test('Only registered street guards use the vehicle recovery path',()=>{
 const {ai,A,e,prompts}=fixture();
 assert.ok(!A.yields.restorePrisoner({...e},{}));
 assert.ok(!A.yields.restorePrisoner(e,null));
 const q={id:'mission',type:'rifleman',pos:[4,0,5],yaw:0,tied:true,health:70,asked:true};
 ai.restore({men:[q]});
 const man=A.enemies[1];
 assert.ok(!A.yields.restorePrisoner(man,{}));
 assert.ok(man.tied&&man.asked);assert.equal(prompts.size,0);
 assert.equal(A.alive,1);assert.deepEqual(ai.snapshot().men.map(q=>q.id),['mission'])
});
