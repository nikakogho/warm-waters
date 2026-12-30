// The arrest without a screen: real streets, real traffic and the real path code; soldiers are simple stand-ins that follow orders.
// Every way it can end: watched, prevented at the door, freed on the pavement, freed from the truck, truck stopped later, a fight
// that the soldiers win, reset and load. After each one nothing may be left behind.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Scene,Vector3,PerspectiveCamera} from 'three';
globalThis.location={search:'?city=1'};
const {Bus}=await import('../src/core/bus.js'),{makeSurvey,roadHeight}=await import('../src/city/ribbon.js'),{layout}=await import('../src/city/survey.js'),{fortSites}=await import('../src/city/fort-sites.js');
const {armySites}=await import('../src/city/army-sites.js'),{BUSY,parkedRow}=await import('../src/city/parked-cars.js'),{installLife}=await import('../src/city/life.js'),{boulevardCircuit}=await import('../src/city/survey-life.js');
const {installArmyDay}=await import('../src/city/army-day.js'),{installArmyRaids,raidSites}=await import('../src/city/army-raids.js'),{move,go}=await import('../src/ai/move.js');
const geo=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const u=Object.assign({},geo,layout(geo.roads),{ground:roadHeight,survey:true});u.forts=fortSites(u);u.army=armySites(u,BUSY);u.parked=parkedRow(u);
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),V=(...a)=>new Vector3(...a);
let made=0;
const actor=()=>({root:{position:V(),rotation:{y:0},visible:true},pose:'idle',play(p){this.pose=p},setMove(){},setWeaponVisible(){},aimAt(){},dispose(){assert.ok(!this.gone,'disposed twice');this.gone=true;made--}});
function town(presence=1){
 made=0;const world={uptown:u,groundAt:roadHeight},P={pos:V(),yaw:0,mode:'walk',alive:true,tagged:[],list:[],addInteractable(i){this.list.push(i)},eye(){return this.pos.clone().setY(this.pos.y+1.7)}};
 const g={world,scene:new Scene(),bus:new Bus(),state:'playing',mission:{id:'stairs'},story:{roaming:true},vehicles:{cars:[],raycast:()=>null},player:P,physics:{lineOfSight:()=>true,raycast:()=>null,depenetrate(){}},weapons:{fx:{},enemyFire(){}},camera:new PerspectiveCamera(),time:0,difficulty:{presence}};
 const said=[],paid=[];g.ui={toast:t=>said.push(t),subtitle:(who,t)=>said.push(who+': '+t)};
 g.actors={spawn(){made++;return actor()}};
 const enemies=[],A={enemies,alive:0,joins:[],frame:0,stats:{stuck:0},t:0,ctx:g,enter(e,s){e.state=s},P,
  paths:{cancel(){},ok:()=>true,snap:(p,o=V())=>o.copy(p),request(o,a,b,cb){cb([b.clone()])}}};
 g.ai={debug:A,enemies,bodies:[],alert:'calm',noise(){},challengePost(){},retirePost:e=>{if(!e.alive&&!e.yielded){out(e);return true}},withdrawPost(e){if(!e.alive)return false;out(e);A.alive--;return true},
  deployPost(s,t){if(t.speed>.3||t.wreck)return null;const q=t.mesh.position.clone().addScaledVector(t.dir,-4.65);if(enemies.some(e=>e.alive&&flat(e.pos,q)<1.1))return null;
   const a=g.actors.spawn();a.root.position.copy(q);const e={id:s.id,n:enemies.length,type:'rifleman',actor:a,pos:a.root.position,home:s.pos.clone(),yaw:0,health:100,maxHealth:100,alive:true,state:'post',speed:0,speedWant:0,path:null,pi:0,goal:V(),arrived:true,stagger:0,eye:V(),faceYaw:null,streetPost:true,gy:q.y,awareness:0};enemies.push(e);A.alive++;t.stop=Math.max(t.stop,2);return e}};
 const out=e=>{enemies.splice(enemies.indexOf(e),1);e.actor.dispose()};
 g.city={territories:{liberated:()=>false},progression:{award:(k,r)=>{if(paid.some(q=>q[0]===k))return false;paid.push([k,r]);return true}},requestSave(){}};
 const life=g.city.life=installLife(g,{road:boulevardCircuit(world),walkers:[],crossing:[],crowd(){},offsets:[0,-18,-600,-1200,-1800]});
 g.city.armyDay=installArmyDay(g);const raids=g.city.armyRaids=installArmyRaids(g);g.bus.emit('reset');
 const step=(s,f)=>{for(let t=0;t<s;t+=1/20){g.time+=1/20;A.frame++;for(const e of [...enemies]){if(!e.alive)continue;if(e.script&&e.script(e,1/20)){if(!e.ghost)move(A,e,1/20);continue}if(e.state==='post')e.duty?.(A,e,1/20);move(A,e,1/20)}life.update(1/20);raids.update(1/20);if(f?.())return true}return false};
 // from a side street, out of sight of nothing: `blind` says whether walls stand in between
 const start=(id=raidSites(u)[0].id)=>{const q=raidSites(u).find(q=>q.id===id);P.pos.set(q.x-q.dx*55,q.y,q.z-q.dz*55);P.yaw=Math.atan2(P.pos.x-q.x,P.pos.z-q.z);g.camera.rotation.y=P.yaw;g.camera.updateMatrixWorld();
  g.physics.lineOfSight=(a,b)=>flat(a,b)<20;let ok=false;for(let i=0;i<40&&!ok;i++){ok=raids.begin(id);step(.5)}assert.ok(ok,'no scene at '+id);return raids.scene};
 const until=(ph,s=140)=>step(s,()=>!raids.scene||[].concat(ph).includes(raids.scene.phase));
 const kill=e=>{e.alive=false;A.alive--;e.state='dead';g.bus.emit('enemy:killed',{enemy:e,by:'player'})};
 const hot=on=>{g.ai.alert=on?'combat':'calm';for(const e of enemies)if(e.alive){e.state=on?'combat':'post';e.path=null;e.arrived=true}};
 const use=at=>{P.pos.copy(at);step(.1);const i=P.list.find(i=>i.id==='raid-free');assert.ok(i.enabled(),'cannot be freed');i.onUse()};
 // he goes away: everything has to follow
 const clean=()=>{P.pos.x+=900;step(90);assert.equal(raids.scene,null);assert.deepEqual(enemies.map(e=>e.id+e.state),[]);assert.equal(made,0,'actors left');assert.deepEqual([...g.city.armyDay.leases].filter(l=>l.owner!=='raid-soon'),[]);assert.equal(g.city.streetDoorKit.busy,0);const t=life.raid.truck;assert.ok(!t.berth||!life.raid.out);assert.equal(t.prisoners,0)};
 return {g,P,A,life,raids,enemies,said,paid,step,start,until,kill,hot,use,clean}
}
// one with a house door, nobody taken from the pavement
const house=t=>{for(let i=0;i<60;i++){const r=Math.random;Math.random=()=>.5;try{return t.start()}finally{Math.random=r}}};

