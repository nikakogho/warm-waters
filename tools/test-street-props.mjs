import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const label=process.argv[2]||'after';
assert.match(label,/^[a-z0-9_-]+$/i);
const dir='shots/visual/street-props-'+label;
mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'street-props',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 await p.exposeFunction('saveStreet',(name,jpg)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(jpg,'base64')));
 const errors=await p.evaluate(async ()=>{
  const g=window.__game,{world:w,camera:C}=g;
  g.hold=true;g.settings.quality='high';g.step(.7);
  const sheet=document.createElement('canvas');sheet.width=960;sheet.height=810;
  const at=(x,z,h)=>new g.THREE.Vector3(x,w.groundAt(x,z)+h,z);
  const u=w.uptown;
  const q=u.gardens.hedges.reduce((a,b)=>a.z<b.z?a:b);
  const side=(x,z)=>at(x+2,z-2,1.35);
  const shots=[
   [at(q.x+2.6,q.z-2.6,1.52),at(q.x,q.z,.49)],
   [at(q.x+4*Math.sin(q.yaw),q.z+4*Math.cos(q.yaw),1.6),at(q.x,q.z,.65)],
   [side(-732,-328),at(-732,-328,.42)],
   [at(-734,-326,1.45),at(-732,-328,.52)],
   [at(q.x-2.4*Math.sin(q.yaw),q.z-2.4*Math.cos(q.yaw),1.35),at(q.x,q.z,.48)],
   [at(q.x+2.9*Math.cos(q.yaw),q.z-2.9*Math.sin(q.yaw),1.25),at(q.x,q.z,.48)]
  ];
  for(const [i,[eye,target]] of shots.entries()){
   C.position.copy(eye);C.lookAt(target);C.fov=52;C.updateProjectionMatrix();C.updateMatrixWorld();
   for(const m of C.children)if(!m.isLight)m.visible=false;
   w.update(0,0);
   for(let j=0;j<8;j++)g.render(1/60);

   const image=g.renderer.domElement;
   sheet.getContext('2d').drawImage(image,i%2*480,Math.floor(i/2)*270,480,270);
   await window.saveStreet(i,image.toDataURL('image/jpeg',.94).split(',')[1]);
  }
  await window.saveStreet('sheet',sheet.toDataURL('image/jpeg',.94).split(',')[1]);
  return g.errors
 });
 assert.deepEqual(errors,[]);
 console.log('saved 6 views to',dir);
}finally{await close()}
