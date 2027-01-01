import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildWing} from '../src/city/prison-hall.js';
import {buildAnnex} from '../src/city/site-architecture.js';
import {yard} from '../src/city/prison-yard.js';
import {installPrisons} from '../src/city/prisons.js';
import {PA_LOCAL,PA_COOLDOWN,PA_FOCUS,PA_HOLD} from '../src/city/prison-pa.js';
import {createInteract} from '../src/player/interact.js';
import {ledger} from '../src/city/progression.js';
import {create as createAI} from '../src/ai/index.js';
import {thinkCalm} from '../src/ai/calm.js';
import {yawTo,wrap} from '../src/ai/types.js';

const DISTRICTS=['baths','stairs','liberty','rustaveli','vera','mast'];

function fixture(district='vera',saved=null){
 const at=(x,z,y=0)=>new THREE.Vector3(x,y,z);
 const site={id:district,district,x:0,y:0,z:0,yaw:0,at,local:(x,z)=>[x,z],
  showYardKeys:q=>site.keysShown=q,inside:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=32};
 const b=new Batch(),C=new Colliders();
 b.at(0,0,0,0,()=>{yard(b,C,site);buildWing(b,C,site);buildAnnex(b,C,site,'prison')});
 const physics=new Physics();physics.build(C.build());
 const alarms=[],fortAlarms=[],noises=[],sounds=[],toasts=[],subtitles=[],challenges=[],enemies=[],bus=new Bus();
 bus.on('city:prisonAlarm',e=>alarms.push(e));
 bus.on('city:fortAlarm',e=>fortAlarms.push(e));
 const city={progression:ledger(),war:{list:()=>[{id:'depot',label:'Depot'}],known:()=>false,know(){}}};
 const player={mode:'walk',pos:at(0,40),alive:true,pitch:0,yaw:0,grounded:true};
 let down=false;
 const g={THREE,physics,city,bus,player,state:'playing',story:{roaming:true},mission:{id:'stairs'},
  input:{down:()=>down,pressed:()=>false},settings:{},
  ui:{toast:(t,k)=>toasts.push({t,k}),subtitle:(s,t,d)=>subtitles.push({s,t,d})},
  audio:{playAt:(name,pos,opts)=>sounds.push({name,pos:pos.clone(),opts})},
  ai:{
   noise:(pos,radius,kind)=>noises.push({pos:pos.clone(),radius,kind}),
   debug:{
    search:{center:at(0,0),done:[]},
    enter(e,state){
     e.state=state;
     if(state==='search')challenges.push({id:e.id,center:this.search.center.clone()})
    },
    paths:{cancel(){}},
    bark(){}
   },
   alert:'calm',enemies,
   placePost(m){
    const e={...m,state:'post',postYaw:m.yaw,faceYaw:m.yaw,stim:at(0,0),actor:{},awareness:0,
     home:m.pos.clone(),eye:m.pos.clone().setY(m.pos.y+1.64),alive:true,health:100,maxHealth:100};
    enemies.push(e);return e
   }
  },
  world:{markers:{},materials:{opaque:new THREE.MeshBasicMaterial()},groundAt:()=>0,
   uptown:{survey:true,prisons:[site]}},
  scene:new THREE.Scene(),
  actors:{spawn:()=>({root:new THREE.Group(),play(){},setWeaponVisible(){},setMove(){},dispose(){}})},
  nav:{path:()=>[]}
 };
 const interact=createInteract(g,player,{},{});
 const api=city.prisons=installPrisons(g);
 api.restore(saved);interact.reset();bus.emit('reset');api.update(.05);
 function lookAt(key,x,z){
  player.pos.copy(at(x,z));
  const q=site[key];
  player.yaw=Math.atan2(x-q.x,z-q.z);
  interact.update(.1);
  return interact.current
 }
 function holdUse(key,x,z,expected){
  const cur=lookAt(key,x,z);
  assert.equal(cur?.id,site.id+'-'+key);
  assert.equal(cur.deny,null);
  assert.equal(cur.hold,expected);
  down=true;interact.update(expected-.01);assert.ok(interact.current);
  interact.update(.02);down=false;interact.update(.1);
  assert.equal(player.lastInteract.id,cur.id)
 }
 return {g,site,api,physics,interact,lookAt,holdUse,alarms,fortAlarms,noises,sounds,toasts,subtitles,challenges,player,
  enemy:role=>enemies.find(e=>e.id==='prison-'+district+'-'+role),
  state:()=>api.snapshot().sites[site.id]}
}

