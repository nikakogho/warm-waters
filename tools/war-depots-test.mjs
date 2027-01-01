// The supply dumps, signal towers, lockups and reserve posts without a screen: the real streets, solids and rules; soldiers and
// neighbours are stand-ins. Every lot can be reached and left, every way of finishing each kind, half done work in a save.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {Physics} from '../src/core/physics.js';import {Nav} from '../src/core/nav.js';import {Batch,Colliders} from '../src/world/batch.js';import {Bus} from '../src/core/bus.js';
globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js'),{installWar}=await import('../src/city/war.js'),{installDepots}=await import('../src/city/war-depots.js');
const {heads,captives,LOT,PLAN}=await import('../src/city/depot-plan.js'),{installArmyDay}=await import('../src/city/army-day.js');
const m=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),G={heightAt:()=>8.52},F=globalThis.fetch;
globalThis.fetch=async url=>new Response(await fs.readFile(url));
const u=await buildSurvey(G,new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene());globalThis.fetch=F;ph.build(C.build());
const V=(...a)=>new T.Vector3(...a),tris=u.depots.reduce((n,s)=>n+Object.values(s.batches).reduce((k,b)=>k+b.tris(),0),0);
// a batch gives its geometry away once; every town here needs it
for(const s of u.depots)for(const b of Object.values(s.batches)){const out=b.build(null,{opaque:m,cutout:m});b.build=()=>out}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>(o[k]=v,true)})})};

test('thirteen places, their men by difficulty, and a triangle budget',()=>{
 assert.equal(u.depots.length,13);assert.ok(tris<45000,tris+' triangles');
 for(const [k,want] of Object.entries({supply:[2,3,5],tower:[2,3,4],lockup:[2,4,5],reserve:[3,4,5]})){
  assert.deepEqual([.65,1,1.6].map(p=>heads(k,p)),want);assert.ok(PLAN[k].men.length>=want[2])}
 assert.deepEqual([.65,1,1.6].map(captives),[3,4,5]);assert.ok(PLAN.lockup.men[0].keys)
});

test('every man, job and way out can be reached from the street',async()=>{
 const bad=[],ok=(v,t)=>{if(!v)bad.push(t)};
 for(const s of u.depots){
  const [w,d]=LOT[s.kind],nav=new Nav(ph),b=new T.Box3(V(s.x-34,s.y-14,s.z-34),V(s.x+34,s.y+20,s.z+34));
  // the open door of a lockup and its shut one are both solid when the game bakes this
  await nav.build(b,{cell:1,where:(x,z)=>u.navWhere(x,z)});
  const road=nav.nodes.filter(n=>u.distance(n.x,n.z)>6.5&&u.distance(n.x,n.z)<9.5&&!n.blocked),seen=new Set(road.slice(0,1).map(n=>n.id)),q=road.slice(0,1);
  ok(q.length,s.id+': no road');const {degree,neighbour}=await import('../src/core/nav-edges.js');
  while(q.length){const n=q.pop();for(let i=0;i<degree(n);i++){const k=neighbour(n,i);if(!seen.has(k.id)){seen.add(k.id);q.push(k)}}}
  const spots=nav.nodes.filter(n=>seen.has(n.id)),near=(p,r)=>spots.filter(n=>Math.hypot(n.x-p.x,n.z-p.z)<r&&Math.abs(n.y-p.y)<1.3);
  for(const k of s.men){for(const p of [k.pos,...k.route])ok(near(p,2).length,s.id+': man '+k.id+' at '+k.at);if(!k.sleep)ok(!ph.depenetrate(k.pos.clone().setY(k.pos.y+.1),.26,1.7).wall,k.id+' stands in something')}
  // a place to stand from which the thing itself is in sight
  const jobs={supply:[s.ammo,s.charge,s.fuse],tower:[s.box],lockup:[s.desk,s.door],reserve:s.tyres}[s.kind];
  for(const [i,p] of jobs.entries()){const at=s.kind==='tower'?(o=>V(o.x,p.y,o.z))(s.at(s.plan.box[0],s.plan.box[1]+.34)):p;
   ok(near(at,1.95).some(n=>ph.lineOfSight(V(n.x,n.y+1.6,n.z),V(at.x,at.y+1,at.z))),s.id+': job '+i)}
  if(s.climb){const c=s.climb;ok(near(c.bottom,1.2).length,s.id+': foot of the ladder');ok(!ph.depenetrate(c.top.clone().setY(c.top.y+.05),.3,1.75).wall,s.id+': top of the ladder');
   for(let y=c.hold.y+.3;y<c.top.y+.4;y+=.4)ok(!ph.depenetrate(V(c.hold.x,y,c.hold.z),.24,1.6).wall,s.id+': ladder blocked at '+y.toFixed(1));
   ok(ph.lineOfSight(c.top.clone().setY(c.top.y+1.6),s.radio.clone().setY(s.radio.y+1)))}
  if(s.kind==='lockup'){ph.setPart([...s.parts.shut][0],false);for(let i=1;i<s.out.length;i++)ok(ph.lineOfSight(s.out[i-1].clone().setY(s.out[i-1].y+.9),s.out[i].clone().setY(s.out[i].y+.9)),s.id+': way out '+i);ph.setPart([...s.parts.shut][0],true);
   for(const p of s.people)ok(!ph.depenetrate(p.clone().setY(p.y+.1),.2,1.6).wall,s.id+': somebody stands in the wall')}
 }
 assert.deepEqual(bad,[])
});

