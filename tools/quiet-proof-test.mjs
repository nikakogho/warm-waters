import test from 'node:test';
import assert from 'node:assert/strict';
import {proof,cases} from './lib/quiet-proof.mjs';
const row=(stage,fields={})=>({stage,hp:100,alert:'calm',...fields});
const load={playing:true,grounded:true,distance:0,errors:[],other:0};
const gallery=[row('gallery',{depth:4.4}),row('annex',{grounded:true})];
const prison={steps:[row('roster',{id:'vera',guards:Array(7).fill(1)}),row('start',{street:true}),...gallery,row('cache'),row('station'),row('stationB'),row('exit',{rescues:0})],events:[[5,'enemy:killed']],errors:[]};
const release={...load,done:true,state:'escaped',escort:false,released:1};
const base={steps:[row('approach',{count:13,site:'mast'}),...[1,2,3].map(i=>row('card-'+i,{speed:1})),...gallery,row('declined-overload'),row('return-gallery',{depth:4.4}),row('apron',{grounded:true}),row('outside')],errors:[],events:[[31,'city:baseReward','mast']]};
const tiers=[false,true,true,true],receipt={...load,receipt:true,state:{taken:true,extracted:true,cards:tiers,open:tiers}};
test('12 districts and facilities, quiet and lethal are distinct',()=>{
 assert.equal(new Set(cases).size,12);
 assert.equal(proof('base-mast',base,receipt,0).ok,true);
 assert.equal(proof('prison-vera',prison,release,0).kills,1);
 assert.equal(proof('prison-vera',prison,release,0).ok,true);
 assert.equal(proof('base-mast',{...base,events:[...base.events,...prison.events]},receipt,0).ok,false)
});
test('damage, warning, alarm and sighting disqualify even when health recovers',()=>{
 for(const e of ['ai:sighting','player:damaged','alarm:triggered','city:trespass','city:fortAlarm','city:prisonAlarm']){
  const r=proof('prison-vera',{...prison,events:[[20,e]]},release,0);assert.equal(r.ok,false);assert.equal(r.first[1],e)
 }
});
test('surface crossings, incomplete workshop and loud shortcuts fail',()=>{
 for(const [name,run,load,stages] of [
  ['base-mast',base,receipt,['gallery','annex','declined-overload','return-gallery','apron']],
  ['prison-vera',prison,release,['gallery','annex','cache','station','stationB']]
 ])for(const key of stages)assert.equal(proof(name,{...run,steps:run.steps.filter(s=>s.stage!==key)},load,0).ok,false)
});
test('missing, mixed or failed traces never supply evidence',()=>{
 for(const args of [
  ['prison-vera',prison,undefined,0],['prison-vera',prison,{...release,released:2},0],
  ['base-mast',{...base,steps:[...base.steps,row('pass',{suspect:5})]},receipt,0],
  ['base-mast',base,receipt,1],['base-stairs',base,receipt,0],['prison-stairs',prison,release,0],
  ['base-mast',base,{...receipt,other:1},0],['base-mast',base,{...receipt,distance:20},0],
  ['prison-vera',{...prison,steps:prison.steps.filter(s=>s.stage!=='start')},release,0]
 ])assert.equal(proof(...args).ok,false)
})
