// The army's roofs, headless: the real survey, the real body. Every way up is walked or climbed, nothing stands in anybody's way,
// soldiers can stand on every roof, and the plan of who is up there keeps its limits and its dead.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {Physics} from '../src/core/physics.js';import {Nav} from '../src/core/nav.js';import {Bus} from '../src/core/bus.js';import {Motor} from '../src/player/motor.js';import {Batch,Colliders} from '../src/world/batch.js';
globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js'),{roofPosts}=await import('../src/city/roof-posts.js'),{inside}=await import('../src/world/geo.js');
const {pavementWalks}=await import('../src/city/survey-life.js'),{Paths}=await import('../src/ai/paths.js'),{locationsFor}=await import('../src/city/shop-sites.js');
const {installArmyDay,LIMIT}=await import('../src/city/army-day.js'),{installArmyRoofs,manned}=await import('../src/city/army-roofs.js');
const m=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),fetch=globalThis.fetch,G={heightAt:()=>8.52};
globalThis.fetch=async url=>new Response(await fs.readFile(url));
const u=await buildSurvey(G,new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene());globalThis.fetch=fetch;ph.build(C.build());
const R=u.roofPosts,motor=new Motor(ph),V=(x,y,z)=>new T.Vector3(x,y,z),down=V(0,-1,0);
function walk(pos,path,speed=4.4){
 const vel=V(0,0,0),dt=1/60;motor.grounded=false;motor.over=false;
 for(const [X,Z] of path){let left=700;while(Math.hypot(X-pos.x,Z-pos.z)>.25){
  if(!left--)return {stuck:[X,Z],at:pos.toArray().map(v=>+v.toFixed(2))};
  const d=Math.hypot(X-pos.x,Z-pos.z);vel.x=(X-pos.x)/d*speed;vel.z=(Z-pos.z)/d*speed;if(!motor.grounded)vel.y-=20*dt;else vel.y=0;motor.move(pos,vel,1.8,dt)}}
 return {end:pos}
}
const near=(L,x,z)=>{let b=1e9;for(let i=1;i<L.length;i++){const [a,c]=L[i-1],X=L[i][0]-a,Z=L[i][1]-c,t=Math.max(0,Math.min(1,((x-a)*X+(z-c)*Z)/(X*X+Z*Z||1)));b=Math.min(b,Math.hypot(x-a-t*X,z-c-t*Z))}return b};
test('twelve roofs in the five districts, two or more in each',()=>{
 assert.equal(R.length,12);const by={};for(const p of R)by[p.district]=(by[p.district]||0)+1;console.log(by,R.map(p=>`${p.id} ${p.pos.toArray().map(v=>v.toFixed(1))} ${p.way.kind}`).join('\n'));
 for(const d of ['stairs','liberty','rustaveli','vera','mast'])assert.ok(by[d]>=2,d)
});
for(const p of R)test(p.id+': a way up from the street to a man\'s back',()=>{
 // he stands on the roof with room around him, and sees the avenue
 for(const q of [p.pos,p.mate,p.rest]){assert.ok(inside(p.poly,q.x,q.z),'off the roof');const h=ph.raycast(V(q.x,q.y+1,q.z),down,2);assert.ok(h&&Math.abs(h.point.y-p.top)<.03,'floor');assert.ok(motor.fits(V(q.x,q.y+.03,q.z),1.8),'no room at '+q.toArray())}
 for(const q of [p.crate,p.flag])assert.ok(inside(p.poly,q.x,q.z),'thing beside the roof');
 const eye=V(p.pos.x,p.top+1.64,p.pos.z),f=[-Math.sin(p.yaw),-Math.cos(p.yaw)];let seen=0;
 for(const r of u.roads)for(let i=1;i<r.length;i++){const [a,b]=r[i-1],n=Math.ceil(Math.hypot(r[i][0]-a,r[i][1]-b)/4);for(let k=0;k<n;k++){const x=a+(r[i][0]-a)*k/n,z=b+(r[i][1]-b)*k/n,d=Math.hypot(x-eye.x,z-eye.z);if(d<130&&((x-eye.x)*f[0]+(z-eye.z)*f[1])/d>.5&&ph.lineOfSight(eye,V(x,u.ground(x,z)+1.3,z)))seen+=4}}
 console.log(p.id,'watches',seen,'m of avenue');assert.ok(seen>=40,'blind: '+seen);
 const w=p.way;if(w.kind==='route'){assert.ok(w.path.some(([x,z])=>inside(p.poly,x,z)),'the route crosses this roof');for(const q of [[-1.4,.56],[0,.56],[1.4,.56],[3.1,.85]]){const c=p.on(...q);assert.ok(near(w.path,c.x,c.z)>.75,'things on the path')}return}
 assert.ok(!ph.lineOfSight(eye,V(w.foot.x,w.foot.y+1.6,w.foot.z)),'the foot lies under his eyes');
 assert.ok(u.distance(...w.path[0])<14.5,'starts at the pavement');assert.ok(w.path[0][1]<-180);
 const [x,z]=w.path[0],pos=V(x,u.ground(x,z)+.05,z);
 let r=walk(pos,w.kind==='ladder'?[...w.path.slice(1),[w.foot.x,w.foot.z]]:w.path.slice(1));assert.ok(r.end,JSON.stringify(r));
 if(w.kind==='ladder'){
  const k=G.climbs.find(c=>c.roofPost===p.id),h=k.top.y-k.bottom.y;assert.ok(h>4&&h<13);assert.ok(Math.abs(pos.y-k.bottom.y)<.15);
  for(let y=.15;y<h;y+=.25)assert.ok(motor.fits(k.hold.clone().setY(k.bottom.y+y),1.8),'climb '+y);
  assert.ok(k.rungs.end>k.top.y,'reaches the roof');assert.ok(motor.fits(k.top.clone().setY(k.top.y+.02),1.8),'landing');pos.copy(k.top)
 }
 assert.ok(Math.abs(pos.y-p.top)<.1,'on the roof '+pos.y+' '+p.top);
 // and on, from behind: the landing is out of the corner of his eye, or far off
 const X=pos.x-p.pos.x,Z=pos.z-p.pos.z,D=Math.hypot(X,Z);assert.ok(D>12||(X*f[0]+Z*f[1])/D<.35,'climbs into his view');
 const b=V(p.pos.x-f[0]*1.3,0,p.pos.z-f[1]*1.3),q=inside(p.poly,b.x,b.z)?b:p.mate;
 const step=route(p,pos,q);assert.ok(step,'no way over the roof')
});
// a grid over the roof: is there a way between props for the body
function route(p,a,b){
 const S=.4,key=(i,j)=>i+','+j,seen=new Set([key(0,0)]),q=[[0,0]];
 for(let n=0;n<q.length&&n<9000;n++){const [i,j]=q[n],x=a.x+i*S,z=a.z+j*S;if(Math.hypot(x-b.x,z-b.z)<.5)return n;
  for(const [c,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=key(i+c,j+d),X=x+c*S,Z=z+d*S;if(seen.has(k)||!inside(p.poly,X,Z)||!motor.fits(V(X,p.top+.03,Z),1.8))continue;seen.add(k);q.push([i+c,j+d])}}
 return 0
}
test('clear of walkers, lanes, side routes, forts, shops, checkpoints and parked army',()=>{
 for(const p of R){if(p.way.kind==='route')continue;const {x,z}=p.way.foot;
  for(const w of pavementWalks(u))for(let d=0;d<=w.span;d+=.5)assert.ok(Math.hypot(w.x+d*w.dx-x,w.z+d*w.dz-z)>1.6,p.id+' walker');
  for(const l of u.lanes||[])assert.ok(near(l.points,x,z)>2.2,p.id+' lane');
  for(const [k,l] of Object.entries(u.sideRoutes.paths))assert.ok(near(l,x,z)>2.5,p.id+' route '+k);
  for(const f of u.forts)assert.ok(Math.hypot(f.x-p.pos.x,f.z-p.pos.z)>65,p.id+' fort');
  for(const s of locationsFor(u))assert.ok(Math.hypot(s.x-x,s.z-z)>5,p.id+' shop');
  for(const v of [...u.army.vehicles,...u.army.gates])assert.ok(Math.hypot(v.x-x,v.z-z)>4,p.id+' army')}
});
test('every roof has navigation that soldiers may use',async()=>{
 for(const p of R){const r=8,b=new T.Box3(V(Math.floor(p.pos.x)-r,0,Math.floor(p.pos.z)-r),V(Math.ceil(p.pos.x)+r,p.top+20,Math.ceil(p.pos.z)+r)),nav=new Nav(ph);await nav.build(b,{where:u.navWhere});
  const paths=new Paths(nav,u.shelter.areas),v=V(0,0,0);for(const q of [p.pos,p.mate,p.rest]){assert.ok(paths.snap(q,v,2),p.id);assert.ok(Math.abs(v.y-p.top)<.05&&v.distanceTo(q)<1.1,p.id+' '+v.toArray()+' '+q.toArray())}}
});
test('its own size',()=>{
 const B=new Batch(),before=u.navWhere,n=u.shelter.areas.length;roofPosts({},B,new Colliders(),u);u.navWhere=before;u.shelter.areas.length=n;const t=B.tris();let always=0;for(const [k,v] of B.b)if(k.split('|')[1]==='0')always+=v.v/2-v.q;
 console.log({triangles:t,always});assert.ok(t<12000);for(const v of B.b.values())assert.ok(B.geometry(v).attributes.position.array.every(Number.isFinite))
});
// ---- who is up there: a bare world with the same places
const world=(gone={},presence=1)=>{
 const bus=new Bus(),far=V(0,0,0),g={bus,state:'playing',difficulty:{presence},mission:{id:'stairs'},story:{roaming:true},player:{pos:far,eye:()=>V(far.x,far.y+1.7,far.z),alive:true,speed:0,mode:'walk'},weapons:{holstered:true},
  camera:{getWorldDirection:v=>v.set(0,0,-1)},physics:{lineOfSight:()=>false},world:{uptown:{roofPosts:R}},city:{territories:{liberated:d=>!!gone[d]},occupation:{}},toasts:[]};
 g.ui={toast:t=>g.toasts.push(t)};const L=[],reports=[];
 g.ai={alert:'calm',enemies:L,reports,debug:{t:0,report:e=>{reports.push(e.id);e.state='combat'}},retirePost(e){L.splice(L.indexOf(e),1);return true},
  placePost(s){if(L.some(e=>e.id===s.id))return null;const e={id:s.id,type:s.type,pos:s.pos.clone(),home:s.pos.clone(),eye:V(s.pos.x,s.pos.y+1.64,s.pos.z),stim:V(0,0,0),mem:{pos:V(0,0,0)},yaw:s.yaw,alive:true,state:'post',awareness:0,health:80,maxHealth:80,streetPost:true,actor:{play(){}}};L.push(e);return e},
  withdrawPost(e){L.splice(L.indexOf(e),1);return true}};
 g.city.armyDay=installArmyDay(g);const roofs=installArmyRoofs(g);bus.emit('reset');return {g,roofs,L,gone,go(p){far.set(p.pos.x+60,p.top-9,p.pos.z)},run(t){for(let i=0;i<t*5;i++)roofs.update(.2)}}
};
test('about half of the posts at any hour, and never more than three snipers around him',()=>{
 const w=world();for(let t=0;t<1700;t+=60){w.roofs.clock=t;const n=R.filter((_,i)=>w.roofs.manned(i)).length;assert.ok(n>=4&&n<=8,'manned '+n)}
 let most=0,seen=new Set;for(let t=0;t<1700;t+=130)for(const p of R){w.roofs.clock=t;w.go(p);w.run(.6);const s=w.L.filter(e=>e.type==='sniper'&&e.alive);most=Math.max(most,s.length);s.forEach(e=>seen.add(e.id));assert.ok(w.g.city.armyDay.used('snipers')<=LIMIT.snipers)}
 assert.ok(most<=3&&most>=1);assert.equal(seen.size,12,'every post has its turn')
});
test('the level decides how many: a third, half, three quarters of the posts, and two, three or four men around him',()=>{
 for(const [often,part,max] of [[.65,1/3,2],[1,1/2,3],[1.6,3/4,4]]){
  let n=0,k=0,low=99,high=0;for(let t=0;t<3000;t+=7){const m=R.filter((_,i)=>manned(i,t,often)).length;n+=m;k+=12;low=Math.min(low,m);high=Math.max(high,m)}
  console.log(often,'manned',(n/k).toFixed(2),low,'to',high);assert.ok(Math.abs(n/k-part)<.04);assert.ok(low>=part*12-2&&high<=part*12+2);
  const w=world({},often);let most=0;for(let t=0;t<900;t+=90)for(const p of R){w.roofs.clock=t;w.go(p);w.run(.6);most=Math.max(most,w.L.filter(e=>e.type==='sniper').length);assert.equal(w.g.city.armyDay.limit.snipers,max)}assert.ok(most<=max&&most>=1,most+' of '+max)
 }
});
test('a dead sniper stays gone, also in a saved game; another comes after a good while',()=>{
 const w=world(),i=0,p=R[i];w.roofs.clock=0;w.go(p);w.run(1);const e=w.L.find(e=>e.id==='roof-'+p.id);assert.ok(e);
 e.alive=false;e.health=0;e.state='dead';w.g.bus.emit('enemy:killed',{enemy:e});w.run(30);assert.ok(!w.L.some(q=>q.id===e.id&&q.alive));
 const v=world(),s=JSON.parse(JSON.stringify(w.roofs.snapshot()));v.roofs.restore(s);v.go(p);v.run(200);assert.ok(!v.L.some(q=>q.id===e.id));
 v.roofs.clock=840*2+5;v.run(1);assert.ok(v.L.some(q=>q.id===e.id&&q.alive),'relieved at last')
});
test('nobody in a free district, and nobody new while there is trouble',()=>{
 const w=world({stairs:true});w.roofs.clock=0;w.go(R[0]);w.run(2);assert.equal(w.L.filter(e=>e.roof.district==='stairs').length,0);
 const v=world();v.roofs.clock=0;v.g.city.occupation.wanted=true;v.go(R[0]);v.run(2);assert.equal(v.L.length,0)
});
test('his roof: behind him one passes, before his eyes one is warned first',()=>{
 for(const [side,out] of [[1,true],[-1,false]]){
  const w=world(),p=R[0];w.roofs.clock=0;w.go(p);w.run(1);const e=w.L.find(e=>e.id==='roof-'+p.id);w.g.physics.lineOfSight=()=>true;
  w.g.player.pos.set(e.pos.x-Math.sin(e.yaw)*4*side,e.pos.y,e.pos.z-Math.cos(e.yaw)*4*side);w.run(2.5);assert.equal(w.g.ai.reports.length,0);assert.equal(w.g.toasts.length,out?1:0);
  w.run(4);assert.equal(w.g.ai.reports.includes(e.id),out)
 }
});
