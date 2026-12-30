// Check the real menu, then stage the player's location and paper events to
// test marker identity, including changing the target before any pickup.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const {app,p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1',tag:'dispatch-menu',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 await p.getByRole('button',{name:/Start the mission/}).click();
 await p.getByRole('button',{name:/Last Dispatch/}).click();
 const brief=p.locator('.screens .dateline.brief');
 await brief.waitFor();
 const rows=await brief.locator('li').allTextContents();
 assert.equal(rows.length,3);assert.match(rows[0],/service lane/);assert.match(rows[1],/book stalls/);assert.match(rows[2],/avenue/);
 const setWidth=(width,height)=>app.evaluate(({BrowserWindow},[w,h])=>BrowserWindow.getAllWindows()[0].setContentSize(w,h),[width,height]);
 const layout=[];
 for(const [width,height] of [[1280,720],[1600,900]]){
  await setWidth(width,height);await p.waitForTimeout(600);
  layout.push(await p.evaluate(()=>{
   const bounds=selector=>document.querySelector('.screens '+selector).getBoundingClientRect();
   const goal=bounds('.orders'),route=bounds('.dateline.brief'),left=bounds('.facade');
   return {width:innerWidth,height:innerHeight,gap:route.top-goal.bottom,between:route.left-left.right,room:innerHeight-route.bottom}
  }))
 }
 const jpeg=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1120}).toJPEG(90).toString('base64'));
 mkdirSync('shots/milestones',{recursive:true});writeFileSync('shots/milestones/dispatch-menu.jpg',Buffer.from(jpeg,'base64'));
 const data=await p.evaluate(()=>{
  const g=window.__game;
  const result=[];
  for(const first of ['carbon','dispatch']){
   g.startMission('rebel',{skipIntro:true});
   const points=g.world.markers.intel,check=()=>{
    const task=g.story.objectives.find(q=>q.id==='intel');
    result.push([task.text,task.state,points.find(q=>task.pos?.distanceTo(q.pos)<.01)?.id||null])
   };
   g.step(.6);
   const other=points.find(q=>q.id!==first);
   for(const id of [other.id,first]){
    const target=points.find(q=>q.id===id);
    g.player.teleport(target.pos.clone().add(new g.THREE.Vector3(0,.1,1.5)),0);
    g.step(.6);check()
   }
   g.bus.emit('interact',{kind:'intel',id:first});check();
   g.bus.emit('interact',{kind:'intel',id:other.id});check()
  }
  return {result,errors:g.errors}
 });
 console.log(JSON.stringify({layout,...data}));
 assert.deepEqual(data.errors,[]);
 for(const [i,[label,state,marker]] of data.result.entries()){
  const expected=['dispatch','carbon','dispatch',null,'carbon','dispatch','carbon',null][i];
  assert.equal(marker,expected);assert.equal(state,expected?'active':'done');
  assert.ok(label.includes(['(0/2)','(0/2)','(1/2)','(2/2)'][i%4]));
  if(expected)assert.match(label,expected==='carbon'?/Republic Square/:/at dispatch/)
 }
 assert.ok(layout.every(row=>row.gap>=0&&row.between>=0&&row.room>=0))
}finally{await close()}