function town(presence=1,claims=new Set()){
 let made=0;const P={pos:V(0,0,0),yaw:0,mode:'walk',alive:true,list:[],addInteractable(i){this.list.push(i)},eye(){return this.pos.clone().setY(this.pos.y+1.7)}};
 const cam={getWorldDirection:v=>v.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),getWorldPosition:v=>v.copy(P.eye())},said=[],paid=[],ball={gone:new Set()};
 const g={world:{uptown:u,groundAt:(x,z)=>u.ground(x,z),markers:{},materials:{opaque:m,cutout:m}},scene:new T.Scene(),bus:new Bus(),state:'playing',mission:{id:'stairs'},story:{roaming:true},player:P,camera:cam,difficulty:{presence},physics:ph,
  weapons:{holstered:true,fx:{flame(){},smoke(){},light(){},impact(){}},ball},ui:{toast:t=>said.push(t),subtitle:(w,t)=>said.push(t)}};
 ball.explode=(pos,r,d,by)=>{g.bus.emit('explosion',{pos:pos.clone(),radius:r,by});for(const x of g.world.markers.explosives)if(!ball.gone.has(x.id)&&x.pos.distanceTo(pos)<r*1.1)x.arm(by,pos)};
 const actor=()=>{made++;return {root:{position:V(),rotation:{y:0},visible:true},play(){},setMove(){},setWeaponVisible(){},dispose(){assert.ok(!this.gone);this.gone=true;made--}}};
 g.actors={spawn:actor};const enemies=[];
 g.ai={enemies,alert:'calm',debug:{ctx:g,bodies:[],paths:{cancel(){},snap:(p,o=V())=>o.copy(p),request(o,a,b,cb){cb([b.clone()])}}},
  placePost(s){const a=actor();a.root.position.copy(s.pos);const e={id:s.id,type:s.type,pos:a.root.position,home:s.pos.clone(),eye:V(),yaw:s.yaw,actor:a,health:100,maxHealth:100,alive:true,state:'post',awareness:0,route:s.patrol,streetPost:true};enemies.push(e);return e},
  withdrawPost(e){enemies.splice(enemies.indexOf(e),1);e.actor.dispose();return true}};
 g.city={requestSave(){},progression:{claimed:k=>claims.has(k),award(k,r){if(claims.has(k))return false;claims.add(k);paid.push([k,r]);return true}}};
 g.city.war=installWar(g);g.city.armyDay=installArmyDay(g);const w=g.city.warDepots=installDepots(g);
 const reset=()=>{enemies.length=0;P.list=[];g.world.markers={explosives:[]};g.bus.emit('reset')};reset();
 const step=t=>{for(let i=0;i<t*20;i++)w.update(1/20)},site=id=>u.depots.find(s=>s.id===id);
 const go=(id,n=60)=>{const s=site(id),q=s.at(0,n);P.pos.set(q.x,s.y,q.z);P.yaw=s.yaw;step(1);return s};
 const item=(id,k)=>P.list.find(i=>i.id==='depot-'+id+'-'+k),use=(id,k)=>{const i=item(id,k);assert.ok(i.enabled(),id+' '+k+' is not on offer');P.pos.copy(i.pos);i.onUse();step(.1)};
 const men=id=>enemies.filter(e=>e.id.startsWith('depot-'+id+'-'));
 const kill=e=>{e.alive=false;e.state='dead';g.bus.emit('enemy:killed',{enemy:e,by:'player'})};
 const again=()=>{const saved=JSON.parse(JSON.stringify(w.snapshot())),t=town(presence,claims);t.w.restore(saved);t.reset();return t};
 return {g,w,P,enemies,said,paid,ball,claims,step,site,go,item,use,kill,again,reset,men,get made(){return made}}
}
test('Under the Line suppresses street hints without spending the lockup discovery',()=>{
 const {P,step,said,g}=town(),line=u.subsurface.line,war=g.city.war;
 const site=u.depots.find(s=>s.kind==='lockup'&&Math.abs(s.x-line.x)<96&&Math.abs(s.z-line.z)<31);
 P.pos.copy(line.at(Math.max(-70,Math.min(70,site.x-line.x)),Math.sign(site.z-line.z)*5));
 assert.ok(Math.hypot(P.pos.x-site.x,P.pos.z-site.z)<26);
 step(1);war.update(1);
 assert.deepEqual(said,[]);
 assert.deepEqual(war.snapshot().seen,[]);
 P.pos.y=u.ground(P.pos.x,P.pos.z);
 step(1);war.update(1);
 assert.ok(war.known(site.id));
 assert.ok(said.some(t=>t.startsWith('Lockup ·')));
 assert.ok(said.some(t=>t.includes('Marked on the map')));
});
const lit=(s,k)=>s.meshes[k].every(q=>q.visible);
const besiki='rustaveli-lockup';
function atDesk(t=town()){
 t.P.grounded=true;t.g.city.guestbook={copied:true};
 const s=t.go(besiki,32),e=t.w.guards.placed.get(s.keyman);
 const station=i=>{e.state='patrol';e.pos.copy(e.route[i]);e.eye.copy(e.pos);e.eye.y+=1.55};
 station(0);return {...t,s,e,station}
}
test('Besiki requires real papers and an uninterrupted trip from desk to door',()=>{
 const t=atDesk(),{s,station}=t,item=t.item(besiki,'order');
 assert.ok(!t.item('liberty-lockup','order'));assert.ok(!item.enabled());
 t.use(besiki,'list');t.g.city.guestbook.copied=false;assert.ok(!item.enabled());
 t.g.city.guestbook.copied=true;t.g.weapons.holstered=false;assert.ok(!item.enabled());
 t.g.weapons.holstered=true;t.use(besiki,'order');assert.ok(!item.enabled());
 t.step(1.3);assert.ok(t.w.order.read);assert.ok(!lit(s,'list'));
 station(1);t.e.awareness=.6;t.step(.5);assert.ok(!t.g.city.war.done(besiki));
 assert.ok(lit(s,'list'));t.e.awareness=0;t.step(2);assert.ok(!t.w.order.read);
 station(0);t.step(2);assert.ok(t.w.order.read);
 const r=atDesk(t.again());r.station(1);r.step(2);
 assert.equal(r.w.state(besiki).order,true);assert.ok(!r.g.city.war.done(besiki));
 r.station(0);r.step(2);assert.ok(r.w.order.read);assert.ok(!r.g.city.war.done(besiki));
 r.station(1);r.step(.5);assert.ok(r.g.city.war.done(besiki));assert.equal(r.paid.length,1);
 assert.ok(r.w.people.groups.get(besiki).list.every(c=>c.state!=='held'));
 assert.equal(r.w.state(besiki).key,false);assert.equal(r.w.state(besiki).order,false);
 assert.ok(!r.item(besiki,'order').enabled())
});
test('Besiki order cannot survive alarm, death or leaving the area as a remote rescue',()=>{
 for(const mode of ['alarm','death','distance','keys']){
  const t=atDesk();t.use(besiki,'list');t.use(besiki,'order');t.step(1.5);
  assert.ok(t.w.order.read);t.station(1);
  if(mode==='alarm')t.g.ai.alert='combat';
  if(mode==='death')t.kill(t.e);
  if(mode==='distance')t.P.pos.x+=60;
  if(mode==='keys')t.w.state(besiki).key=true;
  t.step(2);assert.ok(!t.g.city.war.done(besiki),mode);assert.ok(!t.w.order.read);
  if(mode==='death')assert.ok(t.item(besiki,'body').enabled()||t.item(besiki,'spare').enabled());
  if(mode==='keys')assert.ok(t.item(besiki,'open').enabled())
 }
});

