// Rides the opening cable again and again and writes down who noticed her, and what the two guards were doing when she left.
//  node tools/gpu.mjs tools/test-cable-cue.mjs [label] [--cue]
// Without --cue she leaves after a random wait of 0 to 25 s; with it she leaves half a second after Tako's "Now" (src/story/cable-cue.js).
// Rebel, held simulation, nothing drawn, real inputs from the board to Zaira's lock. She is put at the board; guards, sight and difficulty are the game's own.
import {open} from './lib/open.mjs';import {mkdirSync,writeFileSync} from 'node:fs';
const label=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'random',cue=process.argv.includes('--cue');
const {p,close}=await open({page:'?city=1&survey=1&cityNew=1&mission=baths&diff=rebel&auto=1&hold=1',tag:'cable-cue',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const out=await p.evaluate(async({cue})=>{
  const g=window.__game,P=g.player,I=g.input,wall=performance.now(),rows=[];g.render=()=>{};
  const {look,wait}=(await import('/src/player/tests/ghost.js')).controls(g);
  let said=[],first=null,t0=0;
  g.bus.on('dialogue',e=>said.push([+(g.time-t0).toFixed(1),e.speaker,e.text]));
  g.bus.on('ai:sighting',e=>{first??={id:e.enemyId,t:+(g.time-t0).toFixed(1),mode:P.mode,d:+e.distance.toFixed(1)}});
  const man=id=>{const e=g.ai.enemies.find(e=>e.id===id);return e?.alive?{x:+e.pos.x.toFixed(1),z:+e.pos.z.toFixed(1),yaw:+e.yaw.toFixed(2),moving:!!e.moving,ri:e.ri,wait:+e.wait.toFixed(1),state:e.state,chat:!!e.chat}:null};
  while(performance.now()-wall<205000){
   g.city.occupation.restore();g.startMission('rebel',{skipIntro:true});I.clear();wait(.4);first=null;said=[];t0=g.time;
   const z=g.world.markers.ziplines.find(z=>Math.hypot(z.from.x+120.6,z.from.z-17.6)<3);
   P.teleport(z.from.clone().setY(g.world.groundAt(-120.6,17.6)+.1));look(-36,18,-.2);wait(.3);
   let heard=null;
   if(cue)wait(45,()=>{heard=said.find(s=>s[1]==='Tako'&&/Now\./.test(s[2]));return !!heard||g.ai.alert!=='calm'}),wait(.5);
   else wait(Math.random()*25);
   const r={waited:+(g.time-t0).toFixed(1),heard:!!heard,dirty:g.ai.alert!=='calm'||!!g.city.occupation.wanted||!!first,prompt:P.promptText,n:man('north1'),s:man('street1')};
   const go=g.time;I.tap('interact');wait(.3);r.caught=P.mode==='zip';wait(20,()=>P.mode!=='zip');r.ride=+(g.time-go).toFixed(1);r.landN=man('north1');r.landS=man('street1');
   if(!P.crouched)I.tap('crouch');wait(.35);
   const walk=(x,z)=>{const d=()=>Math.hypot(x-P.pos.x,z-P.pos.z);look(x,z);I.set('forward',true);wait(3+d()/1.4,()=>{look(x,z);return d()<.4||!P.alive||!!first});I.set('forward',false);wait(.1)};
   for(const [x,z] of [[-36.5,-31.5],[-37.5,-30.5],[-37.6,-22.6],[-39.1,-22.6],[-42,-28.9],[-43.8,-29]])if(!first)walk(x,z);
   if(!first)wait(2,()=>!!first);
   if(first)first.t=+(first.t-(go-t0)).toFixed(1);r.first=first;r.said=cue?said.filter(s=>s[1]==='Tako'):undefined;rows.push(r);await new Promise(r=>setTimeout(r))
  }
  return {rows,errors:g.errors}
 },{cue});
 mkdirSync('shots/cable-cue',{recursive:true});writeFileSync('shots/cable-cue/'+label+'.json',JSON.stringify(out.rows));
 const R=out.rows.filter(r=>!r.dirty&&r.caught&&(!cue||r.heard)),n=f=>R.filter(f).length;
 console.log(JSON.stringify({label,tries:out.rows.length,counted:R.length,seen:n(r=>r.first),landing:n(r=>r.first?.id==='north1'),street:n(r=>r.first?.id==='street1'),onCable:n(r=>r.first?.mode==='zip'),errors:out.errors}));
 const w=R.map(r=>r.waited).sort((a,b)=>a-b);console.log('waited, middle and longest',w[w.length>>1],w.at(-1),'| ride',R[0]?.ride);
 for(const r of out.rows.slice(0,3))console.log(JSON.stringify(r))
}finally{await close()}