test('places all over the occupied town, at house doors, away from churches and checkpoints',()=>{
 const l=raidSites(u),by={};for(const q of l)by[q.district]=(by[q.district]||0)+1;
 for(const d of ['liberty','rustaveli','vera','mast'])assert.ok(by[d]>=3,d+' '+by[d]);
 for(const q of l){assert.ok(flat(q,{x:-994,z:-1077.5})>=48);assert.ok(u.army.gates.every(k=>flat(k,q)>=32));assert.ok(u.army.vehicles.every(k=>flat(k,q.truck)>4))}
 for(const q of l)assert.ok(q.lat<=16&&!q.door.scanned);
 const corner=l.find(q=>q.district==='liberty'&&Math.sin(q.door.yaw)*q.dz-Math.cos(q.door.yaw)*q.dx<.93);
 assert.ok(corner&&Math.sin(corner.door.yaw)*corner.dz-Math.cos(corner.door.yaw)*corner.dx>=Math.cos(Math.PI/6));
 const {g,raids}=town();
 assert.ok(raids.fits(corner));
 g.physics.lineOfSight=a=>flat(a,corner)>.5;
 assert.equal(raids.fits(corner),false);assert.equal(raids.why,'blocked doorstep')
});
test('watched to the end: they are led out, put in, driven off; no reward, nothing left',()=>{
 const t=town(),s=house(t),seen=[];let steps=0;
 const ok=t.step(260,()=>{if(!t.raids.scene)return true;const p=s.phase;if(seen.at(-1)!==p)seen.push(p);if(p==='away'&&++steps===1)assert.ok(s.people.every(c=>c.state==='aboard')&&s.men.every(m=>m.in)&&t.life.raid.truck.prisoners===s.people.length)});
 console.log(seen.join(' '));assert.ok(ok,'still '+s.phase);assert.deepEqual(seen,['drive','out','knock','enter','inside','lead','board','away']);
 assert.equal(t.paid.length,0);assert.ok(!t.life.raid.out);t.clean()
});
test('the guards fall before the door is open: somebody comes out and says thank you',()=>{
 const t=town(),s=house(t);t.until('knock');for(const m of s.men)t.kill(m.e);assert.ok(t.until('thanks',5));t.step(20,()=>s.phase==='over');
 assert.equal(t.paid.length,1);assert.equal(t.paid[0][1].influence,4);assert.ok(s.people.every(c=>c.gone));t.clean()
});
test('freed on the way to the truck: he runs home, the truck leaves empty',()=>{
 const t=town(),s=house(t);t.until('lead');t.step(20,()=>s.people[0].vis&&s.people[0].i>0);for(const m of s.men)if(m.e)t.kill(m.e);t.step(1);
 assert.equal(s.phase,'open');t.use(s.people[0].pos);t.step(40,()=>s.people.every(c=>c.gone));assert.ok(s.people.every(c=>c.gone));assert.equal(t.paid.length,1);t.clean()
});
test('freed at the truck: he climbs down again',()=>{
 const t=town(),s=house(t);t.until('board');for(const m of s.men)if(m.e)t.kill(m.e);t.step(.3);assert.ok(s.people.some(c=>c.state==='aboard'));
 const q=t.life.raid.truck;t.use(q.mesh.position.clone().addScaledVector(q.dir,-6));assert.equal(q.prisoners>0,true);t.step(30,()=>s.people.every(c=>c.gone));assert.equal(q.prisoners,0);assert.equal(t.paid.length,1);t.clean()
});
test('the truck is chased and stopped: no shot can burn it, the guards get out, the prisoners go free',()=>{
 const t=town(),s=house(t);t.until('away');const q=t.life.raid.truck;t.step(6);q.health=0;assert.ok(q.health>=1);t.P.pos.copy(q.mesh.position).addScaledVector(q.dir,-14);t.g.bus.emit('city:convoyHit',{id:q.id,by:'player'});
 assert.ok(t.until('halted',3));t.step(12,()=>s.men.every(m=>!m.in));assert.ok(s.men.every(m=>m.e));const at=q.mesh.position.clone();t.step(3);assert.ok(at.distanceTo(q.mesh.position)<.1);
 for(const m of s.men)t.kill(m.e);t.step(.5);t.use(q.mesh.position.clone().addScaledVector(q.dir,-6));t.step(120,()=>s.people.every(c=>c.gone));assert.equal(t.paid.length,1);t.clean()
});
test('a fight the soldiers win: prisoners duck, nobody touches them, then it goes on',()=>{
 const t=town(),s=house(t);t.until('lead');t.step(20,()=>s.people[0].vis&&s.people[0].i>0);t.hot(true);t.step(4);assert.ok(s.fight);assert.ok(s.people.filter(c=>c.state==='led').every(c=>c.pose==='panic'));
 const left=s.men.filter(m=>m.e);t.kill(left[0].e);t.step(3);assert.equal(t.P.list[0].enabled(),false);t.hot(false);assert.ok(t.until('away',90),s.phase);assert.ok(s.people.some(c=>c.state==='aboard'));t.step(200,()=>!t.raids.scene);t.clean()
});
test('a reset and a load in the middle leave nothing; what was paid is not paid again',()=>{
 for(const ph of ['drive','out','enter','inside','lead','board','away']){
  const t=town(),s=house(t);assert.ok(t.until(ph),ph);const snap=JSON.parse(JSON.stringify(t.raids.snapshot()));
  if(ph==='lead'){t.raids.restore(snap);assert.equal(t.raids.count,snap.serial)}else{for(const e of t.enemies)e.actor.dispose();t.enemies.length=0;t.g.bus.emit('reset')}
  assert.equal(t.raids.scene,null,ph);t.clean()
 }
});
test('no lockup, no arrests in that district; one that is under way goes on',()=>{
 const t=town(),s=house(t);let open=false;t.g.city.war={active:true,density:()=>1,holds:()=>true,works:(k,d)=>k!=='lockup'||open};
 assert.ok(t.until('away',200),s.phase);assert.ok(s.people.every(c=>c.state==='aboard'));t.step(200,()=>!t.raids.scene);
 const n=t.raids.count;t.P.pos.set(s.q.x-s.q.dx*60,s.q.y,s.q.z-s.q.dz*60);assert.equal(t.raids.begin(s.q.id),false);t.step(900);assert.equal(t.raids.count,n);assert.equal(t.raids.reserved,undefined);
 open=true;t.step(500,()=>t.raids.count>n);assert.ok(t.raids.count>n,'a new lockup, new arrests')
});
test('how often: about four to seven minutes at the middle level, rarer on story, more often on partisan',()=>{
 const got={};for(const k of [.65,1,1.6]){const t=town(k),q=raidSites(u).find(q=>q.district==='vera');t.P.pos.set(q.x+q.dx*70,q.y,q.z+q.dz*70);t.g.physics.lineOfSight=(a,b)=>flat(a,b)<20;let first=0;t.step(3600,()=>{if(t.raids.count&&!first)first=t.g.time});got[k]=t.raids.count;console.log(k,'per hour',t.raids.count,'first after',Math.round(first),'s')}
 assert.ok(got[.65]<got[1]&&got[1]<got[1.6]&&got[1]>=7&&got[1]<=17,JSON.stringify(got))
});