test('a dump: ammunition once, a charge that waits, drums that chain; ashes stay',()=>{
 let t=town(),id='stairs-supply',s=t.go(id);assert.equal(t.men(id).length,3);assert.ok(lit(s,'stack')&&!lit(s,'ash'));
 t.use(id,'ammo');assert.ok(!t.item(id,'ammo').enabled()&&!t.item(id,'set').enabled());t.use(id,'charge');
 t=t.again();s=t.go(id);assert.ok(!t.item(id,'charge').enabled()&&!t.item(id,'ammo').enabled(),'half done work is kept');
 t.use(id,'set');t.go(id,40);t.step(10);t=t.again();t.go(id,40);assert.ok(!t.g.city.war.done(id));t.step(12);
 assert.ok(t.g.city.war.done(id)&&lit(s,'ash')&&!lit(s,'stack'));assert.equal(t.paid.length,1);
 for(const p of s.parts.stack)assert.equal(ph.parts.get(p).on,false);
 t=t.again();s=t.go(id);assert.ok(lit(s,'ash'));assert.equal(t.men(id).length,0,'nobody comes back');
 t=town();id='mast-supply';s=t.go(id,12);const o=V(...s.fuel[0].pos.toArray()).add(V(0,.5,6)),x=t.g.world.markers.explosives.find(f=>f.id==='depot-'+id+'-0');
 assert.ok(Math.abs(x.intersect(o,V(0,0,-1),50)-5.6)<.02,'a bullet finds the drum');assert.equal(x.intersect(o,V(1,0,0),50),Infinity);
 x.arm('player');assert.ok(!t.g.city.war.done(id));t.step(6);assert.ok(t.g.city.war.done(id),'the stack goes with its drums');assert.equal(t.paid.length,1)
});

