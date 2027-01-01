import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {baseSites} from '../src/city/base-sites.js';
import {prisonSites} from '../src/city/prison-sites.js';
import {tunnelPlan,buildSiteTunnel} from '../src/city/site-tunnels.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
u.ground=roadHeight;
const down=new Vector3(0,-1,0);
for(const [kind,sites] of [['base',baseSites(u)],['prison',prisonSites(u)]]){
 for(const s of sites)test(kind+' '+s.id+' has two open shafts and a reversible crouch route',()=>{
  const B=new Batch(),C=new Colliders(),ph=new Physics(),G={climbs:[]};
  const {half,start,walk,obstructions}=tunnelPlan(s,kind);
  buildSiteTunnel(B,C,s,kind,G);
  const p=s.at(start[0],half+1);
  C.box('stone',p.x,p.y-.2,p.z,6,.2,2,s.yaw);
  ph.build(C.build());
  assert.equal(G.climbs.length,2);
  for(const {top,bottom,hold} of G.climbs){
   assert.ok(!ph.depenetrate(top.clone(),.38,1.78).wall);
   const [x,z]=s.local(bottom.x,bottom.z),r=z>0?.62:1;
   for(const [dx,dz] of [[1,0],[-1,0],[0,r],[0,-r]]){
    assert.ok(ph.depenetrate(s.at(x+dx*.81,z+dz*.81),.36,1.78).wall)
   }
   const hit=ph.raycast(top.clone().setY(s.y+.25),down,1);
   assert.ok(hit&&Math.abs(hit.point.y-s.y)<.001);
   for(const q of [bottom,hold]){
    const foot=ph.raycast(q.clone().setY(s.y+.25),down,6);
    assert.ok(foot&&Math.abs(foot.point.y-bottom.y)<.001);
    for(let h=.01;h<4.5;h+=.16){
     const v=q.clone().setY(bottom.y+h);
     const result=ph.depenetrate(v,.36,1.78);
     assert.ok(!result.wall&&!result.ceil,'shaft blocked at '+h)
    }
   }
  }
  for(const [x,z,k] of obstructions){
   const v=s.at(x+(k||0)*.79,z,-4.399);
   if(k)assert.ok(ph.depenetrate(v,.36,1.12).wall);
   else assert.ok(Math.abs(ph.raycast(v,new Vector3(0,1,0),1.78).distance-1.31)<.003)
  }
  for(const route of [walk,walk.slice().reverse()]){
   const pos=s.at(...route[0],-4.399);
   for(const [x,z] of route.slice(1)){
    const end=s.at(x,z,-4.4),steps=Math.ceil(pos.distanceTo(end)/.15);
    const speed=end.clone().sub(pos).multiplyScalar(30/steps).setY(-.3);
    for(let i=0;i<steps;i++){
     const q=ph.moveCapsule(pos,speed.clone(),.36,1.12,1/30);
     assert.ok(q.grounded&&!q.hitWall,'blocked at '+s.local(pos.x,pos.z))
    }
    assert.ok(pos.distanceTo(end)<.03)
   }
  }
 })
}

test('the visible hillside stays below each gallery floor, including the apron lip',async t=>{
 const {buildSkyridge}=await import('../src/city/skyridge.js');
 const {baseGrade}=await import('../src/city/base-grade.js');
 const {bathsGrade}=await import('../src/city/prison-clearance.js');
 const {buildGeo}=await import('../src/world/geo.js');
 const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
 t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(url)));
 u.bases=baseSites(u);u.prisons=prisonSites(u);
 await buildSkyridge(u);
 u.ridge.mesh(G.coarse);
 for(const kind of ['base','prison'])for(const s of u[kind+'s']){
  const {path,half}=tunnelPlan(s,kind);
  const terrain=(x,z)=>{
   if(s.id!=='baths')return u.ridge.height(x,z);
   const a=5*Math.floor(x/5),b=5*Math.floor(z/5),i=(x-a)/5,j=(z-b)/5;
   const h=(p,q)=>(kind==='base'?baseGrade:bathsGrade)(s,p,q,G.coarse(p,q));
   return (1-Math.max(i,j))*h(a,b)+Math.min(i,j)*h(a+5,b+5)+
    (i>j?(i-j)*h(a+5,b):(j-i)*h(a,b+5))
  };
  for(let k=1;k<path.length;k++){
   const [a,b]=path[k-1],[c,d]=path[k];
   for(let i=0;i<=100;i++)for(const dx of [-1.4,0,1.4])for(const dz of [-1.4,0,1.4]){
    const p=s.at(a+(c-a)*i/100+dx,Math.min(half-.1,b+(d-b)*i/100+dz));
    const y=terrain(p.x,p.z);
    assert.ok(y<s.y-4.41,kind+' '+s.id+' grade at '+s.local(p.x,p.z)+' = '+(y-s.y))
   }
  }
 }
});
