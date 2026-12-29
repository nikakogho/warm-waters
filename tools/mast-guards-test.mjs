import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {look,hear} from '../src/ai/perception.js';
import {mastSite} from '../src/city/mast-site.js';
import {installMastGuards} from '../src/city/mast-guards.js';

function setup(){
 const mast=mastSite(),pos=new Vector3(),enemies=[],search=[],bus=new Bus();
 const ai={enemies,placePost(s){
  const e={...s,actor:{},streetPost:true,alive:true,state:'post',health:100,armor:60,
   eye:s.pos.clone().add(new Vector3(0,1.65,0)),lastSeen:-99,awareness:0,calmT:5,stim:new Vector3()};
  enemies.push(e);return e
 },withdrawPost(e){enemies.splice(enemies.indexOf(e),1);return true},
 challengePost(id,at){search.push({id,at})}};
 const g={world:{uptown:{mast}},bus,ai,story:{roaming:true},mission:{id:'stairs'},
  physics:{lineOfSight:()=>false},city:{},player:{pos,tagged:[],eye:()=>pos},weapons:{holstered:true}};
 const guards=installMastGuards(g);
 g.city.chapters={mast:{guards}};
 function visit(x,z,running=false,done=false){pos.copy(mast.at(x,z));guards.update(1,running,done)}
 return {g,mast,guards,visit,enemies,search,find:id=>enemies.find(e=>e.id==='mast-'+id)}
}

test('Pre-mission scouting and post-extraction visits share casualties, surrenders, armour and intel',()=>{
 const {guards,visit,g,enemies,find}=setup();
 guards.update(1,false,false);assert.equal(enemies.length,0);
 visit(65,89);assert.equal(enemies.length,9);
 assert.equal(guards.specs.length,15);
 assert.equal(guards.specs.filter(s=>s.type==='officer').length,2);
 assert.equal(guards.specs.filter(s=>s.type==='heavy').length,2);
 for(const s of guards.specs)for(const v of [s.pos,...s.patrol])assert.ok(g.world.uptown.mast.inside(v.x,v.z));
 const heavy=find('tower'),officer=find('watch'),path=find('path');
 heavy.armor=0;heavy.health=23;heavy.tagged=true;
 path.alive=false;g.bus.emit('enemy:killed',{enemy:path});
 officer.alive=false;officer.yielded=true;g.bus.emit('enemy:surrender',{enemy:officer});
 const copy=setup();
 copy.guards.restore(JSON.parse(JSON.stringify(guards.snapshot())));copy.guards.reset();
 copy.visit(0,11,true);
 assert.equal(copy.enemies.length,7);
 assert.equal(copy.find('path'),undefined);assert.equal(copy.find('watch'),undefined);
 assert.equal(copy.find('tower').armor,0);assert.equal(copy.find('tower').health,23);
 assert.equal(copy.g.player.tagged[0],copy.find('tower'));
 copy.find('tower').tagged=false;
 copy.visit(-316,26,true);assert.equal(copy.enemies.length,6);
 copy.visit(-316,26,false,true);assert.equal(copy.enemies.length,6);
 copy.visit(1000,1000,false,true);assert.equal(copy.enemies.length,0);
 copy.visit(0,11,false,true);assert.equal(copy.enemies.length,7);
 assert.equal(copy.find('tower').health,23);assert.equal(copy.find('watch'),undefined);
 officer.alive=true;officer.yielded=false;g.bus.emit('enemy:freed',{enemy:officer});
 assert.equal(guards.snapshot()[officer.id].hp,officer.health)
});

test('No holster immunity in the yards, no sight through cover, footsteps only alert military posts',()=>{
 const {g,visit,guards,find,mast,enemies}=setup();
 visit(65,89);
 assert.equal(guards.restricted(g.player.pos),false);
 assert.ok(guards.restricted(mast.at(-316,26)));
 const e=find('watch'),p=mast.at(17,14),v=new Vector3();
 const P={active:true,pos:p,vis:1,eye:p.clone().setY(p.y+1.65),chest:p.clone().setY(p.y+1),vel:v};
 const other={...e,mastGuard:false};
 const A={P,ctx:g,t:4,running:true,D:{detection:1},bodies:[],enemies:[e,other],apart:()=>false,los:()=>false};
 look(A,e,.12);assert.equal(e.rate,0);
 A.los=()=>true;
 look(A,e,.12);assert.ok(e.rate>0);
 look(A,other,.12);assert.equal(other.rate,0);
 const before=e.awareness;
 hear(A,p,20,'footstep');
 assert.ok(e.awareness>before);assert.equal(other.awareness,0);
 assert.equal(enemies.length,9)
});

test('Alarm draws a local patrol towards a report without replacing casualties or revealing current player position',()=>{
 const {guards,mast,visit,enemies,search,find}=setup();
 visit(-145,14,true);
 find('gate').alive=false;
 const report=mast.at(4,8);
 guards.signal(report,mast.at(14,18));
 assert.ok(search.length>0&&search.length<=2);
 for(const {id,at} of search){
  const e=enemies.find(q=>q.id===id);
  assert.ok(e.alive&&e.pos.distanceTo(report)<90);assert.deepEqual(at,report)
 }
});