test('PA console is reachable, unobstructed, and prompt-clear across all 6 Full-scale prisons',()=>{
 for(const district of DISTRICTS){
  const f=fixture(district);
  const stand=f.site.at(PA_LOCAL[0],PA_LOCAL[1]-1.1);
  const hit=f.physics.depenetrate(stand.clone().setY(.02),.36,1.85);
  assert.ok(!hit.wall&&!hit.ceil,district+' PA stand blocked');
  const cur=f.lookAt('pa',PA_LOCAL[0],PA_LOCAL[1]-1.1);
  assert.equal(cur?.id,district+'-pa',district+' prompt mismatch');
  assert.equal(cur.hold,PA_HOLD);
  assert.equal(cur.text,'Trigger yard PA muster · Draw tower & patrol focus');
  assert.equal(cur.deny,null);
  // Well clear of existing yard prompts
  for(const other of ['keys','bell','fuse'])assert.ok(f.site.pa.distanceTo(f.site[other])>10,district+' '+other)
 }
});

test('PA muster emits gate noise, draws patrols, turns both tower snipers for 25s, cools down 60s, and respects power cut',()=>{
 const f=fixture('vera');
 const front=f.enemy('front'),rear=f.enemy('rear');
 const frontOrig=front.postYaw,rearOrig=rear.postYaw;
 f.holdUse('pa',PA_LOCAL[0],PA_LOCAL[1]-1.1,PA_HOLD);

 // Noise & audio at main gate / horn (no looping 'siren')
 assert.equal(f.noises.length,1);
 assert.equal(f.noises[0].kind,'pa');
 assert.ok(f.noises[0].pos.distanceTo(f.site.exit)<.01);
 assert.ok(f.sounds.some(s=>s.name==='siren_down'));
 assert.ok(!f.sounds.some(s=>s.name==='siren'));
 assert.ok(f.toasts.some(m=>m.t==='PA broadcast · Guards & tower snipers turning to main gate'));
 assert.ok(f.subtitles.some(m=>m.t==='PA broadcast · Guards & tower snipers turning to main gate'));

 // Ground patrols challenged to main gate (3 non-snipers)
 assert.equal(f.challenges.length,3);
 for(const c of f.challenges){
  assert.ok(!c.id.endsWith('-front')&&!c.id.endsWith('-rear'));
  assert.ok(c.center.distanceTo(f.site.exit)<.01)
 }

 // Both elevated tower snipers turned to watch the main gate
 const wantFront=yawTo(front.pos,f.site.exit),wantRear=yawTo(rear.pos,f.site.exit);
 assert.ok(Math.abs(wrap(front.faceYaw-wantFront))<1e-4);
 assert.ok(Math.abs(wrap(rear.faceYaw-wantRear))<1e-4);
 assert.ok(front.turnT>=PA_FOCUS-.1&&rear.turnT>=PA_FOCUS-.1);

 // Local 60s cooldown denies immediate reuse
 const cooling=f.lookAt('pa',PA_LOCAL[0],PA_LOCAL[1]-1.1);
 assert.equal(cooling?.id,'vera-pa');
 assert.match(cooling.deny,/^PA resetting · 60 s$/);
 assert.equal(f.api.pa.trigger(f.site),false);

 // Tower focus persists midway, releases immediately if a sniper enters combat
 f.api.update(10);
 assert.ok(Math.abs(wrap(front.faceYaw-wantFront))<1e-4);
 assert.ok(Math.abs(wrap(rear.faceYaw-wantRear))<1e-4);
 front.state='combat';
 f.api.update(.1);
 assert.equal(front.turnT,0);
 assert.equal(f.api.guards.focused(front.id),null);
 assert.ok(f.api.guards.focused(rear.id));

 // Remaining tower focus expires after 25s total and restores postYaw
 f.api.update(16);
 assert.equal(f.api.guards.focused(rear.id),null);
 assert.equal(rear.turnT,0);
 assert.ok(Math.abs(wrap(rear.faceYaw-rearOrig))<1e-4);

 // After full 60s cooldown, PA is ready again until yard power (fuse) is cut
 f.api.update(PA_COOLDOWN);
 const ready=f.lookAt('pa',PA_LOCAL[0],PA_LOCAL[1]-1.1);
 assert.equal(ready?.deny,null);

 // Cutting fuse denies PA with 'Yard power cut'
 f.holdUse('fuse',-20.15,4,1.3);
 const denied=f.lookAt('pa',PA_LOCAL[0],PA_LOCAL[1]-1.1);
 assert.equal(denied?.id,'vera-pa');
 assert.equal(denied.deny,'Yard power cut');
 assert.equal(f.api.pa.trigger(f.site),false);
 assert.notEqual(frontOrig,wantFront)
});

