// The garrison's day without a window: every kind of scene begins, plays, ends, and gives back its place, its walkers and its things,
// also when somebody shoots, on a restart and when the district is freed. A flat street with one long wall, the real movement of the AI.
import test from 'node:test';import assert from 'node:assert/strict';import {Vector3,Group,PerspectiveCamera} from 'three';
globalThis.location={search:'?city=1&survey=1'};
const {Bus}=await import('../src/core/bus.js'),{installArmyDay}=await import('../src/city/army-day.js'),{installArmyRoutine,wants,share}=await import('../src/city/army-routine.js');
const {move,go}=await import('../src/ai/move.js'),{streetCrowd,crowdOf}=await import('../src/city/pedestrians.js'),{along}=await import('../src/city/survey-sites.js');
const kinds=['smoke','eat','board','phone','sleep','watch','relief','truck','boxes','squad','check','shop'];
const V=(...a)=>new Vector3(...a);
// the road runs along -z at x=-900, the houses stand 15 m from its middle
function city({free=false,often=1}={}){
 const X=-900,road=[[X,-1000],[X,-4700]],g={difficulty:{presence:often},bus:new Bus(),state:'playing',time:0,scene:new Group(),camera:new PerspectiveCamera(),input:{down:()=>false}};
 const p=g.player={pos:V(X+10.9,0,-1350),vel:V(),mode:'walk',yaw:0,eye:()=>p.pos.clone().setY(1.65)};
 const wallHit=(o,d)=>{if(Math.abs(d.x)<.5)return null;const t=((d.x>0?X+15.1:X-15.1)-o.x)/d.x;return t>0?{distance:t,point:o.clone().addScaledVector(d,t),normal:V(-Math.sign(d.x),0,0)}:null};
 g.physics={raycast:(o,d,m=500)=>{if(d.y<-.9)return o.y<m?{distance:o.y,point:V(o.x,0,o.z),normal:V(0,1,0)}:null;const h=wallHit(o,d);return h&&h.distance<m?h:null},lineOfSight:()=>g.clear!==false,depenetrate:q=>({wall:Math.abs(q.x-X)>14.8?V(1,0,0):null})};
 const u={survey:true,roads:[road,[[5000,900],[5000,4900]]],lanes:[],along,distance:(x)=>Math.abs(x-X),ground:()=>0,frontage:{shops:[]},chapters:{},relays:[],stops:[],army:{gates:[],beats:[],vehicles:[]}};
 for(const z of [-1250,-1300,-1450])u.army.vehicles.push({id:'t'+z,kind:'truck',x:X+8.6,y:0,z,yaw:Math.PI,side:1});
 u.doorPlaces=[-1280,-1330,-1420].map((z,i)=>({id:'d'+i,x:X+15,y:0,z,yaw:-Math.PI/2,w:1.4,h:2.4,leaves:2,color:0x8b5640,shop:true}));
 u.frontage.shops=u.doorPlaces.map((q,i)=>({x:q.x,z:q.z,nx:-1,nz:0,trade:['bakery','flowers','wine'][i],seed:i}));
 g.world={uptown:u,groundAt:()=>0};
 const actor=()=>{const a={root:new Group(),setMove(v){a.speed=v},play(c){a.clip=c},setWeaponVisible(){},aimAt(){},dispose(){a.gone=true}};return a};g.actors={list:new Set(),spawn:actor};
 g.weapons={holstered:true};g.vehicles={cars:[]};g.mission={id:'stairs'};g.story={roaming:true};
 // the part of the garrison's AI a calm soldier goes through
 const A={ctx:g,enemies:[],t:0,frame:0,stats:{stuck:0},paths:{cancel(){},ok:()=>true,snap:(q,o=V())=>o.copy(q),request:(e,a,b,cb)=>cb([b.clone()])}};let n=0;
 g.ai={asked:0,fail:0,enemies:A.enemies,alert:'calm',debug:A,
  placePost(s){if(g.ai.fail===++g.ai.asked)return null;const e={id:s.id,n:n++,type:s.type,alive:true,streetPost:true,state:'post',actor:actor(),yaw:s.yaw,postYaw:s.yaw,home:s.pos.clone(),eye:V(),goal:V(),gy:0,speed:0,speedWant:0,stagger:0,path:null,pi:0,awareness:0,health:100,maxHealth:100,faceYaw:null,lookT:0,turnT:0,arrived:true,chatCd:0};e.pos=e.actor.root.position;e.pos.copy(s.pos);A.enemies.push(e);return e},
  withdrawPost(e){if(!e.alive||e.state!=='post'||e.yielded)return false;A.enemies.splice(A.enemies.indexOf(e),1);e.actor.dispose();return true},
  retirePost(e){if(e.alive)return false;A.enemies.splice(A.enemies.indexOf(e),1);return true},
  update(dt){A.t+=dt;A.frame++;for(const e of A.enemies){if(!e.alive)continue;if(e.script&&e.script(e,dt))continue;e.pt=(e.pt||0)-dt;if(e.pt<=0){e.pt=.14;if(e.state==='post'){e.asleep=false;e.duty?.(A,e,.14)}}move(A,e,dt)}}};
 g.city={weather:{hour:12,rainfall:0},territories:{liberated:()=>free||g.freed}};g.city.armyDay=installArmyDay(g);const r=g.city.armyRoutine=installArmyRoutine(g);
 const walks=Array.from({length:12},(_,i)=>({x:X+(i%2?10.9:-10.9),z:-1100-i*42,dx:0,dz:-1,phase:10,span:38,seed:i*2+2,pair:i%5===4,side:1})),crowd=streetCrowd(g,walks);
 const look=(x,z)=>{g.camera.position.copy(p.eye());g.camera.lookAt(x,1.6,z);g.camera.updateMatrixWorld()};look(X,-1000);
 const step=(t,each)=>{for(let i=0;i<t*20;i++){const dt=.05;g.time+=dt;g.ai.update(dt);r.update(dt);crowd(dt,[]);each?.()}};
 return {g,p,r,u,walks,look,step,X}
}
const clean=c=>{assert.equal(c.r.list.length,0);assert.equal(c.g.city.armyDay.leases.size,0,'leases');assert.equal(c.g.ai.enemies.filter(e=>e.alive).length,0,'men');assert.equal(c.r.kit.out,0,'things');assert.ok(c.walks.every(w=>!w.held),'walkers')};
function play(kind){const c=city();c.r.quiet=true;c.step(3);let s=null;for(let i=0;i<60&&!s;i++)s=c.r.play(kind);assert.ok(s,kind+' found no place');return {...c,s}}

