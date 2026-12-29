// Moving carrier and truck with their crews in the real city, close up.
// node tools/gpu.mjs tools/test-fleet-crew.mjs [out.jpg]
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const out=process.argv[2]||'shots/veh-002/street.jpg';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'fleet-crew',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {image,...r}=await p.evaluate(async()=>{
  const g=window.__game,T=g.THREE;if(g.errors.length)return {errors:g.errors};
  const {cabGlass}=await import('/src/vehicles/cab.js');
  const view=g.renderer.domElement,w=800,h=Math.round(w*view.height/view.width),canvas=document.createElement('canvas');
  canvas.width=w*2;canvas.height=h*3;const ctx=canvas.getContext('2d'),cam=g.camera,stats=[];
  g.weapons.enemyFire=()=>{};g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(1);g.player.godMode=true;
  const [apc,truck]=g.city.life.traffic;
  if(!truck.mesh.getObjectByName('Cab glass'))cabGlass(truck.mesh);
  const gl=g.renderer.getContext(),px=new Uint8Array(4);
  const views=[[apc,[3.2,3.3,4.6],[.2,2,.7]],[apc,[2.4,3.5,-2.4],[0,2.5,0]],[truck,[3.3,2.6,6],[0,1.8,.8]],[truck,[1.3,2.75,3.9],[0,2.2,1.4]],[truck,[2.7,2.55,1.75],[.3,2.2,1.5]],[truck,[-2.6,2.7,-6.4],[0,1.8,-2]]];
  for(const [i,[a,from,to]] of views.entries()){
   a.speed=0;const spot=a.mesh.localToWorld(new T.Vector3(from[0],0,from[2]));
   g.player.teleport(new T.Vector3(spot.x,g.world.groundAt(spot.x,spot.z)+.1,spot.z),0);g.step(.05);a.mesh.updateWorldMatrix(true,true);
   cam.position.copy(a.mesh.localToWorld(new T.Vector3(...from)));cam.lookAt(a.mesh.localToWorld(new T.Vector3(...to)));cam.fov=50;cam.updateProjectionMatrix();
   for(let k=0;k<14;k++)g.render(.016);
   ctx.drawImage(view,i%2*w,Math.floor(i/2)*h,w,h);
   const t=[];for(let k=0;k<40;k++){const s=performance.now();g.render(.016);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);t.push(performance.now()-s)}
   stats.push(+t.sort((x,y)=>x-y)[20].toFixed(1))
  }
  return {image:canvas.toDataURL('image/jpeg',.92).split(',')[1],errors:g.errors,ms:stats}
 });
 console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.from(image,'base64'))
}finally{await close()}
