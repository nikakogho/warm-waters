// Can each of the five forts be taken without being seen? The careful crossbow man of quiet-bot.mjs, given a fort instead of a street post:
// in by the gap at the back, all guards, the objective, the flag. Nothing about the guards is changed; only the start and the hour are placed.
// node --no-warnings tools/gpu.mjs tools/test-fort-quiet.mjs [fort,fort] [story|rebel|partisan] [hour] [tries]     results: shots/quiet-sites/
import {open} from './lib/open.mjs';import {quietBot} from './lib/quiet-bot.mjs';import {tools} from './lib/post-page.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const [names='',level='rebel',hour='1.5',tries='3']=process.argv.slice(2),DIR='shots/quiet-sites';fs.mkdirSync(DIR,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff='+level,tag:'fort-quiet',args:['--ww-hidden','--mute-audio']});
const sites=()=>{const g=__game,F=g.city.forts,called={};g.bus.on('city:fortAlarm',e=>{called[e.id]=true});
 const posts=g.world.uptown.forts.map(t=>{const row=F.sites.find(q=>q.id===t.id),P=(m,n,h=0)=>t.at(m,n,h);
  const site={x:t.x,z:t.z,layout:t.id,P,quiet:[P(-10.5,-10),P(-10.5,-8.4),P(-10.5,-5.6)],front:[P(0,9),P(0,3)],pole:t.at(0,-2),plan:{pole:[0,-2]},crate:t.at(8,1),inside:t.inside,done:()=>F.has(t.id),
   // the objective comes before the flag; the prompt is the game's own
   before(walk){const T=window.__t,out=[];for(const [key,at,s] of [['alarm',P(-12,1.95),1.6],['console',P(11,-1.6),2.2]]){walk(at,.35);T.aim(t[key].x,t[key].y,t[key].z);T.step(.3);out.push(T.P.promptText);T.use(s)}return [...out,row.muted,row.sabotaged]}};
  return {id:t.id,site}});
 window.__sites={posts,garrison:id=>F.assignments.filter(s=>s.fort===id).map(s=>({e:g.ai.enemies.find(e=>e.id===s.id)})),state:id=>({...F.sites.find(q=>q.id===id),called:!!called[id]})}};
const start=async()=>{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});await p.evaluate(`(${sites})();window.__t=(${tools})();0`)};
let failed=false;const rows=[],worth=o=>(o.done?100:0)+(o.alive?20:0)+(o.seen?0:10)-(o.left??9);
try{let first=true;
 for(const id of names?names.split(','):['prison','depot','radio','barracks','fuel']){let best=null;const log=[];
  for(let n=0;n<+tries;n++){
   if(!first)await p.reload();first=false;await start();
   const {o,shots}=await p.evaluate(`(${quietBot})(...${JSON.stringify([id,level,false,+hour])})`);o.try=n+1;log.push({men:o.men?.length,left:o.left??null,alive:!!o.alive,seen:o.seen||0,done:!!o.done,fail:o.fail});
   if(!best||worth(o)>worth(best)){best=o;for(const [k,v] of Object.entries(shots))fs.writeFileSync(`${DIR}/fort-${k}.jpg`,Buffer.from(v,'base64'))}
   if(!o.left&&o.alive&&!o.seen)break
  }
  best.tries=log;rows.push(best);console.log(JSON.stringify(best));fs.writeFileSync(`${DIR}/forts-${level}-${hour}.json`,JSON.stringify(rows,null,1))
 }
 for(const o of rows)assert.deepEqual(o.errors,[]);
 console.log('emptied',rows.filter(o=>o.left===0&&o.alive).length,'taken',rows.filter(o=>o.done).length,'unseen',rows.filter(o=>o.left===0&&o.alive&&!o.seen).length,'of',rows.length)
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}
