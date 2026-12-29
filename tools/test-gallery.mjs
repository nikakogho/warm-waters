// Capture matching pedestrian views of short and full-height surveyed balconies.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Batch,Colliders} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import * as T from 'three';
globalThis.location={search:'?city=1'};
const {buildFrontage}=await import('../src/city/frontage.js');
const {roadHeight}=await import('../src/city/ribbon.js');
const data=JSON.parse(readFileSync('src/world/tbilisi-route.json'));
const B=new Batch(),m=new T.MeshBasicMaterial(),views=[];
const quad=B.quad;
B.quad=function(a,b,c,d,l,...args){
 if(this.M&&l===L.lattice&&b[0]-a[0]>4){
  const x=(a[0]+b[0])*.5,z=a[2];
  const cam=this.M(x-3.2,0,z+6.1);
  cam[1]=roadHeight(cam[0],cam[2])+1.65;
  views.push({cam,look:this.M(x,a[1]+.57,z),tall:z>1});
 }
 return quad.call(this,a,b,c,d,l,...args)
};
buildFrontage({},B,new Colliders(),{opaque:m,cutout:m,farWall:m},new T.Scene(),data,{ground:roadHeight});
const picks=[true,false].flatMap(t=>views.filter(v=>v.tall===t).slice(0,4));
assert.equal(picks.length,8);
const dir='shots/visual/gallery-'+(process.env.WW_PACKAGED?'package':'dev');
mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'gallery',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 await p.exposeFunction('saveGallery',(name,jpg)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(jpg,'base64')));
 const errors=await p.evaluate(async views=>{
  const g=window.__game,{world:w,camera:C}=g;
  g.hold=true;g.settings.quality='high';g.step(.7);
  const sheet=document.createElement('canvas');sheet.width=960;sheet.height=1080;
  for(const [i,{cam,look}] of views.entries()){
   C.position.set(...cam);C.lookAt(...look);C.fov=52;C.updateProjectionMatrix();C.updateMatrixWorld();
   for(const m of C.children)if(!m.isLight)m.visible=false;
   w.update(0,0);
   for(let j=0;j<8;j++)g.render(1/60);
   const image=g.renderer.domElement;
   sheet.getContext('2d').drawImage(image,i%2*480,Math.floor(i/2)*270,480,270);
   await window.saveGallery(i,image.toDataURL('image/jpeg',.94).split(',')[1]);
  }
  await window.saveGallery('sheet',sheet.toDataURL('image/jpeg',.94).split(',')[1]);
  return g.errors
 },picks);
 assert.deepEqual(errors,[]);
 console.log(views.length,'galleries, saved 8 views to',dir);
}finally{await close()}
