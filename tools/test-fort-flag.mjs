// From how many sides can the flag of an emptied fort be raised? With and without the allowance for the solid pole (girth, player/interact.js).
// node --no-warnings tools/gpu.mjs tools/test-fort-flag.mjs
import {open} from './lib/open.mjs';import {tools} from './lib/post-page.mjs';import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel',tag:'fort-flag',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});await p.evaluate(`window.__t=(${tools})();0`);
 const r=await p.evaluate(()=>{const {g,P,V,H,step,aim,begin,ai}=__t,F=g.city.forts,out=[];begin(13);P.debugInvulnerable=true;
  for(const q of g.world.uptown.forts){const s=F.sites?.find(s=>s.id===q.id)||F.status?.(q.id);P.teleport(V(q.x,H(q.x,q.z)+.05,q.z));step(1.5);
   for(const e of ai.enemies)if(e.fortGuard===q.id&&e.alive)ai.kill(e,{by:'player',weapon:'takedown',takedown:true,stealth:true});step(.5);
   const flag=P._.interact?.extra||P.interactables||[];const get=k=>[...flag].find(i=>i.id==='fort-'+q.id+'-'+k),con=get('console');con?.onUse?.();step(.2);const f=get('flag'),o={id:q.id,found:!!f,enabled:!!f?.enabled?.(),before:0,after:0,stood:0};out.push(o);if(!f)continue;
   const was=f.girth;for(let k=0;k<8;k++)for(const c of [false,true]){const a=k*Math.PI/4,n=g.nav.nearest(V(f.pos.x+Math.cos(a)*1.4,H(f.pos.x,f.pos.z),f.pos.z+Math.sin(a)*1.4),.6);if(!n)continue;o.stood++;
    P.teleport(V(n.x,n.y+.05,n.z));g.input.set('crouch',c);aim(f.pos.x,f.pos.y+1,f.pos.z);
    for(const [key,girth] of [['before',0],['after',was]]){f.girth=girth;step(.25);if(P.promptText?.toLowerCase().includes('raise the flag'))o[key]++}}
   g.input.set('crouch',false)}
  return {out,errors:g.errors}});
 for(const o of r.out)console.log(JSON.stringify(o));assert.deepEqual(r.errors,[]);for(const o of r.out)if(o.enabled)assert.ok(o.after>=o.before&&o.after>=6,o.id+' '+o.after)
}finally{await close()}
