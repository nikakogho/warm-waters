// Stage arrivals and alert state, exercise the real E interaction, quiet
// gate, disk checkpoint, resume, duplicate rejection and remaining star.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1',tag:'first-list',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const report=await p.evaluate(()=>{
  const g=window.__game,cp=g.story.checkpoint,rows=[];
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  for(const first of ['carbon','dispatch']){
   g.startMission('rebel',{skipIntro:true});g.hold=true;g.step(.6);
   const P=g.player,home=P.pos.clone(),items=g.world.markers.intel;
   const chosen=items.find(x=>x.id===first),other=items.find(x=>x!==chosen);
   const q=chosen.pos.clone();q.z+=.72;
   P.teleport(q,0);P.pitch=-.48;g.step(.12,1/60);g.input.tap('interact');g.step(.09,1/60);
   check(cp.pending==='first list','missing first request '+first+' '+P.promptText+' '+cp.pending);
   g.ai.alert='combat';
   const hint=document.querySelector('.save-pending');
   for(let n=0;n<9;n++){cp.update(.25);g.ui.lateUpdate(.25,.25)}
   check(!hint.hidden&&hint.textContent.includes('Break contact'),'no pending cue');
   check(!cp.memory&&cp.pending,'combat saved');
   P.teleport(home,0);g.step(.2);g.ai.alert='calm';
   for(let i=0;i<8&&!cp.memory;i++)cp.update(.25);
   g.ui.lateUpdate(.1,.1);check(hint.hidden,'cue stayed after save');
   const saved=cp.read();
   check(cp.memory&&saved?.why==='first list'&&saved.story.papers[0]===first,'no calm save '+first);
   check(saved.used.includes('intel:'+first),'pickup not consumed');
   P.damage(999,{type:'rifle'});check(g.state==='dead','no death');
   check(cp.resume(saved),'resume rejected');
   g.setState('playing');g.step(.65);
   const obj=g.story.objectives.find(x=>x.id==='intel');
   check(obj?.pos?.distanceTo(other.pos)<.1&&obj.text.includes('1/2'),'wrong remaining star '+obj?.text);
   g.bus.emit('interact',{kind:'intel',id:first});
   check(!cp.pending&&g.story.collected.length===1,'duplicate triggered');
   g.bus.emit('interact',{kind:'intel',id:other.id});g.step(.65);
   check(cp.pending==='lists','second request '+cp.pending);
   rows.push({first,remaining:other.id,stage:g.story.snapshot().phase})
  }
  return {rows,errors:g.errors}
 });
 console.log(report);assert.deepEqual(report.errors,[]);assert.equal(report.rows.length,2);
}finally{await close()}
