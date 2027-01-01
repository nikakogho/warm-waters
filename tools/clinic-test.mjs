// The men and the records of West Clinic: real prompts and rooms, a post fixture for the soldiers.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {create} from '../src/ai/index.js';
import {look,hear} from '../src/ai/perception.js';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildClinic} from '../src/city/subsurface-clinic.js';
import {installClinic,clinicDetail} from '../src/city/clinic.js';
import {relayDetail} from '../src/city/relay.js';
import {installWar} from '../src/city/war.js';
import {PLACES} from '../src/city/war-plan.js';
import {createInteract} from '../src/player/interact.js';
import {installOccupation,districtAt} from '../src/city/occupation.js';
import {ledger} from '../src/city/progression.js';
import {warning} from '../src/ui/yard-map.js';

function rooms(){
 const c=new Colliders(),{clinic}=buildClinic(new Batch(),c,{ground:()=>36},{run(){},apron:()=>34.2,gate:()=>({}),legs:[]});
 const physics=new Physics();physics.build(c.build());return {clinic,physics}
}
const R=rooms();
function setup(saved,open=[]){
 const {clinic:s,physics}=R,{at}=s,bus=new Bus(),posts=[],reports=[],tips=[],ways=new Set(open);
 const uptown={survey:true,subsurface:{clinic:s},war:PLACES};
 const city={progression:ledger(),caches:{markSupply:d=>(tips.push(d),d)},tunnels:{isOpen:id=>ways.has(id)}};
 const p={pos:at(30,0),grounded:true,mode:'walk',alive:true,yaw:0,pitch:0,medkits:1,maxMedkits:3};
 let down=false;
 const g={THREE,bus,physics,world:{uptown,markers:{}},mission:{id:'stairs'},story:{roaming:true},player:p,
  input:{pressed:()=>false,down:()=>down},city,state:'playing',settings:{},
  ai:{enemies:posts,alert:'calm',
   debug:{t:1,search:{center:at(0,0),done:[]},paths:{cancel(){}},enter(e,state){e.state=state},bark(){}},
   placePost(m){const e={...m,actor:{},alive:true,state:'post',awareness:0,health:100,maxHealth:100,stim:at(0,0)};posts.push(e);return e}}};
 bus.on('city:fortAlarm',e=>reports.push(e));
 city.war=installWar(g);
 const interact=createInteract(g,p,{},{}),r=city.clinic=installClinic(g);
 r.restore(saved);interact.reset();bus.emit('reset');r.update(.05);
 const stand={ledger:at(4.5,-10.95),phone:at(-16.6,0),trolley:at(15.85,-6.2)};
 function aim(key,q=stand[key]){p.pos.copy(q);p.yaw=Math.atan2(q.x-s[key].x,q.z-s[key].z);interact.update(.13);return interact.current}
 function use(key,duration){const cur=aim(key);assert.equal(cur?.id,'clinic-'+key);down=true;interact.update(duration??cur.hold+.01);down=false;interact.update(.12)}
 return {g,s,city,at,bus,r,posts,reports,tips,aim,use,ways,p}
}

