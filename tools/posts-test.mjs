import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {look} from '../src/ai/perception.js';
import {installPosts} from '../src/city/posts.js';

function fixture(pos=new Vector3()){
 const g={bus:new Bus(),state:'playing',mission:{id:'baths'},stats:{},
  difficulty:{enemyHealth:1,detection:1,comms:.5},
  player:{pos,tagged:[],eye(){return this.pos.clone().setY(11.6)}},
  world:{MAP:{city:true},groundAt:()=>10,markers:{alarms:[]}},physics:{lineOfSight:()=>true},
  actors:{spawn:()=>({root:{position:new Vector3(),rotation:{y:0}}})},
  city:{occupation:{wanted:false}}};
 g.bus.onError=e=>{throw Error(e)};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};
 const posts=installPosts(g);
 g.bus.emit('reset');posts.update(.1);
 return {g,ai,A,posts}
}
test('ten real riflemen at five stations, no XP farming or mandatory casualties',()=>{
 const {g,ai,A}=fixture();
 assert.equal(ai.enemies.length,10);
 assert.equal(ai.enemies.filter(e=>e.route.length===2).length,5);
 assert.ok(ai.enemies.every(e=>e.streetPost&&e.reinf&&e.alive));
 const soldier=A.make({type:'rifleman',id:'guard'},new Vector3());
 let clears=0;g.bus.on('outpost:cleared',()=>clears++);
 A.checkCleared();assert.equal(clears,0);
 ai.kill(soldier,{by:'player',weapon:'ak'});
 assert.equal(clears,1);assert.equal(A.alive,10)
});
test('posts do not materialize near an old save or while in sight',()=>{
 const {g,ai,posts}=fixture(new Vector3(-308,10,-407));
 assert.ok(!ai.enemies.some(e=>e.id==='post-parliament'));
 g.player.pos.x+=32;posts.update(2);
 assert.ok(!ai.enemies.some(e=>e.id==='post-parliament'));
 g.physics.lineOfSight=()=>false;posts.update(2);
 assert.ok(ai.enemies.some(e=>e.id==='post-parliament'))
});
test('street casualties, health and tags persist over handover and deserialize',()=>{
 const {ai,g,A,posts}=fixture();
 const [a,b]=ai.enemies;
 ai.kill(a,{by:'player',weapon:'ak'});b.health=13;b.tagged=true;
 const save=JSON.parse(JSON.stringify(posts.snapshot()));
 for(const restore of [false,true]){
  A.enemies.length=0;A.alive=0;
  if(restore)posts.restore(save);
  g.bus.emit('reset');posts.update(.1);
  assert.equal(ai.enemies.length,9);
  assert.ok(!ai.enemies.some(e=>e.id===a.id));
  const q=ai.enemies.find(e=>e.id===b.id);
  assert.ok(q.tagged&&q.health===13&&q.route.length===2)
 }
});
test('civilian traffic passes until a witnessed weapon report, then line of sight is required',()=>{
 const {g,ai,A}=fixture(),e=ai.enemies[0],p=A.P;
 A.t=5;p.active=true;p.pos.copy(e.pos).add(new Vector3(2,0,0));
 p.eye.copy(p.pos).setY(11.6);p.chest.copy(p.pos).setY(11);
 ai.noise(p.pos,30,'engine');ai.noise(p.pos,30,'step');
 look(A,e,.2);assert.equal(e.awareness,0);
 g.city.occupation.wanted=true;
 g.bus.emit('city:brandish',{observer:e.id,pos:p.pos});
 assert.equal(e.state,'search');assert.equal(ai.enemies[1].state,'search');
 assert.equal(ai.enemies[2].state,'post');
 g.physics.lineOfSight=()=>false;
 look(A,e,.2);assert.equal(e.sees,0);
 g.physics.lineOfSight=()=>true;
 for(let i=0;i<5;i++)look(A,e,.2);
 assert.ok(e.sees>0);assert.equal(e.state,'combat')
});

test('occupation detects open carry at Parliament only after grace and clear sight',async()=>{
 const {installOccupation}=await import('../src/city/occupation.js');
 const {g,ai}=fixture();
 const e=ai.enemies.find(e=>e.id==='post-parliament');
 Object.assign(g.player,{alive:true,mode:'walk',visibility:1});
 g.player.pos.copy(e.pos).add(new Vector3(7,0,0));
 g.weapons={holstered:true};
 const desk=g.city.occupation=installOccupation(g);
 const advance=n=>{for(let i=0;i<n;i++)desk.update(.25)};
 advance(12);
 assert.equal(desk.heat,0);
 g.weapons.holstered=false;g.physics.lineOfSight=()=>false;
 advance(12);
 assert.equal(desk.heat,0);
 g.physics.lineOfSight=()=>true;advance(7);
 assert.equal(desk.heat,0);
 advance(3);
 assert.ok(desk.heat>0);assert.equal(e.state,'search')
});
