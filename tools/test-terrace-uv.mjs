// node tools/gpu.mjs tools/test-terrace-uv.mjs
// Blind run 2, frames 26–27. The log gave the pose and yaw. Pitch was
// estimated from the terrace edge. Only the terrain UV guard is toggled.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

const dir='shots/benchmark/terrace-uv';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=baths&hold=1&auto=1',tag:'terrace',args:['--ww-hidden','--mute-audio']});
try{
 mkdirSync(dir,{recursive:true});
 const errors=[];
 p.on('console',m=>{if(m.type()==='error'&&/shader|webgl/i.test(m.text()))errors.push(m.text())});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForTimeout(400);
 await p.evaluate(()=>{
  const g=window.__game;
  for(let i=0;i<30;i++)g.step(1/60);
  if(!g.weapons.holstered)g.input.tap('holster');
  g.player.teleport(new g.THREE.Vector3(-122.8,44.6,15.6),-1.57);
  g.player.pitch=-.35;
  for(let i=0;i<35;i++)g.step(1/60);
  const mat=g.world.materials.terrain,compile=mat.onBeforeCompile,key=mat.customProgramCacheKey;
  window.uvControl=old=>{
   mat.onBeforeCompile=old?function(shader,renderer){
    compile.call(this,shader,renderer);
    const guard='&&max(plane.x,plane.z)>.15*plane.y';
    if(!shader.fragmentShader.includes(guard))throw Error('Terrain control no longer matches');
    shader.fragmentShader=shader.fragmentShader.replace(guard,'');
    window.oldControlCompiled=true
   }:compile;
   mat.customProgramCacheKey=old?()=>key.call(mat)+'-old-uv':key;
   mat.needsUpdate=true
  }
 });
 for(const [name,yaw] of [['terrace',-1.57],['slope',-1.44]]){
  await p.evaluate(yaw=>{const g=window.__game;g.player.yaw=yaw;g.step(.2)},yaw);
  let prev;
  for(const pass of ['before','after']){
   const {data,errors:runtime,pose}=await p.evaluate(old=>{
    const g=window.__game;window.uvControl(old);
    for(let i=0;i<10;i++)g.render(1/60);
    if(!window.oldControlCompiled)throw Error('Control not compiled');
    if(g.weapons.aiming||!g.weapons.holstered)throw Error('Obstructed view');
    return {data:g.renderer.domElement.toDataURL('image/png'),errors:g.errors,pose:[...g.camera.position.toArray(),...g.camera.quaternion.toArray(),g.camera.fov]}
   },pass==='before');
   assert.deepEqual(runtime,[]);assert.deepEqual(errors,[]);
   if(prev)assert.deepEqual(pose,prev.pose);
   const {crop,strip,control}=await app.evaluate(({nativeImage},{data,prior})=>{
    const image=nativeImage.createFromDataURL(data),{width:w,height:h}=image.getSize();
    function delta(x,y,width,height){
     if(!prior)return null;
     const box={x:Math.round(x*w/1280),y:Math.round(y*h/720),width:Math.round(width*w/1280),height:Math.round(height*h/720)};
     const a=image.crop(box).toBitmap(),b=nativeImage.createFromDataURL(prior).crop(box).toBitmap();
     let diff=0;
     for(let i=0;i<a.length;i++)diff+=Math.abs(a[i]-b[i]);
     return diff*4/(3*a.length)
    }
    const crop=image.crop({x:Math.round(w*.44),y:Math.round(h*.28),width:Math.round(w*.48),height:Math.round(h*.6)}).toPNG().toString('base64')
    return {crop,strip:delta(712,347,232,176),control:delta(1030,430,130,105)}
   },{data,prior:prev?.data});
   writeFileSync(dir+'/'+name+'-'+pass+'.png',Buffer.from(crop,'base64'));
   console.log(name,pass,{pose,strip,control});
   if(prev&&name==='terrace')assert.ok(strip>1&&strip>control*1.5,'Expected visible change local to the terrace');
   prev={pose,data}
  }
 }
}finally{await close()}
