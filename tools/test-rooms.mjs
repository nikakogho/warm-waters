import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1&survey=1',tag:'rooms',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const {image,rows,errors}=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,rows=[];
  const sheet=document.createElement('canvas'),view=g.renderer.domElement,w=520,h=Math.round(w*view.height/view.width);
  sheet.width=w*2;sheet.height=h*5;
  const ctx=sheet.getContext('2d');
  g.step(.6);g.step(.04);g.step(.04);if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  for(const [i,s] of g.city.shops.locations.entries()){
   const nx=Math.sin(s.yaw),nz=Math.cos(s.yaw),x=s.x+nx*6.3,z=s.z+nz*6.3;
   const pos=()=>+((P.pos.x-s.x)*nx+(P.pos.z-s.z)*nz).toFixed(2);
   const capture=j=>{g.render(1/60);ctx.drawImage(view,j*w,i*h,w,h)};
   P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.08,z),s.yaw);
   P.pitch=.035;g.step(.5);capture(0);
   I.set('forward',true);g.step(1.05);I.set('forward',false);P.pitch=-.12;g.step(.35);
   capture(1);
   const prompt=P.promptText,inside=pos();
   I.set('back',true);g.step(1.4);I.set('back',false);g.step(.2);
   rows.push({shop:s.id,inside,prompt,exit:pos(),ok:inside<2.5&&inside>.2&&prompt?.includes(s.label)&&pos()>4})
  }
  return {image:sheet.toDataURL('image/jpeg',.92).split(',')[1],rows,errors:g.errors}
 });
 writeFileSync('shots/milestones/shop-rooms.jpg',Buffer.from(image,'base64'));
 console.table(rows);assert.deepEqual(errors,[]);assert.equal(rows.filter(r=>r.ok).length,5);
}finally{await close()}
