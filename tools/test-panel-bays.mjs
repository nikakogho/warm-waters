// node tools/gpu.mjs tools/test-panel-bays.mjs [--railway] [--forecourt]
// One launch, same camera and traffic in both frames.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/panel-bays';
mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'panel-bays',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 await p.exposeFunction('panelShot',(name,url)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(url.split(',')[1],'base64')));
 const rows=await p.evaluate(async()=>{
  const g=__game,P=g.player,r=g.render,view=g.renderer.domElement,u=g.world.uptown,rows=[];
  if(g.errors.length)throw Error(g.errors.join());
  window.renderDoorFrame=r;g.step(.4);g.render=()=>{};g.ai.update=()=>{};
  for(const key of ['roof','scout','power','radios','out'])g.story.advance(key);
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(.55);
  const layers=[];
  for(const m of u.skyblocks.group.children){
   const geo=m.geometry,ix=geo.index,attr=geo.attributes.aW;
   const keep=Array.from(ix.array).filter(i=>attr.getW(i)!==-2);
   if(keep.length<ix.count)layers.push({geo,ix,keep})
  }
  if(!layers.length)throw Error('No balcony geometry');
  const cv=document.createElement('canvas');cv.width=view.width;cv.height=view.height;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  for(const [id,x,z,X,Z] of [['south',-1267,-1249,-1320,-1172],['west',-1390,-1384,-1410,-1325]]){
   P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z),0);g.step(.55);
   const d=new g.THREE.Vector3(X,u.skyGround(X,Z)+11,Z).sub(P.eye());
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));g.step(.3);
   let before;
   for(const state of ['before','after']){
    for(const {geo,ix,keep} of layers)geo.setIndex(state==='before'?keep:ix);
    for(let i=0;i<4;i++)r(.016);
    ctx.drawImage(view,0,0);
    const rgba=ctx.getImageData(0,0,cv.width,cv.height).data;
    if(before){
     let pixels=0;
     for(let i=0;i<rgba.length;i+=4)if(Math.abs(rgba[i]-before[i])>20)pixels++;
     rows.push({id,pixels,position:P.pos.toArray(),errors:g.errors})
    }else before=rgba;
    await window.panelShot(id+'-'+state,cv.toDataURL('image/jpeg',.94))
   }
  }
  return rows
 });
 console.log(rows);
 for(const row of rows){assert.deepEqual(row.errors,[]);assert.ok(row.pixels>20)}
 if(process.argv.includes('--forecourt'))await (await import('./lib/inspect-forecourt.mjs')).inspectForecourts(p);
 if(process.argv.includes('--railway')){
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/shader/i.test(m.text()))errors.push(m.text())});
  const dest='shots/benchmark/metro-final';
  mkdirSync(dest,{recursive:true});
  const {inspectRailway}=await import('./lib/inspect-railway.mjs');
  await inspectRailway(p,dest,errors)
 }
}finally{await close()}
