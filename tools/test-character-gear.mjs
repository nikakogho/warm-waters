// node tools/gpu.mjs tools/test-character-gear.mjs
// Frozen before/after views at the Abano clothing stage in test-visual-benchmark.
// Use the matching packaged baseline. The original actor, materials, skeleton and pose remain in place.
import {open} from './lib/open.mjs';
import {kits} from './trial-character-gear.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&allpeople=1',tag:'trial-gear',args:['--mute-audio','--ww-hidden','--force-device-scale-factor=1']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const result=await p.evaluate(async kits=>{
  const {Kit}=await import('./src/actors/kit.js'),{withBody,hasBody}=await import('./src/actors/people.js');
  const g=window.__game,{camera:c,renderer:r,player,world,THREE:{Vector3:V}}=g;
  const base=new V(11,world.groundAt(11,-107),-107);
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=1440;canvas.height=1440;
  g.step(.5,1/30);
  player.teleport(new V(11,world.groundAt(11,-110)+.07,-110),Math.PI);
  g.step(.6,1/30);
  document.querySelector('#ui').style.display='none';
  c.children.forEach(o=>o.visible=false);
  const stats=[];
  for(const [type,variant,angles,h] of [['civilian',3,[0,1.3,2.7],1.65],['rifleman',0,[Math.PI,2.25,3.70],1.34]]){
   const a=g.actors.spawn(type,{variant});
   if(!hasBody(a.spec.body))throw Error('Missing body '+type);
   a.root.position.copy(base);
   Object.assign(a.rig,{seed:.4,phase:.4,t:20,style:0,blink:3.2});
   a.play(type==='civilian'?'idle':'lower');
   const kit=Object.assign(new Kit({lod:0}),kits[type]);
   const after=withBody(kit.build(),a.spec.body,0),before=a.geo(0);
   after.boundingSphere=before.boundingSphere;after.boundingBox=before.boundingBox;
   const delta=(after.index.count-before.index.count)/3;
   if(delta!==(type==='civilian'?544:216)||after.groups.length!==before.groups.length)throw Error('Unexpected geometry');
   for(const [i,angle] of angles.entries()){
    c.position.copy(base).add(new V(Math.sin(angle)*1.5,h+.06,-Math.cos(angle)*1.5));
    c.lookAt(base.clone().add(new V(0,h,0)));c.fov=25;c.updateProjectionMatrix();c.updateMatrixWorld();
    for(let n=0;n<16;n++)g.actors.update(.033);
    for(const [j,mesh] of [before,after].entries()){
     a.mesh.geometry=mesh;
     for(let n=0;n<8;n++)g.render(1/60);
     const {calls,tris}=g.cine.post.scenePass;
     if(!calls||!tris||mesh!==a.mesh.geometry)throw Error('Failed to render');
     stats.push({type,angle,j,calls,tris,delta});
     const v=r.domElement;
     ctx.drawImage(v,(v.width-v.height*4/3)/2,0,v.height*4/3,v.height,480*i,(type==='civilian'?0:720)+360*j,480,360);
    }
   }
   a.mesh.geometry=before;a.dispose();after.dispose();
  }
  return {stats,photo:canvas.toDataURL('image/jpeg',.95).split(',')[1],errors:g.errors};
 },kits);
 writeFileSync('shots/asset-trials/characters/native.jpg',Buffer.from(result.photo,'base64'));
 console.table(result.stats);assert.deepEqual(result.errors,[]);
}finally{await close()}
