import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {app,p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1&survey=1',tag:'nardi',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const state=await p.evaluate(()=>{
  const g=window.__game,P=g.player;
  g.step(.65);
  const {x,z}=g.city.residents.table;
  P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z+1.45)+.09,z+1.45),0);
  P.pitch=-.36;g.step(.65);g.render(0);
  const prompt=P.promptText;
  g.input.tap('interact');g.step(.05);
  const root=g.scene.getObjectByName('Vera Nardi'),seen=new Set(),materials=new Set(),textures=new Set();
  let bytes=0,rawTexels=0,triangles=0,draws=0;
  root.traverse(o=>{
   if(!o.isMesh)return;
   const geom=o.geometry;
   if(!seen.has(geom)){
    seen.add(geom);for(const attr of Object.values(geom.attributes))bytes+=attr.array.byteLength;
    bytes+=geom.index?.array.byteLength||0
   }
   if(o.instanceMatrix)bytes+=o.instanceMatrix.array.byteLength;
   if(o.visible){draws++;triangles+=(geom.index?.count||geom.attributes.position.count)*(o.count??1)/3}
   const tex=o.material.map;
   if(tex&&!textures.has(tex)){textures.add(tex);rawTexels+=tex.image.width*tex.image.height*4}
   materials.add(o.material)
  });
  return {prompt,state:g.state,xp:g.city.progression.xp,errors:g.errors,
   board:{bytes,rawTexels,draws,triangles,materials:materials.size}}
 });
 console.log(state);assert.match(state.prompt,/Nardi/);
 await p.evaluate(()=>document.fonts.ready.then(()=>true));
 await p.waitForFunction(()=>document.querySelector('#race nav button'),null,{timeout:60000,polling:150});
 const capture=async name=>{
 await p.waitForTimeout(450);
 const image=await app.evaluate(async({BrowserWindow})=>{
  const wc=BrowserWindow.getAllWindows()[0].webContents;
  return Promise.race([wc.capturePage(undefined,{stayHidden:true,stayAwake:true}).then(img=>img.isEmpty()?null:img.toPNG().toString('base64')),new Promise(r=>setTimeout(()=>r(null),6000))])
 });
 if(image){
  mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/'+name+'.png',Buffer.from(image,'base64'))
 }else console.warn('Hidden viewport capture unavailable');
 };
 await capture('nardi');
 await p.getByText('Full game',{exact:true}).evaluate(b=>b.click());
 const ready=()=>p.waitForFunction(()=>document.querySelector('#race nav button')||document.querySelector('#race h2')?.textContent.includes('win'),null,{timeout:45000,polling:120});
 await ready();await capture('nardi-full');
 const beforeMove=await p.evaluate(()=>window.__game.city.residents.snapshot().nardi[1]);
 const select=async selector=>{
  const rect=await p.locator(selector).first().boundingBox();
  assert.ok(rect);await p.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2)
 };
 await select('#race .cue');await select('#race .cue.end');await ready();
 const afterMove=await p.evaluate(()=>window.__game.city.residents.snapshot().nardi[1]);
 assert.notDeepEqual(beforeMove.you,afterMove.you);
 await p.getByText('Resume Quick race',{exact:true}).evaluate(b=>b.click());
 await ready();
 for(let n=0;n<40&&await p.locator('#race nav button').count();n++){
  await p.keyboard.press('1');await ready()
 }
 assert.equal(await p.locator('#race article').innerText().then(t=>t.includes('null')),false);
 const result=await p.locator('#race h2').innerText({timeout:3000});
 console.log(result);assert.match(result,/win/);
 await p.keyboard.press('Escape');
 const after=await p.evaluate(()=>{const g=window.__game;g.step(.15);return {state:g.state,xp:g.city.progression.xp,errors:g.errors}});
 console.log(after);assert.equal(after.state,'playing');assert.deepEqual(after.errors,[]);
 assert.equal(after.xp,state.xp+(result==='You win'?40:0));
 const stored=await p.evaluate(()=>JSON.parse(localStorage.getItem('ww.city.v1'))?.residents?.nardi?.[1]);
 assert.deepEqual(stored,afterMove);
}finally{await close()}
