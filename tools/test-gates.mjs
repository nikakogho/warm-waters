// Staged approaches. Every gate receives the same walk input. Save is
// deliberately refused once per site, then a real launch follows for Cups.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'gate',args:['--mute-audio','--ww-hidden']});
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const r=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input,ch=g.city.chapters;
  const {trips}=await import('/src/city/trips.js');
  const {covered,landing}=await import('/src/city/doorsteps.js');
  const sheet=document.createElement('canvas'),view=g.renderer.domElement,w=800,h=Math.round(w*view.height/view.width);
  sheet.width=w*2;sheet.height=h*3;
  const ctx=sheet.getContext('2d'),render=g.render,save=g.city.save,rows=[];
  g.step(.1);g.step(.1);g.step(.2);g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');g.step(.4);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  for(const [i,id] of [...covered].reverse().entries()){
   const u=g.world.uptown,anchor=landing(u,id),row={id,called:0};
   const point=(a,b)=>{const [x,z]=anchor.at(a,b);return new g.THREE.Vector3(x,g.world.groundAt(x,z)+.08,z)};
   ch.restore({done:[]});
   P.teleport(point(0,-1.44),anchor.yaw);P.pitch=-.28;g.step(.44);
   row.notice=P.promptText;
   ch.restore({done:trips.slice(0,trips.findIndex(t=>t.id===id)).map(t=>t.id)});
   g.step(.25);row.fallback=P.promptText;
   g.city.save=()=>{if(ch.snapshot().away===id)row.called++;return false};
   const capture=j=>{render(1/30);ctx.drawImage(view,j*w,i*h,w,h)};
   P.teleport(point(2,6.5),anchor.yaw+.226);P.pitch=.15;g.step(.55);capture(0);
   P.teleport(point(0,2.5),anchor.yaw);P.pitch=.01;g.step(.5);
   row.before=row.called;
   I.set('forward',true);g.step(.57,1/60);capture(1);
   row.prompt=g.city.target()?.prompt;
   g.step(.96,1/60);I.set('forward',false);g.step(.4);
   row.end=anchor.local(P.pos);
   row.after=row.called;
   I.set('back',true);g.step(1.4,1/60);I.set('back',false);g.step(.4);
   row.returned=anchor.local(P.pos);
   rows.push(row)
  }
  g.render=render;g.city.save=save;
  return {image:sheet.toDataURL('image/jpeg',.94).split(',')[1],rows,errors:g.errors,canSave:g.city.save()}
 });
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/chapter-gates.jpg',Buffer.from(r.image,'base64'));
 delete r.image;console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
 for(const row of r.rows){
  assert.match(row.notice,/gate notice/i);assert.match(row.fallback,/enter/i);
  assert.equal(row.before,0);assert.equal(row.after,1);
  assert.ok(row.end[1]<-2.16&&row.returned[1]>1)
 }
 assert.ok(r.canSave);
 if(!process.argv.includes('--views')){
 const nav=p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame(),timeout:18000});
 await p.evaluate(()=>setTimeout(()=>{
  const g=window.__game;g.input.set('forward',true);g.step(1.6,1/60);g.input.clear()
 },0));
 await nav;
 await p.waitForFunction(()=>window.__game?.ready&&window.__game.mission.id==='cups',null,{timeout:180000});
 const actual=await p.evaluate(()=>({state:window.__game.state,errors:window.__game.errors,away:JSON.parse(localStorage.getItem('ww.city.v1')).chapters.away}));
 console.log(actual);assert.equal(actual.away,'cups');assert.deepEqual(actual.errors,[]);assert.deepEqual(errors,[])
 }
}finally{await close()}
