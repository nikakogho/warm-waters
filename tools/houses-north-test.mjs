// The four open homes of Rustaveli and Vera on the CPU: walk in from the pavement, through the rooms, out of the back
// door and round to the street again with the real player motor, and the same way for soldiers on the navigation grid.
import test from 'node:test';
import {bedModel} from '../src/world/bed-model.js';
import {wardrobeModel} from '../src/world/wardrobe-model.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Nav} from '../src/core/nav.js';
import {Motor} from '../src/player/motor.js';

globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildGeo,inside}=await import('../src/world/geo.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {HOMES}=await import('../src/city/houses-north.js');
const V=(x,y,z)=>new Vector3(x,y,z);

const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
const puts=[];
Object.assign(G,{decks:[],navLinks:[],panes:[],scan:{put(id,x,y,z){puts.push([id,x,y,z]);return {}}}});
const B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial();
globalThis.fetch=async u=>new Response(readFileSync(u));
const u=await buildSurvey(G,B,C,{opaque:m,cutout:m,farWall:m},new Scene());
const {breakables}=await import('../src/world/breakables.js');
const {Paths}=await import('../src/ai/paths.js');
const {go,move}=await import('../src/ai/move.js');
const ph=new Physics(),opened=[],ctx={scene:new Scene(),physics:ph,ai:{enemies:[]},
 bus:{on(){},emit(k,p){if(k==='door'&&p.by==='guard'&&p.open)opened.push(p.id)}}};
const brk=breakables(ctx,G,C,[]),doors=brk.doors;
ph.build([...u.colliders,...C.build()]);
doors.prep();
const sites=u.northHomes;
// in by the street door, through the rooms and round by the yard; metres in the house's own frame
const INNER={30667:[[5.2,1.4],[6.4,3.1],[11.6,3.1],[14.6,7]],35914:[[10.6,1.3],[9.6,5],[4.4,5.1],[3.6,5.6]],
 39731:[[3.4,1.3],[4.7,6.2],[8,9.6]],28699:[[3.6,1.3],[5.3,5.6],[8.4,7.3]]};
const route=s=>[[s.plan.front.doors[0],-2.3],...INNER[s.plan.id]].map(q=>s.at(...q)).concat(s.way.slice(1));

test('two homes in each district stand on surveyed footprints of their own',()=>{
 assert.equal(sites.length,4);assert.equal(HOMES.length,4);
 assert.equal(HOMES.filter(h=>h.near.startsWith('rustaveli')).length,2);
 assert.equal(HOMES.filter(h=>h.near.startsWith('vera')).length,2);
 for(const s of sites){
  assert.ok(!(u.walkups||[]).some(w=>inside(s.poly,w.x,w.z)),'no stairwell inside '+s.plan.name);
  assert.ok(u.distance(...s.at(s.plan.front.doors[0],-1))<18,'street door on the pavement');
  assert.ok(s.split-s.floor>2.75&&s.split-s.floor<3.3,'headroom '+(s.split-s.floor));
  for(const d of s.doors)assert.ok(s.floor-u.ground(d.x,d.z)<(d.edge?.95:.36),s.plan.name+' step '+(s.floor-u.ground(d.x,d.z)));
 }
 assert.equal(new Set(HOMES.map(h=>h.name)).size,4)
});

test('every home is furnished, glazed and named once for the saves',()=>{
 const ids=G.homeItems.map(q=>q.id);assert.equal(new Set(ids).size,ids.length);
 assert.equal(new Set(G.panes.map(p=>p.part)).size,G.panes.length);
 for(const s of sites){
  const mine=G.homeItems.filter(q=>q.id.startsWith('house-'+s.plan.id+'-')),table=mine.find(q=>q.kind==='table');
  assert.equal(mine.filter(q=>q.on===table.id).length,4);
  assert.equal(mine.filter(q=>q.kind==='door').length,2);
  assert.ok(mine.some(q=>q.kind==='bulb'&&q.light));
  assert.ok(G.panes.filter(p=>p.part.startsWith('glass#'+s.plan.id+'.')).length>=5);
  for(const q of mine)if(q.kind!=='door'){const [a,d]=s.local(q.pos[0],q.pos[2]);assert.ok(a>.4&&a<s.span[1]-.4&&d>.4&&d<s.depth-.4,q.id+' in a wall '+[a,d])}
 }
});

test('the player walks in, through and out of the back, both ways',()=>{
 const M=new Motor(ph),v=new Vector3(),dt=1/60;
 for(const s of sites){
  const pts=route(s);
  for(const way of [pts,[...pts].reverse()]){
   const pos=V(way[0][0],u.ground(...way[0])+.02,way[0][1]);M.grounded=true;
   for(const [x,z] of way.slice(1)){
    let t=0;
    for(;t<10&&Math.hypot(x-pos.x,z-pos.z)>.08;t+=dt){v.set(x-pos.x,0,z-pos.z).clampLength(0,3.4*dt).multiplyScalar(1/dt);M.move(pos,v,1.78,dt)}
    const here=()=>s.plan.name+' at '+s.local(pos.x,pos.z).map(q=>q.toFixed(2))+' '+(pos.y-s.floor).toFixed(2)+' going to '+s.local(x,z).map(q=>q.toFixed(2));
    assert.ok(t<10,'stuck: '+here());assert.ok(M.grounded&&M.headroom(pos,1.78),here());
    const [a,d]=s.local(pos.x,pos.z);if(a>.4&&a<s.span[1]-.4&&d>.4&&d<s.depth-.4)assert.ok(Math.abs(pos.y-s.floor)<.06,here())
   }
  }
 }
});

test('soldiers can follow through the house, and nobody takes it as a short cut',async()=>{
 for(const s of sites){
  const c=s.at(s.span[1]/2,s.depth/2),nav=new Nav(ph);
  await nav.build(new Box3(V(Math.floor(c[0])-32,s.floor-12,Math.floor(c[1])-32),V(Math.floor(c[0])+32,s.floor+40,Math.floor(c[1])+32)),{where:u.navWhere,skip:['water','ceiling'],links:G.navLinks});
  const on=([x,z])=>V(x,u.ground(x,z),z),pts=route(s),mid=INNER[s.plan.id][1],room=V(...[s.at(...mid)].flatMap(([x,z])=>[x,s.floor,z]));
  const indoors=p=>{const [a,d]=s.local(p.x,p.z);return a>0&&a<s.span[1]&&d>.3&&d<s.depth-.3};
  for(const end of [on(pts[0]),on(pts.at(-1))])for(const [a,b] of [[end,room],[room,end]]){
   const p=nav.path(a,b);assert.ok(p?.length&&p.at(-1).distanceTo(b)<1.6,s.plan.name+' has no way for a soldier')
  }
  // above the furniture there is only the roof: the closed storeys are no floor to stand on
  for(const n of nav.nodes)if(indoors(n)&&!n.blocked)assert.ok(n.y<s.floor+2.1||n.y>s.top-.2,'floor over the ceiling '+n.y);
  // the street in front is walked past the door, not through the room
  const L=s.plan.id===35914?29.2:s.span[1],p=nav.path(on(s.at(-3,-2)),on(s.at(L+3,-2)));
  assert.ok(p?.length&&!p.some(indoors),s.plan.name+' pulls the street path indoors')
 }
});

test('saves: old ones leave the new steps, current ones stay in the rooms',()=>{
 assert.equal(u.layoutVersion,u.walkups?.some(w=>w.v===15)?15:14);
 for(const s of sites){
  for(const d of s.doors){
   const [x,z]=d.f.at(d.u,.5),old=[x,u.ground(x,z)+.04,z],out=u.resumePosition(old,13);
   assert.ok(new Motor(ph).fits(V(...out),1.78),'clear migrated landing '+s.plan.name+' '+d.edge);
   assert.notDeepEqual(out,old);assert.ok(Math.hypot(out[0]-d.x,out[2]-d.z)>1.8);
   assert.equal(u.resumePosition(out,13),out);assert.equal(u.resumePosition(old,14),old)
  }
  for(const [a,d] of s.plan.line){
   const [x,z]=s.at(a,d),pole=[x,u.ground(x,z)+.04,z],out=u.resumePosition(pole,13);
   assert.notDeepEqual(out,pole);assert.equal(u.resumePosition(out,13),out);
   assert.ok(new Motor(ph).fits(V(...out),1.78),'clear laundry landing '+s.plan.name)
  }
  const [x,z]=s.at(...INNER[s.plan.id][1]),room=[x,s.floor+.03,z];
  assert.equal(u.resumePosition(room,14),room);
  for(const q of INNER[s.plan.id]){
   const [a,b]=s.at(...q),point=[a,s.floor+.03,b];
   assert.equal(u.resumePosition(point,14),point);
   assert.equal(u.resumePosition(point,u.layoutVersion),point);
   assert.ok(new Motor(ph).fits(V(...point),1.78),'clear room '+s.plan.name+' '+q)
  }
  const roof=[x,s.top+.04,z];assert.equal(u.resumePosition(roof,13),roof)
 }
});

test('the yards stay clear of the neighbours and the old mask is only extended',()=>{
 for(const s of sites){
  for(const [x,z] of s.way){assert.ok(u.navWhere(x,z));assert.ok(u.distance(x,z)<33,'inside the fence')}
  for(const q of u.footprintsSurvey)if(q[3]!==s.poly)for(const [x,z] of s.way)assert.ok(!inside(q[3],x,z))
 }
})

test('the four homes stay small beside the street stream',async()=>{
 const {buildNorthHomes}=await import('../src/city/houses-north.js');
 const b=new Batch(),c=new Colliders();
 buildNorthHomes({scan:{put(){}}},b,c,{ground:u.ground,footprintsSurvey:u.footprintsSurvey,northHomes:sites.map(({plan,poly,y,top,split,low,color})=>({plan,poly,y,top,split,low,color}))});
 let near=0,always=0;for(const [k,q] of b.b)k.split('|')[1]==='0'?always+=q.v*31:near+=q.v*31;
 const solids=Object.values(c.s).reduce((n,q)=>n+q.length/9,0);
 console.log({near,always,triangles:b.tris(),solids});
 // Keep the existing limit for the houses including their original
 // 6-box bed / 5-box wardrobe proxies. Charge only the extra detail in
 // four beds and five cupboards to a bounded, streamed furnishing budget.
 const bytes=model=>{
  const part=new Batch({chunk:0});model(part,0);
  return [...part.b.values()].reduce((sum,q)=>sum+q.v*31,0)
 };
 const bed=bytes(bedModel)-6*24*31,cupboard=bytes(wardrobeModel)-5*24*31;
 assert.ok(bed<=73000&&cupboard<=32000&&bed+cupboard<=105000);
 assert.ok(near-4*bed-5*cupboard<6.4e5&&always<2.2e5&&solids<2500);
 assert.ok(near<1092000)
});



test('a real guard opens each door in pursuit with no stuck correction',async()=>{
 for(const s of sites){
  doors.prep();
  const c=s.at(s.span[1]/2,s.depth/2),nav=new Nav(ph);
  await nav.build(new Box3(V(Math.floor(c[0])-32,s.floor-12,Math.floor(c[1])-32),V(Math.floor(c[0])+32,s.floor+40,Math.floor(c[1])+32)),{where:u.navWhere,skip:['water','ceiling'],links:G.navLinks});
  const paths=new Paths(nav);
  for(const [i,d] of s.doors.entries()){
   const [x,z]=d.f.at(d.u,1.95),[a,b]=d.f.at(d.u,-2.1),home=V(x,u.ground(x,z),z),into=V(a,s.floor,b);
   const e={type:'rifleman',state:'combat',eye:V(),pos:home.clone(),goal:V(),actor:{root:{rotation:{}}},alive:true,n:0,stagger:0,speed:0,gy:home.y,yaw:0,faceYaw:null};
   const A={ctx,paths,frame:0,t:0,enemies:[e],stats:{stuck:0}};
   ctx.ai.enemies=A.enemies;
   doors.reset();opened.length=0;
   for(const dest of [into,home]){
    go(A,e,dest,3.6);
    for(let n=0;n<600&&!e.arrived;n++){
     A.frame++;A.t+=1/60;paths.update(2);doors.update(1/60);move(A,e,1/60)
    }
    const note=s.plan.name+' door '+i+' at '+e.pos.toArray()+' to '+dest.toArray()+' opened '+opened;
    assert.ok(e.arrived&&!e.noPath&&e.pos.distanceTo(dest)<1.4,note);
    assert.ok(opened.includes('house-'+s.plan.id+'-door-'+i),note);
    assert.equal(A.stats.stuck,0,note)
   }
  }
 }
});
