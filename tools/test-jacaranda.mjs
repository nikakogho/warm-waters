// node tools/gpu.mjs tools/test-jacaranda.mjs --baseline=path/to/original.lod2.glb
// node tools/test-jacaranda.mjs --cpu
import './lib/manual-only.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {refineJacaranda} from './lib/jacaranda-trial.mjs';
const path='assets/props/jacaranda_tree.lod2.glb';
const input=fs.readFileSync(path),{bytes,counts}=await refineJacaranda(input);
assert.deepEqual(counts,[4172,2488,1740]);
assert(bytes.length<450000);
const installed=bytes===input;
console.log({installed,counts,bytes:bytes.length});
const baseline=process.argv.find(arg=>arg.startsWith('--baseline='))?.slice(11);
const original=baseline?fs.readFileSync(baseline):null;
if(original)assert.deepEqual(Buffer.from((await refineJacaranda(original)).bytes),Buffer.from(bytes));
if(!process.argv.includes('--cpu')){
 if(installed)assert(original,'Supply the pre-migration Jacaranda LOD2 via --baseline=... for comparison');
 const {open}=await import('./lib/open.mjs');
 const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',
  tag:'far-jacaranda',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready,null,{timeout:240000});
  const result=await p.evaluate(async ({encoded,installed})=>{
   const g=window.__game,T=g.THREE,cam=g.camera,world=g.world,screen=g.renderer.domElement;
   const set=world.scans.sets.find(s=>s.g.id==='jacaranda_tree');
   const {GLTFLoader}=await import('/lib/addons/loaders/GLTFLoader.js');
   const trial=await new GLTFLoader().parseAsync(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer,'');
   const parts=[];
   trial.scene.updateMatrixWorld(true);
   trial.scene.traverse(o=>{if(o.isMesh)parts.push(o.geometry.applyMatrix4(o.matrixWorld))});
   const meshes=set.meshes[2].slice(0,2),current=meshes.map(m=>m.geometry);
   const old=installed?parts:current,reduced=installed?current:parts;
   if(old[0].index.count!==13212*3||old[1].index.count!==12880*3)throw Error('Unexpected far parts');
   const photos=document.createElement('canvas'),ctx=photos.getContext('2d');
   const w=660,h=370;
   photos.width=2*w;photos.height=h*5;
   const frames=[],strip=document.createElement('canvas');
   strip.width=2*w;strip.height=h;
   const crop=strip.getContext('2d',{willReadFrequently:true});
   function difference(a,b){
    let sum=0,strong=0;
    for(let i=0;i<a.length;i+=4){
     const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));
     sum+=d;if(d>20)strong++;
    }
    return {mean:sum/(w*h),strong};
   }
   const rows=[],v=(x,y,z)=>new T.Vector3(x,y,z),H=(x,z)=>world.geo.ground(x,z);
   const sample=(name,row=-1)=>{
    const log={name,xyz:cam.position.toArray(),fov:cam.fov};
    cam.updateMatrixWorld();
    let ref;
    for(const [label,geos] of [['control',old],['base',old],['trial',reduced]]){
     meshes.forEach((m,i)=>m.geometry=geos[i]);
     g.cine.post.cut=true;
     for(let i=0;i<3;i++)g.render(.016);
     const scene=g.cine.post.scenePass;
     log[label]=[scene.calls,scene.tris];
     const side=label==='trial'?w:0;
     crop.drawImage(screen,screen.width*.25,screen.height*.25,screen.width*.5,screen.height*.5,side,0,w,h);
     const data=crop.getImageData(side,0,w,h).data;
     if(ref)log[label+'Diff']=difference(ref,data);
     ref=data;
    }
    if(row>=0)ctx.drawImage(strip,0,row*h);
    if(name.startsWith('roof-'))frames.push(strip.toDataURL('image/jpeg',.94).split(',')[1]);
    log.delta=log.base[1]-log.trial[1];
    log.groups=set.meshes.map(level=>level[0].count);
    rows.push(log)
   };
   g.step(.7);g.city.weather.restore({time:14});
   sample('baths-spawn',0);
   const aim=v(-7,H(-9,-50)+5,-54);
   const move=(x,z,height,fov=65)=>{
    cam.position.set(x,H(x,z)+height,z);cam.fov=fov;cam.updateProjectionMatrix();
    cam.lookAt(aim);cam.updateMatrixWorld();world.scans.update()
   };
   for(const [i,[x,z]] of [[-9.5,14],[-110,10]].entries()){
    g.player.teleport(v(x,H(x,z)+.04,z));g.step(.4);
    move(x,z,1.65);sample('street-'+i,1+i)
   }
   // A continuous lateral camera sweep above the roofs, in addition to street views.
   for(let i=0;i<16;i++){
    move(-34+i*3,39,21,62);sample('roof-'+i,i===0?3:i===14?4:-1)
   }
   move(-9,14,1.65,16);sample('zoom');
   meshes.forEach((m,i)=>m.geometry=current[i]);
   return {frames,image:photos.toDataURL('image/jpeg',.96).split(',')[1],rows,errors:g.errors,
    placements:set.g.items.map(a=>[a.x,a.y,a.z,a.s]),range:set.range}
  },{installed,encoded:Buffer.from(installed?original:bytes).toString('base64')});
  fs.mkdirSync('shots/milestones',{recursive:true});
  fs.writeFileSync('shots/milestones/jacaranda-preview.jpg',Buffer.from(result.image,'base64'));
  delete result.image;
  const dir='shots/milestones/jacaranda-sweep';
  fs.mkdirSync(dir,{recursive:true});
  result.frames.forEach((f,i)=>fs.writeFileSync(dir+'/'+i+'.jpg',Buffer.from(f,'base64')));
  delete result.frames;
  fs.writeFileSync('shots/milestones/jacaranda-trial.json',JSON.stringify(result,null,2));
  console.log(result.placements,result.range,result.rows.map(({name,base,trial,delta,groups})=>[name,...base,...trial,delta,groups]));
  assert.deepEqual(result.errors,[]);
  assert(result.rows.some(r=>r.delta>=19432),'No far LOD cost observed');
 }finally{await close()}
}
