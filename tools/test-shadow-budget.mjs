// node tools/gpu.mjs tools/test-shadow-budget.mjs
// Add --reverse to also look back along each approach. This caught a
// 22/255 change on the reverse drive with experimental receiver culling.
// Frozen identical views, including casters behind the player. Counts both
// shadows and main-pass draws. No profile changes and no output in the game.
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {open} from './lib/open.mjs';
const reverse=process.argv.includes('--reverse');
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'shadow-test',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const {stats,errors,image}=await p.evaluate(reverse=>{
  const g=window.__game,R=g.renderer,cam=g.camera,u=g.world.uptown,T=g.THREE;
  const fr=g.cine.lights.sun.shadow.getFrustum(),basic=T.Frustum.prototype.intersectsObject,tighter=fr.intersectsObject;
  if(basic===tighter)throw Error("Missing shadow culling");
  g.settings.quality='high';g.settings.renderScale=1;g.bus.emit('settings',g.settings);
  const w=1600,h=900,gl=R.getContext(),px=new Uint8Array(4);
  R.setPixelRatio(1);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();g.bus.emit('resize',{w,h});
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=1280;canvas.height=reverse?2160:1080;
  const stats=[],road=s=>u.along(u.roads[0],s,4);
  const start=g.player.pos.clone();
  g.player.godMode=true;
  const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  const poses=[
    ['baths',[start.x,start.z],g.player.yaw],
    ['drive',road(72),null],
    ['square',road(790),null]
  ];
  if(reverse)for(const [name,at,yaw] of poses.slice())poses.push([name+'-reverse',at,yaw]);
  for(const [index,[name,[x,z],yaw]] of poses.entries()){
   const y=g.world.groundAt(x,z),[ax,az]=road(index%3===1?124:858);
   g.player.teleport(new T.Vector3(x,y+.06,z),(yaw??Math.atan2(x-ax,z-az))+(index>=3?Math.PI:0));
   g.player.pitch=-.08;g.step(.75,1/30);
   const scans=g.world.scans.sets.flatMap(s=>s.meshes.flat()).filter(m=>m.visible);
   if(scans.some(m=>!m.frustumCulled||!m.boundingSphere))throw Error("Missing packed scan bounds");
   for(let i=0;i<12;i++)g.render(0);
   fence();
   let reference;
   const time=g.cine.post.time;
   for(const mode of ['control','repeat','tiles','scans','both']){
    fr.intersectsObject=mode==='tiles'||mode==='both'?tighter:basic;
    for(const m of scans)m.frustumCulled=mode==='scans'||mode==='both';
    // Freeze the drifting haze as well as the simulation.
    g.cine.post.time=time;
    g.render(0);
    const next=g.cine.post.frame;
    g.cine.post.frame=0;g.cine.post.cut=true;
    const render=R.renderBufferDirect;
    let shadow=0,shadowScans=0;
    R.renderBufferDirect=function(camera,scene,geometry,mat,obj,group){
     if(camera===g.cine.lights.sun.shadow.camera){
      shadow++;if(obj.name.startsWith('s:'))shadowScans++
     }
     return render.call(this,camera,scene,geometry,mat,obj,group)
    };
    try{g.render(0)}finally{R.renderBufferDirect=render}
    const pass=g.cine.post.scenePass,frame=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,frame);
    if(!reference)reference=frame;
    let max=0,diff=0,peak=[];
    for(let i=0;i<frame.length;i++){
     const d=Math.abs(frame[i]-reference[i]);
     if(d>max){max=d;peak=[(i>>2)%w,h-1-Math.floor(i/(4*w))]}
     if(d)diff++
    }
    if(mode==='control'||mode==='both')ctx.drawImage(R.domElement,mode==='control'?0:640,index*360,640,360);
    stats.push({name,mode,shadow,shadowScans,calls:pass.calls,tris:pass.tris,scans:scans.length,max,diff,peak});
    g.cine.post.frame=next
   }
   const ms={full:[],tight:[]};
   for(const active of [false,true,true,false]){
    fr.intersectsObject=active?tighter:basic;
    for(const m of scans)m.frustumCulled=active;
    const t=performance.now();
    for(let j=0;j<20;j++)g.render(0);
    fence();ms[active?'tight':'full'].push((performance.now()-t)/20)
   }
   stats.push({name,ms});
   fr.intersectsObject=tighter;for(const m of scans)m.frustumCulled=true
  }
  return {stats,errors:g.errors,image:canvas.toDataURL('image/jpeg',.9).split(',')[1]}
 },reverse);
 console.log(JSON.stringify(stats));assert.deepEqual(errors,[]);
 for(const row of stats.filter(r=>r.mode==='both')){
  const old=stats.find(r=>r.mode==='control'&&r.name===row.name);
  assert.ok(row.shadow<old.shadow&&row.calls<old.calls,row.name+' shadow savings');
  assert.ok(row.max<=3,row.name+' visible difference exceeds exposure noise at '+row.peak)
 }
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync(reverse?'shots/milestones/shadow-reverse.jpg':'shots/milestones/shadow-budget.jpg',Buffer.from(image,'base64'))
}finally{await close()}
