// node tools/gpu.mjs tools/test-nursery-fern.mjs
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/asset-trials/plants/';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'nursery-fern',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('frame',async name=>{
  const bin=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(95).toString('base64'));
  writeFileSync(dir+name+'.jpg',Buffer.from(bin,'base64'))
 });
 const result=await p.evaluate(async()=>{
  const g=__game,c=g.city,P=g.player,system=c.nurseryFern;
  for(let i=0;i<6;i++)g.step(.03,.03);
  for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);
  g.step(.65);g.story.hush();
  if(!g.weapons.holstered)g.input.tap('holster');
  g.step(.5);
  c.weather.advance((12-c.weather.hour+24)%24);
  const {at}=c.prisons.sites.find(s=>s.id==='vera');
  const rows=[];
  for(const [label,x,z] of [['walk',-16,38],['hatch',-16,34],['wall',-19.4,32.3]]){
   const q=at(x,z,.06),t=at(-16,30.68,.35);
   P.teleport(q,Math.atan2(q.x-t.x,q.z-t.z));P.pitch=Math.atan2(t.y-q.y-1.55,Math.hypot(q.x-t.x,q.z-t.z));
   g.step(.4,1/30);await system.ready;system.update(.25);
   const mesh=system.mesh;
   if(!mesh?.visible)throw Error('Fern not present');
   for(const visible of [false,true]){
    mesh.visible=visible;
    for(let i=0;i<5;i++){g.render(.016);await new Promise(requestAnimationFrame)}
    await window.frame(label+(visible?'-after':'-before'));
    const {calls,tris}=g.cine.post.scenePass;
    rows.push({label,visible,calls,tris,count:mesh.count,actual:mesh.geometry.index.count/3,offset:P.pos.distanceTo(q)})
   }
  }
  return {rows,errors:g.errors}
 });
 console.table(result.rows);assert.deepEqual(result.errors,[]);
 for(let i=0;i<result.rows.length;i+=2){
  const a=result.rows[i],b=result.rows[i+1];
  assert.ok(b.offset<.4);
  assert.equal(b.calls-a.calls,1);
  assert.equal(b.tris-a.tris,b.count*b.actual)
 }
}finally{await close()}