test('a tower: the cable, the transmitter, the generator',()=>{
 for(const [id,how] of [['stairs-tower','cable'],['liberty-tower','radio'],['vera-tower','gen']]){
  const t=town(),s=t.go(id,20);assert.equal(t.men(id).length,3);assert.ok(s.light&&!s.light.off,'lit while it works');let heard=0;t.g.bus.on('noise',e=>heard=Math.max(heard,e.radius));
  if(how==='gen'){t.g.world.markers.explosives.find(f=>f.id==='depot-'+id+'-0').arm('player');t.step(2)}else t.use(id,how);
  assert.ok(t.g.city.war.done(id));t.step(1);assert.ok(s.bulb.every(b=>!b.visible));assert.ok(s.light.off,'dark once it is down');assert.equal(heard>10,how!=='radio');
  assert.ok(lit(s,{cable:'cut',radio:'noradio',gen:'genash'}[how]));const r=t.again(),z=r.go(id,20);assert.ok(lit(z,{cable:'cut',radio:'noradio',gen:'genash'}[how])&&z.light.off,'after loading')
 }
});

test('a lockup: keys from the belt, from the fallen, from the desk; a shot lock; everybody gets home',()=>{
 const id='liberty-lockup',front=t=>{const e=t.enemies.find(e=>e.id==='depot-'+id+'-0');t.step(.1);return e};
 for(const [presence,n] of [[.65,3],[1,4],[1.6,5]]){
  const t=town(presence),s=t.go(id,30);t.step(1);assert.equal(t.w.people.groups.get(id).list.length,n);assert.ok(t.item(id,'locked').enabled()&&!t.item(id,'open').enabled());
  const e=front(t);t.P.pos.set(e.pos.x-Math.sin(e.yaw),e.pos.y,e.pos.z-Math.cos(e.yaw));assert.ok(!t.item(id,'keys').enabled(),'not to his face');
  t.P.pos.set(e.pos.x+Math.sin(e.yaw),e.pos.y,e.pos.z+Math.cos(e.yaw));t.item(id,'keys').onUse();assert.ok(t.enemies.every(e=>e.alive));
  t.use(id,'open');assert.ok(t.g.city.war.done(id)&&lit(s,'open')&&!lit(s,'shut')&&lit(s,'home'));t.go(id,-60);t.P.yaw+=0;t.step(90);
  assert.equal(t.w.people.groups.size,0,'all went home');assert.equal(t.made,t.enemies.length)
 }
 let t=town();t.go(id,30);const e=front(t);t.kill(e);assert.ok(t.item(id,'body').enabled());t=t.again();t.go(id,30);t.step(.5);
 assert.ok(!t.enemies.some(e=>e.id==='depot-'+id+'-0'),'he stays gone');assert.ok(t.item(id,'spare').enabled());t.use(id,'spare');t=t.again();t.go(id,30);t.use(id,'open');assert.ok(t.g.city.war.done(id));
 t=town();const s=t.go(id,30);t.g.bus.emit('impact',{point:s.lock.clone().add(V(2,0,0))});assert.ok(!t.g.city.war.done(id));t.g.bus.emit('impact',{point:s.lock.clone()});assert.ok(t.g.city.war.done(id));
 t.use(id,'list');assert.ok(!t.item(id,'list').enabled()&&t.claims.has('list:'+id))
});