test('three men, fewer than at the Relay and no new kind; the ledger is copied by a full hold and pays once',()=>{
 const {city,at,r,posts,aim,use,tips,p}=setup();
 const relay=relayDetail({id:'x',at});
 assert.equal(posts.length,3);assert.ok(posts.length<relay.length);
 for(const m of clinicDetail(R.clinic))assert.ok(relay.some(q=>q.type===m.type),m.type);
 assert.ok(posts.every(e=>e.clinicGuard==='clinic'));
 assert.ok(r.restricted('clinic',at(1,2)));assert.ok(!r.restricted('clinic',at(1,2,10)));
 assert.equal(aim('ledger',at(4.5,-10.95,10)),null,'not from the street');assert.equal(r.target(),null);
 assert.equal(aim('ledger',at(-6,-8)),null);assert.match(r.target().label,/pass, or charges/);
 use('ledger',2.8);assert.equal(r.snapshot().copied,false);assert.equal(city.progression.xp,0);
 use('ledger');assert.equal(r.snapshot().copied,true);assert.equal(city.progression.xp,150);
 assert.equal(aim('ledger'),null);assert.equal(r.target(),null);
 const seen=city.war.snapshot().seen;assert.equal(seen.length,2);assert.deepEqual(seen.map(id=>id.split('-')[0]).sort(),['rustaveli','vera']);assert.deepEqual(tips,[]);
 assert.equal(posts.filter(e=>e.state==='search').length,0,'a photograph makes no noise');
 use('trolley');assert.equal(p.medkits,2);assert.equal(aim('trolley'),null);assert.match(r.locations[0].status,/copied/)
});
test('a full bag leaves the dressing; caches are named only when no site is left to find',()=>{
 const t=setup();t.p.medkits=3;assert.equal(t.aim('trolley'),null);
 for(const d of ['vera','rustaveli'])for(const q of t.city.war.list(d))t.city.war.know(q.id);
 t.use('ledger');assert.deepEqual(t.tips,['vera','rustaveli'])
});
test('a call takes 3.5 seconds, the telephone box stops it, and a breach draws only men who can come',()=>{
 let t=setup();
 t.bus.emit('ai:sighting',{enemyId:'clinic-hall'});t.r.update(3.4);assert.equal(t.reports.length,0);t.r.update(.2);
 assert.deepEqual(t.reports.map(q=>[q.id,q.district]),[['clinic','vera']]);
 t=setup();t.bus.emit('ai:sighting',{enemyId:'clinic-hall'});t.r.update(3);t.use('phone');t.r.update(2);assert.equal(t.reports.length,0);
 assert.ok(!t.posts.find(e=>e.type==='officer').curious);
 t=setup();t.bus.emit('city:tunnelOpen',{id:'clinic-blast',method:'blast'});t.r.update(.1);
 assert.deepEqual(t.posts.filter(e=>e.state==='search').map(e=>e.id).sort(),['clinic-hall','clinic-wards'],'the clerk is behind the closed doors');
 t=setup(undefined,['clinic-blast']);t.bus.emit('city:tunnelOpen',{id:'clinic-blast',method:'blast'});t.r.update(.1);
 assert.equal(t.posts.filter(e=>e.state==='search').length,2);assert.ok(t.posts.find(e=>e.type==='officer').state==='search')
});
test('state is saved and restored; older saves, other layouts and replays keep working',()=>{
 for(const old of [undefined,null,{},{guards:null},{copied:'yes',guards:{'clinic-hall':{hp:'x'},stranger:{hp:0}}}]){
  const t=setup(old);assert.equal(t.posts.length,3);const q=t.r.snapshot();assert.ok(!q.copied&&!q.muted&&!q.dressed)
 }
 const a=setup();a.use('phone');a.use('trolley');a.use('ledger');
 a.posts[0].alive=false;a.posts[0].state='dead';a.posts[1].health=31;
 const saved=JSON.parse(JSON.stringify(a.r.snapshot())),b=setup(saved);
 assert.deepEqual(b.posts.map(e=>e.id),['clinic-wards','clinic-records']);assert.equal(b.posts[0].health,31);
 for(const k of ['ledger','phone','trolley'])assert.equal(b.aim(k),null,k);
 const other=installClinic({city:{},world:{uptown:{}}});other.restore(saved);assert.deepEqual(other.snapshot(),saved);
 const replay=installClinic({replayId:'stairs',city:{},world:{uptown:{survey:true,subsurface:{clinic:R.clinic}}}});replay.restore(saved);assert.deepEqual(replay.snapshot(),saved);assert.equal(replay.target(),null)
});
test('a sighting below stays below until the caller is through',()=>{
 const {g,city,at,bus,r}=setup(),desk=city.occupation=installOccupation(g);
 assert.equal(districtAt(at(0,0),true),'vera');
 bus.emit('ai:sighting',{enemyId:'clinic-hall',target:at(5,2).toArray()});r.update(3.45);assert.equal(desk.heat,0);
 r.update(.1);assert.ok(desk.wanted)
});
test('live guards notice an unarmed intruder and his steps in the hall, but not a man on the pavement above',()=>{
 const {g,city,at}=setup();
 g.bus=new Bus();g.stats={};g.world.MAP={city:true};
 g.actors={spawn:()=>({root:new THREE.Group(),play(){},dispose(){}})};g.difficulty={enemyHealth:1,detection:1,presence:1};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};A.los=(a,b)=>g.physics.lineOfSight(a,b);A.t=12;
 const r=city.clinic=installClinic(g);r.update(.05);
 assert.equal(ai.enemies.length,3);assert.ok(ai.enemies.every(e=>e.streetPost&&e.clinicGuard==='clinic'));
 const e=ai.enemies.find(e=>e.id==='clinic-hall');
 Object.assign(A.P,{active:true,lit:-1,vis:1,hidden:false,carry:false,noise:0});
 const see=(x,z,h=0)=>{A.P.pos.copy(at(x,z,h));A.P.eye.copy(at(x,z,h+1.6));A.P.chest.copy(at(x,z,h+1.1));look(A,e,.1);return e.rate>0};
 assert.equal(see(5,1.9,10.5),false);assert.equal(see(4.5,-8),false);assert.equal(see(5,1.9),true);
 const quiet=()=>{e.awareness=0;e.state='post';A.t+=5};
 quiet();hear(A,at(12,1.9,10.5),16,'step');assert.ok(e.awareness===0&&e.state==='post','steps on the pavement');
 quiet();hear(A,at(9,1.9),16,'step');assert.ok(e.awareness>0||e.state!=='post','steps in the hall')
});
test('the map names the basement below and says nothing about it from the street',()=>{
 const {g,s}=setup();g.city.forts={sites:[],has:()=>false};g.world.uptown.forts=[];
 g.player.pos.copy(s.at(3,2));assert.equal(warning(g,g.player.pos.x,g.player.pos.z).label,'West Clinic');
 g.player.pos.y+=10;assert.equal(warning(g,g.player.pos.x,g.player.pos.z),undefined)
});
