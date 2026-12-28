// Reward / price sensitivity, with no renderer. This exercises the live ledger
// and shops. Sampling assumptions model spending plans, not combat success.
import {installProgression} from '../src/city/progression.js';
import {createMarket} from '../src/city/shop-market.js';
import {boards} from '../src/city/activity-data.js';
import {trips} from '../src/city/trips.js';
import {Bus} from '../src/core/bus.js';
import assert from 'node:assert/strict';

const n=Number(process.argv[2]||1000);
assert.ok(Number.isInteger(n)&&n>0&&n<=100000,'Usage: node tools/sim-economy.mjs [1..100000]');
const cases=[
 {plan:'story',participation:0,quiet:0,perStop:0},
 {plan:'balanced',participation:.5,quiet:.5,perStop:1},
 {plan:'loud',participation:.5,quiet:0,perStop:2},
 {plan:'thorough',participation:1,quiet:1,perStop:1}
];
function run(seed,{participation,quiet,perStop}){
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const owned=new Set(['pistol','ak','crossbow','carbine']);
 const g={bus:new Bus(),city:{},stats:{},player:{medkits:0,maxMedkits:4,health:100,maxHealth:100},
  weapons:{current:{id:'ak'},owns:id=>owned.has(id),room:()=>60,has:()=>false,give:id=>owned.add(id),take:()=>30}};
 const wallet=g.city.progression=installProgression(g),market=createMarket(g),emit=g.bus.emit.bind(g.bus);
 const buy=(id,key)=>market.trade({id},key);
 let short=0,stops=0,spent=0;
 g.bus.on('city:trade',({price})=>spent+=price);
 function visit(){
  if(participation&&wallet.points&&!wallet.has('bargain'))wallet.learn('bargain');
  for(let i=0;i<perStop;i++){
   g.player.medkits=0; // consume before each request
   if(!buy('med','kit'))short++;
   if(!buy('arms','ammo'))short++;
  }
  if(perStop)for(const gun of ['smg','shotgun','launcher'])buy('arms',gun);
  stops++;assert.ok(wallet.cash>=0)
 }
 for(const id of ['baths','stairs']){
  g.mission={id};g.stats.detected=Number(r()>=quiet);
  if(id==='stairs')emit('power:cut');
  if(id==='baths')for(let i=0;i<3;i++)if(r()<participation)emit('captive:freed',{id:'c'+i});
  for(let i=0;i<5;i++)if(r()<participation)emit('intel:found',{id:'note'+i});
  emit('city:complete',{mission:id});visit()
 }
 for(let station=0;station<4;station++)emit('city:relay',{station,complete:station===3});
 emit('city:home',{complete:true});visit();
 for(const {id} of trips){
  const a={xp:750,cash:210,rep:6,district:({winter:'liberty',cups:'stairs'})[id]||id,influence:45};
  assert.ok(wallet.award('mission:'+id,a));assert.ok(!wallet.award('mission:'+id,a));visit()
 }
 let jobs=0;
 for(const {district,jobs:tasks} of boards)for(const {id,cash,xp} of tasks){
  if(r()>=participation)continue;
  assert.ok(wallet.award('side.'+id,{cash,xp,rep:xp>=180?3:2,district}));jobs++;if(jobs%4===0)visit()
 }
 if(jobs%4)visit();
 const {level,cash,rep}=wallet;
 if(participation===1)assert.equal(level,30,'Cap unreachable even after all side jobs and quiet story');
 return {level,rep,cash,spent,missed:short,jobs,stops,guns:owned.size-4}
}
console.log(n+' samples per plan. Values are means. Story saves all cash. Balanced and thorough buy one bandage and one ammo resupply per stop, loud buys two. All shoppers learn Local prices and attempt gun upgrades. No kill rewards assumed.');
console.table(cases.map(plan=>{
 const sums={};
 for(let i=0;i<n;i++)for(const [k,v] of Object.entries(run(Math.imul(i+1,2654435761),plan)))sums[k]=(sums[k]||0)+v;
 return {plan:plan.plan,...Object.fromEntries(Object.entries(sums).map(([k,v])=>[k,+(v/n).toFixed(2)]))}
}));
