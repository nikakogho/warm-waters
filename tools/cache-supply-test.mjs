import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Scene,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {installCaches,pick} from '../src/city/caches.js';
import {ledger} from '../src/city/progression.js';
import {installResistance} from '../src/city/resistance.js';

const survey=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
function setup(liberated=true){
 const bus=new EventEmitter(),offers=new Map(),w=ledger(),noise=[],keys=new Set(),messages=[];
 const p={mode:'walk',alive:true,grounded:true,medkits:0,maxMedkits:2,pos:new Vector3(),
  addInteractable(q){offers.set(q.id,q)},makeNoise(...e){noise.push(e)}};
 const c={progression:w,territories:{liberated:()=>liberated},requestSave(){},life:{walkers:[]}};
 const g={bus,player:p,city:c,mission:{id:'stairs'},story:{roaming:true},scene:new Scene(),
  world:{uptown:{...survey,ground:roadHeight,survey:true}},weapons:{},ai:{enemies:[]},audio:{},
  input:{pressed:k=>keys.has(k),down:k=>keys.has(k)},ui:{toast:m=>messages.push(m)}};
 const text={},panel={style:{},querySelectorAll:()=>[text,{parentElement:{},style:{}},{style:{}}]};
 globalThis.document={createElement:()=>panel,body:{append(){}}};
 try{c.caches=installCaches(g)}finally{delete globalThis.document}
 const a=c.resistance=installResistance(g);
 bus.emit('reset');
 const spots=c.caches.spots,go=s=>p.pos.copy(s.mesh.position);
 const press=s=>offers.get(s.key).onUse();
 const step=(key,dt=.1)=>{keys.add(key);c.caches.update(dt);keys.clear()};
 return {w,g,c,a,p,go,spots,press,step,noise,text,messages,panel}
}

test('all eight locks offer equivalent influence and XP for crew tools without paying cash or dressings',()=>{
 for(let j=0;j<8;j++){
  const {c,a,w,p,spots,go,press,step,noise}=setup(false),s=spots[j],d=s.district;
  go(s);w.award('tools:utility',{});press(s);press(s);
  assert.deepEqual(noise,[[19,'metal']]);
  const initial=a.report(d),cash=w.cash,l=pick(s.seed,false);
  for(let i=0;i<3;i++){step(null,l.center/1.12);l.tick(l.center/1.12);l.press();press(s)}
  assert.ok(c.caches.choosing);step('order');assert.ok(!w.claimed(s.key),'ignore simultaneous final E and Y');
  step('order');press(s);step('order');
  assert.ok(w.claimed(s.key));assert.equal(w.xp,55);assert.equal(w.influence[d],4);
  assert.equal(w.cash,cash);assert.equal(p.medkits,0);
  assert.deepEqual(a.report(d),{...initial,tools:initial.tools+1})
 }
});
test('stock filling during a choice does not consume a cache and leaves E available',()=>{
 const {c,w,p,a,go,press,step,spots}=setup(),s=spots[6],cash=w.cash;
 go(s);press(s);step();
 while(a.supply(s.district)){}
 step('order');assert.ok(c.caches.choosing);assert.ok(!w.claimed(s.key));
 press(s);assert.equal(w.cash,cash+45);assert.equal(p.medkits,1);
 const t=spots[7];go(t);press(t);
 assert.ok(!c.caches.choosing);assert.equal(w.cash,cash+90);assert.equal(p.medkits,2)
});
test('Y stays with guard and prisoner interactions and walking away cancels the choice',()=>{
 const {g,c,w,p,go,press,step,spots,panel}=setup(),s=spots[6];
 go(s);press(s);step();
 g.weapons.aiming=true;step('order');g.weapons.aiming=false;
 g.ai.enemies.push({id:'guard',pos:p.pos.clone(),yielded:true,tied:true});step('order');
 g.ai.enemies[0].tied=false;g.weapons.holstered=true;
 c.occupation={papers:{available:()=>true}};c.roadInspections={active:{parcel:true,observer:'guard'}};
 step('order');assert.ok(c.caches.choosing);assert.ok(!w.claimed(s.key));
 p.pos.x+=4;step('order');assert.equal(panel.hidden,true);assert.ok(!w.claimed(s.key))
});
test('local tip skips recovered caches and reuses the same receipts as questioning',()=>{
 const {g,c,w,spots,go}=setup(false),s=spots[4],t=spots[5];
 go(s);assert.equal(c.caches.markSupply(s.district),s.label);assert.ok(c.caches.known(s));
 assert.equal(c.caches.markSupply(s.district),t.label);
 assert.equal(c.caches.markSupply(s.district),undefined);
 w.award(spots[0].key);assert.equal(c.caches.markSupply(spots[0].district),undefined);
 go(spots[6]);g.bus.emit('enemy:questioned');assert.ok(c.caches.known(spots[6]));
 assert.equal(w.xp,0)
});
test('route receipts survive the street name displayed at a cache on a bend',async()=>{
 const {streetNames}=await import('../src/city/street-names.js');
 const {g,c,w,spots,go,press,messages}=setup(),s=spots[6];
 const u=g.world.uptown;
 u.streetName=streetNames(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))),u.lanes);
 go(s);
 const street=u.streetName(s.x,s.z);
 assert.ok(street&&street!==s.label);
 assert.equal(c.caches.markSupply(s.district),street);
 assert.ok(w.claimed('tip:'+s.label));
 press(s);press(s);assert.ok(w.claimed(s.key));
 assert.ok(messages.at(-1).startsWith(street))
});
