import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Vector3} from 'three';
import {SITE} from '../src/city/key-site.js';
import {keyState} from '../src/city/key-state.js';
import {keyReview} from '../src/city/key-review.js';

function make(data={outcome:'keys',after:9}){
 const bus=new EventEmitter(),saved=[],lines=[],s=keyState(data);
 const ai={enemies:[],alert:'calm',placePost(spec){
  const actor={...spec,health:100,awareness:0,alive:true};
  this.enemies.push(actor);return actor
 },withdrawPost(e){this.enemies.splice(this.enemies.indexOf(e),1);return true},
 debug:{yields:{restorePrisoner(e){e.yielded=true;e.alive=false}}}};
 const g={city:{requestSave(){saved.push(keyState(s))}},bus,ai,player:{mode:'walk',pos:new Vector3()},
  weapons:{holstered:true},ui:{subtitle(...a){lines.push(a)}},
  world:{uptown:{survey:true},groundAt:()=>11},mission:{id:'stairs'},story:{roaming:true}};
 const at=([x,z])=>g.player.pos.set(x,11,z);
 at(SITE.contact);
 const review=keyReview(g,SITE,s);
 const tick=()=>review.update(.3);
 const accept=()=>{
  assert.equal(review.target().use(),true);
  tick();assert.equal(ai.enemies.length,1);
  return ai.enemies[0]
 };
 return {g,s,saved,lines,ai,bus,review,at,tick,accept}
}

test('Separate opt-in, only after departure, never active during a chapter or replay',()=>{
 const {g,s,ai,tick,review,at}=make({});
 assert.equal(review.location(),null);s.outcome='staff';s.after=7;
 assert.equal(review.target(),null);s.after=8;
 g.replayId='stairs';assert.equal(review.location(),null);g.replayId=null;
 at(SITE.commander);tick();assert.equal(ai.enemies.length,0);
 assert.equal(review.target().use(),false);at(SITE.contact);
 const offer=review.target();g.city.chapters={running:true};
 assert.equal(offer.use(),false);g.city.chapters.running=false;
 assert.ok(offer.use());assert.equal(offer.use(),false);
 g.city.chapters.running=true;tick();assert.equal(ai.enemies.length,0);
 g.city.chapters.running=false;tick();tick();assert.equal(ai.enemies.length,1)
});

for(const outcome of ['keys','staff','hearing','published'])test(outcome+' survives a public challenge and reload',()=>{
 const {g,ai,s,review,at,accept,saved}=make({outcome,after:12,dead:outcome==='published'});
 const e=accept();assert.equal(e.type,'officer');
 const action=review.target();
 assert.equal(action.use(),false);at(SITE.challenge);
 g.weapons.holstered=false;assert.equal(action.use(),false);g.weapons.holstered=true;
 ai.alert='combat';assert.equal(action.use(),false);ai.alert='calm';
 assert.equal(action.use(),true);assert.equal(action.use(),false);
 assert.equal(s.review.result,'challenged');assert.equal(saved.length,1);
 assert.equal(e.alive,true);assert.equal(s.outcome,outcome);
 const reload=make(saved[0]);reload.tick();
 assert.equal(reload.ai.enemies.length,0);assert.equal(reload.review.location(),null);
 assert.equal(reload.s.dead,outcome==='published')
});

test('Surrender is not a death. Save the actual position, require a tie and keep the seal after release',()=>{
 const a=make(),e=a.accept();
 e.pos.x+=3;e.alive=false;e.yielded=true;a.bus.emit('enemy:surrender',{enemy:e});
 assert.equal(a.review.target(),null);assert.equal(a.s.review.result,undefined);
 const b=make(a.saved.at(-1));b.tick();
 const actor=b.ai.enemies[0];assert.equal(actor.yielded,true);assert.deepEqual(actor.pos,e.pos);
 actor.tied=true;b.bus.emit('enemy:tied',{enemy:actor});
 actor.released=true;b.bus.emit('enemy:released',{enemy:actor});
 assert.equal(b.saved.length,1);assert.equal(b.s.review.result,'custody');
 const c=make(b.saved[0]);c.tick();assert.equal(c.ai.enemies.length,0)
});

test('Freed, wounded and off duty is not a duplicate. Only the active commander resolves the contract.',()=>{
 const f=make(),e=f.accept();
 e.yielded=true;e.alive=false;f.bus.emit('enemy:surrender',{enemy:e});
 e.yielded=false;e.alive=true;e.health=42;f.bus.emit('enemy:freed',{enemy:e});
 f.at([0,0]);f.tick();assert.equal(f.ai.enemies.length,0);
 f.at(SITE.challenge);f.tick();const returned=f.ai.enemies[0];
 assert.equal(returned.health,42);
 f.bus.emit('enemy:killed',{enemy:e,by:'player'});assert.equal(f.s.review.result,undefined);
 returned.alive=false;f.bus.emit('enemy:killed',{enemy:returned,by:'player'});
 assert.equal(f.s.review.result,'killed');assert.equal(f.s.outcome,'keys');
 const next=make(f.saved.at(-1));next.tick();assert.equal(next.ai.enemies.length,0)
});

test('Shooting a prisoner voids the contract',()=>{
 const f=make(),e=f.accept();e.alive=false;
 f.bus.emit('enemy:killed',{enemy:e,by:'player',surrendered:true});
 assert.equal(f.s.review.result,'failed');assert.equal(f.review.target(),null)
});

test('Sokolov remembers each deal and the death of his son separately',()=>{
 const keys=new Set();
 for(const outcome of ['keys','staff','hearing','published','dead']){
  const {lines,at,accept,tick}=make({after:10,outcome:outcome==='dead'?'published':outcome,dead:outcome==='dead'});
  accept();at(SITE.commander);tick();tick();
  const greeting=lines.filter(([name])=>name==='Col. Sokolov');
  assert.equal(greeting.length,1);keys.add(greeting[0][1])
 }
 assert.equal(keys.size,5)
})