for(const kind of kinds)test(kind+': begins out of sight, goes on, and leaves nothing behind',()=>{
 const c=play(kind),{s,p,g}=c;assert.equal(s.kind,kind);assert.equal(s.men.length,c.r.stage.kinds[kind].men);
 for(const e of s.men){const d=e.pos.clone().sub(p.pos),v=g.camera.getWorldDirection(V());assert.ok(d.length()>164||d.normalize().dot(v)<-.1,'in his picture')}
 p.pos.z=s.z+(s.z<p.pos.z?22:-22);g.clear=false;c.look(c.X,s.z);
 c.step(70);assert.ok(!s.broken);if(c.r.list.includes(s))assert.ok(s.men.length&&s.men.every(e=>Number.isFinite(e.pos.x)&&Math.abs(e.pos.x-c.X)<17),'men where they belong');
 s.life=0;p.pos.z+=400;c.step(130);clean(c)
});
for(const kind of kinds)test(kind+': a shot ends it, the men are soldiers again',()=>{
 const c=play(kind),{s,p,g}=c;p.pos.z=s.z+18;c.step(12);const e=s.men.find(e=>!e.script)||s.men[0],n=s.men.length;
 e.alive=false;e.state='dead';g.bus.emit('enemy:killed',{enemy:e});g.bus.emit('shot',{pos:p.pos,by:'player'});for(const q of s.men)if(q.alive)q.state='combat';g.ai.alert='combat';c.step(3);
 assert.ok(s.broken);assert.ok(s.men.every(q=>!q.duty&&!q.act));assert.ok(c.walks.every(w=>!w.held));
 g.ai.alert='calm';for(const q of s.men)q.state='post';p.pos.z+=420;g.clear=false;c.step(8);clean(c);
 assert.equal(c.r.snapshot().losses.length,1);assert.ok(n>=1);const d=city();d.r.restore(c.r.snapshot());assert.ok(d.r.stage.lost({x:e.pos.x,z:e.pos.z+20}))
});
for(const kind of kinds)test(kind+': restart and liberation clear it away',()=>{
 let c=play(kind);c.p.pos.z=c.s.z+15;c.step(9);c.g.ai.enemies.length=0;c.g.bus.emit('reset');assert.equal(c.r.kit.out,0);assert.equal(c.r.list.length,0);assert.equal(c.g.city.armyDay.leases.size,0);assert.ok(c.walks.every(w=>!w.held));
 c=play(kind);c.p.pos.z=c.s.z+15;c.step(5);c.g.freed=true;c.step(1);assert.ok(c.s.broken);c.g.clear=false;c.p.pos.z+=90;c.step(4);clean(c)
});
for(const kind of kinds)test(kind+': a man who could not be placed, and one who is gone in the middle',()=>{
 const n=play(kind).s.men.length;
 for(let k=1;k<=n;k++){
  const c=city();c.r.quiet=true;c.step(3);
  for(let i=0;i<6;i++){c.g.ai.asked=0;c.g.ai.fail=k;assert.equal(c.r.play(kind),undefined)}
  c.step(20);clean(c)
 }
 for(let k=0;k<n;k++)for(const t of [.5,6,14,25,40]){
  // the AI took him away, then: he was out of sight and left before the others
  for(const way of ['lost','left']){
   const c=play(kind),{s,g,p,r}=c;p.pos.z=s.z+20;c.look(c.X+12,s.z);c.step(t);if(!r.list.includes(s)||!s.men[k])continue;
   const e=s.men[k];
   if(way==='lost'){g.ai.enemies.splice(g.ai.enemies.indexOf(e),1);e.actor.dispose()}
   else{const h=r.stage.hidden;r.stage.hidden=q=>q===e.pos;s.over=true;r.close(s);r.stage.hidden=h}
   c.step(30);assert.ok(c.walks.every(w=>!w.held),'walker');
   g.clear=false;p.pos.z+=420;c.step(12);clean(c)
  }
 }
});
test('a passer-by shows his papers and walks on; a noise lets him slip away',()=>{
 let done=0,slipped=0,held=0;
 for(let k=0;k<4;k++){
  const c=play('check');let was=null;
  c.step(200,()=>{const s=c.s;c.p.pos.set(c.X+10.9,0,s.z+24);c.look(c.X+12,s.z);if(s.held.length){was=s.held[0].w??was;held++;if(k===3&&s.held[0].clip==='rtGive'){s.men[0].state='suspicious'}}else if(was&&!was.held){k===3?slipped++:done++;if(k===3)assert.ok(was.brisk>0||was.fear>0||s.slipped);was=null}if(k===3&&c.s.disturbed&&!s.held.length)s.men[0].state='post'})
 }
 assert.ok(held&&done>=3,'checks '+done);assert.ok(slipped>=1)
});
test('a squad keeps its two files and stays on the paving',()=>{
 const c=play('squad'),{s}=c;let worst=0;c.p.pos.x=c.X-8;
 c.step(60,()=>{c.p.pos.z=s.z+50;for(const e of s.men){const o=Math.abs(e.pos.x-c.X);assert.ok(o>11.9&&o<14.3,'off '+o);if(s.file.moving&&s.t>6)worst=Math.max(worst,Math.abs(e.ms-e.act.file.slot()))}});
 assert.ok(worst<1.9,'gap '+worst);assert.ok(Math.abs(s.z-s.site.z)>20)
});
test('five minutes of walking meet several kinds and never more than his share',()=>{
 const c=city(),met=new Set();let top=0,prev='',order=[];c.r.quiet=false;c.step(300,()=>{c.p.pos.z-=.05*1.4;if(c.p.pos.z<-1650)c.p.pos.z=-1050;top=Math.max(top,c.r.list.reduce((n,s)=>n+s.men.length,0));for(const s of c.r.list){if(!s.noted){s.noted=true;assert.notEqual(s.kind,prev);prev=s.kind;order.push(s.kind)}if(Math.abs(s.z-c.p.pos.z)<60)met.add(s)}});
 assert.ok(met.size>=3,[...met].map(s=>s.kind).join()+' of '+order);assert.ok(top<=8,'men '+top)
});
test('harder: more checks, squads and men about; a raid still finds room',t=>{
 const kinds={},n={},levels=[.65,1,1.6],random=Math.random;let seed=7;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;t.after(()=>Math.random=random);
 for(const often of levels){
  const c=city({often});let began=0,hard=0,sum=0,ticks=0;
  for(let k=0;k<8;k++){c.g.bus.emit('reset');c.p.pos.z=-1050-k*60;
   c.step(400,()=>{c.p.pos.z-=.05*2.5;const men=c.r.list.reduce((a,s)=>a+s.men.length,0);sum+=men;ticks++;assert.ok(men<=Math.max(share(c.g.city.armyDay.limit.men),c.r.list.some(s=>s.kind==='squad')?6:0),often+': '+men);for(const s of c.r.list)if(!s.noted){s.noted=true;began++;(kinds[s.kind]??=[0,0,0])[levels.indexOf(often)]++;if(s.kind==='squad'||s.kind==='check')hard++}})}
  n[often]={began,hard,men:sum/ticks}
 }
 const [a,b,c]=levels.map(k=>n[k]);console.log(JSON.stringify(n),JSON.stringify(kinds));
 assert.ok(a.men<b.men&&b.men<c.men,'men about');assert.ok(a.began<c.began,'scenes begun');
 for(const men of [8,10,13])assert.ok(men-share(men)>=4);
 const part=o=>{const w=wants(15,0,o);return (w.check+w.squad)/Object.values(w).reduce((x,y)=>x+y)};assert.ok(part(.65)<part(1)&&part(1)<part(1.6));
 // a load changes the level under a running scene
 const d=city();d.step(20);d.g.difficulty={presence:1.6};d.step(60);assert.ok(d.r.list.length)
});
test('a free district has none of it, and the hour decides what there is',()=>{
 const c=city({free:true});c.step(60);assert.equal(c.r.list.length,0);
 assert.ok(wants(12.5).eat>wants(16).eat);assert.equal(wants(3).shop,0);assert.equal(wants(15,.8).board,0);assert.ok(wants(8).shop>wants(17).shop)
});

