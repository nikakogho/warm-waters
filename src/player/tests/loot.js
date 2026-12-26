// Dropped guns on the real map: every enemy type, full ammo, [E], prompt priority, takedown, explosion, reset.
import {DEFS,LOOT,THROW} from '../../weapons/defs.js';import {B} from '../../actors/bones.js';
export async function run(g){const{THREE,input,player:P,ai,weapons:W}=g,V=(x,y,z)=>new THREE.Vector3(x,y,z),out=[],draw=g.render,up=g.ui.prompt,ut=g.ui.toast,rnd=Math.random,tt=ai.takedownTarget;g.render=()=>{};
 const step=s=>{for(let t=0;t<s-1e-6;t+=1/60)g.step(.008,1/60)},log=(n,ok,x)=>out.push((ok?'ok   ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x)));
 let pr=null,toasts=[],picks=0;g.ui.prompt=(...a)=>{pr=a[0];return up.apply(g.ui,a)};g.ui.toast=(...a)=>{toasts.push(a[0]);return ut.apply(g.ui,a)};const off=g.bus.on('pickup',()=>picks++);
 const L=P._.loot,slot=id=>W.slots.find(s=>s.id===id),home=g.world.markers.playerSpawn.pos.clone(),away=()=>{P.teleport(home);step(.1)},item=e=>L.items.find(i=>i.enemy===e),pick=t=>ai.enemies.find(e=>e.alive&&e.type===t)||ai.enemies.find(e=>e.alive);
 const gunShown=e=>{const o=e.actor.rig.out,k=B.weapon*16;return Math.hypot(o[k],o[k+1],o[k+2])>.5},bodyShown=e=>{const o=e.actor.rig.out,k=B.hips*16;return e.actor.root.visible&&Math.hypot(o[k],o[k+1],o[k+2])>.5};
 const onto=i=>{P.teleport(V(i.pos.x,i.pos.y+.05,i.pos.z));step(.15)};
 const beside=(i,d)=>{let b=null,bs=9;for(let a=0;a<6.28;a+=.2){const n=g.nav.nearest(V(i.pos.x+Math.cos(a)*d,i.pos.y,i.pos.z+Math.sin(a)*d),1);if(!n)continue;const l=Math.hypot(n.x-i.pos.x,n.z-i.pos.z),lb=Math.hypot(n.x-i.body.x,n.z-i.body.z);if(l<1.42||l>1.95||lb<1.42||Math.abs(n.y-i.pos.y)>1)continue;if(!g.physics.lineOfSight(V(n.x,n.y+1.6,n.z),V(i.pos.x,i.pos.y+1,i.pos.z)))continue;if(Math.abs(l-d)<bs){bs=Math.abs(l-d);b=n}}if(!b)return false;P.teleport(V(b.x,b.y+.05,b.z));face(i.pos);step(.2);return true};
 const face=p=>{const e=P.eye();P.yaw=Math.atan2(-(p.x-e.x),-(p.z-e.z));P.pitch=Math.atan2(p.y+.1-e.y,Math.hypot(p.x-e.x,p.z-e.z))};
 const kill=(e,r=.99,i={})=>{Math.random=()=>r;try{ai.kill(e,{by:'player',weapon:'ak',part:'body',...i})}finally{Math.random=rnd}};
 P.godMode=true;step(.5);
 // each type, with and without the grenade roll
 for(const t of['rifleman','heavy','officer','sniper']){let e=ai.enemies.find(e=>e.alive&&e.type===t);if(!e){const q=ai.enemies.find(e=>e.alive&&e.type==='rifleman');log('has '+t,false,'none on the map');if(!q)continue;continue}
  away();const D=LOOT[t],s=slot(D.weapon);s.reserve=0;W.throwables.grenade=0;kill(e,.01);const i=item(e);step(.3);const early=!!i?.off;step(1.2);const shown=gunShown(e);toasts=[];const p0=picks;if(!i){log(t,false,'no item');continue}onto(i);const n=W.throwables.grenade;
  log(t,!early&&shown&&s.reserve===D.n&&n===(D.nade?1:0)&&!item(e)&&!gunShown(e)&&bodyShown(e)&&picks===p0+1&&toasts.length===1,{got:s.reserve,grenade:n,toast:toasts,gunBefore:shown,gunAfter:gunShown(e)});step(.5);log(t+' only once',s.reserve===D.n&&!gunShown(e))}
 // full, partly full, then room again
 {const e=pick('rifleman'),s=slot(LOOT[e.type].weapon),D=LOOT[e.type],mx=DEFS[s.id].maxReserve;away();s.reserve=mx;kill(e);step(1.6);const i=item(e);onto(i);log('full: gun stays',s.reserve===mx&&item(e)===i&&gunShown(e)&&i.n===D.n);s.reserve=mx-5;step(.1);log('partly full: rest stays',s.reserve===mx&&i.n===D.n-5&&gunShown(e),i.n);s.reserve=0;step(.1);log('picked up later',s.reserve===D.n-5&&!item(e)&&!gunShown(e),s.reserve)}
 // [E] from a step away, and what outranks it
 {let done=false;for(let k=0;k<6&&!done;k++){const e=pick('rifleman');if(!e)break;const D=LOOT[e.type],s=slot(D.weapon);away();W.select(D.weapon==='pistol'?'ak':'pistol');step(1.2);s.reserve=0;kill(e);step(1.6);const i=item(e);if(!beside(i,1.7))continue;done=true;
   log('prompt',/Take the/.test(pr||'')&&s.reserve===0,pr);const rm=P.addInteractable({kind:'alarm',id:'t',pos:i.pos.clone().add(V(0,0,0)),radius:2.6,text:'Mission thing'});step(.2);log('mission prompt first',/Mission thing/.test(pr||''),pr);rm();step(.2);
   const q=ai.enemies.find(x=>x.alive&&x!==e);if(q){const keep=q.pos.clone();ai.takedownTarget=()=>q.alive?q:null;for(let f=0;f<20;f++){q.pos.copy(P.pos).addScaledVector(V(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),1.2);g.step(.008,1/60)}log('takedown prompt first',/Takedown/.test(pr||''),pr);ai.takedownTarget=tt;q.pos.copy(keep);step(.3)}
   face(i.pos);step(.2);input.tap('interact');step(1.4);log('[E] takes and draws it',W.current.id===D.weapon&&s.reserve+s.mag>=D.n&&!item(e)&&!gunShown(e),[W.current.id,s.reserve])}if(!done)log('prompt',false,'no reachable gun')}
 // a real takedown and a real explosion
 {let ok=false,note=null;for(const e of ai.enemies.filter(e=>e.alive&&e.type!=='heavy')){P.teleport(V(e.pos.x+Math.sin(e.yaw)*1.3,e.pos.y,e.pos.z+Math.cos(e.yaw)*1.3));P.yaw=e.yaw;P.pitch=0;step(.12);if(P._.combat.target!==e)continue;const s=slot(LOOT[e.type].weapon);s.reserve=0;input.tap('melee');step(2.6);const i=item(e);if(i)onto(i);note=[e.id,s.reserve];ok=!e.alive&&s.reserve===LOOT[e.type].n&&!gunShown(e);break}log('takedown',ok,note)}
 {const e=ai.enemies.find(e=>e.alive&&e.type==='rifleman'&&!(g.world.markers.cages||[]).some(c=>c.pos.distanceTo(e.pos)<14))||pick('rifleman');away();if(e){const s=slot(LOOT[e.type].weapon);s.reserve=0;const c=e.pos.clone();c.y+=.6;for(let k=0;k<4&&e.alive;k++)W.explode(c,6,400,'player');step(3);const i=item(e);if(i)onto(i);log('explosion',!e.alive&&!!i&&s.reserve>=LOOT[e.type].n&&!gunShown(e),[e.alive,s.reserve])}}
 // civilians drop nothing
 {away();const n=L.items.length,a=g.actors.spawn('civilian');a.root.position.copy(P.pos);step(.1);a.die({});step(1.5);log('civilian drops nothing',L.items.length===n&&L.items.every(i=>ai.enemies.includes(i.enemy)));a.dispose()}
 // reset with guns still on the ground
 {away();for(const e of ai.enemies.filter(e=>e.alive).slice(0,2)){kill(e)}step(1.5);const n=L.items.length;g.startMission('rebel',{skipIntro:true});step(.5);log('reset',n>0&&L.items.length===0&&ai.enemies.length>0&&ai.enemies.every(e=>e.alive&&gunShown(e))&&slot('ak').reserve===DEFS.ak.reserve&&W.throwables.grenade===THROW.grenade.n,[n,L.items.length]);
  const e=pick('rifleman'),s=slot(LOOT[e.type].weapon);P.godMode=true;s.reserve=0;kill(e);step(1.6);const i=item(e);if(i)onto(i);log('works after reset',s.reserve===LOOT[e.type].n,s.reserve)}
 off?.();g.render=draw;g.ui.prompt=up;g.ui.toast=ut;out.push('errors '+g.errors.length);return out}
