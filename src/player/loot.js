// Dropped guns. Each dead soldier leaves his gun where the ragdoll let go of it: walk over it for the ammunition, or [E] to also draw that weapon.
// With no room for the rounds there is no prompt, so [E] is free for carrying the body. A gun not yet taken travels with a carried body.
// Enemy gun -> the player's nearest equivalent, in the rounds it takes. Crossbow bolts only come from crates. nade: chance of a grenade on top.
import {LOOT} from '../weapons/defs.js';
const NAME={pistol:'pistol',ak:'rifle',carbine:'carbine',smg:'submachine gun',shotgun:'shotgun',crossbow:'crossbow'},ROUND={shotgun:'shell',crossbow:'bolt'},REACH=1.3,SETTLE=1;
export function createLoot(ctx,P){const{THREE,bus}=ctx,items=[];
 const owns=i=>ctx.weapons.owns?.(i.weapon)??true,room=i=>!owns(i)||ctx.weapons.room(i.weapon)>0; // a gun he does not own yet is only taken with [E]
 // the gun may have slid off a roof or a stair: then the body counts as the place
 const place=i=>{if(i.mesh)return;const p=i.actor.rag.p,g=i.actor.rag.n>15;i.body.set(p[0],p[1],p[2]);if(g)i.pos.set(p[45],p[46],p[47]);if(!g||Math.abs(i.pos.y-i.body.y)>1.5||Math.hypot(i.pos.x-i.body.x,i.pos.z-i.body.z)>3)i.pos.copy(i.body)};
 const near=p=>Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<REACH&&Math.abs(p.y-P.pos.y)<1.6;
 function drop(i){i.off?.();const k=items.indexOf(i);if(k>=0)items.splice(k,1);if(i.boltOnly)return;if(i.mesh)return bus.emit('gun:taken',{enemy:i.enemy});const a=i.actor;if(a.gone)return;a.setWeaponVisible(false);a.rig.palette();a.pal.dirty=true} // a settled ragdoll no longer refreshes its bones
 // Takes what fits. Rounds that do not fit stay with the gun; the gun goes once it is empty.
 function take(i,got){if(i.n>0){const n=ctx.weapons.take(i.weapon,i.n);if(n){i.n-=n;got[i.weapon]=(got[i.weapon]||0)+n}}if(i.bolts>0){const b=ctx.weapons.take('crossbow',i.bolts);if(b){i.bolts-=b;got.crossbow=(got.crossbow||0)+b}}if(i.nade&&ctx.weapons.take('grenade',1)){i.nade=0;got.grenade=(got.grenade||0)+1}if(i.smoke&&ctx.weapons.take('smoke',1)){i.smoke=0;got.smoke=(got.smoke||0)+1}if(i.n<=0&&!(i.bolts>0))drop(i)}
 function tell(got){const t=Object.entries(got).map(([k,n])=>'+'+n+' '+(k==='grenade'?'grenade'+(n>1?'s':''):k==='smoke'?'smoke canister'+(n>1?'s':''):NAME[k]+' '+(ROUND[k]||'round')+(n>1?'s':'')));if(!t.length)return;ctx.ui?.toast?.(t.join(', '),'info');bus.emit('pickup',{kind:'ammo_loot',id:'body',got,scavenged:true,pos:P.pos.clone()})}
 bus.on('city:reserveRetired',({enemy})=>{
  for(let k=items.length-1;k>=0;k--)if(items[k].enemy===enemy){items[k].off?.();items.splice(k,1)}
 });
 bus.on('enemy:killed',({enemy:e})=>{if(!e?.actor?.rag||items.some(i=>i.enemy===e))return;const bolts=e.boltLoot||0,smoke=e.type==='officer'&&Math.random()<.35?1:0;const L=!e.disarmed&&!e.primaryLost&&(e.loot||LOOT[e.type]);if(L){items.push({enemy:e,actor:e.actor,weapon:L.weapon,n:L.n,bolts,nade:Math.random()<(L.nade||0)?1:0,smoke,pos:new THREE.Vector3(),body:new THREE.Vector3(),t:0,off:null})}else if(bolts>0){items.push({enemy:e,actor:e.actor,weapon:'crossbow',n:bolts,bolts:0,nade:0,smoke:0,boltOnly:true,pos:new THREE.Vector3(),body:new THREE.Vector3(),t:0,off:null})}});
 // a man who gave up laid his gun down (ai/surrender.js); it is gone again if he gets it back
 bus.on('enemy:disarmed',({enemy:e,mesh})=>{const L=e.loot||LOOT[e.type];if(L)items.push({enemy:e,actor:e.actor,mesh,weapon:L.weapon,n:L.n,nade:0,pos:mesh.position.clone(),body:mesh.position.clone(),t:0,off:null})});
 bus.on('enemy:rearmed',({enemy:e})=>{const k=items.findIndex(i=>i.enemy===e&&i.mesh);if(k>=0){items[k].off?.();items.splice(k,1)}});
 return{items,reset(){for(const i of items)i.off?.();items.length=0},
  update(dt){let got=null;for(let k=items.length-1;k>=0;k--){const i=items[k],r=i.mesh?{done:true}:i.actor.rag;i.t+=dt;if(r.held){i.done=false;i.t=0;continue}if(!r.done)i.done=false;if(!i.done){place(i);i.done=r.done}if(!i.done&&i.t<SETTLE)continue;
    if(!i.boltOnly)i.off??=P.addInteractable({kind:'loot',id:i.enemy.id,pos:i.pos,radius:2.1,low:true,once:false,text:'Take the '+NAME[i.weapon],enabled:()=>!P.carrying&&i.n>0&&room(i),onUse(){const g={};if(!owns(i)){ctx.weapons.give(i.weapon,i.n);g[i.weapon]=i.n;i.n=0}take(i,g);tell(g);ctx.weapons.select(i.weapon)}});
    if(near(i.pos)||near(i.body))take(i,got||={})}
   if(got)tell(got)}}}
