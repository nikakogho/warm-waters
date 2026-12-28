// Stage on the nearest reachable nav cells, freeze guards, exercise actual keyboard
// interactions, verify binocular sight lines. No claim of a normal campaign clear.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
const {open}=await import(pathToFileURL(resolve('tools/lib/open.mjs')).href);
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'side',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:120000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,p=g.player,draw=g.render,checked=[],fail=[];
  const {boards}=await import('/src/city/activity-data.js');
  const {installActivities}=await import('/src/city/activities.js');
  const original=g.city.activities;
  const A=original||installActivities(g),I=g.input;
  g.city.progression??={award(){}};
  g.city.save=()=>true;p.godMode=true;g.ai.update=()=>{};
  if(g.state==='paused')g.setState('playing');
  g.render=()=>{};
  const step=t=>{for(let n=0;n<Math.ceil(30*t);n++){g.step(.01);if(!original)A.update(1/30)}};
  let image;
  const V=(...a)=>new g.THREE.Vector3(...a);
  const pick=(site,watch)=>{
   const {x,z}=site,h=g.world.groundAt(x,z),pos=V(x,h,z);
   const base=g.nav.nearest(pos,4);
   if(base&&Math.abs(base.y-h)<1.5)pos.copy(base);
   const point=pos.clone();point.y+=watch?2.45:1;
   for(const d of watch?[12,20,30,42]:[1.5,1.96,.85]){
    for(let i=0;i<36;i++){
     const a=i*Math.PI/18,b=g.nav.nearest(V(pos.x+d*Math.cos(a),h,pos.z+d*Math.sin(a)),1);
     if(!b||Math.abs(b.y-pos.y)>(watch?10:1))continue;
     const r=Math.hypot(b.x-pos.x,b.z-pos.z);
     if(r<(watch?7:1)||r>(watch?54:2.1))continue;
     if(g.physics.lineOfSight(V(b.x,b.y+1.6,b.z),point)&&g.ai.debug.paths.main===g.ai.debug.paths.comp[b.id])return {at:b,point}
    }
   }
  };
  step(.4);
  for(const [i,b] of boards.entries()){
   const cases=[{site:A.locations[i],title:b.label}];
   for(const j of b.jobs)j.stages.forEach((site,index)=>cases.push({site,title:j.id,j,index}));
   for(const {site,title,j,index} of cases){
    if(site.kind==='gate')continue;
    const watch=site.kind==='watch',q=pick(site,watch);
    if(!q){fail.push([title,index,'no sight line',site]);continue}
    const {at,point}=q;
    A.restore({active:j?.id,index,remaining:120});
    p.teleport(V(at.x,at.y+.1,at.z),Math.atan2(at.x-point.x,at.z-point.z));step(.35);
    p.pitch=Math.atan2(point.y-p.eye().y,Math.hypot(at.x-point.x,at.z-point.z));step(.15);
    if(!image){draw.call(g,0);image=g.renderer.domElement.toDataURL('image/jpeg',.8).split(',')[1]}
    if(watch){I.tap('binoculars');step(1.8);p.dropBinoculars()}
    else {I.set('interact',true);step(2.8);I.set('interact',false);step(.2)}
    const s=A.snapshot();
    if(j?s.index!==index+1&&!s.done.includes(title):!s.active)fail.push([title,index,'interaction',p.promptText,p.pos.toArray(),A.target()]);
    else checked.push([title,index])
   }
  }
  const k=g.vehicles.cars[0];
  if(!g.vehicles.driver.enter(k))fail.push(['staged driver could not enter']);
  else for(const b of boards)for(const j of b.jobs){
   if(j.stages[0].kind!=='gate')continue;
   A.restore({active:j.id,index:0,remaining:j.seconds});
   for(const [index,t] of j.stages.entries()){
    k.body.place(V(t.x,g.world.groundAt(t.x,t.z)+.65,t.z),0);step(.3);
    const s=A.snapshot();
    if(s.index!==index+1&&!s.done.includes(j.id))fail.push([j.id,index,'gate',p.pos.toArray(),t]);
    else checked.push([j.id,index])
   }
  }
  return {checked:checked.length,fail,image,errors:g.errors}
 });
 if(result.image)writeFileSync(resolve(tmpdir(),'ww-activities.jpg'),Buffer.from(result.image,'base64'));
 delete result.image;
 console.log(JSON.stringify(result));assert.deepEqual(result.errors,[]);assert.deepEqual(result.fail,[])
}finally{await close()}
