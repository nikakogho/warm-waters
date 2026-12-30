// Standalone chapter. In the city, use tools/test-tower-colours.mjs for both near and far.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/visual/tower-colours-'+(process.env.WW_PACKAGED?'package':'dev');
mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?legacy=1&mission=mast&auto=1&hold=1',tag:'tower-colours',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 await p.exposeFunction('saveTower',(name,jpg)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(jpg,'base64')));
 const errors=await p.evaluate(async ()=>{
  const g=window.__game,{world:w,camera:C}=g;
  g.hold=true;g.settings.quality='high';g.step(.7);
  const sheet=document.createElement('canvas');sheet.width=960;sheet.height=540;
  const at=(...v)=>new g.THREE.Vector3(...v);
  const shots=[
   [at(51,56,5),at(0,52,0)],
   [at(-36,32,39),at(-1,33,-3)],
   [at(0,15,24),at(0,15,0)],
   [at(0,35,24),at(0,35,0)]
  ];
  for(const [i,[eye,target]] of shots.entries()){
   C.position.copy(eye);C.lookAt(target);C.fov=52;C.updateProjectionMatrix();C.updateMatrixWorld();
   for(const m of C.children)if(!m.isLight)m.visible=false;
   w.update(0,0);
   for(let j=0;j<8;j++)g.render(1/60);

   const image=g.renderer.domElement;
   sheet.getContext('2d').drawImage(image,i%2*480,Math.floor(i/2)*270,480,270);
   await window.saveTower(i,image.toDataURL('image/jpeg',.94).split(',')[1]);
  }
  await window.saveTower('sheet',sheet.toDataURL('image/jpeg',.94).split(',')[1]);
  return g.errors
 });
 assert.deepEqual(errors,[]);
 console.log('saved 4 views to',dir);
}finally{await close()}
