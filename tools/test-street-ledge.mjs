import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'street-ledge',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:190000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 const r=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input,render=g.render,M=P._.move;
  const sheet=document.createElement('canvas'),view=g.renderer.domElement,w=640,h=Math.round(w*view.height/view.width);
  sheet.width=w*3;sheet.height=h*2;
  const ctx=sheet.getContext('2d');
  g.step(.3);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  // Stage the approach. Only test player movement and clearance.
  g.ai.update=()=>{};g.step(.3);
  const rows=[];
  for(const t of g.world.uptown.forts){
   for(const vault of [true,false]){
    const row=vault?0:1;
    const snap=i=>{if(t.id!=='prison')return;render(1/60);ctx.drawImage(view,i*w,row*h,w,h)};
    P.teleport(vault?t.at(-8,7.68,.04):t.at(8,2.78,.04),t.yaw);
    P.pitch=vault?-.52:-.22;g.step(.49,1/60);
    const from=P.pos.clone(),hint=P.promptText,ledge=M.ledge?.street,kind=M.ledge?.vault;
    snap(0);I.tap('jump');g.step(.13,1/60);
    const mode=P.mode;
    snap(1);g.step(.27,1/60);snap(2);g.step(.72,1/60);
    rows.push({site:t.id,vault,ledge,kind,hint,mode,dy:P.pos.y-from.y,move:Math.hypot(P.pos.x-from.x,P.pos.z-from.z),safe:P.grounded&&M.motor.fits(P.pos,P.height)})
   }
  }
  g.render=render;
  return {image:sheet.toDataURL('image/jpeg',.91).split(',')[1],rows,errors:g.errors,rescues:M.rescues.length}
 });
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/street-ledge.jpg',Buffer.from(r.image,'base64'));
 delete r.image;console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);assert.equal(r.rescues,0);assert.equal(r.rows.length,10);
 for(const q of r.rows){
  assert.ok(q.ledge&&q.vault===q.kind&&q.mode==='mantle'&&q.safe,q.site);
  assert.ok(q.vault?q.move>1.3&&Math.abs(q.dy)<.44:q.dy>1.35&&q.move>.85,q.site)
 }
}finally{await close()}
