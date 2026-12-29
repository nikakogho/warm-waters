// Street doors as a pedestrian sees them: node tools/gpu.mjs tools/test-doors.mjs [folder]. Finds them by building the frontages in node first.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Batch,Colliders} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import * as T from 'three';
globalThis.location={search:'?city=1'};
const {buildFrontage}=await import('../src/city/frontage.js');
const {roadHeight}=await import('../src/city/ribbon.js');
const data=JSON.parse(readFileSync('src/world/tbilisi-route.json')),B=new Batch(),m=new T.MeshBasicMaterial(),doors=[],box=B.box,quad=B.quad;
const see=(b,x,z)=>{const at=(d,s)=>{const p=b.M(x+s,0,z+d);return [p[0],roadHeight(p[0],p[2]),p[2]]};doors.push({p:b.M(x,1.2,z),near:at(3.2,1.1),far:at(8,-3)})};
B.box=function(x,y,z,w,h,d,l,...r){if(this.M&&l===L.door&&h>2)see(this,x,z);return box.call(this,x,y,z,w,h,d,l,...r)};
B.quad=function(a,b,c,d,l,...r){if(this.M&&l===L.door&&c[1]-a[1]>1.9&&a[0]<=b[0])see(this,(a[0]+b[0])/2,a[2]);return quad.call(this,a,b,c,d,l,...r)};
buildFrontage({},B,new Colliders(),{opaque:m,cutout:m,farWall:m},new T.Scene(),data,{ground:roadHeight});
const step=Math.floor(doors.length/9),views=doors.filter((d,i)=>i%step===4).slice(0,8);
const dir='shots/'+(process.argv[2]||'doors');mkdirSync(dir,{recursive:true});
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'doors',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 await p.exposeFunction('saveDoors',(name,jpg)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(jpg,'base64')));
 const out=await p.evaluate(async views=>{
  const g=window.__game,{world:w,camera:C}=g,scans=w.uptown.frontage.service||[];
  g.hold=true;g.settings.quality='high';for(let i=0;i<6;i++)g.step(.03,.03);g.step(.7);
  const shoot=async(name,list)=>{
   const sheet=document.createElement('canvas');sheet.width=1920;sheet.height=1080;const c=sheet.getContext('2d');
   for(const [i,{cam,look}] of list.entries()){
    C.position.set(cam[0],cam[1]+1.65,cam[2]);C.lookAt(...look);C.fov=52;C.updateProjectionMatrix();C.updateMatrixWorld();
    for(const m of C.children)if(!m.isLight)m.visible=false;
    w.update(0,0);for(let j=0;j<8;j++)g.render(1/60);
    c.drawImage(g.renderer.domElement,i%3*640,Math.floor(i/3)*360,640,360)
   }
   await window.saveDoors(name,sheet.toDataURL('image/jpeg',.94).split(',')[1])
  };
  await shoot('street',views.flatMap((v,i)=>i<2?[{cam:v.near,look:v.p},{cam:v.far,look:v.p}]:[{cam:v.near,look:v.p}]).slice(0,9));
  if(scans.length)await shoot('service',scans.filter((s,i)=>i%Math.ceil(scans.length/5)===0).slice(0,5).flatMap(s=>{const at=(d,k)=>{const x=s.x+s.nx*d+s.nz*k,z=s.z+s.nz*d-s.nx*k;return [x,w.groundAt(x,z),z]},look=[s.x,s.y+1.2,s.z];return [{cam:at(3.4,.6),look},{cam:at(8,-3.5),look}]}).slice(0,9));
  const tags=w.uptown.frontage.tags||[];
  if(tags.length)for(const [n,off] of [['tags',0],['tags2',5]])await shoot(n,tags.filter((s,i)=>i%Math.floor(tags.length/9)===off).slice(0,9).map(s=>{const k=4.2,x=s.x+s.nx*k+s.nz*1.2,z=s.z+s.nz*k-s.nx*1.2;return {cam:[x,Math.max(w.groundAt(x,z),s.y-.6),z],look:[s.x,s.y+1.1,s.z]}}));
  return {errors:g.errors,scans}
 },views);
 console.log('street doors',doors.length,'scanned',out.scans.length,out.scans.slice(0,3));
 assert.deepEqual(out.errors,[]);
}finally{await close()}
