import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {choosingDescent,descents,drawDescents} from '../src/ui/baths-descent.js';
import baths from '../src/missions/baths.js';
import bathMap from '../src/world/maps/abanotubani.js';

test('descent names are confined to the opening, including mission replay',()=>{
 for(const replayId of [null,'baths'])for(const phase of ['scout','descend','clear','flag']){
  const g={mission:baths,story:{phase},replayId};
  assert.equal(choosingDescent(g),phase==='scout'||phase==='descend');
  assert.equal(choosingDescent({...g,mission:{id:'stairs'}}),false)
 }
});

function chart(height,u,mode,obstacle){
 const compact=mode==='compact',city=mode!=='standalone';
 const [x,z]=baths.spawn.at;
 const view=city?{x,z,w:258,h:235}:bathMap.mapView;
 const h=Math.min(height-(city?13:15.2)*u,48*u),w=Math.round(h*(city?1.13:1.32));
 const k=mode==='overview'?h/780:(city?Math.min:Math.max)(w/view.w,h/view.h);
 const project=(a,b)=>[(a-view.x)*k,(b-view.z)*k];
 const captions=compact?[['Narikala',-166,57],['Abanotubani',33,57]]:city?[]:bathMap.labels;
 const occupied=[project(x,z),...captions.map(([name,a,b])=>[...project(a,b),name.length*u*.32,u*.7])];
 if(obstacle)occupied.push(project(...obstacle));
 const text=[];
 const brush={save(){},restore(){},beginPath(){},arc(){},stroke(){},fill(){},strokeText(){},
  measureText:t=>({width:t.length*.62*u}),fillText(t,a,b){
   const half=this.measureText(t).width/2;
   assert.ok(Math.abs(a)+half<w/2&&Math.abs(b)<h/2,t);
   for(const [cx,cy,rx=u,ry=u] of occupied)
    assert.ok(Math.abs(b-cy)>ry+.5*u||Math.abs(a-cx)>rx+half,t);
   text.push(t)
  }};
 drawDescents(brush,view,k,u,w,h,occupied);
 return text
}
test('three labels fit at player zoom, leaving map symbols clear',()=>{
 for(const [height,u] of [[720,16],[1080,18],[2160,36]])for(const mode of ['compact','survey','standalone'])
  assert.deepEqual(chart(height,u,mode),['Gate · Wall stairs','Mosque lanes','Gorge']);
 assert.deepEqual(chart(720,16,'overview'),[]);
 assert.deepEqual(chart(720,16,'survey',descents[1].slice(1)),['Gate · Wall stairs','Gorge'])
});

// Bakes are optional and untracked. Run against local campaign bakes
// explicitly, keeping the survey grid out of parallel CI test workers.
test('opening fork anchors are walkable from spawn and continue downhill on all three bakes',
 {skip:process.env.WW_DESCENT_NAV!=='1'},async()=>{
 const {Nav}=await import('../src/core/nav.js');
 const {restoreNav}=await import('../src/core/nav-bake.js');
 const file=name=>new URL('../assets/baked/'+name,import.meta.url);
 assert.ok(existsSync(file('nav-index.json')));
 const index=JSON.parse(readFileSync(file('nav-index.json')));
 const [sx,sz]=baths.spawn.at;
 const start={x:sx,y:45,z:sz};
 // Ends of the wall steps, mosque approach and top of the gorge steps.
 const onward=[[-43.5,8,12.5],[-74.5,18,100.5],[-123.5,23,133.5]];
 for(const [layout,x,z] of [['baths',-190,-92],['city',-497,-575],['survey']]){
  const n=new Nav();
  if(layout==='survey')(await import('./lib/survey-grid.mjs')).surveyGrid(n);
  else {n.b={min:{x,z}};n.nx=120-x;n.nz=165-z;n.cols=new Array(n.nx*n.nz)}
  restoreNav(n,readFileSync(file(index[layout]+'.bin')).subarray(32));
  for(const [i,[name,x,z]] of descents.entries()){
   const head={x,y:[32.44,29.92,31.97][i],z},label=layout+' '+name;
   const a=n.path(start,head)?.at(-1);
   assert.ok(a&&a.x===x&&a.z===z&&Math.abs(a.y-head.y)<.4,label);
   const [ex,y,ez]=onward[i],end=n.path(a,{x:ex,y,z:ez})?.at(-1);
   assert.ok(end&&end.y<a.y-8&&Math.hypot(end.x-ex,end.z-ez)<1,label)
  }
 }
});
