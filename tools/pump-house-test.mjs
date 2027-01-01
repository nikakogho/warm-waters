// The men, the water and the records of the Betlemi Pump House: real prompts and room, a post fixture for the soldiers.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {create} from '../src/ai/index.js';
import {look,hear} from '../src/ai/perception.js';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildPump} from '../src/city/subsurface-pump.js';
import {installPumpHouse,pumpDetail,DRAIN,DRY,FILL,WADE} from '../src/city/pump-house.js';
import {clinicDetail} from '../src/city/clinic.js';
import {installWar} from '../src/city/war.js';
import {PLACES} from '../src/city/war-plan.js';
import {createInteract} from '../src/player/interact.js';
import {installOccupation,districtAt} from '../src/city/occupation.js';
import {installTrespass} from '../src/city/trespass.js';
import {ledger} from '../src/city/progression.js';
import {warning} from '../src/ui/yard-map.js';

const R=(()=>{
 const c=new Colliders(),shut={pos:new THREE.Vector3(-485,4.2,-184),open:null,setOpen(v){this.open=v}},land=(x,z,y)=>({x,z,y,ports:[]});
 const {pump,bind}=buildPump(new Batch(),c,{ground:()=>11},{run(){},apron:()=>10.9,gate:()=>({door:shut}),legs:[],room:land,passage(){}},6.6);
 const physics=new Physics();physics.build(c.build());bind({scene:new THREE.Scene(),physics});return {pump,physics,shut}
})();
function setup(saved,{cups=false}={}){
 const {pump:s,physics}=R,{at}=s,bus=new Bus(),posts=[],reports=[],toasts=[];let runs=null;
 const uptown={survey:true,subsurface:{pump:s},war:PLACES},done=new Set(cups?['cups']:[]);
 const city={progression:ledger(),caches:{markSupply:d=>d},chapters:{finished:id=>done.has(id)}};
 const p={pos:at(30,0),grounded:true,mode:'walk',alive:true,yaw:0,pitch:0};
 let down=false;
 const g={THREE,bus,physics,world:{uptown,markers:{}},mission:{id:'stairs'},story:{roaming:true},player:p,ui:{toast:t=>toasts.push(t)},
  input:{pressed:()=>false,down:()=>down},city,state:'playing',settings:{},
  ai:{enemies:posts,alert:'calm',
   debug:{t:1,search:{center:at(0,0),done:[]},paths:{cancel(){}},enter(e,state){e.state=state},bark(){}},
   placePost(m){const e={...m,actor:{},alive:true,state:'post',awareness:0,health:100,maxHealth:100,stim:at(0,0),pos:m.pos.clone()};posts.push(e);return e}}};
 s.run=v=>{runs=v};
 bus.on('city:fortAlarm',e=>reports.push(e));
 city.war=installWar(g);
 const interact=createInteract(g,p,{},{}),r=city.pumpHouse=installPumpHouse(g);
 r.restore(saved);interact.reset();bus.emit('reset');r.update(.05);
 const stand={wheel:at(-14.3,3.7),phone:at(-14.8,-6),register:at(13.7,8.5)};
 function aim(key,q=stand[key]){p.pos.copy(q);p.yaw=Math.atan2(q.x-s[key].x,q.z-s[key].z);interact.update(.13);return interact.current}
 function use(key,duration){const cur=aim(key);assert.equal(cur?.id,'pump-'+key);down=true;interact.update(duration??cur.hold+.01);down=false;interact.update(.12)}
 const post=id=>posts.find(e=>e.id==='pump-'+id);
 return {g,s,city,at,bus,r,posts,post,reports,toasts,aim,use,p,done,get runs(){return runs}}
}

