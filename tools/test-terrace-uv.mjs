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
 // Independent of the UV A/B control. Blind-run pitches are estimated.
 const passage=process.argv.includes('--passage');
 async function streetShots(){
  const build=process.env.WW_PACKAGED!=='1'?'dev':process.env.WW_CANDIDATE==='1'?'candidate':'live';
  const out=passage?'shots/benchmark/bath-passage/'+build:'shots/benchmark/bath-kerb';
  mkdirSync(out,{recursive:true});
  for(const [name,x,y,z,yaw,pitch,crouch] of passage?[
   ['blind89',-34.9,2.7,-7,4.28,.18,false],
   ['turn',-34.9,2.7,-7,3.53,-.06,false],
   ['mid',-33.8,3,-3.55,3.44,-.13,false],
   ['blind90',-31.3,3.3,.3,3.68,.12,false],
   ['foot',-31.6,3.25,-.55,2.45,-.58,false],
   ['street',-37.2,5.3,2.1,4.38,-.35,false],
   ['day',-34.9,2.7,-7,3.53,-.06,false]
  ]:[
   ['blind33',-34.3,7.011,-34.2,.60,-.56,true],
   ['landing',-33.4,7.011,-31.1,1.50,-.55,false],
   ['foot',-38,2.08,-19,-.08,-.23,false],
   ['approach',-39.7,1.96,-20.4,-.57,-.22,false],
   ['blind57',-38.8,1.7,-24.1,-2.27,-.25,false],
   ['blind59',-38.2,1.5,-27.1,-3.04,-.37,false]
  ]){
   if(name==='day')await p.evaluate(()=>window.__game.city?.weather?.advance(4));
   const {data,pose,runtime}=await p.evaluate(([x,y,z,yaw,pitch,crouch])=>{
    const g=window.__game,P=g.player;
    P.teleport(new g.THREE.Vector3(x,y,z),yaw);
    P.pitch=pitch;
    for(let i=0;i<32;i++){
     if(i===5&&!!P.crouched!==crouch)g.input.tap('crouch');
     g.step(1/60)
    }
    g.render(1/60);
    return {data:g.renderer.domElement.toDataURL('image/jpeg',.95),runtime:g.errors,
     pose:{feet:P.pos.toArray(),eye:g.camera.position.toArray(),yaw:P.yaw,pitch:P.pitch,crouch:P.crouched}}
   },[x,y,z,yaw,pitch,crouch]);
   assert.deepEqual(runtime,[]);assert.deepEqual(errors,[]);
   console.log(name,pose);
   writeFileSync(out+'/'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  }
 }
 const both=process.argv.includes('--both'),kerbOnly=process.argv.includes('--kerb-only');
 if(!passage&&(both||!kerbOnly))for(const [name,yaw] of [['terrace',-1.57],['slope',-1.44]]){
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
 if(both)await p.evaluate(()=>{window.uvControl(false);window.__game.input.clear()});
 if(passage||both||kerbOnly)await streetShots();
}finally{await close()}
