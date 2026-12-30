// Every lockup opened without being seen: on foot, crouched, with the keys of a real player, vulnerable, all guards awake.
// In through the gap at the back, the officer, the man with the keys, the door, out again. Starts are placed; nothing is after that.
// node tools/gpu.mjs tools/test-lockup-quiet.mjs [difficulty] [tries] [lockup]      Pictures: shots/lockup/*.jpg
import {open} from './lib/open.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const level=process.argv[2]||'rebel';fs.mkdirSync('shots/lockup',{recursive:true});
const all=[];
const TRIES=+process.argv[3]||1,IDS=process.argv[4]?[process.argv[4]]:['liberty-lockup','rustaveli-lockup','vera-lockup'];
for(const id of IDS.flatMap(k=>Array(TRIES).fill(k))){   // a fresh game for each: a chase at one must not spoil the next
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff='+level,tag:'lockup',args:['--ww-hidden','--mute-audio']});
try{await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const r=await p.evaluate(async id=>{const g=__game,P=g.player,I=g.input,D=g.city.warDepots,W=g.city.war,V=(...a)=>new g.THREE.Vector3(...a),out=[],pics={},real=g.render;
  const {wait:ticks,look}=(await import('/src/player/tests/ghost.js')).controls(g);const wait=(t,u)=>{g.render=()=>{};const ok=ticks(t,u);g.render=real;return ok};
  for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);wait(.65);g.story.hush();if(!g.weapons.holstered)I.tap('holster');wait(1);g.city.weather.advance((13-g.city.weather.hour+24)%24);
  for(const s of D.sites.filter(s=>s.id===id)){
   const o={id:s.id,level:g.difficultyId,log:[]},t0=g.time;let top=0,who='';const mine=()=>g.ai.enemies.filter(e=>e.depotGuard===s.id);
   const note=(k,x='')=>o.log.push(k+'@'+(g.time-t0).toFixed(0)+(x?' '+x:''));
   const was=new Map(),heard=[];o.trace=[];const L0=q=>s.local(q.x,q.z).map(v=>+v.toFixed(1)).join(',');
   g.bus.on('noise',n=>{if(n.pos&&Math.hypot(n.pos.x-s.x,n.pos.z-s.z)<30)heard.push((g.time-t0).toFixed(1)+' '+(n.kind||n.type)+' r'+(+n.radius||0).toFixed(1)+' at '+L0(n.pos))});
   const trace=()=>{for(const e of mine()){const k=e.state+(e.alive?'':' down');if(was.get(e.id)!==k&&was.has(e.id))o.trace.push((g.time-t0).toFixed(1)+' '+e.id.slice(-1)+' '+was.get(e.id)+'>'+k+' he '+L0(e.pos)+' me '+L0(P.pos)+' aw '+e.awareness.toFixed(2)+' vis '+(+P.vis||0).toFixed(2)+' noise '+(+P.noise||0).toFixed(2)+' heard '+heard.slice(-2).join(' | '));was.set(e.id,k)}};
   const seen=()=>{trace();for(const e of g.ai.enemies)if(e.alive&&!e.yielded&&e.awareness>top){top=e.awareness;who=e.id+' '+e.state}return g.ai.alert==='combat'||!P.alive};
   const snap=n=>{for(let k=0;k<4;k++)g.step(1/60,1/60);pics[s.id+'-'+n]=g.renderer.domElement.toDataURL('image/jpeg',.8).split(',')[1]};
   const at=(m,n)=>{const q=s.at(m,n);return V(q.x,q.y,q.z)};
   const go=(q,r=.4)=>{const d=()=>Math.hypot(q.x-P.pos.x,q.z-P.pos.z);look(q.x,q.z);wait(.05);I.set('forward',true);const ok=wait(3+d()/.9,()=>{look(q.x,q.z);return d()<r||seen()});I.set('forward',false);wait(.15,seen);if(!ok||d()>r+.6)throw Error('stuck '+d().toFixed(1)+' m from '+s.local(q.x,q.z).map(v=>v.toFixed(1)))};
   const yard=[];const round=q=>{      // the way a careful man takes: not across the yard
    for(const c of g.nav.cols)for(const n of c){if(Math.abs(n.x-s.x)>14||Math.abs(n.z-s.z)>14)continue;const [m,k]=s.local(n.x,n.z);if(!n.blocked&&Math.abs(m)<8.1&&k>-4.7&&k<9.5)yard.push(n)}
    for(const n of yard){n.x+=1e6;n.y+=1e6}                          // the finder reads edges made at load: out of reach is the way to close them
    const l=g.nav.path(P.pos,q,{maxNodes:120000});for(const n of yard.splice(0)){n.x-=1e6;n.y-=1e6}
    return l?.length&&!l.some(v=>Math.abs(v.x)>1e5)&&!l.slice(1,-1).some(v=>{const [m,k]=s.local(v.x,v.z);return Math.abs(m)<7.6&&k>-4.4&&k<8.5})?l:null};
   const path=(q,way)=>{const l=way||g.nav.path(P.pos,q,{maxNodes:30000});if(!l?.length)throw Error('no way to '+s.local(q.x,q.z).map(v=>v.toFixed(1)));for(const v of l.slice(1))if(Math.hypot(v.x-P.pos.x,v.z-P.pos.z)>.6)go(v,.5)};
   const down=e=>{look(e.pos.x,e.pos.z);wait(.1);I.tap('melee');wait(2.2,seen);if(e.alive)throw Error('not taken down: '+e.id+' prompt '+P.promptText)};
   try{
    g.city.occupation.restore(null);const l=g.world.uptown.lines[s.line],a=[-55,55].map(k=>g.world.uptown.along(l,s.s+k,0)).find(([x,z])=>Math.hypot(x-s.x,z-s.z)>40);P.teleport(V(a[0],g.world.groundAt(...a)+.05,a[1]));look(2*a[0]-s.x,2*a[1]-s.z);wait(4);look(s.x,s.z);wait(.2);
    if(g.weapons.holstered===false)I.tap('holster');for(const e of g.ai.enemies)e.awareness=0;wait(1);top=0;o.guards=mine().length;snap('street');
    const back=[[6.6,-5.6],[-7,-5.6],[8.9,3.8],[-8.9,3.8]].map(q=>at(...q)).find(q=>{const h=g.world.groundAt(q.x,q.z);return Math.abs(h-q.y)<1&&(o.way=round(q))});if(!back)throw Error('no way round');
    o.entry=s.local(back.x,back.z).map(v=>+v.toFixed(1));{const w=o.way;o.way=Math.round(w.slice(1).reduce((n,v,i)=>n+Math.hypot(v.x-w[i].x,v.z-w[i].z),0))+' m round';path(back,w)}note('behind');I.set('crouch',true);wait(.3);snap('behind');
    // he watches through the gap, strikes when the man with the keys walks towards the door, and goes back behind the fence if he turns
    const officer=mine().find(e=>e.type==='officer'),key=D.guards.placed.get(s.keyman),L=e=>s.local(e.pos.x,e.pos.z);if(!key)throw Error('the man with the keys is not there');
    const away=()=>{const x=P.pos.x-key.pos.x,z=P.pos.z-key.pos.z,l=Math.hypot(x,z)||1;return (-x*Math.sin(key.yaw)-z*Math.cos(key.yaw))/l<-.45},hide=at(6.6,-5.4);
    const turn=()=>{let m=L(key)[0];return wait(50,()=>{const n=L(key)[0],go=n<m-.004&&away()&&n>1.2;m=n;return seen()||go})};
    const chase=()=>{I.set('forward',true);const ok=wait(7,()=>{look(key.pos.x,key.pos.z);return seen()||!away()||P.pos.distanceTo(key.pos)<1.25});I.set('forward',false);return ok&&away()&&g.ai.alert!=='combat'};
    if(officer?.alive){if(!turn())throw Error('he never turns');note('turned');path(at(5.9,-4.1));go(V(officer.pos.x+Math.sin(officer.yaw)*.95,0,officer.pos.z+Math.cos(officer.yaw)*.95),.35);snap('officer');down(officer);note('officer')}
    for(let i=0;i<4&&!D.state(s.id).key;i++){
     if(!(away()&&L(key)[0]<2.6&&P.pos.distanceTo(key.pos)<6)){path(hide);if(!turn())throw Error('he never turns');note('turned')}
     if(!chase()){note('back');continue}snap('keyman');
     I.set('interact',true);wait(1.8,()=>D.state(s.id).key||seen()||!away());I.set('interact',false);wait(.05);
     if(D.state(s.id).key)note('belt');if(key.alive){down(key);note('man down')}
     if(!D.state(s.id).key){look(s.belt.x,s.belt.z);wait(.2);I.set('interact',true);wait(2.5,()=>D.state(s.id).key);I.set('interact',false)}
    }
    if(!D.state(s.id).key)throw Error('no keys: '+P.promptText);
    path(at(s.plan.door[0],-.55));look(s.lock.x,s.lock.z);wait(.2);o.prompt=P.promptText;snap('door');I.set('interact',true);wait(2,()=>W.done(s.id));I.set('interact',false);note('open');o.unseenAtTheDoor=g.ai.alert!=='combat';
    path(back);note('gone');wait(5,seen);snap('gone')
   }catch(e){o.stop=e.message}
   I.clear?.();I.set('crouch',false);Object.assign(o,{done:W.done(s.id),alert:g.ai.alert,wanted:!!g.city.occupation.wanted,hp:P.health,most:+top.toFixed(2),who,left:mine().filter(e=>e.alive).length});if(typeof o.way!=='string')delete o.way;out.push(o);
   if(!P.alive)break;const h=g.world.uptown.along(g.world.uptown.lines[0],60,0);P.teleport(V(h[0],g.world.groundAt(...h)+.05,h[1]));wait(40,()=>g.ai.alert==='calm');
  }
  return {out,pics,errors:g.errors}},id);all.push(...r.out);
 for(const [k,d] of Object.entries(r.pics))fs.writeFileSync('shots/lockup/'+level+'-'+k+'.jpg',Buffer.from(d,'base64'));assert.deepEqual(r.errors,[])
}catch(e){console.log('FAILED',id,String(e.stack||e).slice(0,900));process.exitCode=1}finally{await close()}}
for(const o of all)console.log(JSON.stringify(o,null,1));
// A guard who finds the officer's body raises the others: that is the game, and the bot does not hide bodies. One clean run each is the proof.
const clean=o=>!o.stop&&o.done&&!o.wanted&&o.unseenAtTheDoor&&o.hp===100&&o.most<.5;
for(const id of IDS){const l=all.filter(o=>o.id===id),n=l.filter(clean).length;console.log(id,'unseen from start to end:',n,'of',l.length);if(!n)process.exitCode=1}
if(!process.exitCode)console.log('QUIET LOCKUPS OK')