test('a staffed site or passing column postpones new scenes without withdrawing witnesses',t=>{
 const random=Math.random;let seed=89;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;t.after(()=>Math.random=random);
 const {p,g,step,r}=city({often:1.6});
 const guards=Array.from({length:5},(_,i)=>g.ai.placePost({id:'fort-out-test-'+i,type:'rifleman',pos:p.pos.clone().add(V(0,0,90+i)),yaw:0}));
 step(30);assert.equal(r.list.length,0);
 g.city.life={traffic:[{i:1,crew:{empty:false},mesh:{position:p.pos.clone().add(V(0,0,75))}}]};
 guards[4].pos.z+=50;
 step(30);assert.equal(r.list.length,0);
 g.city.life.traffic[0].crew.empty=true;
 g.city.life.alerted=true;step(10);assert.equal(r.list.length,0);
 g.city.life.alerted=false;
 for(let i=0;i<80&&!r.list.length;i++)step(.5);
 assert.ok(r.list.length);
 const present=r.list[0].men.slice();assert.ok(present.length);
 g.city.life.traffic[0].crew.empty=false;
 step(.6);
 assert.ok([...guards,...present].every(e=>g.ai.enemies.includes(e)&&e.alive))
});

test('uncleared dumps reserve both the approach and planned marches until the war receipt changes',()=>{
 const {p,r,g,step}=city({often:1.6}),q=r.places;
 q.scan(100);
 const m=q.list.find(m=>m.run&&q.stretch(m).to-m.s>=95);
 assert.ok(m);
 const end=q.stretch(m).to;
 const s={id:'supply-test',kind:'supply',district:m.district,x:m.x,z:m.z};
 g.city.warDepots={sites:[s]};
 let done=false,free=false;
 g.city.war={active:true,done:id=>id===s.id&&done,free:d=>d===m.district&&free,holds:()=>true,density:()=>1.5};
 assert.equal(q.stretch(m),null);
 const other=q.list.find(t=>t.run&&t.st===m.st&&t.side===m.side&&t.s>=m.s+85&&t.s<end);
 assert.ok(other&&q.stretch(other).from>m.s+65);
 p.pos.x=s.x;p.pos.z=s.z;step(35);assert.equal(r.list.length,0);
 done=true;assert.equal(q.stretch(m).to,end);
 done=false;free=true;assert.equal(q.stretch(m).to,end);
 free=false;assert.equal(q.stretch(m),null);
 s.kind='tower';assert.equal(q.stretch(m).to,end)
});
