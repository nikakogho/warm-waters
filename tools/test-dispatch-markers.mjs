// node tools/gpu.mjs tools/test-dispatch-markers.mjs
// The two goals are close enough at spawn to overlap at either size.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const {app,p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1',tag:'dispatch-markers',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 await p.evaluate(()=>{const g=window.__game;g.startMission('rebel',{skipIntro:true});g.hold=true;g.step(2,1/60)});
 mkdirSync('shots/milestones',{recursive:true});
 for(const [w,h] of [[1600,900],[1024,576]]){
  await app.evaluate(({BrowserWindow},size)=>BrowserWindow.getAllWindows()[0].setContentSize(...size),[w,h]);
  await p.waitForTimeout(500);
  const data=await p.evaluate(()=>{
   const g=window.__game;g.step(.4,1/60);g.render(0);
   const bounds=s=>Array.from(document.querySelectorAll(s),el=>{
    const {x,y,width,height}=el.getBoundingClientRect();
    return {x,y,width,height,label:el.textContent}
   });
   return {size:[innerWidth,innerHeight],pips:bounds('.pip.goal .i'),labels:bounds('.mk.obj .lbl'),stars:bounds('.mk.obj .chip .i'),hint:bounds('.lockhint.on'),guide:bounds('.field-hint:not([hidden])'),errors:g.errors}
  });
  console.log(data);
  await p.waitForTimeout(400);
  const jpeg=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(94).toString('base64'));
  writeFileSync('shots/milestones/dispatch-markers-'+w+'.jpg',Buffer.from(jpeg,'base64'));
  assert.deepEqual(data.errors,[]);
  assert.deepEqual(data.size,[w,h]);
  const {pips,labels,stars}=data;
  const apart=(a,b)=>a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y;
  for(const hint of data.hint)for(const field of data.guide)assert.ok(apart(hint,field),'mouse hint obscures guide');
  assert.equal(pips.length,2);
  assert.ok(apart(...pips)&&apart(...labels)&&apart(...stars));
  assert.ok(apart(labels[0],stars[1])&&apart(labels[1],stars[0]));
 }
}finally{await close()}
