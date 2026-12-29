// Health: four 25-point segments; regen fills the current one only. Medkits do the rest.
import {angDiff} from './view.js';
const SEG=25,HEAL_TIME=1.7,HEAL=65;
export function createHealth(ctx,P,view){const{bus,input}=ctx;let since=9,healT=0,healed=false,toastT=0;
 const lose=()=>{if(P.healing>0){P.healing=0;healT=0;P.setHands()}};
 P.damage=(amount,info={})=>{if(!P.alive||!(amount>0)||ctx.state!=='playing')return;if(P.tankSeat&&(info.enemy||info.type==='bullet'||info.type==='explosion'))amount*=.2;
  if(P.mode==='takedown'||P.mode==='struggle')amount*=.3;if(P.godMode)return;since=0;P.health=Math.max(0,P.health-amount);
  let angle=0;if(info.from){const dx=info.from.x-P.pos.x,dz=info.from.z-P.pos.z;if(Math.hypot(dx,dz)>.05)angle=-angDiff(Math.atan2(-dx,-dz),P.yaw)}
  const k=Math.min(1,amount/35);view.punch(info.type==='fall'?-.12*k:.05*k,-Math.sin(angle)*.09*k);ctx.cine?.shake?.(.15+.35*k,.25);P.lastDamage={amount,angle,time:ctx.time};
  // Freeze the fatal impact before any actor moves or the camera turns.
  if(!P.health){
   P.lastDamage.type=info.type;
   if(info.from)P.lastDamage.range=Math.hypot(info.from.x-P.pos.x,info.from.z-P.pos.z)
  }
  P.lowHealth=P.health<=SEG;
  bus.emit('player:damaged',{amount,health:P.health,angle,...info});
  if(P.health<=0){P.alive=false;lose();if(P.binoculars)P.dropBinoculars?.();P.cam=null;P.blocked=false;if(P.mode!=='walk')P.mode='walk';ctx.weapons?.setHidden?.(true);bus.emit('player:died',info);ctx.setState('dead')}};
 P.heal=n=>{if(!P.alive)return;P.health=Math.min(P.maxHealth,P.health+n);P.lowHealth=P.health<=SEG;bus.emit('player:healed',{amount:n,health:P.health})};
 return{reset(){P.health=P.maxHealth;P.alive=true;P.lowHealth=false;P.healing=0;healT=0;since=9;P.medkits=2;P.lastDamage=null},
 update(dt){since+=dt;toastT-=dt;
  const next=Math.min(P.maxHealth,Math.ceil((P.health-1e-6)/SEG)*SEG),low=P.health<=SEG;if(since>5&&P.health<next)P.health=Math.min(next,P.health+7*(ctx.difficulty?.playerRegen??1)*dt);P.lowHealth=P.health<SEG||(low&&P.health<SEG+.01);
  if(input.pressed('heal')&&P.healing<=0&&(P.mode==='walk'||P.ski?.calm)){if(P.health>=P.maxHealth-.5){if(toastT<=0)ctx.ui?.toast?.('Not a scratch on you.','info');toastT=2}else if(P.medkits<=0){if(toastT<=0)ctx.ui?.toast?.('No bandages left.','warn');toastT=2}else{healT=0;healed=false;P.healing=.001;P.dropBinoculars?.();P.setHands();bus.emit('player:heal',{start:true})}}
  if(P.healing>0){healT+=dt;P.healing=Math.min(1,healT/HEAL_TIME);if(!healed&&healT>HEAL_TIME*.8){healed=true;P.medkits--;P.heal(HEAL)}if(healT>=HEAL_TIME){P.healing=0;P.setHands()}}}}}