function intercept(t,s){
 t.until('away');t.step(5);
 const truck=s.truck;
 t.P.pos.copy(truck.mesh.position).addScaledVector(truck.dir,-15);
 t.g.bus.emit('city:convoyHit',{id:truck.id,by:'player'});
 assert.ok(t.until('halted',3));assert.ok(t.step(15,()=>s.men.every(m=>!m.in)));
 return truck
}
test('following the truck far from the door keeps the stopped scene and its guards alive',()=>{
 const t=town(),s=house(t),truck=intercept(t,s);
 // The original address is now across town. Stay beside the truck.
 s.q={...s.q,x:s.q.x+1000};
 t.step(4);
 assert.equal(t.raids.scene?.phase,'halted');assert.ok(t.life.raid.out);
 for(const m of s.men)t.kill(m.e);
 t.step(.2);assert.equal(s.phase,'open');
 t.use(truck.mesh.position.clone().addScaledVector(truck.dir,-6));assert.equal(t.paid.length,1);
 t.clean()
});
test('on the road a surviving escort gets back on after combat before the truck moves',()=>{
 const t=town(),s=house(t);intercept(t,s);t.hot(true);t.step(2);
 t.hot(false);t.step(6);
 assert.equal(s.phase,'board');assert.ok(t.until('away',30));
 assert.ok(s.men.every(m=>m.in));t.clean()
});
test('a stopped truck waits fourteen seconds for the all clear at any update rate',()=>{
 const t=town(),s=house(t);intercept(t,s);
 for(let i=0;i<1200;i++)t.raids.update(.01);
 assert.equal(s.phase,'halted');
 for(let i=0;i<250;i++)t.raids.update(.01);
 assert.equal(s.phase,'board');t.clean()
});
test('interrupting the escort before anyone leaves the house does not strand an invisible captive',()=>{
 const t=town(),s=house(t);t.until('lead');assert.ok(s.people.every(c=>!c.vis));
 for(const m of s.men)t.kill(m.e);
 assert.ok(t.until('thanks',2));t.step(8);
 assert.equal(t.paid.length,1);t.clean()
});
test('restoring after a finished scene also retires lingering raid guards and bodies',()=>{
 const t=town(),s=house(t);t.until('knock');t.kill(s.men[0].e);
 t.raids.finish();assert.ok(t.enemies.length);
 t.raids.restore(t.raids.snapshot());assert.equal(t.enemies.length,0);assert.equal(t.A.alive,0);
 t.clean()
});

