import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {ledger} from '../src/city/progression.js';
import {installSpareKey} from '../src/city/spare-key.js';
import {transferLayout} from '../src/city/transfer.js';

function street(save){
 const survey=save?.survey??true,spots={},lines=[],actors=new Set();
 const court={id:'lermontovi',start:20,end:38,at:(d,m)=>new Vector3(m,8,-d),yaw:0};
 const progression=ledger();
 const player={alive:true,mode:'walk',grounded:true,pos:court.at(23,0),
  eye:()=>player.pos.clone().setY(9.6),addInteractable:i=>spots[i.id]=i};
 const g={player,bus:new Bus(),scene:new Scene(),story:{roaming:true},mission:{id:'stairs'},ai:{alert:'calm'},
  city:{progression,territories:{liberated:id=>id==='stairs'&&g.freed}},
  actors:{spawn(){const actor={root:new Group(),setWeaponVisible(){},clips:[],play(clip){this.clips.push(clip)},dispose(){actors.delete(this)}};
   actors.add(actor);return actor}},
  ui:{subtitle:(who,line)=>lines.push(line)},physics:{lineOfSight:()=>true},
  world:{uptown:{survey,courtyards:survey?[court]:[]}}};
 g.bus.onError=e=>assert.fail(e);
 const api=installSpareKey(g);
 g.bus.emit('reset');progression.restore(save?.progression);api.restore(save?.spareKey);
 const tick=()=>{api.update?.(.1);api.update?.(6)};
 const use=id=>{
  const q=spots[id];player.pos.copy(q.pos);player.pos.x=0;tick();
  assert.ok(q.enabled(),id);q.onUse()
 };
 const snapshot=()=>({...save,survey,checkpoint:{player:{},extra:{world:{}}},progression:progression.snapshot(),spareKey:api.snapshot()});
 return {api,g,spots,actors,lines,player,tick,use,snapshot,progression,ring:()=>g.scene.getObjectByName('Sololaki · Red thread')}
}
function throughCompact(s){
 const compact=street(transferLayout(s.snapshot()));
 compact.g.freed=true;compact.tick();
 assert.equal(compact.actors.size,0);assert.deepEqual(compact.spots,{});
 const next=street(transferLayout(compact.snapshot()));next.g.freed=true;next.tick();
 return next
}

test('The garden stays empty until Sololaki is liberated and Maia waits out danger',()=>{
 const s=street();s.tick();assert.deepEqual(s.api.locations,[]);assert.equal(s.actors.size,0);assert.equal(s.g.scene.children.length,0);
 s.g.freed=true;s.tick();assert.equal(s.actors.size,1);
 assert.match(s.api.locations[0].label,/Meet Maia/);
 const talk=s.spots['key-maia'];
 s.g.bus.emit('shot',{pos:s.player.pos});assert.ok(!talk.enabled());
 s.tick();s.tick();assert.ok(talk.enabled());
 s.g.city.chapters={running:true};assert.ok(!talk.enabled());
 s.g.city.chapters.running=false;s.use('key-maia');assert.match(s.api.locations[0].label,/Choose a hook/);
 s.g.ai.alert='combat';s.tick();assert.ok(!s.spots['keys:gate'].enabled());
 s.spots['keys:gate'].onUse();assert.equal(s.progression.xp,0)
});

for(const away of [3,12])test('Maia recovers on the same nine-second clock after '+away+' seconds away',()=>{
 const s=street();s.g.freed=true;s.use('key-maia');s.tick();
 const talk=s.spots['key-maia'],home=s.player.pos.clone();
 s.g.bus.emit('shot',{pos:home});s.api.update(1);
 s.g.bus.emit('explosion',{pos:home});
 assert.equal([...s.actors][0].clips.filter(c=>c==='panic').length,1);
 s.player.pos.z=300;s.api.update(1);assert.equal(s.actors.size,0);
 s.api.update(away-1);s.player.pos.copy(home);s.api.update(.25);
 const [maia]=s.actors;
 if(away===3){
  s.api.update(5.5);
  assert.deepEqual(maia.clips,['panic']);assert.ok(!talk.enabled());
  s.api.update(.25);
  assert.deepEqual(maia.clips,['panic','idle'])
 }else assert.deepEqual(maia.clips,['idle']);
 assert.ok(talk.enabled())
});

for(const outcome of ['gate','maia'])test('The '+outcome+' choice persists through Compact before and after hanging the keys',()=>{
 const first=street();first.g.freed=true;first.use('key-maia');
 assert.ok(!first.ring().visible);
 const s=throughCompact(first);s.use('keys:'+outcome);
 const ring=s.ring(),point=s.spots['keys:'+outcome].pos;
 assert.ok(ring.visible&&ring.position.x===point.x&&ring.position.z===point.z);
 assert.equal(s.progression.rep,1);assert.equal(s.progression.xp,45);
 s.spots['keys:'+(outcome==='maia'?'gate':'maia')].onUse();
 assert.equal(s.progression.xp,45);
 s.player.pos.z=300;s.tick();assert.ok(!ring.visible);assert.equal(s.actors.size,0);
 const reloaded=throughCompact(s);
 assert.ok(reloaded.ring().visible);assert.deepEqual(reloaded.ring().position,ring.position);
 assert.ok(!reloaded.spots['keys:gate'].enabled()&&!reloaded.spots['keys:maia'].enabled());
 reloaded.use('key-maia');
 assert.match(reloaded.lines.at(-1),outcome==='gate'?/third one turned/:/colour of the thread/);
 assert.equal(reloaded.progression.xp,45)
});

// node tools/spare-key-test.mjs --survey
if(process.argv.includes('--survey'))test('Both hooks face the real garden walk and Maia can see the approach',async()=>{
 const fs=await import('node:fs/promises');
 const {MeshBasicMaterial}=await import('three');
 const {Physics}=await import('../src/core/physics.js');
 const {Batch,Colliders}=await import('../src/world/batch.js');
 globalThis.fetch=async url=>new Response(await fs.readFile(url));
 const {buildSurvey}=await import('../src/city/survey.js');
 const material=new MeshBasicMaterial(),C=new Colliders(),ph=new Physics();
 const u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:material,cutout:material,farWall:material},new Scene());
 ph.build(C.build());
 const court=u.courtyards.find(q=>q.id==='lermontovi');
 const {g,spots,player}=street();
 g.world.uptown=u;g.freed=true;g.physics=ph;
 const api=installSpareKey(g);g.bus.emit('reset');
 const eye=d=>court.at(d,0,1.6);
 player.pos.copy(court.at(court.start,0));api.update(.1);
 const maia=spots['key-maia'].pos.clone();maia.y+=1.5;
 assert.ok(ph.lineOfSight(eye(court.start),maia));
 for(const [id,d] of [['gate',court.start],['maia',court.end]]){
  const q=spots['keys:'+id].pos.clone();q.y+=1;
  assert.ok(ph.lineOfSight(eye(d),q));
  assert.ok(u.navWhere(q.x,q.z))
 }
});
