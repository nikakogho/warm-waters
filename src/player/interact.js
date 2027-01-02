// "Hold: ride to Gudauri": only the first letter is made small, names and abbreviations keep theirs
export const soften=t=>/^\p{Lu}\p{Lu}/u.test(t)?t:t[0].toLowerCase()+t.slice(1);
import {NAMES} from '../story/voices/cast.js';
// One prompt at a time: whatever is nearest and best centred. Holds show progress. Pickups are one-use.
const FACE={alarm:1.2,cage:1.2,intel:.9,ammo:.4,medkit:.5,flag:1.2,talk:1.4,power:.8,radio:.6,loot:.1,carry:.1,tie:1.1};
export function createInteract(ctx,P,move,combat){const{THREE,bus,input}=ctx,M=()=>ctx.world.markers,a=new THREE.Vector3(),b=new THREE.Vector3(),f=new THREE.Vector3();
 let list=[],extra=[],used=new Set(),hold=0,cur=null,flag=null,scan=0,cleared=false,latch=false,hintT=0;
 const key=i=>i.kind+':'+i.id;
 const add=(kind,id,pos,o)=>list.push({kind,id,pos,radius:2.1,hold:0,...o});
 function build(){list=[];const m=M();
  (m.alarms||[]).forEach(x=>add('alarm',x.id,x.pos,{hold:1.6,text:'Cut the alarm wire',enabled:()=>!ctx.ai?.alarmDisabled?.(x.id)}));
  for(const x of m.cages||[]){
   const name=Object.hasOwn(NAMES,x.who)?NAMES[x.who]:null;
   add('cage',x.id,x.pos,{hold:1.4,text:name?'Free '+name:'Break the lock',radius:2.4})
  }
  (m.intel||[]).forEach((x,index)=>add('intel',x.id,x.pos,{text:'Take the papers',index}));
  if(m.generator)add('power','generator',m.generator.pos,{hold:2,radius:2.4,text:'Cut the generator',enabled:()=>!!ctx.world.power?.on});
  (m.radios||[]).forEach((x,index)=>add('radio',x.id,x.pos,{hold:.8,text:'Take the radio',index}));
  (m.ammoCrates||[]).forEach((p,i)=>add('ammo','ammo'+i,p,{index:i,text:'Take ammunition'}));
  (m.medkits||[]).forEach((p,i)=>add('medkit','medkit'+i,p,{index:i,text:'Take bandages',enabled:()=>P.medkits<P.maxMedkits}));
  flag=null;
  if(m.flag){
   add('flag','flag',m.flag.pos,{hold:3,radius:2.6,text:'Raise the flag',enabled:isClear});
   if(ctx.mission?.id==='baths')flag=list.at(-1)
  }
 }
 const isClear=()=>ctx.story?.canRaiseFlag!==undefined?!!ctx.story.canRaiseFlag:cleared||(ctx.ai?.enemies?.length>0&&ctx.ai.enemies.every(e=>!e.alive)&&!ctx.ai.reinforcementsPending);
 P.addInteractable=o=>{const i={kind:'talk',radius:2.2,hold:0,text:'Talk',...o};extra.push(i);return()=>{const k=extra.indexOf(i);if(k>=0)extra.splice(k,1)}};
 bus.on('outpost:cleared',()=>{cleared=true});bus.on('alarm:disabled',e=>used.add('alarm:'+e.id));bus.on('captive:freed',e=>used.add('cage:'+e.id));
 function score(i,inspect=false){if(used.has(key(i)))return 0;a.copy(i.pos).sub(P.pos);const dy=a.y;if(dy<-1.6||dy>2)return 0;const hd=Math.hypot(a.x,a.z);if(hd>i.radius)return 0;if(!inspect&&i.enabled&&!i.enabled())return 0;
  a.set(i.pos.x,i.pos.y+(FACE[i.kind]??1),i.pos.z);b.set(P.pos.x,P.pos.y+(P.crouched?1:1.6),P.pos.z);a.sub(b).normalize();f.set(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch));const dot=a.dot(f);if(hd>1.1&&dot<.45)return 0;if(hd<=1.1&&dot<-.5)return 0;
  if(hd>.9&&!i.blind){a.set(i.pos.x,i.pos.y+1,i.pos.z);if(i.girth){a.x+=(b.x-a.x)*i.girth/hd;a.z+=(b.z-a.z)*i.girth/hd} // the near face of something solid, or it would hide itself
   if(!ctx.physics.lineOfSight(b,a)){a.y+=.7;if(!ctx.physics.lineOfSight(b,a)){a.y-=1.15;if(i.kind!=='cage'||!ctx.physics.lineOfSight(b,a))return 0}}}return 1.4-hd/i.radius*.6+dot*.8}
 function use(i){const pos=i.pos.clone?i.pos.clone():i.pos,payload={kind:i.kind,id:i.id,pos,index:i.index};
  if(i.onUse){if(i.once!==false)used.add(key(i));i.onUse()}else if(i.kind!=='talk')used.add(key(i));
  if(i.kind==='medkit')P.medkits=Math.min(P.maxMedkits,P.medkits+1);if(i.kind==='ammo'){ctx.weapons?.addAmmo?.();P.rocks=5}
  if(['ammo','medkit','intel','radio'].includes(i.kind))bus.emit('pickup',payload);bus.emit('interact',payload);P.lastInteract=payload}
 const offer=()=>combat.target||move.climbTarget||move.zipTarget;
 const k=(word,name)=>input.usingTouch?name:'['+word+'] '+name;
 return{reset(){used.clear();extra.length=0;cleared=false;hold=0;cur=null;latch=false;P.interactProgress=0;P.lastInteract=null;build()},get list(){return list},get extra(){return extra},get current(){return cur},used,
  update(dt){const ui=ctx.ui,show=(t,p,o)=>{P.promptText=t;ui?.prompt?.(t,p,o)};if(!input.down('interact'))latch=false;
   // A wave can close the objective between proximity scans, even on the
   // final frame of a hold. Never spend the one-use flag on a rejected raise.
   if(cur?.kind==='flag'&&(!isClear()||P.carrying||P.mode!=='walk'||hold+dt>=cur.hold&&!score(cur))){
    if(hold>0)ctx.world.raiseFlag?.(0);
    cur=null;hold=0;P.interactProgress=0;scan=0;latch=input.down('interact')
   }
   if(P.mode==='flight'){cur=null;hold=0;P.interactProgress=0;return show(P.flight.hint,undefined,P.flight.chute?undefined:{action:'jump'})}
   const fall=P.flight?.fallHint;
   if(fall){cur=null;hold=0;P.interactProgress=0;scan=0;return show(fall,undefined,{action:'jump'})}
   if(P.mode==='struggle'&&P.grip){cur=null;hold=0;return show(k('F',ctx.settings.struggleHold?'Hold: push the rifle away':'Tap: push the rifle away'),P.grip.p,{action:'melee',hold:true})}
   if(P.blocked||P.mode==='mantle'||P.binoculars||!P.alive){if(cur?.kind==='flag'&&hold>0)ctx.world.raiseFlag?.(0);cur=null;hold=0;P.interactProgress=0;return show(null)}
   const sp=P.ski?.prompt(dt);if(P.mode==='lift'){if(input.pressed('interact')&&!latch){latch=true;P.ski.lift.use()}return show(sp)}
   if(P.mode==='climb')return show(k('Space / E','Let go'),undefined,{action:'jump'});
   if(P.mode==='turret')return show(k('E / Space','Leave machine gun'),undefined,{action:'interact'});
   if(P.mode==='grapple')return show(k('Space','Release grapple'),undefined,{action:'jump'});
   if(P.mode==='zip'){const ztd=combat.target;if(ztd&&combat.above)return show(k('F','Drop takedown'),undefined,{action:'melee'});return show(k('Space','Drop'),undefined,{action:'jump'})}
   if(P.carrying){cur=null;hold=0;P.interactProgress=0;if(P._.carry.phase!=='carry')return show(null);if(input.pressed('interact')&&!latch){latch=true;P.putDown();return show(null)}return show(k('E','Put him down'),undefined,{action:'interact'})} // with a body on the shoulder [E] means one thing only
   // Urgent live enemy grenade throw-back: takes priority over ordinary props/loot when one lands at your feet.
   const liveNade=P.mode==='walk'&&!P.handsBusy&&ctx.ai?.nearestGrenade?.(P.pos,2.4);
   if(liveNade){
    b.set(P.pos.x,P.pos.y+(P.crouched?1:1.6),P.pos.z);
    if(b.distanceTo(liveNade.pos)<1.5||ctx.physics.lineOfSight(b,liveNade.pos)){
     cur=null;hold=0;P.interactProgress=0;
     if(input.pressed('interact')&&!latch){
      latch=true;
      if(ctx.camera?.getWorldDirection)ctx.camera.getWorldDirection(f);
      else f.set(-Math.sin(P.yaw)*Math.cos(P.pitch),Math.sin(P.pitch),-Math.cos(P.yaw)*Math.cos(P.pitch)).normalize();
      const origin=b.clone().addScaledVector(f,.38);
      const vel=f.clone().multiplyScalar(17.5).add(a.set(0,2.7,0)).addScaledVector(P.vel||a.set(0,0,0),.35);
      ctx.ai.returnGrenade(liveNade,origin,vel);
      return show(null)
     }
     return show(k('E','Throw back grenade'),undefined,{action:'interact'})
    }
   }
   scan-=dt;if(scan<=0||(cur&&hold<=0)){scan=.06;let best=null,bs=0;for(const i of list){const s=score(i)+(i===cur?.15:0);if(s>bs&&score(i)){bs=s;best=i}}for(const i of extra)if(!i.low){const s=score(i);if(s>bs){bs=s;best=i}}
    for(const lv of[true,2])if(!best&&!offer())for(const i of extra)if(i.low===lv){const s=score(i);if(s>bs){bs=s;best=i}} // order: mission things, takedown and climbing, loot (low:true), carrying a body (low:2)
    if(best!==cur){if(cur?.kind==='flag'&&hold>0)ctx.world.raiseFlag?.(0);cur=best;hold=0}}
   if(cur?.low&&offer())cur=null;const td=combat.target,ladder=!cur&&move.climbTarget,zip=!cur&&!ladder&&move.zipTarget;
   if(cur?.deny){hold=0;P.interactProgress=0;return show('[×] '+cur.deny)}
   if(cur){const press=input.pressed('interact'),down=input.down('interact');
    if(cur.hold){const wasHolding=hold>0;if(down&&!latch)hold+=dt;else if(hold>0)hold=Math.max(0,hold-dt*3);const p=Math.min(1,hold/cur.hold);P.interactProgress=p;if(cur.kind==='flag'&&(down||wasHolding))ctx.world.raiseFlag?.(p);
     if(p>=1){const i=cur;latch=true;cur=null;hold=0;P.interactProgress=0;use(i);return show(null)}return show(k('E','Hold: '+soften(cur.text)),p,{action:'interact',hold:true,notice:cur.kind==='notice'||cur.kind==='errand'})}
    P.interactProgress=0;if(press){const i=cur;cur=null;latch=true;use(i);return show(null)}return show(k('E',cur.text),undefined,{action:'interact'})}
   hold=0;P.interactProgress=0;
   if(ladder){
    let autoGrab=ladder.end==='mid'&&input.down('forward')&&P.vel.y<2;
    if(!autoGrab&&ladder.end==='bottom'){
     // Auto-attach when approaching the front face of a ladder and pushing into it (no [E] needed).
     const kl=ladder.k,ax=input.axis(),S=Math.sin(P.yaw),C=Math.cos(P.yaw);
     const wx=ax.x*C-ax.y*S,wz=-ax.x*S-ax.y*C;
     let nx=kl.normal?.x??(kl.bottom.x-kl.top.x),nz=kl.normal?.z??(kl.bottom.z-kl.top.z);
     const nl=Math.hypot(nx,nz)||1;nx/=nl;nz/=nl;
     const dx=P.pos.x-kl.bottom.x,dz=P.pos.z-kl.bottom.z;
     const inFront=dx*nx+dz*nz>-.30;
     const pushingInto=wx*-nx+wz*-nz>.45;
     if(inFront&&pushingInto)autoGrab=true
    }
    if(input.pressed('interact')||autoGrab){latch=true;move.startClimb(ladder);return show(null)}
    return show(k('E',ladder.end==='top'?'Climb down':'Climb'),undefined,{action:'interact'})
   }
   if(zip){if(input.pressed('interact')){latch=true;move.startZip(zip);return show(null)}return show(k('E','Ride the cable'),undefined,{action:'interact'})}
   if(td)return show(k('F',combat.above?'Drop takedown':combat.chaining?'Next one':'Takedown'),undefined,{action:'melee'});
   hintT=move.ledge&&move.ledge.h>.62&&P.grounded&&!P.sprinting?hintT+dt:0;if(hintT>.35)return show(k('Space',move.ledge.vault?'Vault':'Climb up'),undefined,{action:'jump'});
   // The locked flag cannot claim a pickup, takedown, climb or traversal input.
   if(!sp&&flag&&Math.abs(P.pos.x-flag.pos.x)<=flag.radius&&Math.abs(P.pos.z-flag.pos.z)<=flag.radius&&P.mode==='walk'&&!ctx.story?.roaming&&!isClear()&&score(flag,true)){
    if(input.pressed('interact')&&!latch){latch=true;bus.emit('flag:early',{})}
    return show(ctx.ai?.reinforcementsPending?'Flag locked \u00b7 Reinforcements inbound':'Clear the quarter before raising the flag')
   }
   show(sp||null)}}}
