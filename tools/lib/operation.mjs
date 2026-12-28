// A hot departure must keep the city frame and activate its one operation.
// Inspect the actual child game, including startup failures in both contexts.
import assert from 'node:assert/strict';

export async function operation(page,id){
 await page.waitForFunction(id=>{
  if(document.readyState==='complete'&&!window.__game?.city)throw Error('Lost the campaign document during '+id);
  const frame=document.querySelector('#operation[data-active="yes"]');
  const child=frame?.contentWindow?.__game;
  return child?.ready&&child.mission.id===id&&child.state!=='loading'
 },id,{timeout:180000,polling:125});
 const frame=await (await page.locator('#operation').elementHandle()).contentFrame();
 const data=await frame.evaluate(()=>{
  const g=window.__game;
  return {mission:g.mission.id,state:g.state,away:JSON.parse(localStorage.getItem('ww.city.v1')).chapters.away,
   errors:[...parent.__game.errors,...g.errors]}
 });
 console.log(data);assert.equal(data.mission,id);assert.equal(data.away,id);assert.deepEqual(data.errors,[]);
 return frame
}
export async function returned(page){
 await page.waitForFunction(()=>!document.querySelector('#operation')&&window.__game?.city&&
  !window.__game.city.chapters.snapshot().away,null,{timeout:28000,polling:100})
}
