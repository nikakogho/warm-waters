// The first two pictures of the winter ending with all, one and none of the four men left. node tools/gpu.mjs tools/test-winter-ending.mjs   Pictures: shots/winter-ending/
import {open} from './lib/open.mjs';import {mkdirSync,writeFileSync} from 'node:fs';import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?mission=winter&auto=1&hold=1&diff=rebel',tag:'winter-ending',args:['--ww-hidden','--mute-audio']});
const shot=async name=>{const j=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1100}).toJPEG(88).toString('base64'));mkdirSync('shots/winter-ending',{recursive:true});writeFileSync('shots/winter-ending/'+name+'.jpg',Buffer.from(j,'base64'))};
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:150000});
 for(const left of [4,1,0]){
  const r=await p.evaluate(async left=>{const g=__game;g.startMission('rebel',{skipIntro:true});g.player.godMode=true;g.step(.5);const F=g.world.script.finale;F.stand();g.step(.2);
   F.row.forEach((e,i)=>{if(left===4||left===1&&i===3)return;g.ai.kill(e,{by:'player',weapon:'carbine',part:'body'})});
   g.cine.frame('light',.15);const ids=g.cine.director.build('outro').map(s=>s.id);for(let i=0;i<40;i++)g.render(1/60);return {left,alive:F.row.filter(e=>e.alive).length,ids,errors:g.errors}},left);
  console.log(JSON.stringify(r));await p.waitForTimeout(300);await shot('light-'+left);assert.deepEqual(r.errors,[]);assert.equal(r.alive,left);assert.equal(r.ids.includes('hand'),left>0);
  if(left){await p.evaluate(()=>{__game.cine.frame('hand',.3);for(let i=0;i<40;i++)__game.render(1/60)});await p.waitForTimeout(300);await shot('hand-'+left)}
 }
 // a second try before the Colonel: Tako says where he stands, and his order comes no later or earlier than without it
 const hint=await p.evaluate(()=>{const g=__game,said=[];g.bus.on('dialogue',d=>said.push([d.speaker,d.text]));g.startMission('rebel',{skipIntro:true});g.player.godMode=true;g.step(.5);said.length=0;const F=g.world.script.finale;F.begin(true);
  g.step(.6);const sub=document.getElementById('ui').innerText.includes('Side of the plough');let t=.6;while(!said.some(s=>/Lyutov/.test(s[0]))&&t<9){g.step(.1);t+=.1}return {said,sub,order:+t.toFixed(1),errors:g.errors}});
 console.log(JSON.stringify(hint));assert.ok(hint.sub);assert.deepEqual(hint.said[0],['Tako','White coat. Side of the plough.']);assert.ok(hint.order>=2.9&&hint.order<=3.4);assert.deepEqual(hint.errors,[]);
 const title=await p.evaluate(()=>{const g=__game;g.startMission('rebel',{skipIntro:true});g.step(.5);g.story.lose('yield');g.step(2);return document.querySelector('.dead h2')?.textContent});
 console.log('screen:',title);assert.equal(title,'Mission failed');console.log('WINTER ENDING OK')
}finally{await close()}