test('boarding does not make a full escort disappear for the rescue prompt',()=>{
 const t=town(),s=house(t);t.until('away');
 assert.ok(s.men.every(m=>m.in)&&s.truck.speed<.3);
 t.P.pos.copy(s.truck.mesh.position).addScaledVector(s.truck.dir,-6);
 const prompt=t.P.list.find(i=>i.id==='raid-free');
 assert.equal(prompt.enabled(),false);prompt.onUse();
 assert.equal(t.paid.length,0);t.clean()
});
test('a second fight while reboarding never returns a guard to the house',()=>{
 const t=town(),s=house(t),truck=intercept(t,s);
 t.hot(true);t.step(1);t.hot(false);
 assert.ok(t.step(15,()=>s.phase==='board'&&s.men.some(m=>m.glide)));
 const m=s.men.find(m=>m.glide);t.hot(true);t.step(.1);
 assert.ok(flat(m.e.pos,truck.mesh.position)<8);t.clean()
});

test('raid guards carry their own wounds and marks between bench and street',async()=>{
 const {seatedTags}=await import('../src/city/seated-tags.js');
 const t=town(),tags=t.P.seatedTags=seatedTags(t.g,t.P),s=house(t),a=s.truck;
 const riders=()=>a.mesh.children.filter(o=>o.visible&&o.userData.rider);
 const marked=s.men.at(-1),other=s.men[0],crew=a.raidCargo;
 assert.deepEqual(riders().map(b=>b.userData.rider),s.men.map(m=>m.id));
 tags.board(a,marked,{tagged:true});assert.equal(tags.markers()[0].count,1);
 assert.deepEqual(crew.hitRider(marked.id,9),{killed:false});
 assert.deepEqual(crew.hitRider(other.id,42),{killed:true});
 assert.equal(crew.hitRider(other.id,9),undefined);
 assert.ok(t.until('knock'));
 assert.equal(other.e,null);assert.equal(marked.e.health,50);
 assert.equal(marked.e.tagged,true);assert.ok(t.P.tagged.includes(marked.e));
 assert.equal(tags.markers().length,0);
 assert.ok(t.until('away'));
 assert.ok(tags.has(a,marked));assert.equal(marked.hp,50);
 assert.equal(t.P.tagged.length,0);
 assert.equal(riders().length,s.men.length-1);
 for(const b of riders())for(const c of s.people)if(c.state==='aboard'){
  const q=a.mesh.worldToLocal(c.pos.clone());
  assert.ok(flat(b.position,q)>.85,'civilian and soldier share a seat')
 }
 assert.deepEqual(crew.hitRider(marked.id,9),{killed:true});
 assert.equal(tags.has(a,marked),false);assert.equal(marked.in,false);
 t.raids.wipe();assert.equal(a.raidCargo,undefined);assert.equal(riders().length,0)
});

test('destroying the inbound truck removes all riders before the dismount tick',()=>{
 const t=town(),s=house(t),a=s.truck;
 assert.ok(s.men.every(m=>m.in));
 t.life.damageTraffic(a,1e5,'player');
 assert.ok(a.wreck);assert.ok(s.men.every(m=>m.lost&&!m.in&&!m.e));
 assert.ok(!a.mesh.children.some(o=>o.visible&&o.userData.rider));
 t.step(6);assert.ok(s.men.every(m=>!m.e));t.clean()
});
