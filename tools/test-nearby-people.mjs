// Use the GPU queue. Default modes cover both layouts, campaign and replay.
// Pass 'before' only on the original identical-model revision.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [label='after',...modes]=process.argv.slice(2);
const dir='shots/benchmark/residents-'+label;
mkdirSync(dir,{recursive:true});
for(const mode of modes.length?modes:['full','compact','replay','compact-replay']){
 const full=!mode.startsWith('compact'),replay=mode.endsWith('replay');
 const {p,close}=await open({page:'?mission=baths&hold=1&auto=1&survey='+Number(full)+(replay?'&replay=baths':'&city=1'),tag:'nearby-people',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:260000});
  const result=await p.evaluate(async()=>{
   const g=window.__game,P=g.player,shots={},u=g.city.residents;
   for(let i=0;i<45;i++)g.step(1/60);
   const residents=u.people.filter(q=>q.actor&&q.pos.distanceTo(P.pos)<40);
   const snap=async name=>{
    for(let i=0;i<12;i++){g.render(1/60);await new Promise(r=>setTimeout(r,45))}
    g.render(1/60);shots[name]=g.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]
   };
   const yaw=P.yaw,pitch=P.pitch;
   await snap('spawn');
   const target=residents.filter(q=>['w0','n0'].includes(q.id));
   if(target.length===2){
    const v=target[0].pos.clone().lerp(target[1].pos,.5);v.y+=1.25;v.sub(P.eye());
    P.yaw=Math.atan2(-v.x,-v.z);P.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));g.step(1/60);
    await snap('turn')
   }
   return {shots,full:!!g.world.uptown.survey,replay:g.replayId,hour:g.city.weather.hour,at:P.pos.toArray(),yaw,pitch,people:residents.map(q=>({id:q.id,name:q.name,key:q.actor.key,outfit:q.actor.outfit,at:q.pos.toArray()})),errors:g.errors}
  });
  for(const [key,data] of Object.entries(result.shots))writeFileSync(dir+'/'+mode+'-'+key+'.jpg',Buffer.from(data,'base64'));
  delete result.shots;console.log(mode,JSON.stringify(result));writeFileSync(dir+'/'+mode+'.json',JSON.stringify(result,null,2));
  assert.equal(result.full,full);assert.equal(result.replay,replay?'baths':null);assert.deepEqual(result.errors,[]);
  const pair=result.people.filter(q=>q.id==='n0'||q.id==='w0');
  assert.equal(pair.length,2);assert.equal(pair[0].key===pair[1].key,label==='before');
  if(label!=='before')assert.notEqual(pair[0].outfit,pair[1].outfit)
 }finally{await close()}
}
