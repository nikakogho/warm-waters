import {move} from '../src/ai/move.js';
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
test('ten street guards at five stations, no XP farming or mandatory casualties',()=>{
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

function replacementDesk(){
 const {g,ai,A,posts}=fixture();
 const truck={mesh:{position:new Vector3(-300,10,-405)},dir:new Vector3(0,0,-1),speed:0,stop:0};
 const t={truck,manifest:[],arrived:false,canReach:()=>true,dispatch(pos,list){this.manifest=list;return true},
  cancel(){this.manifest=[]},release(id){this.manifest=this.manifest.filter(q=>q.id!==id)}};
 g.city.life={transport:t,traffic:[truck]};
 g.mission.id='stairs';g.story={roaming:true};
 g.physics.lineOfSight=()=>false;
 A.paths.request=(e,from,to,done)=>done([to]);
 const party=()=>ai.enemies.filter(e=>e.id.startsWith('post-parliament'));
 for(const e of party())ai.kill(e,{by:'player',weapon:'ak'});
 return {g,ai,posts,party,t,advance:n=>{for(let i=0;i<n;i++)posts.update(1)}}
}
test('dead street guards need a quiet, distant vacancy and physical delivery',()=>{
 const {g,posts,party,t,advance}=replacementDesk();
 g.player.pos.copy(party()[0].pos);advance(90);
 assert.equal(posts.delivery(),null);
 g.player.pos.set(0,10,0);g.city.occupation.wanted=true;advance(90);
 assert.equal(posts.delivery(),null);
 g.city.occupation.wanted=false;advance(38);
 const snap=posts.snapshot();assert.equal(snap.stock,8);
 advance(4);assert.deepEqual(t.manifest.map(q=>q.type),['heavy','rifleman']);
 assert.equal(posts.delivery().count,2);assert.equal(party().length,0);
 advance(45);assert.equal(party().length,0);
 g.physics.lineOfSight=()=>true;t.arrived=true;advance(1);
 assert.equal(party().length,1);assert.equal(posts.delivery().count,1);
 assert.ok(party()[0].egress&&party()[0].state==='return');
 assert.deepEqual(party()[0].home.toArray(),[-308,10,-407]);
 t.destroyed=true;advance(1);assert.equal(posts.delivery(),null);
 assert.equal(posts.snapshot().losses,1);assert.equal(posts.snapshot().stock,6);
 advance(120);assert.equal(posts.snapshot().losses,1);assert.equal(party().length,1)
});
test('loud fire ahead brakes a loaded truck once, never extends a trap or reads a hidden shooter',()=>{
 const {g,t,advance,posts}=replacementDesk(),truck=t.truck;
 truck.speed=10;
 const shot=(z,opts={})=>g.bus.emit('shot',{by:'player',pos:truck.mesh.position.clone().add(new Vector3(0,1,z)),loudness:70,...opts});
 shot(-17);assert.equal(truck.stop,0);advance(43);
 shot(-15,{suppressed:true});shot(-55);shot(15);shot(-14,{loudness:8});
 assert.equal(truck.stop,0);
 truck.stop=15;shot(-18);assert.equal(truck.stop,15);
 truck.stop=0;shot(-18);assert.equal(truck.stop,3);
 truck.stop=0;shot(-18);assert.equal(truck.stop,0);
 assert.equal(posts.snapshot().contact.braked,true);
 advance(10);truck.speed=0;t.arrived=true;g.physics.lineOfSight=()=>true;
 advance(3);assert.equal(t.manifest.length,0);
 assert.equal(posts.snapshot().stock,6)
});
test('both sides of roadside crossfire count as local sound without shortening a spike stop',()=>{
 for(const event of ['resistance:shot','resistance:reply']){
  const {g,t,advance,posts}=replacementDesk();
  advance(43);const {truck}=t;
  truck.speed=7;truck.stop=15;
  const pos=truck.mesh.position.clone().addScaledVector(truck.dir,22);
  g.bus.emit(event,{pos,target:g.player.pos});
  assert.equal(truck.stop,15);assert.deepEqual(posts.snapshot().contact.at,pos.toArray());
  truck.stop=0;g.bus.emit(event,{pos:g.player.pos,target:pos});assert.equal(truck.stop,0);
  g.bus.emit(event,{pos,target:g.player.pos});assert.equal(truck.stop,3)
 }
});
test('the scout follows the last blast, the other seat remains vulnerable through the longer pause',()=>{
 const {g,t,posts,party,advance}=replacementDesk();
 advance(43);
 const pos=t.truck.mesh.position.clone().add(new Vector3(2,0,-9)),heard=pos.clone();
 g.bus.emit('explosion',{pos});pos.copy(g.player.pos);
 g.physics.lineOfSight=()=>true;t.arrived=true;advance(3);
 assert.equal(party().length,1);
 const [e]=party();
 assert.equal(e.type,'heavy');assert.equal(e.heard,'fight');assert.equal(e.curious,true);
 assert.deepEqual(e.stim,heard);assert.ok(e.awareness<1&&e.egress);
 assert.deepEqual(t.manifest,[{id:'post-parliament-foot',type:'rifleman'}]);
 const save=posts.snapshot();
 assert.ok(save.interval>1&&save.contact.scouted);
 t.destroyed=true;advance(3);
 assert.equal(posts.snapshot().losses,1);assert.equal(party().length,1);
 assert.equal(posts.snapshot().stock,6)
});
test('a lost load stays lost on restore, liberation recalls a live truck',()=>{
 const {g,t,posts,advance}=replacementDesk();
 advance(45);assert.equal(t.manifest.length,2);
 t.destroyed=true;advance(1);
 const save=JSON.parse(JSON.stringify(posts.snapshot()));assert.equal(save.losses,2);
 const second=replacementDesk();
 second.posts.restore(save);second.t.destroyed=true;second.advance(90);
 assert.equal(second.posts.snapshot().losses,2);
 assert.equal(second.posts.delivery(),null);
 const third=replacementDesk();
 third.advance(45);third.g.city.territories={liberated:()=>true};
 third.advance(2);assert.equal(third.posts.delivery(),null);assert.equal(third.posts.snapshot().stock,8)
});

test('Last Dispatch refills only a running site and keeps the two-seat cap',()=>{
 const {g,ai,t,posts,advance}=replacementDesk();
 const saved={},guards=['rifleman','heavy','rifleman'].map((type,i)=>({
  type,id:'dispatch-1-'+i,pos:new Vector3(-309+i*2,10,-384),yaw:0,patrol:[]
 }));
 const a={running:true,sites:[{guards}],health:id=>saved[id],casualty(id,hp){saved[id]=hp}};
 g.city.chapters={avenue:a};
 for(const guard of guards){
  const e=ai.placePost(guard);e.dispatchGuard=true;ai.kill(e,{by:'player',weapon:'ak'})
 }
 advance(42);
 assert.deepEqual(t.manifest.map(q=>q.type),['rifleman','heavy']);
 assert.match(posts.delivery().label,/Last Dispatch/);
 assert.equal(saved[guards[0].id],0);
 g.physics.lineOfSight=()=>true;t.arrived=true;advance(1);
 const e=ai.enemies.find(q=>q.id===guards[0].id);
 assert.ok(e.alive&&e.dispatchGuard&&e.egress);
 assert.equal(saved[e.id],e.health);
 a.running=false;advance(1);
 assert.equal(posts.delivery(),null);assert.equal(posts.snapshot().stock,7);
 assert.equal(saved[guards[1].id],0)
});
test('a saved missing operation guard can receive a seat without resurrecting the rest',()=>{
 const {g,t,advance}=replacementDesk();
 const guards=['rifleman','heavy'].map((type,i)=>({type,id:'dispatch-0-'+i,pos:new Vector3(-293,10,-364-i)}));
 t.canReach=p=>p===guards[0].pos;
 g.city.chapters={avenue:{running:true,sites:[{guards}],health:id=>id===guards[1].id?0:undefined,casualty(){}}};
 advance(41);assert.deepEqual(t.manifest,[{id:'dispatch-0-1',type:'heavy'}])
});

test('ten city days cannot refill an exhausted garrison or multiply relief slots',()=>{
 const {g,ai,posts,t,party,advance}=replacementDesk();
 for(let trip=1;trip<=4;trip++){
  g.physics.lineOfSight=()=>false;t.arrived=false;advance(80);
  assert.equal(t.manifest.length,2);
  assert.equal(posts.snapshot().stock,8-trip*2);
  g.physics.lineOfSight=()=>true;t.arrived=true;advance(1);
  for(const e of party()){e.egress=null;e.pos.copy(e.home)}
  advance(4);
  assert.equal(party().length,2);
  assert.equal(t.manifest.length,0);
  assert.equal(new Set(ai.enemies.map(e=>e.id)).size,10);
  for(const e of party()){
   e.egress=null;e.pos.copy(e.home);
   ai.kill(e,{by:'player',weapon:'ak'})
  }
 }
 g.city.weather={hour:0};
 for(let hour=0;hour<240;hour++){g.city.weather.hour=hour%24;advance(120)}
 assert.equal(posts.snapshot().stock,0);
 assert.equal(posts.snapshot().serial,4);
 assert.equal(party().filter(e=>e.alive).length,0);
 assert.equal(t.manifest.length,0)
});
test('a disabled depot blocks fresh loads but spares a truck already on the road',()=>{
 const {g,t,advance,posts}=replacementDesk(),disabled=new Set(['depot']);
 g.city.forts={offline:id=>disabled.has(id)};
 advance(90);assert.equal(posts.delivery(),null);assert.equal(posts.snapshot().stock,8);
 disabled.clear();disabled.add('barracks');advance(43);
 assert.equal(t.manifest.length,1);assert.equal(posts.snapshot().stock,7);
 disabled.add('depot');advance(50);assert.equal(t.manifest.length,1);
 g.physics.lineOfSight=()=>true;t.arrived=true;advance(2);
 assert.equal(t.manifest.length,0);advance(120);assert.equal(posts.snapshot().stock,7)
});
test('yard replacements use the same truck and arrive under their own command',()=>{
 const {g,t,advance,posts,ai}=replacementDesk();
 const s={id:'fort-radio-0',fort:'radio',order:'fort-radio',type:'rifleman',district:'rustaveli',pos:new Vector3(-301,10,-410),yaw:0,patrol:[]};
 let hp=0;
 g.city.territories={liberated:()=>true};
 g.city.forts={sites:[{id:'radio',label:'Signals'}],assignments:[s],has:()=>false,health:()=>hp,casualty:(_,h)=>hp=h};
 advance(43);assert.equal(t.manifest[0].id,s.id);assert.match(posts.delivery().label,/Signals/);
 g.physics.lineOfSight=()=>true;t.arrived=true;advance(2);
 assert.ok(hp>0);assert.equal(ai.enemies.find(e=>e.id===s.id).fortGuard,'radio')
});
test('coat delays distant calm fort guards only and never defeats line of sight',()=>{
 const {g,ai,A}=fixture(),e=ai.enemies[0],p=A.P;
 e.fortGuard='prison';e.yaw=-Math.PI/2;e.type='rifleman';
 g.city.forts={restricted:()=>true};
 const rate=(d,coat,state='post',type='rifleman')=>{
  g.city.guestbook={blends:()=>coat};
  e.awareness=0;e.state=state;e.type=type;e.lastSeen=-100;
  A.t=5;p.active=true;p.speed=2;p.vis=1;p.lit=-1;
  p.pos.copy(e.pos).add(new Vector3(d,0,0));
  p.eye.copy(p.pos).setY(11.6);p.chest.copy(p.pos).setY(11);
  look(A,e,.05);return e.rate
 };
 const base=rate(14,false);assert.ok(base>0);
 assert.equal(rate(14,true),base*.55);
 assert.equal(rate(8,true),rate(8,false));
 assert.equal(rate(14,true,'search'),rate(14,false,'search'));
 assert.equal(rate(14,true,'post','sniper'),rate(14,false,'post','sniper'));
 g.physics.lineOfSight=()=>false;assert.equal(rate(14,true),0)
});
test('a lost second passenger gives the landed sentry both beats without replacing a man',()=>{
 const {g,posts,party,t,advance}=replacementDesk();
 const events=[],notes=[];
 g.bus.on('city:doubleWatch',e=>events.push(e));
 g.ui={toast:m=>notes.push(m)};
 advance(42);assert.equal(t.manifest.length,2);
 g.physics.lineOfSight=()=>true;t.arrived=true;advance(1);
 const [survivor]=party(),[missing]=t.manifest;
 survivor.pos.copy(survivor.home);
 const old=survivor.pos.clone();
 t.destroyed=true;advance(2);
 assert.equal(events.length,0,'do not interrupt disembarkation');
 assert.equal(posts.snapshot().vacancy,missing.id);
 assert.match(notes.at(-1),/Parliament short-staffed/);
 survivor.egress=null;survivor.state='post';
 g.city.occupation.wanted=true;advance(2);assert.equal(events.length,0);
 g.city.occupation.wanted=false;advance(1);
 assert.equal(events.length,1);assert.equal(events[0].vacancy,missing.id);
 assert.equal(survivor.state,'return');assert.ok(old.equals(survivor.pos));
 assert.deepEqual(survivor.route.map(q=>q.toArray()),[[-308,10,-418],[-308,10,-407]]);
 g.physics.raycast=()=>null;g.physics.depenetrate=()=>{};
 for(let i=0;i<20;i++)move(g.ai.debug,survivor,.05);
 assert.ok(survivor.pos.distanceTo(old)>.5&&survivor.pos.distanceTo(old)<3);
 assert.ok(survivor.pos.distanceTo(survivor.route[0])<old.distanceTo(survivor.route[0]));
 g.player.pos.copy(survivor.home);advance(5);
 assert.equal(notes.filter(m=>m.includes('covering two posts')).length,1);
 assert.equal(party().length,1);assert.equal(posts.snapshot().stock,6);
 const saved=JSON.parse(JSON.stringify(posts.snapshot()));
 const again=replacementDesk();
 again.ai.enemies.length=0;again.posts.restore(saved);again.t.destroyed=true;
 again.advance(2);
 assert.equal(again.party().length,1);
 // Reloaded actors finish their saved walk before receiving fresh orders.
 const [reloaded]=again.party();
 assert.equal(reloaded.state,'return');reloaded.state='post';reloaded.pos.copy(reloaded.home);again.advance(1);
 assert.deepEqual(again.party()[0].route.map(q=>q.toArray()),survivor.route.map(q=>q.toArray()));
 assert.equal(again.posts.snapshot().losses,1)
});
test('an empty truck, an old casualty and a wiped post cannot manufacture a watch',()=>{
 const {g,posts,t,party,advance}=replacementDesk();
 const events=[];g.bus.on('city:doubleWatch',e=>events.push(e));
 const notices=[];g.ui={toast:m=>notices.push(m)};
 t.destroyed=true;advance(60);assert.equal(posts.snapshot().vacancy,undefined);
 t.destroyed=false;advance(45);assert.equal(t.manifest.length,2);
 t.destroyed=true;advance(60);
 assert.equal(party().length,0);assert.equal(events.length,0);
 assert.match(notices.at(-1),/Parliament checkpoint unmanned/);
 assert.equal(posts.snapshot().losses,2)
});
test('a yard lost its relief. The order waits for repairs and the muster, then uses a connected path',()=>{
 const {g,posts,ai,t,advance}=replacementDesk();
 const seats=[0,1].map(i=>({id:'fort-radio-'+i,fort:'radio',order:'fort-radio',type:'rifleman',
  district:'rustaveli',pos:new Vector3(-301+i*12,10,-410),yaw:0,patrol:[]}));
 g.city.territories={liberated:()=>true};
 g.city.forts={sites:[{id:'radio',label:'Signals'}],assignments:seats,has:()=>false,
  health:id=>id===seats[0].id?0:100,casualty(){}};
 const sentry=ai.placePost(seats[1]);sentry.home.x+=6;
 const events=[];g.bus.on('city:doubleWatch',e=>events.push(e));
 advance(42);assert.equal(t.manifest[0].id,seats[0].id);
 t.destroyed=true;advance(1);assert.equal(events.length,0);
 sentry.home.copy(seats[1].pos);sentry.duty=()=>{};advance(2);assert.equal(events.length,0);
 sentry.duty=null;g.nav={path:()=>null};advance(2);assert.equal(events.length,0);
 g.nav.path=(a,b)=>[a,b];advance(23);
 assert.equal(events.length,1);assert.equal(events[0].id,seats[1].id);
 assert.ok(sentry.route[0].equals(seats[0].pos));
 assert.equal(posts.snapshot().stock,7)
});

test('a saved scout keeps the witnessed report and landing point when the remaining seat is lost',async()=>{
 const {dismount}=await import('../src/ai/transport-response.js');
 const {thinkCalm,thinkSuspicious}=await import('../src/ai/calm.js');
 const a=replacementDesk();a.advance(42);
 const sound=a.t.truck.mesh.position.clone().add(new Vector3(2,0,-9));
 a.g.bus.emit('explosion',{pos:sound});
 a.g.physics.lineOfSight=()=>true;a.t.arrived=true;a.advance(1);
 const [scout]=a.party();
 dismount(scout,.8);thinkCalm(a.ai.debug,scout,.1);thinkSuspicious(a.ai.debug,scout,3);
 assert.equal(scout.state,'investigate');assert.deepEqual(scout.goal,sound);
 const saved=JSON.parse(JSON.stringify(a.posts.snapshot()));
 const b=replacementDesk();
 b.ai.enemies.length=0;b.ai.debug.alive=0;
 b.t.manifest=structuredClone(a.t.manifest);b.t.destroyed=true;
 b.posts.restore(saved);b.advance(1);
 assert.equal(b.party().length,1);
 const [again]=b.party();assert.deepEqual(again.pos,scout.pos);
 assert.ok(!again.mem.known&&!b.ai.debug.squad.known);
 thinkCalm(b.ai.debug,again,.1);thinkSuspicious(b.ai.debug,again,3);
 assert.equal(again.state,'investigate');assert.deepEqual(again.goal,sound);
 assert.equal(b.posts.snapshot().losses,1);assert.equal(b.posts.snapshot().stock,6);
 assert.equal(b.t.manifest.length,0);
 again.stim.copy(b.g.player.pos);
 assert.equal(b.posts.snapshot().men[again.id].report,undefined)
});

test('the delivery marker stays at the real tailgate through the first unload and save/load',async()=>{
 const {troopCarrier}=await import('../src/city/troop-carrier.js');
 const f=replacementDesk(),{truck}=f.t;
 const pts=Array.from({length:40},(_,i)=>Object.assign(new Vector3(-258,10,-380-i*1.5),{v:10}));
 const road={pts,step:1.5,length:60};
 const t=f.g.city.life.transport=troopCarrier(truck,road);
 assert.equal(t.drop,null);truck.s=0;
 f.advance(42);assert.equal(t.manifest.length,2);
 const mark=()=>{const m=f.posts.delivery();return [m.dropX,m.dropZ]};
 const planned=mark();
 assert.equal(planned[0],-258); // fifty metres from the post itself
 truck.s=t.stop;truck.mesh.position.copy(pts[t.stop/road.step]);truck.limit=10;
 t.update(.1);assert.ok(t.arrived);
 assert.ok(t.drop.distanceTo(truck.mesh.position.clone().addScaledVector(truck.dir,-4.65))<.001);
 f.g.physics.lineOfSight=()=>true;f.advance(1);
 assert.equal(t.manifest.length,1);assert.deepEqual(mark(),planned);
 t.restore(JSON.parse(JSON.stringify(t.snapshot())));
 assert.equal(t.manifest.length,1);assert.deepEqual(mark(),planned);
 f.advance(2);assert.equal(f.party().length,2);
 assert.equal(t.drop,null);assert.equal(f.posts.delivery(),null)
});

test('a returning rider restored beside the player waits for cover at his actual saved position',()=>{
 const f=replacementDesk(),at=new Vector3(-258,10,-407);
 const save=f.posts.snapshot();save.men['post-parliament']={hp:91,at:at.toArray()};
 f.ai.enemies.length=0;f.ai.debug.alive=0;
 f.g.player.pos.copy(at);f.g.physics.lineOfSight=()=>true;
 f.posts.restore(save);f.advance(1);assert.equal(f.party().length,0);
 f.g.player.pos.x+=20;f.advance(1);assert.equal(f.party().length,0);
 f.g.physics.lineOfSight=()=>false;f.advance(1);
 const [guard]=f.party();assert.equal(guard.health,91);assert.deepEqual(guard.pos,at);
 assert.equal(guard.state,'return');assert.equal(guard.home.x,-308)
});
