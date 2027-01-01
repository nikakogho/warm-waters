import {test} from 'node:test';
import assert from 'node:assert/strict';
import {showroomVisit} from '../src/city/showroom-visit.js';
import {showroomSite} from '../src/city/showroom-site.js';

function setup(){
 const site=showroomSite(),events=[],prompts=new Set(),listeners={};
 const p={mode:'walk',grounded:true,pos:site.entry.clone(),alive:true,
  addInteractable(o){prompts.add(o);return ()=>prompts.delete(o)}};
 const g={player:p,weapons:{holstered:true},world:{uptown:{survey:true}},city:{chapters:{}},vehicles:{},
  mission:{id:'stairs'},story:{roaming:true},bus:{on(k,f){listeners[k]=f}},
  ui:{note:o=>events.push(o.title),toast:m=>events.push(m),subtitle:(n,m)=>events.push(m)}};
 const obs={};
 const blank=()=>({});
 const controller=showroomVisit(g,site,{art:blank,shell:blank,
  sale:()=>({open(){events.push('market')}}),
  cars:(g,q,s)=>{obs.state=s;return {snapshot(){s.cars.fleet={id:'fleet'}}}},
  watch:()=>obs});
 const get=id=>[...prompts].find(x=>x.id===id);
 const press=id=>{p.pos.copy(site[id]);get(id).onUse();controller.update(.1)};
 controller.update(.1);
 return {controller,press,g,events,get,obs,s:obs.state,reset(){prompts.clear();listeners.reset();controller.update(.1);assert.equal(prompts.size,6)}}
}
test('counter and invoice do not start the job, blocked actions never advance it',()=>{
 const {controller:j,press,g,events,s,get}=setup();
 press('counter');press('invoice');
 assert.equal(events[0],'market');assert.equal(s.read,true);
 assert.equal(s.sold||s.stolen||s.escaped||s.handover,false);
 get('alarm').onUse();assert.equal(s.alarm,false);
 g.city.chapters.running=true;assert.deepEqual(j.locations,[]);press('alarm');assert.equal(s.alarm,false);
 g.city.chapters.running=false;g.weapons.holstered=false;press('red');assert.equal(s.tags,0);
 s.art.wounds=['seller'];g.weapons.holstered=true;press('red');assert.equal(s.tags,0)
})
test('correct and repeat without reissuing a ticket or granting service',()=>{
 const {controller:j,press,events,s,obs,reset}=setup();
 press('blue');assert.equal(s.tags,0);assert.match(events[0],/first/);
 press('red');press('quiet');assert.equal(s.handover,false);
 press('blue');press('quiet');assert.equal(s.handover,true);
 press('quiet');assert.equal(s.repeat,0);assert.equal(s.service,false);
 s.delivered=true;obs.inspecting=true;press('quiet');assert.equal(s.repeat,0);
 obs.inspecting=false;reset();press('quiet');assert.equal(s.repeat,1);
 assert.equal(j.locations[0].status,'Checking 38');
 assert.equal(events.filter(x=>x.includes('Ticket 38')).length,1)
})
for(const n of [0,1,2,3])test('emergency independent at step '+n,()=>{
 const {press,s,get}=setup();
 for(const id of ['red','blue','quiet'].slice(0,n))press(id);
 press('alarm');assert.equal(s.alarm,true);
 assert.equal(s.stolen||s.escaped||s.sold,false);
 for(const id of ['red','blue','quiet','alarm'])assert.equal(get(id).enabled(),false)
})
test('save copies, reset and Compact archive retain one shared visit',()=>{
 const {controller:j,s,press}=setup();
 press('red');s.art.wounds=['hurt'];
 const data=j.snapshot();s.art.wounds.pop();assert.equal(data.art.wounds.length,1);
 const archive=showroomVisit({world:{}});
 archive.restore(data);assert.deepEqual(archive.locations,[]);
 j.restore();assert.equal(s.tags,0);j.restore(archive.snapshot());
 assert.equal(s.tags,1);assert.deepEqual(s.art.wounds,['hurt']);
 assert.equal(s.cars.fleet.id,'fleet');
 s.art.wounds=[];press('blue');assert.equal(s.tags,2)
})
