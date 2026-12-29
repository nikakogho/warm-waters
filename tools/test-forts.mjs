// Stage positions and kills, freeze AI decisions. The normal action wheel,
// live collision, ballistics, save record, objective receipts and rewards run.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'forts',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const result=await p.evaluate(()=>{
  const g=window.__game,P=g.player,I=g.input;
  if(g.errors.length)return {errors:g.errors};
  const render=g.render;g.step(.3);g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  // This probe stages the armor objective just as it stages guard deaths.
  // Live rear entry and combat are checked by the garrison probes.
  g.city.tank?.restore({disabled:true});
  const a=g.city.forts,rows=[],events=[];
  g.bus.on('city:fortCaptured',e=>events.push(e.id));
  g.ai.update=()=>{};
  for(const [i,t] of g.world.uptown.forts.entries()){
   const s=a.sites.find(q=>q.id===t.id);
   const stage=(m,n,to)=>{
    P.teleport(t.at(m,n,.08),t.yaw);P.pitch=-.23;g.step(.6);
    const v=to.clone().sub(P.eye());
    P.yaw=Math.atan2(-v.x,-v.z);P.pitch=-Math.atan2(v.y,Math.hypot(v.x,v.z));
    g.step(.3)
   };
   const hold=()=>{
    const prompt=P.promptText;
    I.set('interact',true);g.step(2.9,1/30);I.clear();g.step(.3);return prompt
   };
   stage(-12,i?1.86:4,t.alarm);
   const group=g.ai.enemies.filter(e=>e.fortGuard===s.id&&e.alive);
   const row={id:s.id,guards:group.length};
   if(!i){
    const o=P.eye().clone(),d=t.alarm.clone().sub(o).normalize();
    g.weapons.ball.fire({id:'pistol',range:80,dmg:42,falloff:[20,40,.6]},o,d,o.clone());
    g.step(.3)
   }else row.cut=hold();
   row.muted=s.muted;
   stage(11,-1.65,t.console);row.console=hold();row.sabotaged=s.sabotaged;
   for(const e of group)g.ai.kill(e,{by:'test',weapon:'ak',stealth:true});
   g.step(.6);g.city.occupation.restore(null);
   stage(0,-.62,t.flag);row.flag=hold();row.remaining=s.remaining;
   row.captured=a.has(t.id);row.paid=g.city.progression.claimed('fort:'+t.id);rows.push(row)
  }
  a.restore(JSON.parse(JSON.stringify(a.snapshot())));g.render=render;
  return {rows,events,kept:a.sites.filter(s=>s.captured).length,errors:g.errors}
 });
 console.log(JSON.stringify(result));assert.deepEqual(result.errors,[]);
 assert.equal(result.rows.length,5);
 for(const r of result.rows){assert.equal(r.guards,r.id==='barracks'?8:5);assert.ok(r.muted&&r.sabotaged&&r.captured&&r.paid)}
 assert.equal(new Set(result.events).size,5);assert.equal(result.kept,5)
}finally{await close()}