test('a reserve: two trucks one after the other, sleepers, and a save in between',()=>{
 const id='liberty-reserve';let t=town(1.6);t.go(id,30);assert.equal(t.men(id).length,5);assert.equal(t.men(id).filter(e=>e.asleep).length,3);
 t.use(id,'tyre0');assert.ok(!t.g.city.war.done(id));t=t.again();t.go(id,30);assert.ok(!t.item(id,'tyre0').enabled());
 t.g.world.markers.explosives.find(f=>f.id==='depot-'+id+'-1').arm('player');t.step(4);assert.deepEqual(t.w.state(id).trucks,[2,2],'the neighbour burns with it');assert.ok(t.g.city.war.done(id));
 t=town();t.go(id,30);t.use(id,'tyre0');t.use(id,'tyre1');assert.ok(t.g.city.war.done(id)&&!t.w.restricted(id,t.site(id)))
});

test('trespass, men near him only, and a district that is free',()=>{
 const t=town(),id='vera-supply',s=t.go(id,20);assert.ok(!t.w.restricted(id,t.P.pos));t.g.weapons.holstered=false;assert.ok(t.w.restricted(id,t.P.pos));t.g.weapons.holstered=true;assert.ok(t.w.restricted(id,s));
 const e=t.enemies[0];e.health=40;t.go(id,900);t.step(1);assert.equal(t.enemies.length,0);assert.ok(!s.group.visible);for(const p of s.parts.base)assert.equal(ph.parts.get(p).on,false);
 assert.equal(t.w.snapshot().men[e.id],40);const f=town();f.g.city.war.restore({v:1,kept:['vera']});f.reset();f.go(id,20);assert.equal(f.enemies.length,0);assert.ok(lit(s,'ge')&&!lit(s,'ru'))
});

test('depot objectives never impersonate story pickups, alarm panels or the city generator',()=>{
 const t=town();
 for(const i of t.P.list){
  assert.ok(i.id.startsWith('depot-'));
  assert.ok(!['power','alarm','radio','intel','cage'].includes(i.kind),i.id)
 }
 assert.equal(t.item('stairs-supply','ammo').kind,'ammo');
 const s=t.go('liberty-lockup',30),e=t.w.guards.placed.get(s.keyman);
 t.P.pos.set(e.pos.x+Math.sin(e.yaw),e.pos.y,e.pos.z+Math.cos(e.yaw));
 const visible=ph.lineOfSight;
 try{
  ph.lineOfSight=()=>true;assert.ok(t.item(s.id,'keys').enabled());
  ph.lineOfSight=()=>false;assert.ok(!t.item(s.id,'keys').enabled());
  t.kill(e);assert.ok(!t.item(s.id,'body').enabled())
 }finally{ph.lineOfSight=visible}
});

test('a charge runs beyond the render radius, including the final fraction of a second after loading',()=>{
 const id='stairs-supply';let t=town();t.go(id);t.use(id,'charge');t.use(id,'set');
 t.go(id,550);t.step(18.6);assert.ok(!t.site(id).near);
 const left=t.w.snapshot().at[id].fuse;
 assert.ok(left>0&&left<.5);
 t=t.again();t.step(.6);assert.ok(t.g.city.war.done(id));assert.equal(t.paid.length,1);
 t.step(5);assert.equal(t.paid.length,1);
 t=town();t.w.restore({v:1,at:{[id]:{charge:'set'}}});t.step(.5);
 assert.ok(t.g.city.war.done(id),'v1 rounded a nearly expired fuse to zero')
});

test('saving between the first detonation and the next preserves the pending chain',()=>{
 const id='mast-supply';let t=town();t.go(id,40);
 t.g.world.markers.explosives.find(f=>f.id==='depot-'+id+'-0').arm('enemy');
 t.step(1.7);assert.ok(t.w.snapshot().lit);assert.ok(!t.g.city.war.done(id));
 t=t.again();const owners=[];t.g.bus.on('explosion',e=>owners.push(e.by));t.step(4);
 assert.ok(t.g.city.war.done(id));assert.ok(owners.length&&owners.every(k=>k==='enemy'));
 assert.equal(t.w.snapshot().lit,undefined)
});