test('three men of the clinic’s kinds; the register is a full hold, pays once, marks Sololaki and opens the tap',()=>{
 const t=setup(),{city,at,r,posts,aim,use}=t;
 assert.deepEqual(posts.map(e=>e.type).sort(),clinicDetail({id:'x',at}).map(e=>e.type).sort());
 assert.ok(posts.every(e=>e.pumpGuard==='pump'));assert.equal(districtAt(at(0,0),true),'stairs');
 assert.ok(r.restricted('pump',at(1,2)));assert.ok(!r.restricted('pump',at(1,2,8)));
 assert.equal(aim('register',at(13.7,8.5,8)),null,'not from the street');assert.equal(r.target(),null);assert.equal(t.runs,false);
 use('register',2.8);assert.equal(r.snapshot().main,false);
 use('register');assert.equal(r.snapshot().main,true);assert.equal(city.progression.xp,150);assert.equal(aim('register'),null);
 const seen=city.war.snapshot().seen;assert.equal(seen.length,2);assert.ok(seen.every(id=>id.startsWith('stairs')),seen.join());
 r.update(.05);assert.equal(t.runs,true);assert.match(r.locations[0].status,/running/);
 assert.equal(posts.filter(e=>e.state==='search'||e.curious).length,0,'the register is quiet')
});
test('the wheel drains the culvert, the needle sends the hall man, the water comes back',()=>{
 const t=setup(),{r,s,at}=t,floor=()=>R.physics.groundAt(s.x,s.z+5.95,s.y+1.2).surface,run=n=>{for(let i=0;i<n*10;i++)r.update(.1)};
 assert.equal(floor(),'water');t.use('wheel');assert.equal(t.aim('wheel'),null);
 run(1);assert.equal(t.posts.filter(e=>e.curious).length,0);
 run(DRAIN);assert.equal(r.level,0);assert.equal(floor(),'stone');
 assert.deepEqual(t.posts.filter(e=>e.curious).map(e=>e.id),['pump-hall']);assert.ok(t.post('hall').stim.distanceTo(at(13.7,-3))<.01);
 run(DRY-3);assert.equal(r.level,0);run(FILL+4);assert.equal(r.level,1);assert.equal(floor(),'water');assert.ok(t.aim('wheel'),'and can be drained again');
 // the hall man is down: the man on the pipe walk goes; a man already searching is not called off
 const b=setup();b.post('hall').alive=false;b.use('wheel');for(let i=0;i<60;i++)b.r.update(.1);assert.ok(b.post('mains').curious);
 const d=setup();for(const e of d.posts)e.state='combat';d.use('wheel');for(let i=0;i<60;i++)d.r.update(.1);assert.equal(d.posts.filter(e=>e.curious).length,0)
});
test('steps are loud only in the water of the culvert',()=>{
 const t=setup(),heard=[];t.p.makeNoise=(...a)=>heard.push(a);const step=(x,z,surface)=>{t.p.pos.copy(t.at(x,z));t.bus.emit('player:step',{surface})};
 step(0,5.95,'stone');step(0,2.6,'water');assert.equal(heard.length,0);step(0,5.95,'water');assert.deepEqual(heard,[[WADE,'wading step']])
});
test('in a search two men look into the culvert, one from either end, and a single man takes the ends in turn',()=>{
 const t=setup(),{r,s,at}=t,run=n=>{for(let i=0;i<n*10;i++)r.update(.1)};
 run(2);assert.equal(r.watchers.length,0);
 for(const e of t.posts)e.state='search';t.g.ai.debug.search.center=at(4,2);run(.5);
 const sent=t.posts.filter(e=>e.curious);assert.equal(sent.length,2);
 assert.deepEqual(new Set(sent.map(e=>e.stim.x)),new Set(s.ends.map(q=>q.x)));
 const e=sent[0],i=s.ends.findIndex(q=>q.x===e.stim.x);e.pos.copy(s.ends[i]);e.curious=false;e.phase='look';run(.5);
 assert.ok(Math.abs(Math.sin(e.baseYaw)-(i?1:-1))<.02,'he looks along the culvert');assert.ok(e.wait>=3);
 const b=setup(),only=b.post('office');b.post('hall').alive=b.post('mains').alive=false;only.state='search';b.g.ai.debug.search.center=at(4,2);
 const ways=[];for(let k=0;k<2;k++){for(let i=0;i<10;i++)b.r.update(.1);ways.push(only.stim.x);only.curious=false;for(let i=0;i<160;i++)b.r.update(.1)}
 assert.notEqual(ways[0],ways[1]);
 const d=setup();for(const e of d.posts)e.state='search';d.g.ai.debug.search.center=at(4,2,9);for(let i=0;i<10;i++)d.r.update(.1);assert.equal(d.r.watchers.length,0,'a search on the street is not theirs')
});
test('a call takes 3.5 seconds and a cut line stops it',()=>{
 let t=setup();
 t.bus.emit('ai:sighting',{enemyId:'pump-hall'});t.r.update(3.4);assert.equal(t.reports.length,0);t.r.update(.2);
 assert.deepEqual(t.reports.map(q=>[q.id,q.district]),[['pump','stairs']]);
 t=setup();t.bus.emit('ai:sighting',{enemyId:'pump-hall'});t.r.update(3);t.use('phone');t.r.update(2);assert.equal(t.reports.length,0);
 assert.equal(t.posts.filter(e=>e.state==='search').length,1,'one man comes to the box')
});
test('the shutter waits for Two Cups and never closes on a man',()=>{
 const t=setup();assert.equal(R.shut.open,false);t.done.add('cups');t.r.update(.1);assert.equal(R.shut.open,true);
 assert.equal(setup(undefined,{cups:true})&&R.shut.open,true);
 const b=setup();b.done.clear();b.p.pos.copy(R.shut.pos);R.shut.open=null;b.r.restore();b.r.update(.1);assert.equal(R.shut.open,null);b.p.pos.x+=3;b.r.update(.1);assert.equal(R.shut.open,false)
});
test('state is saved and restored, dry or wet; older saves, other layouts and replays keep working',()=>{
 for(const old of [undefined,null,{},{guards:null},{main:'yes',guards:{'pump-hall':{hp:'x'},stranger:{hp:0}}}]){
  const t=setup(old);assert.equal(t.posts.length,3);const q=t.r.snapshot();assert.ok(!q.main&&!q.muted);assert.equal(t.r.level,1)
 }
 const a=setup();a.use('phone');a.use('register');a.use('wheel');for(let i=0;i<60;i++)a.r.update(.1);assert.equal(a.r.level,0);
 a.post('hall').alive=false;a.post('hall').state='dead';a.post('mains').health=31;
 const saved=JSON.parse(JSON.stringify(a.r.snapshot())),b=setup(saved);
 assert.deepEqual(b.posts.map(e=>e.id),['pump-mains','pump-office']);assert.equal(b.posts[0].health,31);
 assert.equal(b.r.level,1);assert.equal(R.physics.groundAt(b.s.x,b.s.z+5.95,b.s.y+1.2).surface,'water');
 for(const k of ['phone','register'])assert.equal(b.aim(k),null,k);assert.ok(b.aim('wheel'));assert.equal(b.runs,true);
 const other=installPumpHouse({city:{},world:{uptown:{}}});other.restore(saved);assert.deepEqual(other.snapshot(),saved);
 const replay=installPumpHouse({replayId:'stairs',city:{},world:{uptown:{survey:true,subsurface:{pump:R.pump}}}});replay.restore(saved);assert.deepEqual(replay.snapshot(),saved);assert.equal(replay.target(),null)
});
test('a sighting below stays below until the caller is through',()=>{
 const {g,city,at,bus,r}=setup(),desk=city.occupation=installOccupation(g);
 bus.emit('ai:sighting',{enemyId:'pump-hall',target:at(5,2).toArray()});r.update(3.45);assert.equal(desk.heat,0);
 r.update(.1);assert.ok(desk.wanted)
});
function live(){
 const t=setup(),{g,city,at}=t;
 g.bus=new Bus();g.stats={};g.world.MAP={city:true};
 g.actors={spawn:()=>({root:new THREE.Group(),play(){},dispose(){}})};g.difficulty={enemyHealth:1,detection:1,presence:1};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};A.los=(a,b)=>g.physics.lineOfSight(a,b);A.t=12;
 const r=city.pumpHouse=installPumpHouse(g);r.update(.05);
 Object.assign(A.P,{active:true,lit:-1,vis:1,hidden:false,carry:false,noise:0});
 return {...t,ai,A,r,put(e,x,z,yaw){e.pos.copy(at(x,z));e.eye.copy(at(x,z,1.64));e.yaw=yaw;e.awareness=0;e.state='post';A.t+=5}}
}
test('live guards know the house from the street above, wading is heard close by, and the middle of the culvert is out of sight from the hall',()=>{
 const {ai,A,at,put}=live();assert.equal(ai.enemies.length,3);assert.ok(ai.enemies.every(e=>e.streetPost&&e.pumpGuard==='pump'));
 const e=ai.enemies.find(e=>e.id==='pump-hall'),E=-Math.PI/2,W=Math.PI/2;
 const see=(x,z,h=0,low=false)=>{A.P.pos.copy(at(x,z,h));A.P.eye.copy(at(x,z,h+(low?1:1.6)));A.P.chest.copy(at(x,z,h+(low?.65:1.1)));look(A,e,.1);return e.rate>0};
 put(e,-5,2.6,E);assert.equal(see(5,2.6,8.5),false);assert.equal(see(5,2.6),true);assert.equal(see(-1,5.95,0,true),false);
 put(e,-5,2.6,E);hear(A,at(0,2.6,8.5),16,'step');assert.equal(e.awareness,0,'steps on the pavement');
 // through the brick: a step on dry stone never, wading when he passes, not when he is at the far end of his round
 put(e,-2,2.6,E);hear(A,at(-2,5.95),2.2,'step');assert.equal(e.awareness,0);
 put(e,8,2.6,E);hear(A,at(-2,5.95),WADE,'wading step');assert.equal(e.awareness,0);
 put(e,-2,2.6,E);let n=0;while(e.awareness<.35&&n<9){n++;A.t+=1.2;hear(A,at(-2,5.95),WADE,'wading step')}
 console.log('wading steps beside him before he turns: '+n);assert.ok(n>=2&&n<=6);
 // looking in from the ends: the near metres are seen, the middle is not
 for(const [x,yaw,close] of [[-9.8,E,-7],[7.5,W,5]]){put(e,x,5.95,yaw);assert.equal(see(close,5.95,0,true),true,'near '+x);put(e,x,5.95,yaw);assert.equal(see(-1.2,5.95,0,true),false,'middle from '+x)}
});
test('the house is no place where a civilian is shouted at first, and handling its machinery is a hostile act',()=>{
 const {g,ai,A,at,city,bus}=live();const t=installTrespass(g);city.trespass=t;
 const e=ai.enemies[0];g.player.pos.copy(at(0,2.6));assert.equal(t.passes(e),false);
 assert.ok(!t.meet?.(e)||t.meet(e)===false)
});
test('the map names the house below and says nothing about it from the street',()=>{
 const {g,s}=setup();g.city.forts={sites:[],has:()=>false};g.world.uptown.forts=[];
 g.player.pos.copy(s.at(3,2));assert.equal(warning(g,g.player.pos.x,g.player.pos.z).label,'Betlemi Pump House');
 g.player.pos.y+=8.5;assert.equal(warning(g,g.player.pos.x,g.player.pos.z),undefined)
});
