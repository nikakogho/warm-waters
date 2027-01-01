// node tools/gpu.mjs tools/test-baths-left.mjs
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const out='shots/benchmark/baths-left-'+(process.argv[2]||'after');
mkdirSync(out,{recursive:true});
for(const mode of process.argv.slice(3).length?process.argv.slice(3):['full','replay','compact']){
 const {app,p,close}=await open({page:'?mission=baths&hold=1&auto=1'+(mode==='replay'?'':'&city=1&survey='+Number(mode==='full')),tag:'baths-left',args:['--ww-hidden','--mute-audio']});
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
  assert.equal(info.survey,mode!=='compact');assert.equal(info.replay,mode==='replay'?'baths':null);
  assert.deepEqual(info.pos,[-118.7,45,21.2]);
  const result=await p.evaluate(()=>{
   const g=__game,{player:P,input:I}=g;
   function shot(){for(let i=0;i<5;i++)g.render(1/60);return g.renderer.domElement.toDataURL('image/jpeg',.9)}
   P.yaw=.21;P.pitch=-.64;g.step(.2);const frames=[shot()],trace=[];
   for(const key of ['forward','back']){
    I.set(key,true);
    for(let i=0;i<11;i++){g.step(.1);trace.push(P.pos.toArray().map(q=>+q.toFixed(2)));if(i===5||i===10)frames.push(shot())}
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
  }
 }finally{await close()}
}