test('PA tower focus integrates cleanly with real AI thinkCalm and releases on player sight',()=>{
 const at=(x,z,y=0)=>new THREE.Vector3(x,y,z);
 const site={id:'baths',district:'baths',x:0,y:0,z:0,yaw:0,at,local:(x,z)=>[x,z],
  inside:(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=32};
 const g={bus:new Bus(),stats:{},city:{progression:ledger(),armyDay:{unseen:()=>true}},
  world:{MAP:{city:true},uptown:{survey:true,prisons:[site]},materials:{opaque:new THREE.MeshBasicMaterial()},groundAt:()=>0},
  actors:{spawn:()=>({root:new THREE.Group(),play(){},setWeaponVisible(){},setMove(){},dispose(){}})},
  difficulty:{presence:1,enemyHealth:1,detection:1},
  player:{pos:at(0,20),mode:'walk',alive:true,addInteractable:()=>()=>{}},
  physics:{lineOfSight:()=>true,raycast:()=>null,setPart(){}},
  scene:new THREE.Scene(),story:{roaming:true},mission:{id:'stairs'},nav:{path:()=>[]}
 };
 const ai=g.ai=createAI(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};A.los=()=>true;
 const api=g.city.prisons=installPrisons(g);
 api.restore(null);api.update(.1);
 const front=api.guards.man('prison-baths-front').enemy;
 const rear=api.guards.man('prison-baths-rear').enemy;
 assert.ok(front&&rear);
 assert.equal(api.pa.trigger(site),true);
 const wantFront=yawTo(front.pos,site.exit),wantRear=yawTo(rear.pos,site.exit);
 // Run thinkCalm on both snipers: turnT locks faceYaw onto the main gate
 for(let i=0;i<10;i++){
  thinkCalm(A,front,.2);thinkCalm(A,rear,.2);
  api.update(.2)
 }
 assert.ok(Math.abs(wrap(front.faceYaw-wantFront))<1e-4);
 assert.ok(Math.abs(wrap(rear.faceYaw-wantRear))<1e-4);
 // Sighting the player immediately drops the focus override
 rear.sees=1;api.update(.05);
 assert.equal(api.guards.focused(rear.id),null);
 assert.equal(rear.turnT,0)
});

test('dynamic cellblock breakout splits across two unobstructed yard routes with varied speeds in all 6 prisons',()=>{
 for(const district of DISTRICTS){
  const f=fixture(district);
  f.holdUse('bell',8,11.3,.9);
  const runners=f.site.people.prisoners.slice(1);
  assert.equal(runners.length,11);
  const mainRunners=runners.filter(q=>q.branch===0);
  const covertRunners=runners.filter(q=>q.branch===1);
  assert.equal(mainRunners.length,6,district+' main branch count');
  assert.equal(covertRunners.length,5,district+' covert branch count');
  assert.ok(new Set(runners.map(q=>q.speed)).size>=5,district+' varied speeds');
  assert.ok(new Set(runners.map(q=>q.wait)).size>=10,district+' staggered starts');

  const gates=new Map();
  let restored=false;
  for(let step=0;step<620&&f.state().escaped<11;step++){
   const prev=runners.map(q=>q.pos.clone().setY(.6));
   f.api.update(.05);
   // Verify snapshot/restore preserves both breakout branches mid-run
   if(!restored&&step===160){
    restored=true;
    const snap=JSON.parse(JSON.stringify(f.api.snapshot()));
    assert.ok(snap.sites[district].people.rows.some(r=>r?.branch===1));
    assert.ok(snap.sites[district].people.rows.some(r=>r?.state==='running'&&r.branch===undefined));
    f.site.people.restore(snap.sites[district].people)
   }
   for(const [idx,q] of runners.entries()){
    if(q.state==='escaped'&&!gates.has(q.index))gates.set(q.index,q.gate);
    if(q.state!=='running')continue;
    const cur=q.pos.clone().setY(.6);
    assert.ok(f.physics.lineOfSight(prev[idx],cur),district+' runner '+q.index+' clipped solid at '+cur.toArray());
    for(const other of runners)if(other!==q&&other.state!=='escaped')
     assert.ok(q.pos.distanceTo(other.pos)>.65,district+' overlap '+q.index+' & '+other.index)
   }
  }
  assert.equal(f.state().escaped,11,district+' all 11 escaped');
  for(const q of mainRunners)assert.equal(gates.get(q.index),f.site.exit,district+' main exit');
  for(const q of covertRunners)assert.equal(gates.get(q.index),f.site.covert,district+' covert exit')
 }
});

test('cut fuse + riot pulls patrolling guards into the main yard without triggering prisonAlarm reinforcements',()=>{
 const f=fixture('liberty');
 f.holdUse('fuse',-20.15,4,1.3);
 f.holdUse('bell',8,11.3,.9);
 const initialChallenges=f.challenges.length;
 assert.equal(initialChallenges,3);
 // Move Tako onto the covert west route while breakout waves flood the yard
 f.player.pos.copy(f.site.at(-22,12));
 for(let i=0;i<600;i++)f.api.update(.05);

 // Periodic runner-wave challenges pulled guards into the yard after the initial bell
 const waveChallenges=f.challenges.slice(initialChallenges);
 assert.ok(waveChallenges.length>=4,'expected periodic runner investigation challenges, got '+waveChallenges.length);
 assert.ok(waveChallenges.some(c=>c.center.x>-15&&c.center.z>-3),'expected guards pulled toward main yard aisle');

 // Cut fuse suppressed all alarm escalation & outside reinforcement events
 assert.equal(f.alarms.length,0);
 assert.equal(f.fortAlarms.length,0);
 assert.equal(f.state().alarm,false);
 assert.equal(f.state().escaped,11)
});
