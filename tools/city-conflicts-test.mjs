// node --test tools/city-conflicts-test.mjs
// CPU audit of authored map coordinates, real access rules and static solids.
// This does not snap to nav, press E or play through individual jobs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene} from 'three';
import {Bus} from '../src/core/bus.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildings} from '../src/world/frontage-data.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {buildForts} from '../src/city/fort-geometry.js';
import {warPlaces} from '../src/city/war-plan.js';
import {outpostSites} from '../src/city/outpost-geometry.js';
import {depotSites} from '../src/city/depot-geometry.js';
import {installWar} from '../src/city/war.js';
import {activityBlock} from '../src/city/activity-access.js';
import {boardsFor} from '../src/city/activity-data.js';
import {locationsFor} from '../src/city/shop-sites.js';
import {printDesk} from '../src/city/print-run.js';
import {footCourts} from '../src/city/foot-courts.js';
import {clubDoor} from '../src/city/boxing.js';
import {hotelSite} from '../src/city/hotel.js';
import {installResidents} from '../src/city/residents.js';
import baths from '../src/missions/baths.js';
import stairs from '../src/missions/stairs.js';

globalThis.location={search:'?city=1&survey=1'};
const {layout,along}=await import('../src/city/survey.js');
const read=name=>JSON.parse(readFileSync(new URL('../src/world/'+name+'.json',import.meta.url)));
const u=makeSurvey(read('tbilisi-route')),scene=new Scene();
Object.assign(u,layout(u.roads),{along,ground:roadHeight,navWhere:()=>false});
footCourts(new Batch(),new Colliders(),u);

// Collect the actual building blocks rather than using restricted-area
// bounds. A fort's detection margin can include part of the next building.
const solids=[];
class Footprints extends Colliders{
 box(surface,x,y,z,w,h,d,yaw=0){solids.push({surface,x,z,w:w/2,d:d/2,yaw})}
 cyl(surface,x,y,z,r,h,n,r1=r){this.box(surface,x,y,z,2*Math.max(r,r1),h,2*Math.max(r,r1))}
}
const C=new Footprints();
buildForts(new Batch(),C,u,scene);
u.war=warPlaces(u);
u.outposts=outpostSites({},C,u);
u.depots=depotSites({},C,u);
const sites=[...u.forts,...u.outposts,...u.depots];
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function game(){
 const receipts=new Set();
 const g={scene,bus:new Bus(),world:{uptown:u,groundAt:roadHeight},mission:{id:'stairs'},story:{roaming:true},
  city:{progression:{claimed:id=>receipts.has(id)}},nav:{path:(a,b)=>[a,b],nearest:v=>v}};
 g.city.war=installWar(g);
 return {g,receipts}
}
const coords=q=>'('+q.x.toFixed(2)+', '+q.z.toFixed(2)+')';
const boards=[...boardsFor(u),printDesk(u)];
const geo=read('geo-data');
const club=clubDoor({by:id=>geo.buildings[id],heightAt:()=>3.3});
const hotel=hotelSite(u),residents=installResidents(game().g);
const point=([x,z])=>({x,z});
const starts=[
 ...boards.map(b=>[b.label+' board',b]),
 ...locationsFor(u).map(q=>['shop '+q.id,q]),
 ['Club Chala',club],['Nardi',residents.table],['hotel entrance',hotel.at(0,8)],
 ['Room 01',hotel.at(-3.4,1.22)],['guestbook',hotel.records],['reception',hotel.phone],
 ['van load',point(along(u.roads[0],1371.6,-10.65))],
 ...['n1','n5'].map(id=>['neighbour '+id,residents.people.find(e=>e.id===id).pos]),
 ...u.relays.map((p,i)=>['relay '+i,point(p)])
];
const stages=boards.flatMap(b=>b.jobs.flatMap(j=>j.stages.map((p,i)=>[j.title+' step '+(i+1),p])));

