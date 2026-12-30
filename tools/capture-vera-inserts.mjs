// Capture only rendered, downsampled frames of the original Vera tableaux.
// node tools/gpu.mjs tools/capture-vera-inserts.mjs
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/benchmark/vera-inserts';
mkdirSync(dir,{recursive:true});
const {app,p,close}=await open({page:'?legacy=1&mission=vera&auto=1&hold=1',tag:'vera-inserts',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('saveFrame',(id,url)=>writeFileSync(dir+'/'+id,Buffer.from(url.split(',')[1],'base64')));
 const errors=await p.evaluate(async ()=>{
  const g=window.__game,c=document.createElement('canvas'),sheet=document.createElement('canvas');
  c.width=576;c.height=324;sheet.width=1152;sheet.height=648;
  g.settings.quality='ultra';g.bus.emit('settings',g.settings);
  for(let i=0;i<6;i++)g.step(.05);
  g.weapons.setHidden(true);
  for(let j=0;j<3;j++){
   const {id}=g.story.data['watch'+(j+1)][0];
   for(let i=0;i<3;i++){
    const err=g.cine.frame(id,[.25,.58,.85][i]);
    if(typeof err==='string')throw Error(err);
    for(let n=0;n<26;n++){g.actors.update(.0001);g.render(1/60)}
    c.getContext('2d').drawImage(g.renderer.domElement,0,0,576,324);
    sheet.getContext('2d').drawImage(c,i*384,j*216,384,216);
    await window.saveFrame(id+i+'.webp',c.toDataURL('image/webp',.88))
   }
  }
  await window.saveFrame('sheet.jpg',sheet.toDataURL('image/jpeg',.94));
  return g.errors
 });
 assert.deepEqual(errors,[])
}finally{await close()}
