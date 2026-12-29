// Use an output label for matched before and after views in the same checkout.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const label=process.argv[2]||'after';
assert.match(label,/^[a-z0-9_-]+$/i);
const dir='shots/visual/cityhall-'+label;
mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'cityhall',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 await p.exposeFunction('saveHall',(name,jpg)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(jpg,'base64')));
 const errors=await p.evaluate(async ()=>{
  const g=window.__game,{world:w,camera:C}=g;
  g.hold=true;g.settings.quality='high';g.step(.7);
  const sheet=document.createElement('canvas');sheet.width=960;sheet.height=540;
  const at=(x,z,h)=>new g.THREE.Vector3(x,w.groundAt(x,z)+h,z);
  const shots=[
   [at(-743,-472,1.65),at(-768,-511,4.2)],
   [at(-750,-546,1.65),at(-776,-521.5,6)],
   [at(-778,-560,1.65),at(-776,-521.5,6.9)],
   [at(-779,-534,1.65),at(-776,-521.5,3.95)]
  ];
  for(const [i,[eye,target]] of shots.entries()){
   C.position.copy(eye);C.lookAt(target);C.fov=52;C.updateProjectionMatrix();C.updateMatrixWorld();
   for(const m of C.children)if(!m.isLight)m.visible=false;
   w.update(0,0);
   for(let j=0;j<8;j++)g.render(1/60);

   const image=g.renderer.domElement;
   sheet.getContext('2d').drawImage(image,i%2*480,Math.floor(i/2)*270,480,270);
   await window.saveHall(i,image.toDataURL('image/jpeg',.94).split(',')[1]);
  }
  await window.saveHall('sheet',sheet.toDataURL('image/jpeg',.94).split(',')[1]);
  return g.errors
 });
 assert.deepEqual(errors,[]);
 console.log('saved 4 views to',dir);
}finally{await close()}
