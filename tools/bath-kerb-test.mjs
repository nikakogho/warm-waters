import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

test('the low landing kerb preserves the west flight and original #654 collision',async()=>{
 globalThis.location={search:'?mission=baths&city=1&survey=1'};
 const {buildGeo,polyDist,inside}=await import('../src/world/geo.js');
 const {Batch,Colliders}=await import('../src/world/batch.js');
 const {house,ccw}=await import('../src/world/buildings.js');
 const {prepare,landmarks}=await import('../src/world/landmarks.js');
 const {bathKerb,stairWear}=await import('../src/world/bath-kerb.js');
 const {L}=await import('../src/world/textures.js');
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const G=buildGeo(geo),B=new Batch(),C=new Colliders();
 Object.assign(G,{geo,decks:[],climbs:[],spots:{},hides:[],ziplines:[],channelGaps:[],
  coverPts:[],navLinks:[],panes:[],breakables:[],ground:G.heightAt});
 prepare(G);
 const b=G.by(654),P=ccw(b.poly);
 house(G,B,C,b,G.houseOpts[654]);
 landmarks(G,B,C);
 // Quantize to 0.1 mm. Only test surfaces in the landing and stair block.
 const solid=[];
 for(const [material,v] of Object.entries(C.s)){
  const points=[];
  for(let i=0;i<v.length;i+=9){
   if(v[i]>-43&&v[i]<-23&&v[i+2]>-38&&v[i+2]<-20)
    points.push(...v.slice(i,i+9).map(x=>Math.round(x*1e4)))
  }
  if(points.length)solid.push([material,points])
 }
 const stamp=createHash('sha256').update(JSON.stringify(solid)).digest('hex');
 assert.equal(stamp,'b40c55dfbdb80a1b409570490d833ab938a7926303792d5531b9ac0317492173');
 const paint=new Batch();
 const landing=[-36.896178,-31.364674];
 bathKerb(paint,P,3,b.eave,landing);
 assert.ok(paint.tris()>0&&paint.tris()<=112);
 for(const c of paint.b.values())for(let i=0;i<c.v;i++){
  const [x,y,z]=c.p.subarray(3*i,3*i+3);
  const d=polyDist(P,x,z);
  assert.ok(d<.285&&(inside(P,x,z)||d<.001));
  assert.ok(y-b.eave>0&&y-b.eave<.37);
  if(c.f[i*4]===L.planks)assert.ok(Math.abs(z-landing[1])<.8);
  if(c.n[i*3+1])assert.ok(c.n[i*3+1]>0)
 }
 const steps=new Batch(),x=-37.87224952648625,z=-22.789189676236482;
 const base=G.heightAt(x,z)+.05;
 stairWear(steps,[x,base,z],[-36.97534178976077,b.eave+.3,-30.669164791753246]);
 assert.equal(steps.tris(),24);
 for(const c of steps.b.values())for(let i=0;i<c.v;i++){
  const [u,y,v]=c.p.subarray(i*3,i*3+3);
  assert.ok(y>G.heightAt(u,v)&&y<base+1.11);
  assert.ok(Math.abs(u-x)<.7&&Math.abs(v-z)<1.62);
 }
});
