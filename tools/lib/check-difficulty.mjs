// Title only. Capture each attempted activation before it reaches start().
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';

export async function checkDifficulty(p,app){
 await p.waitForFunction(()=>window.__game?.titleOnly&&window.__game.ready);
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 const button=name=>p.locator('.screens button').filter({hasText:name}).first();
 await button('New campaign').click();
 await button('Full-scale streets').click();
 await p.waitForTimeout(650);
 await p.evaluate(()=>{
  window.attempts=[];
  document.addEventListener('click',e=>{
   const card=e.target.closest('[data-name=difficulty] .card');
   if(!card)return;
   e.preventDefault();e.stopImmediatePropagation();
   window.attempts.push(card.querySelector('.en').textContent)
  },true)
 });
 const check=async (name,hover)=>{
  const state=await p.evaluate(()=>{
   const css=document.createElement('span');
   css.style.backgroundColor='var(--red)';document.getElementById('ui').append(css);
   const red=getComputedStyle(css).backgroundColor;
   css.remove();
   const nodes=[...document.querySelectorAll('[data-name=difficulty] .card')];
   const label=b=>b?.querySelector('.en')?.textContent;
   return {focus:label(document.activeElement),hover:label(nodes.find(b=>b.matches(':hover'))),
    red:nodes.filter(b=>getComputedStyle(b).backgroundColor===red).map(label)}
  });
  console.log(state);
  assert.equal(state.focus,name);assert.equal(state.hover,hover);assert.deepEqual(state.red,[name]);
  await p.keyboard.press('Enter');
  assert.equal(await p.evaluate(()=>window.attempts.at(-1)),name)
 };
 // The layout card leaves the pointer over Story while Rebel has focus.
 await check('Rebel','Story');
 const jpeg=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(94).toString('base64'));
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/difficulty-focus.jpg',Buffer.from(jpeg,'base64'));
 await button('Partisan').hover();await check('Partisan','Partisan');
 await p.keyboard.press('ArrowUp');await check('Rebel','Partisan');
 await button('Story').click();
 const last=await p.evaluate(()=>({attempts:window.attempts,menu:window.__game.titleOnly,
  renderer:!!window.__game.renderer,save:localStorage.getItem('ww.city.v1'),errors:window.__game.errors}));
 assert.deepEqual(last,{attempts:['Rebel','Partisan','Rebel','Story'],menu:true,renderer:false,save:null,errors:[]});
 console.log(last)
}
