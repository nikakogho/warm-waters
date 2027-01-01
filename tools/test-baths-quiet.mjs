// Otar, Luka and the south alarm box, unseen: crouched from the western grass, real keys, vulnerable, everybody at his post and awake.
// The start in the grass is placed; nothing is after that. The bot sees which way every man looks, a person has to watch for it.
// node --no-warnings tools/gpu.mjs tools/test-baths-quiet.mjs [tries] [level]       pictures: shots/baths-quiet/
import {open} from './lib/open.mjs';import fs from 'node:fs';
const tries=+process.argv[2]||4,level=process.argv[3]||'rebel';fs.mkdirSync('shots/baths-quiet',{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1&diff='+level,tag:'baths-quiet',args:['--ww-hidden','--mute-audio']});let good=0;
try{for(let n=1;n<=tries;n++){if(n>1)await p.reload();await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const r=await p.evaluate(async n=>{const g=__game,P=g.player,I=g.input,V=(...a)=>new g.THREE.Vector3(...a),{TYPES,wrap,yawTo}=await import('/src/ai/types.js'),A=g.ai.debug,real=g.render,o={n,log:[]},pics={};
  const {wait:ticks,look}=(await import('/src/player/tests/ghost.js')).controls(g);const wait=(t,u)=>{g.render=()=>{};const ok=ticks(t,u);g.render=real;return ok};
  const snap=k=>{for(let i=0;i<3;i++)g.step(1/60,1/60);pics[k]=g.renderer.domElement.toDataURL('image/jpeg',.8).split(',')[1]};
  const men=()=>g.ai.enemies.filter(e=>e.alive&&!e.streetPost);let top=0,who='';
  g.bus.on('player:died',e=>o.died=JSON.stringify(e?.by||e?.cause||e?.source||'').slice(0,80));g.bus.on('ai:sighting',e=>(o.saw??=[]).length<4&&o.saw.push([e.enemyId,+e.distance?.toFixed(0)]));
  const seen=()=>{for(const e of men())if(e.awareness>top){top=e.awareness;who=e.id}return g.ai.alert==='combat'||!P.alive};
  for(let i=0;i<6;i++)g.step(.03,.03);g.story.hush();wait(n*7);
  const s=g.nav.nearest(V(-23.5,4,46.5),4);P.teleport(V(s.x,s.y+.05,s.z));I.set('crouch',true);wait(.6);if(!P.crouched){I.set('crouch',false);I.tap('crouch')}wait(1);
  const rate=(e,q,ahead=0)=>{const T=TYPES[e.type],eye=V(q.x,q.y+1.05,q.z),d=e.eye.distanceTo(eye),range=T.range*.7;if(d>range)return 0;const ang=Math.abs(wrap(yawTo(e.eye,eye)-e.yaw));if(ang>1.25||!g.physics.lineOfSight(e.eye,eye))return 0;return (1-d/range)**2*(ang<.6?1:.4)};
  const t0=g.time,at=()=>+(g.time-t0).toFixed(1),danger=L=>L.reduce((m,q)=>Math.max(m,men().reduce((a,e)=>a+rate(e,q),0)),0);
  const go=target=>{const q=g.nav.path(P.pos,target)?.map(v=>V(v.x,v.y,v.z));if(!q)throw Error('no way');const L=[];for(let i=1;i<q.length;i++){const k=Math.max(1,Math.ceil(q[i].distanceTo(q[i-1])/1.2));for(let j=1;j<=k;j++)L.push(q[i-1].clone().lerp(q[i],j/k))}
   for(let i=0;i<L.length;i++){const next=L.slice(i,i+4);if(danger([P.pos])<.25)wait(70,()=>seen()||danger(next)<.06);if(seen())return false;const c=L[i],d=()=>Math.hypot(c.x-P.pos.x,c.z-P.pos.z);look(c.x,c.z);I.set('forward',true);wait(4,()=>{look(c.x,c.z);return d()<.25||seen()});I.set('forward',false);if(d()>1.1)throw Error('stuck '+d().toFixed(1)+' at '+P.pos.toArray().map(v=>v.toFixed(1)))}return !seen()};
  const use=(m,text,ok)=>{const c=m.pos;look(c.x,c.z);P.pitch=Math.atan2(c.y+1-P.eye().y,Math.hypot(c.x-P.pos.x,c.z-P.pos.z));wait(.3);o.log.push([at(),P.promptText]);for(let k=0;k<5&&!P.promptText;k++){look(c.x,c.z);I.set('forward',true);wait(.22);I.set('forward',false);wait(.15)}if(!P.promptText)return false;wait(70,()=>seen()||danger([P.pos])<.06);if(seen())return false;I.set('interact',true);wait(6,()=>ok()||seen());I.set('interact',false);wait(.2);return ok()};
  const spot=(m,k0)=>{let b=null;for(let k=0;k<16;k++)for(const r of [.85,1.2,1.6]){const x=m.pos.x+Math.cos(k*Math.PI/8)*r,z=m.pos.z+Math.sin(k*Math.PI/8)*r,q=g.nav.nearest(V(x,m.pos.y,z),.9);const e=q&&V(q.x,q.y+1,q.z),h=y=>V(m.pos.x,m.pos.y+y,m.pos.z),hd=q&&Math.hypot(q.x-m.pos.x,q.z-m.pos.z);if(!q||hd>1.9||hd>.75&&![1,1.7,...(k0==='alarm'?[]:[.55])].some(y=>g.physics.lineOfSight(e,h(y))))continue;const s=Math.hypot(q.x-P.pos.x,q.z-P.pos.z);if(!b||s<b.s)b={s,q}}return b&&V(b.q.x,b.q.y,b.q.z)};
  try{const c=g.world.markers.cages,al=g.world.markers.alarms.find(a=>a.id==='alarmSouth'),freed=id=>()=>(g.story.freed||g.stats?.freed||[]).includes?.(id)||g.world.cageOpen?.(id);
   const jobs=[['alarm',al,()=>g.ai.alarmDisabled(al.id)],...['luka','otar'].map(w=>{const m=c.find(q=>(q.who||q.id)===w)||c.find(q=>q.id===(w==='luka'?'c1':'c0'));let done=false;g.bus.on('captive:freed',e=>{if((e.id??e.who)===m.id||e.who===w)done=true});return [w,m,()=>done]})];
   for(const [k,m,ok] of jobs){const to=spot(m,k);if(!to)throw Error('no place at '+k);if(!go(to)){o.fail='seen on the way to '+k;break}if(!use(m,k,ok)){o.fail=(seen()?'seen at ':'no use of ')+k;break}o.log.push([at(),k+' done']);snap(k)}
  }catch(e){o.fail=e.message}
  o.end=[at(),P.pos.toArray().map(v=>+v.toFixed(1)),P.mode,P.alive];o.done=!o.fail;o.top=+top.toFixed(2);o.who=who;o.alert=g.ai.alert;o.hp=P.health;o.errors=g.errors;return {o,pics}},n);
 for(const [k,v] of Object.entries(r.pics))fs.writeFileSync(`shots/baths-quiet/${n}-${k}.jpg`,Buffer.from(v,'base64'));console.log(JSON.stringify(r.o));good+=r.o.done}
 console.log('unseen',good,'of',tries)
}finally{await close();process.exitCode=good?0:1}
