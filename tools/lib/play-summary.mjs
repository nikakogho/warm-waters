// Sums up the game's own play log (play-log.json) for a person: where he dies, what sees him, where the time goes.
// Evidence only. Difficulty is never changed from it without the owner (docs/FEEDBACK-2026-12-28.md).
const EVENTS=180;                                  // the log keeps the last so many per run
const flat=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const add=(m,k,n=1)=>m.set(k,(m.get(k)||0)+n),top=(m,n)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,n);
// Under a minute, or a restart with nothing done: not an attempt to judge anything by
export const serious=r=>r.time>=60&&!(r.result==='restart'&&!r.events.some(e=>/killed|sighting|freed/.test(e.type)));
export function summarise(runs){
 const groups=new Map();
 for(const r of runs){const k=r.mission+' · '+r.difficulty;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 return [...groups].map(([name,all])=>{
  const list=all.filter(serious),phases=new Map(),guns=new Map(),seers=new Map(),deaths=[],cuts=list.filter(r=>r.events.length>=EVENTS).length;
  let sight=0,combat=0,kills=0,hurt=0,minutes=0;
  for(const r of list){
   minutes+=r.time/60;for(const [k,t] of Object.entries(r.sections||{}))add(phases,k,t);
   for(const e of r.events){
    if(e.type==='ai:sighting'){sight++;add(seers,String(e.enemyId).replace(/-?\d+$/,''))}
    if(e.type==='alert'&&e.level==='combat')combat++;
    if(e.type==='enemy:killed'){kills++;add(guns,e.weapon||'?')}
    if(e.type==='player:damaged')hurt+=e.damage||0;
    if(e.type==='player:died'){const near=deaths.find(d=>d.phase===e.phase&&flat(d.pos,e.pos)<25);if(near)near.n++;else deaths.push({phase:e.phase,pos:e.pos.map(Math.round),n:1})}
   }
  }
  return {name,runs:all.length,left:all.length-list.length,done:list.filter(r=>r.result==='complete').length,died:list.filter(r=>r.result==='dead').length,minutes,sight,combat,kills,hurt,
   phases:top(phases,9),guns:top(guns,4),seers:top(seers,4),deaths:deaths.sort((a,b)=>b.n-a.n),cuts,worst:Math.max(0,...list.map(r=>r.frames?.maxMs||0))}
 })
}
export function text(rows){
 const min=s=>s<90?Math.round(s)+' s':(s/60).toFixed(1)+' min',out=[];
 for(const q of rows){
  out.push('',q.name,`  ${q.runs} runs, ${q.left} left out as too short. Of the rest ${q.done} finished, ${q.died} ended in death, ${q.minutes.toFixed(0)} min in all.`);
  if(!q.minutes)continue;
  out.push(`  Seen ${(q.sight/q.minutes).toFixed(1)} times a minute, ${q.combat} fights, ${q.kills} soldiers killed (${q.guns.map(([k,n])=>k+' '+n).join(', ')||'none'}), ${Math.round(q.hurt)} damage taken.`,
   `  Time: ${q.phases.map(([k,t])=>k+' '+min(t)).join(', ')}.`);
  if(q.seers.length)out.push(`  Seen most by: ${q.seers.map(([k,n])=>k+' '+n).join(', ')}.`);
  for(const d of q.deaths)out.push(`  Died ${d.n>1?d.n+' times':'once'} in "${d.phase}" near ${d.pos.join(', ')}.`);
  if(q.cuts)out.push(`  ${q.cuts} long run(s) kept only the last ${EVENTS} events, so the counts are too low.`)
 }
 out.push('','Evidence only: difficulty changes need the owner.');return out.join('\n').trim()
}
