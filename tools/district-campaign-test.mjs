// Round-trip a live outpost while the player is already inside it. Use real
// survey geometry and army visibility rules. Only the actors stand in for AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera} from 'three';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Colliders} from '../src/world/batch.js';
globalThis.location={search:'?city=1&survey=1'};
const {installArmyDay}=await import('../src/city/army-day.js');
const {installOutposts,buildOutposts}=await import('../src/city/war-outposts.js');
const {installWar}=await import('../src/city/war.js');
const {DISTRICTS,warPlaces}=await import('../src/city/war-plan.js');
const {ledger}=await import('../src/city/progression.js');
const {installTerritories}=await import('../src/city/territories.js');
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const {along}=await import('../src/city/survey-sites.js');
const {layout}=await import('../src/city/survey.js');
const geo=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const u={...geo,...layout(geo.roads),survey:true,ground:roadHeight,along};
const C=new Colliders(),physics=new Physics();
u.war=warPlaces(u);buildOutposts({},null,C,u);physics.build(C.build());

function load(site,pos,health){
 const bus=new Bus(),actions=new Map(),city={};
 bus.onError=msg=>assert.fail(msg);
 const player={mode:'walk',grounded:true,pos:pos.clone(),eye(){return this.pos.clone().setY(this.pos.y+1.6)},addInteractable:i=>actions.set(i.id,i)};
 const ai={enemies:[],alert:'calm',placePost(s,arrival){
  const p=(arrival||s.pos).clone();
  const e={id:s.id,alive:true,state:'post',health:100,maxHealth:100,pos:p,eye:p.clone(),home:p.clone(),actor:{play(){}}};
  this.enemies.push(e);return e
 }};
 const g={bus,city,player,ai,physics,camera:new PerspectiveCamera(),world:{uptown:u},state:'playing',story:{roaming:true},mission:{id:'stairs'}};
 city.progression=ledger(ev=>bus.emit('progress:change',ev));
 city.war=installWar(g);city.territories=installTerritories(g);city.armyDay=installArmyDay(g);
 const posts=installOutposts(g),district=site.district;
 // This flag alone is still needed. Missing optional sites must not block it.
 const {main,base}=DISTRICTS[district];
 for(const key of ['mission:'+main,'fort:'+base])city.progression.award(key);
 for(const q of u.outposts)if(q.district===district&&q!==site)city.war.take(q.id);
 posts.restore({v:1,posts:{[site.id]:{h:health}}});
 bus.emit('reset');posts.update(.1);
 return {bus,city,player,posts,guards:ai.enemies.filter(e=>e.outpostGuard===site.id),flag:actions.get('outpost-'+site.id+'-flag')}
}

for(const [district,plan] of Object.entries(DISTRICTS)){
 test(plan.name+' - surviving outpost guards resume at close range and the last flag can still be taken',()=>{
  const sites=u.outposts.filter(s=>s.district===district);
  assert.ok(sites.length);
  for(const s of sites)for(const [where,pos,h] of [
   ['flag',s.pole,[45,55,65,75,85]],
   ['last guard',s.men[0].pos,[75,0,-1,0,0]]
  ]){
   const {bus,city,player,posts,guards,flag}=load(s,pos,h);
   const note=s.id+' '+where;
   assert.equal(flag.enabled(),false,note);
   assert.deepEqual(guards.map(e=>e.health).sort(),h.filter(x=>x>0),note);
   for(const e of guards){
    assert.ok(e.pos.distanceTo(player.pos)>=2.4,note+' '+e.id+' overlaps player');
    assert.ok(guards.every(other=>other===e||other.pos.distanceTo(e.pos)>=.7),note+' overlapping guards');
    e.alive=false;bus.emit('enemy:killed',{enemy:e})
   }
   player.pos.copy(s.pole);posts.update(.5);
   assert.equal(city.territories.liberated(district),false,note);
   assert.ok(flag.enabled(),note);flag.onUse();
   assert.equal(city.territories.liberated(district),true,note);
   assert.equal(flag.enabled(),false,note)
  }
 })
}

test('Abanotubani starts occupied and follows the Baths story even with full-scale war enabled',()=>{
 const bus=new Bus(),city={},g={bus,city,world:{uptown:u}},states=[];
 bus.onError=msg=>assert.fail(msg);
 city.progression=ledger(ev=>bus.emit('progress:change',ev));
 city.war=installWar(g);
 const control=installTerritories(g);
 bus.on('city:control',({id,state})=>{if(id==='baths')states.push(state)});
 assert.equal(control.liberated('baths'),false);
 assert.deepEqual(control.status('baths'),{id:'baths',state:'occupied',objective:'Warm Water'});
 city.progression.award('baths:rescue:c2');
 assert.equal(control.status('baths').state,'contested');
 const partial=city.progression.snapshot();
 city.progression.award('mission:baths');
 assert.ok(control.liberated('baths'));
 city.progression.award('baths:rescue:c0');
 assert.deepEqual(states,['contested','liberated']);
 city.progression.restore(partial);control.restore();
 assert.equal(control.status('baths').state,'contested');
 assert.equal(city.war.density('baths'),0)
});
