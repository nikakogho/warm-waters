// node tools/gpu.mjs tools/test-resident-curfew.mjs [--replay] [--compact]
// Stage visits at 16:00 so every affected shift is awake. Keep guards at
// their posts. The second campaign visit leaves the yard garrison intact.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const replay=process.argv.includes('--replay'),survey=!process.argv.includes('--compact');
const page='?mission=stairs&auto=1&hold=1&sim=1'+(replay?'':'&city=1')+(survey?'&survey=1':'');
const {p,close}=await open({page,tag:'resident-curfew',args:['--ww-hidden','--mute-audio']});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:240000});
 const result=await p.evaluate(replay=>{
  const g=window.__game,{ai,city,story,player:p}=g;
  if(g.state==='paused')g.setState('playing');
  ai.update=()=>{};g.render=()=>g.camera.updateWorldMatrix(true,false);
  city.weather.restore({time:16});
  const people=city.residents.people,at=id=>people.find(q=>q.id===id);
  const checkpoints=[];
  const check=(ok,why)=>{if(!ok)throw Error(why+' '+JSON.stringify({checkpoints,phase:story.phase,errors:g.errors}))};
  const visit=(id,label)=>{
   const pos=at(id).pos.clone();pos.y+=.08;p.teleport(pos,0);g.step(.4);
   const standing=people.filter(q=>q.actor).map(q=>q.id);
   const offer=p._.interact.current?.id;
   checkpoints.push({label,id,standing,offer});return standing
  };
  check(!story.roaming&&ai.enemies.some(e=>e.id==='yard'&&e.alive)&&ai.enemies.some(e=>e.id==='stairs1'&&e.alive),'Expected live Stairs');
  for(const id of ['n1','n2']){
   const standing=visit(id,'occupied');
   check(!standing.some(x=>/^(n[12]|w(6|7|8|9|10|11))$/.test(x))&&p._.interact.current?.id!=='neighbour-'+id,'Civilian in guarded street');
   city.residents.restore(JSON.parse(JSON.stringify(city.residents.snapshot())));
  }
  if(!replay){
   for(const id of ['roof','scout','power','radios','out'])story.advance(id);
   check(story.roaming,'Did not enter campaign street');
   check(!visit('n1','surviving guards').includes('n1'),'Occupied landing reopened');
   for(const e of ai.enemies)if(e.alive&&['stairs1','upper'].includes(e.id))ai.kill(e,{by:'player',weapon:'ak',stealth:true});
   check(!visit('n1','still on site').includes('n1'),'Spawned at guard removal');
   check(!visit('n2','guarded yard').includes('n2'),'Guarded yard reopened');
   check(visit('n1','returned').includes('n1'),'Ketevan missing');
  }
  return {replayId:g.replayId,survey:!!g.world.uptown?.survey,checkpoints,errors:g.errors};
 },replay);
 console.log(JSON.stringify(result));
 assert.equal(result.survey,survey);assert.equal(!!result.replayId,replay);
 assert.deepEqual([...errors,...result.errors],[]);
}finally{await close()}