test('all generated sites block an optional start until that site is won',()=>{
 assert.ok(u.forts.length>=5&&u.outposts.length>=14&&u.depots.length>=13,'Missing military sites');
 assert.equal(sites.length,u.forts.length+u.war.length);
 assert.equal(new Set(sites.map(s=>s.id)).size,sites.length);
 for(const s of sites){
  const {g,receipts}=game(),p=s.at(0,0);
  assert.ok(activityBlock(g,p),s.id+' fails to block its centre '+coords(p));
  receipts.add((s.kind?'war:':'fort:')+s.id);
  assert.equal(activityBlock(g,p),null,s.id+' remains blocked after capture or overlaps a neighbour')
 }
 console.log(u.forts.length,'forts,',u.outposts.length,'outposts,',u.depots.length,'other military lots')
});
test('free-roam starts and delivery points stay clear of military compounds',()=>{
 const {g}=game(),issues=[];
 assert.ok(boards.length>=6&&stages.length>=49,'Missing requests or delivery stages');
 for(const [label,p] of [...starts,...stages]){
  assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z),label);
  const deny=activityBlock(g,p);
  if(deny)issues.push(label+' '+coords(p)+' · '+deny)
 }
 console.log(starts.length,'public anchors including',boards.length,'boards,',stages.length,'job stages');
 assert.deepEqual(issues,[])
});
test('Old Tbilisi guard positions block starts during the story, then reopen',()=>{
 for(const [mission,guards] of [[baths,['flagHeavy','cageGuard','north1']],[stairs,['captain','yard','truck']]]){
  const {g,receipts}=game();
  g.mission=mission;g.story.roaming=false;
  for(const [name,p] of starts)assert.equal(activityBlock(g,p),null,mission.id+' blocks '+name+' '+coords(p));
  for(const id of guards){
   const p=point(mission.enemies.find(e=>e.id===id).at);
   assert.ok(activityBlock(g,p),mission.id+' misses '+id+' '+coords(p));
   const key='mission:'+mission.id;
   receipts.add(key);assert.equal(activityBlock(g,p),null);receipts.delete(key);
   g.story.roaming=true;assert.equal(activityBlock(g,p),null);g.story.roaming=false
  }
 }
});

// Clip a frontage polygon to a rotated military collider. This catches a
// thin wall cutting through a long building even when all corners are clear.
function overlap(s,poly){
 const c=Math.cos(s.yaw),n=Math.sin(s.yaw);
 let p=poly.map(([x,z])=>[(x-s.x)*c-(z-s.z)*n,(x-s.x)*n+(z-s.z)*c]);
 for(const [axis,dir,limit] of [[0,1,s.w],[0,-1,s.w],[1,1,s.d],[1,-1,s.d]]){
  const result=[];
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length];
   const left=limit-a[axis]*dir,right=limit-b[axis]*dir;
   if(left>=0)result.push(a);
   if((left<0)!==(right<0)){
    const t=left/(left-right);
    result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
   }
  }
  p=result
 }
 return Math.abs(p.reduce((area,[x,z],i)=>{const [a,b]=p[(i+1)%p.length];return area+x*b-z*a},0))/2
}
function kerb(s){
 const c=Math.cos(s.yaw),n=Math.sin(s.yaw);
 // The shared field uses 10 m on main roads and 4.5 m on side streets.
 const nx=Math.ceil(s.w*8),nz=Math.ceil(s.d*8);
 let gap=Infinity;
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const x=s.w*(2*i/nx-1),z=s.d*(2*j/nz-1);
  gap=Math.min(gap,u.distance(s.x+x*c+z*n,s.z-x*n+z*c)-10)
 }
 return gap
}
test('the geometry checks catch a crossing wall and a road obstruction',()=>{
 const wall={x:0,z:0,w:8,d:.1,yaw:Math.PI/4};
 const shell=[[-1,-1],[1,-1],[1,1],[-1,1]];
 assert.ok(overlap(wall,shell)>.5);
 assert.equal(overlap({...wall,x:9},shell),0);
 const [x,z]=along(u.roads[0],850);
 assert.ok(kerb({...wall,x,z})< -9)
});
test('military solids avoid the road surface and mapped building shells',()=>{
 const issues=[],shells=buildings.map(([id,,,p])=>{
  const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
  return {id,p,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)}
 });
 assert.ok(solids.length>sites.length);
 for(const s of solids){
  const radius=Math.hypot(s.w,s.d);
  const report=why=>{
   const site=sites.reduce((a,b)=>near(a,s)<near(b,s)?a:b);
   issues.push(site.id+' '+s.surface+' '+coords(s)+' · '+why)
  };
  const gap=kerb(s);
  if(gap<-.02)report((-gap).toFixed(2)+' m into road');
  for(const b of shells){
   if(s.x+radius<b.x0||s.z+radius<b.z0||s.x-radius>b.x1||s.z-radius>b.z1)continue;
   const area=overlap(s,b.p);
   if(area>.001)report(area.toFixed(3)+' m² inside frontage '+b.id)
  }
 }
 console.log(solids.length,'military boxes and post envelopes against',shells.length,'frontage polygons and',u.lines.length,'street lines');
 assert.deepEqual(issues,[])
});
