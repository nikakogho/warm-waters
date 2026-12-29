// The three street cars in the real city, against the previous art. Renders the
// traffic's own meshes with its own material: node tools/gpu.mjs tools/test-sedan.mjs
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const old=execFileSync('git',['show','25fb8df:src/vehicles/sedan.js'],{encoding:'utf8'}).replace(/^import .*$/gm,'').replace('export function','return function');
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'sedan',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async old=>{
  const g=window.__game,T=g.THREE;if(g.errors.length)return {errors:g.errors};
  const {mergeGeometries}=await import('three/addons/utils/BufferGeometryUtils.js'),{sedan}=await import('/src/vehicles/sedan.js');
  const before=new Function('T','mergeGeometries',old)(T,mergeGeometries);
  const view=g.renderer.domElement,w=800,h=Math.round(w*view.height/view.width),canvas=document.createElement('canvas');
  canvas.width=w*2;canvas.height=h*3;const ctx=canvas.getContext('2d'),cam=g.camera,stats=[];
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(.45);g.player.godMode=true;
  const gl=g.renderer.getContext(),px=new Uint8Array(4),info=g.renderer.info;
  const cars=g.city.life.traffic.filter(a=>/saloon|taxi|compact/.test(a.mesh.name));
  const paints={saloon:0x596c75,taxi:0xded7bc,compact:0x8b4341};
  for(const [row,car] of cars.entries()){
   const name=car.mesh.name.split(' ').pop();car.speed=0;
   const m=car.mesh,at=m.position,side=new T.Vector3(1,0,0).applyQuaternion(m.quaternion),fwd=new T.Vector3(0,0,1).applyQuaternion(m.quaternion);
   const spot=at.clone().addScaledVector(side,3).addScaledVector(fwd,4.2);
   g.player.teleport(new T.Vector3(spot.x,g.world.groundAt(spot.x,spot.z)+.1,spot.z),0);g.step(.05);
   const q={name,calls:0};
   for(const [col,make] of [()=>before(paints[name]),()=>sedan(paints[name],name)].entries()){
    m.geometry=make();q[col?'after':'before']=m.geometry.index.count/3;
    cam.position.copy(m.position).addScaledVector(side,3).addScaledVector(fwd,4.2);cam.position.y+=1.55;cam.lookAt(m.position.clone().setY(m.position.y+.7));cam.fov=48;cam.updateProjectionMatrix();
    for(let i=0;i<14;i++)g.render(.016);
    ctx.drawImage(view,col*w,row*h,w,h);
    const t=[];for(let i=0;i<40;i++){const s=performance.now();g.render(.016);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-s)}
    q[col?'msAfter':'msBefore']=+t.sort((a,b)=>a-b)[20].toFixed(2);q[col?'callsAfter':'callsBefore']=g.cine.post?.scenePass?.calls
   }
   stats.push(q)
  }
  return {image:canvas.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,stats}
 },old);
 console.log(JSON.stringify(r,null,1));assert.deepEqual(r.errors,[]);
 fs.mkdirSync('shots/veh-001',{recursive:true});fs.writeFileSync('shots/veh-001/street.jpg',Buffer.from(image,'base64'));
 assert.equal(r.stats.length,3);for(const q of r.stats)assert.equal(q.callsBefore,q.callsAfter,q.name);
}finally{await close()}
