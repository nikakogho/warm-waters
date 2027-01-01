// node tools/gpu.mjs tools/test-baths-left.mjs
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out='shots/benchmark/baths-left-'+(process.argv[2]||'after');
mkdirSync(out,{recursive:true});
let failures=0;
for(const mode of process.argv.slice(3).length?process.argv.slice(3):['full','replay','compact','compact-replay']){
 const survey=!mode.startsWith('compact'),replay=mode.endsWith('replay');
 const {app,p,close}=await open({page:'?mission=baths&hold=1&auto=1&survey='+Number(survey)+(replay?'&replay=baths':'&city=1'),tag:'baths-left',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:300000});
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1024,640));
  await p.waitForTimeout(300);
  const info=await p.evaluate(()=>{
   const g=__game,P=g.player;
   for(let i=0;i<30;i++)g.step(1/60);
   if(!g.weapons.holstered)g.input.tap('holster');
   g.step(.8);
   return {survey:!!g.world.uptown.survey,replay:g.replayId,pos:P.pos.toArray(),yaw:P.yaw,errors:g.errors}
  });
  console.log(mode,info);
  assert.equal(info.survey,survey);assert.equal(info.replay,replay?'baths':null);
  assert.deepEqual(info.pos,[-118.7,45,21.2]);
  const result=await p.evaluate(()=>{
   const g=__game,{player:P,input:I}=g;
   function shot(){for(let i=0;i<5;i++)g.render(1/60);return g.renderer.domElement.toDataURL('image/jpeg',.9)}
   P.yaw=.21;P.pitch=-.64;g.step(.2);const frames=[shot()],trace=[];
   for(const key of ['forward','back']){
    I.set(key,true);
    // Backpedalling is slower than walking. Return all the way to spawn.
    const steps=key==='forward'?11:15;
    for(let i=0;i<steps;i++){g.step(.1);trace.push(P.pos.toArray().map(q=>+q.toFixed(2)));if(i===5||i===steps-1)frames.push(shot())}
    I.set(key,false)
   }
   return {frames,trace,errors:g.errors}
  });
  console.log(JSON.stringify(result.trace));assert.deepEqual(result.errors,[]);
  result.frames.forEach((d,i)=>writeFileSync(out+'/'+mode+i+'.jpg',Buffer.from(d.split(',')[1],'base64')))
  assert.ok(result.trace[10][2]<17.5,'actually walked left into bend');
  if(process.argv[2]==='before')assert.ok(result.trace.at(-1)[1]<40,'reproduced old six metre fall');
  else{
   assert.ok(result.trace.every(q=>q[1]>44.4),'stayed on landing');
   assert.ok(result.trace.at(-1)[2]>20,'walked back into spawn');
   const follow=await p.evaluate(()=>{
    const g=__game,{player:P,input:I,story:S}=g,cp=S.checkpoint;
    const save=cp.snapshot('old overlook'),phase=S.phase;
    // Walk to the actual cable from the return point and ride into the Baths.
    g.step(.25);
    P.yaw=Math.atan2(P.pos.x+120.6,P.pos.z-17.6);
    I.set('forward',true);g.step(.8);I.set('forward',false);g.step(.15);
    const board=P.pos.toArray();
    I.tap('interact');g.step(.15);
    const riding=P.mode==='zip';
    for(let i=0;i<90&&P.mode==='zip';i++)g.step(.1);
    g.step(.35);
    const end=P.pos.toArray(),after=S.phase;
    // Load the exact location measured in the old slot, preserving the rest.
    save.player.pos=[-119.76,39.23,15.91];
    const resumed=cp.resume(save);
    g.step(.3);
    return {board,riding,end,phase,after,resumed,restored:P.pos.toArray(),errors:g.errors}
   });
   console.log(follow);
   assert.deepEqual(follow.errors,[]);
   assert.ok(follow.riding&&follow.end[0]>-50,'rode down to the baths');
   assert.notEqual(follow.phase,follow.after);
   assert.ok(follow.resumed&&Math.abs(follow.restored[1]-45)<.2&&Math.abs(follow.restored[2]-15.91)<.2,'rescued a buried checkpoint in place');
  }
 }catch(error){console.error(mode,error);failures++}finally{await close()}
}
assert.equal(failures,0);
