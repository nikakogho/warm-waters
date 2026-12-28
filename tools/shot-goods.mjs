import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1&survey=1',tag:'goods',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {image,bread,rows,errors}=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,rows=[];
  const sheet=document.createElement('canvas'),view=g.renderer.domElement,w=680,h=Math.round(w*view.height/view.width);
  sheet.width=w*2;sheet.height=h*5;
  const ctx=sheet.getContext('2d');
  g.step(.6);g.step(.04);g.step(.04);if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  let bread;
  for(const [i,s] of g.city.shops.locations.entries()){
   const nx=Math.sin(s.yaw),nz=Math.cos(s.yaw);
   for(const j of [0,1]){
    const lateral=j?(s.id==='bread'?-.89:.76):0,front=j?.48:1.6;
    const x=s.x+nx*front+nz*lateral,z=s.z+nz*front-nx*lateral;
    P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.08,z),s.yaw+(j?(s.id==='bread'?.36:-.44):0));
    P.pitch=j?-.52:-.21;g.step(.48);g.render(0);
    ctx.drawImage(view,j*w,i*h,w,h);
    const stock=g.scene.getObjectByName('Counter stock · '+s.id);
    if(s.id==='bread'&&j===1)bread=view.toDataURL('image/jpeg',.95).split(',')[1];
    rows.push({id:s.id,prompt:P.promptText,triangles:stock.geometry.index.count/3,visible:stock.visible&&stock.parent.visible})
   }
  }
  return {image:sheet.toDataURL('image/jpeg',.93).split(',')[1],bread,rows,errors:g.errors}
 });
 mkdirSync('shots/milestones',{recursive:true});
 for(const [name,data] of Object.entries({goods:image,shoti:bread}))writeFileSync('shots/milestones/'+name+'.jpg',Buffer.from(data,'base64'));
 console.table(rows);assert.deepEqual(errors,[]);assert.ok(rows.every(r=>r.visible))
}finally{await close()}