test('close checkpoint restores its garrison and reserve records never alias a live truck array',()=>{
 const t=town(),id='liberty-reserve';t.go(id,11);assert.equal(t.men(id).length,4);
 t.use(id,'tyre0');const saved=t.w.snapshot();t.use(id,'tyre1');
 assert.deepEqual(saved.at[id].trucks,[1,0]);
 const a=town();a.w.restore(saved);a.w.state(id).trucks[1]=1;assert.deepEqual(saved.at[id].trucks,[1,0]);
 a.w.restore({at:{[id]:{trucks:null}}});assert.deepEqual(a.w.state(id).trucks,[0,0])
});

test('a rearmed guard and a guard below one HP both survive a save',()=>{
 const id='stairs-tower',t=town();t.go(id,22);
 const [a,b]=t.men(id);
 a.yielded=true;a.alive=false;t.step(.6);assert.equal(t.w.snapshot().men[a.id],0);
 a.yielded=false;a.alive=true;b.health=.35;
 const again=t.again();again.go(id,22);
 assert.equal(again.men(id).find(e=>e.id===a.id).health,a.maxHealth);
 assert.equal(again.men(id).find(e=>e.id===b.id).health,1)
});

function stampAt(t,id){
 const s=t.go(id,38),{P}=t;
 P.crouched=P.grounded=true;
 P.pos.copy(s.at(6,-2.22));P.pos.y=s.charge.y;
 const stamp=t.item(id,'stamp');
 assert(stamp.enabled());assert(!t.item(id,'charge').enabled());
 stamp.onUse();t.step(.1);assert(!stamp.enabled());return s
}
function quarantine(t,id,s){
 const reject=t.item(id,'reject'),[x,z]=s.local(reject.pos.x,reject.pos.z);
 const sign=Math.sign(z+2.1);
 t.P.pos.copy(s.at(x,-2.1-sign*1.65));assert(!reject.enabled(),'wrong side');
 t.P.pos.copy(s.at(x,-2.1+sign*1.65));assert(reject.enabled());
 reject.onUse();t.step(.1);assert(!t.g.city.war.done(id));
}
test('each district has a physical inspection form and a quiet exit, no blast or free receipt on reload',()=>{
 for(const id of ['stairs-supply','vera-supply','mast-supply','rustaveli-supply']){
  const t=town(),s=stampAt(t,id);
  t.g.ai.alert='suspicious'; // A rock can turn a head without a sighting.
  quarantine(t,id,s);
  const reset=t.again();reset.go(id,30);assert(!reset.g.city.war.done(id));
  assert(!reset.item(id,'reject').enabled());
  t.go(id,22);assert(!t.g.city.war.done(id));
  t.go(id,25);
  assert(t.g.city.war.done(id)&&t.w.state(id).rejected&&!t.w.state(id).burnt);
  assert.equal(t.paid.length,1);
  assert(lit(s,'stack')&&!lit(s,'ash'));
  const reloaded=t.again(),q=reloaded.go(id,32);
  assert(reloaded.w.state(id).rejected&&lit(q,'stack')&&!lit(q,'ash'));
  assert(!reloaded.item(id,'charge').enabled()&&!reloaded.item(id,'stamp').enabled());
  assert.equal(reloaded.paid.length,0)
 }
});
test('a spotted, violent, abandoned or competing attempt leaves the shipment live and the charge available',()=>{
 const id='stairs-supply';
 for(const interrupt of [
  t=>t.g.bus.emit('ai:sighting',{}),t=>t.g.bus.emit('shot',{by:'player',suppressed:true}),
  t=>t.g.bus.emit('enemy:killed',{by:'player'}),t=>t.g.weapons.holstered=false,
  t=>t.g.city.prisons={active:true},t=>t.g.city.activities={summary:()=>({})},
  t=>t.g.ai.alert='combat',t=>t.go(id,60)
 ]){
  const t=town(),s=stampAt(t,id);quarantine(t,id,s);interrupt(t);t.step(.1);t.go(id,25);
  assert(!t.g.city.war.done(id)&&!t.w.state(id).rejected);
  assert(t.item(id,'charge').enabled())
 }
});
