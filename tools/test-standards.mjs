import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'standards',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const {image,...result}=await p.evaluate(()=>{
  const g=window.__game,book=g.city.progression,ctrl=g.city.territories;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=1160;canvas.height=620;
  const rows=[];
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(.4);
  for(const [i,id,chapter,x,z] of [[0,'liberty','winter',-768,-560],[1,'rustaveli','rustaveli',-985,-1005]]){
   const mesh=g.scene.getObjectByName('District flag '+id),q=mesh.position;
   const saved=book.snapshot(),map=mesh.material.map;
   g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.02,z),Math.atan2(x-q.x,z-q.z));
   g.player.pitch=i?.32:.18;
   const capture=j=>{g.step(.5);g.render(1/60);ctx.drawImage(g.renderer.domElement,580*j,310*i,580,310)};
   capture(0);
   book.award('mission:'+chapter,{xp:1});
   const held=map===mesh.material.map;
   for(const t of g.city.war.list(id))book.award((t.kind==='base'?'fort:':'war:')+t.id,{xp:1});capture(1);
   const free=ctrl.liberated(id)&&map!==mesh.material.map;
   book.restore(saved);ctrl.restore();
   rows.push([held,free,map===mesh.material.map])
  }
  return {rows,errors:g.errors,image:canvas.toDataURL('image/jpeg',.92).split(',')[1]}
 });
 console.log(result);mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/standards.jpg',Buffer.from(image,'base64'));
 assert.deepEqual(result.rows,[[true,true,true],[true,true,true]]);assert.deepEqual(result.errors,[])
}finally{await close()}
