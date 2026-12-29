// Verify the city view, upper landing and playable summit in the native renderer.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/visual/summit-sight-'+(process.env.WW_PACKAGED?'package':'dev');
mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'summit-sight',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 await p.exposeFunction('saveSummit',(name,jpg)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(jpg,'base64')));
 const errors=await p.evaluate(async ()=>{
  const g=window.__game,{world:w,camera:C}=g;
  g.hold=true;g.settings.quality='high';g.step(.7);
  const sheet=document.createElement('canvas');sheet.width=960;sheet.height=1080;
  const {at}=w.uptown.courtyards.find(q=>q.id==='funicular');
  const site=w.uptown.mast;
  const shots=[
   [at(14,0,1.65),at(24,0,1.45)],
   [at(31,0,1.65),at(44,0,1.45)],
   [at(44,0,1.65),site.at(0,0,45)],
   [at(14,1,1.65),site.at(-316,26,20)],
   [site.at(-227,18,1.65),site.at(-316,26,25)],
   [site.at(51,55,1.65),site.at(0,0,55)],
   [site.at(122,112,7),site.at(0,0,32)],
   [site.at(-238,17,45),site.at(-316,26,15)]
  ];
  for(const [i,[eye,target]] of shots.entries()){
   C.position.copy(eye);C.lookAt(target);C.fov=52;C.updateProjectionMatrix();C.updateMatrixWorld();
   for(const m of C.children)if(!m.isLight)m.visible=false;
   w.update(0,0);
   for(let j=0;j<8;j++)g.render(1/60);
   if(site.group.visible!==(i>=4))throw Error('Incorrect skyline switch at '+i);
   const image=g.renderer.domElement;
   sheet.getContext('2d').drawImage(image,i%2*480,Math.floor(i/2)*270,480,270);
   await window.saveSummit(i,image.toDataURL('image/jpeg',.94).split(',')[1]);
  }
  await window.saveSummit('sheet',sheet.toDataURL('image/jpeg',.94).split(',')[1]);
  return g.errors
 });
 assert.deepEqual(errors,[]);
 console.log('saved 8 views to',dir);
}finally{await close()}
