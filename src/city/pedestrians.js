import {pedestrianImpact,forgetContact} from './pedestrian-impact.js';
import {dispatchClosed} from './civilian-curfew.js';
import {clearSight} from './street-sight.js';
import {courierLook,endCourier} from './courier-look.js';
import {streetPaper} from './street-paper.js';
import {districtAt} from './occupation.js';
import {followLeg} from './errands.js';
import {curbside} from './curbside.js';
import {umbrellas} from './umbrella.js';
import {linenPickup} from './linen-pickup.js';
import {groceries} from './groceries.js';
import {Vector3} from 'three';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distanceAlong=w=>Math.min(w.phase,2*w.span-w.phase);
const reverse=w=>{w.phase=2*w.span-w.phase};

// One working day on the avenue. Early commuters, midday errands, late
// walkers and a small overnight shift. Never remove a group at arm's length.
export function outside(w,hour,liberated=false){
 if(liberated&&hour>=7&&hour<22.5)return true;
 if(w.cross)return hour>=6&&hour<21;
 if(w.pair)return hour>=6+w.seed%4&&hour<20+w.seed%3;
 if(w.seed%7===0)return true;
 return w.seed%2?hour>=5&&hour<10||hour>=16&&hour<21:hour>=8&&hour<19
}

// Who stops a walker for a while (army-routine.js) finds him here: crowdOf(g).hold(walker) gives a handle, `set` places him, `end` lets
// him go. He walks on along his own route. Danger always wins: the handle is then `broken` and he runs like everybody else.
const crowds=new WeakMap();
export const crowdOf=g=>crowds.get(g);

// Pool caps include companions. Persistent route phases use the existing
// city save. Conversations, reactions and brief stops are local to a visit.
export function streetCrowd(g,walkers){
 const {world,player:p,bus}=g,active=[],pool=[];
 let poll=0,nextGreeting=0;
 const eye=new Vector3(),pack=groceries(),cover=umbrellas(),observe=curbside(g);
 let now=0,refreshed=0,peekAt=0,cursor=0,incoming;
 const source=new Vector3(),nearMiss=new Vector3();
 for(const w of walkers){
  w.district=districtAt({x:w.x+w.span*w.dx/2,z:w.z+w.span*w.dz/2},true);
  if(w.legs)followLeg(w);
  if(w.seed===1040&&w.pair)w.paper=streetPaper(g);
  if(w.shop?.trade==='towels')w.hatch=linenPickup(g,pack);
  w.quietAt=w.commitUntil=0;w.shelter=false;
  w.held=null;w.aside=0;w.brisk=0;w.actors=[];w.fear=w.lookIn=0;w.wait=w.cross?2+w.seed%3:0;w.chatIn=2+w.seed%13;w.cool=0;
 }
 function free(w,broken){
  const h=w.held;if(!h)return;
  w.held=null;h.w=null;h.broken=broken;w.pose='';w.wait=0;w.chat=false;w.chatIn=12;w.cool=12
 }
 function release(w){
  endCourier(w);
  w.paper?.clear();
  if(w.hatch){w.hatch.hide(w.actors[0]);w.wait=0;w.resting=false}
  free(w,'gone');w.aside=0;w.brisk=0;
  if(w.cross){w.phase=distanceAlong(w)>w.span/2?w.span:0;w.wait=2;w.hurryUntil=w.checkRoad=0}
  for(const a of w.actors){forgetContact(a);a.putAway?.();a.root.visible=false;pool.push(a)}
  if(w.watch||w.browsing){w.browsing=false;w.wave=false;w.watch=null;w.wait=0}
  w.shelter=false;w.commitUntil=0;w.inspection=null;w.actors.length=0;w.pose='';w.fear=w.cool=0;w.chat=false
 }
 function rainCover(w){return g.city?.weather?.rainfall>.15+.055*(w.seed%5)}
 const linen=w=>w.shop?.trade==='towels';
 const purchase=w=>w.shop.food||linen(w);
 function shopping(w,hour){
  if(w.hatch)return false;
  if(hour<6.5||hour>=20)return false;
  return w.shop?hour>=7&&purchase(w)&&w.phase>w.shop.d:w.seed%5<2
 }
 function show(w){
  w.hatch?.show();
  const need=w.pair?2:1;
  for(let i=0;i<need;i++){
   // Clothes belong to a route and companion, never to the pooled rig.
   // Prefer the same face on return without allocating extra bodies.
   const variant=(w.seed+3*i)%6,outfit=(w.seed*7+5*i)%10;
   const partner=w.actors[0]?.key;
   let k=pool.findIndex(a=>a.key==='civilian'+variant&&a.key!==partner);
   if(k<0&&i)k=pool.findIndex(a=>a.key!==partner);
   let a=k<0?pool.pop():pool.splice(k,1)[0];
   if(!a){
    a=g.actors.spawn('civilian',{variant:partner==='civilian'+variant?(variant+1)%6:variant,outfit});
    a.setWeaponVisible?.(false)
   }else a.setOutfit?.(outfit);
   a.rig?.resetStride?.();
   const hour=g.city?.weather?.hour??8;
   if(!w.pair&&!w.cross&&rainCover(w))cover(a,w.seed);
   else if(!i&&!w.cross&&shopping(w,hour))pack(a,w.seed,linen(w));
   w.actors.push(a)
  }
  w.pose=''
 }
 function refresh(){
  active.length=0;
  const hour=g.city?.weather?.hour??8,elapsed=now-refreshed;
  refreshed=now;
  // Advance offscreen routines as scalar phases. Their saved positions
  // stay current without spawning any extra actors or issuing path requests.
  const open=new Map();
  for(const w of walkers){
   if(w.joined)continue;
   // This kerb is on the radio patrol line during Last Dispatch.
   if(w.cross&&w.seed===1116&&dispatchClosed(g,2)){
    if(w.actors.length)release(w);
    w.awake=false;w.cordon=(p.pos.x-w.x)**2+(p.pos.z-w.z)**2<88**2;continue
   }
   if(w.cordon){
    if((p.pos.x-w.x)**2+(p.pos.z-w.z)**2<88**2)continue;
    w.cordon=false
   }
   if(linen(w)&&!g.story?.roaming){
    if(w.actors.length)release(w);
    w.awake=false;continue
   }
   if(!open.has(w.district))open.set(w.district,g.city?.territories?.liberated(w.district));
   const free=open.get(w.district),awake=outside(w,hour,free);
   w.awake=awake;
   // Evening promenades in cleared streets, a brisk walk home after curfew.
   w.stroll=free&&hour>=17&&hour<22.5;
   w.hurry=!free&&(hour<6||hour>=19.5);
   if(!w.actors.length&&awake&&!w.cross&&now>=w.quietAt){
    w.phase=(w.phase+elapsed*(.93+.065*(w.seed%5)))%(2*w.span)
   }
   if(w.legs)followLeg(w);
   if(Math.abs(w.x-p.pos.x)>w.span+98||Math.abs(w.z-p.pos.z)>w.span+98){
    if(w.actors.length)release(w);
    continue
   }
   const d=distanceAlong(w);
   const r=(p.pos.x-w.x-w.dx*d)**2+(p.pos.z-w.z-w.dz*d)**2;
   if(!w.actors.length&&now<w.quietAt)continue;
   if(r<(w.actors.length?98:86)**2&&(awake||w.actors.length&&r<45**2)){
    w.range=w.held?0:r;active.push(w)
   }else if(w.actors.length)release(w)
  }
  active.sort((a,b)=>a.range-b.range);
  // Release distant groups before assigning any new rigs, even on teleports.
  let left=10;
  for(const w of active){
   const need=w.pair?2:1;
   if(need<=left)left-=need;
   else {if(w.actors.length)release(w);w.range=Infinity}
  }
  for(const w of active){
   if(!w.actors.length&&Number.isFinite(w.range))show(w);
   // Change props only well outside arm's reach. Stagger the rain threshold.
   else if(w.actors.length&&!w.hatch&&!w.pair&&!w.cross&&w.range>24**2){
    const a=w.actors[0],wet=rainCover(w);
    if(a.rig&&wet!==!!a.rig.umbrella){
     a.putAway?.();
     if(wet)cover(a,w.seed);
     else if(shopping(w,hour))pack(a,w.seed,linen(w))
    }
   }
  }
 }
 function scatter(w,dx,dz,time){
  endCourier(w);
  // A car bearing down on the refuge takes precedence over staying put.
  if(w.hatch){w.hatch.stop(w.actors[0]);w.resting=false}
  free(w,'fear');w.shelter=false;w.threatY=undefined;
  // At the hatch the wall is behind him. Take the open pavement instead
  // of running the last few centimetres into the end of the path.
  if(w.hatch&&distanceAlong(w)>w.shop.d-.35){
   if(w.phase<=w.span)reverse(w)
  }else if(!w.cross&&(dx*w.dx+dz*w.dz)*(w.phase>w.span?-1:1)>0)reverse(w);
  w.watch=null;w.wave=false;w.browsing=false;w.shaken=true;w.fear=Math.max(w.fear,time);w.wait=0;w.chat=false;w.chatIn=9
 }
 // Commit to an escape direction through a burst. Repeated reports from
 // either end of the street must not send a pair zigzagging into crossfire.
 function danger(w,at,x,z){
  if(w.actors.length){
   const duration=5+w.seed%4;
   if(w.fear&&now<w.commitUntil){
    w.fear=Math.max(w.fear,duration)
   }else{
    const exposed=!w.shelter||x*x+z*z<6**2||
     (w.threatX-at.x)**2+(w.threatZ-at.z)**2>9**2;
    if(exposed){
     scatter(w,x,z,duration)
    }else w.fear=Math.max(w.fear,duration);
    w.commitUntil=now+1.15;
    w.threatX=at.x;w.threatZ=at.z;w.threatY=at.y
   }
  }
  w.quietAt=now+14+w.seed%13
 }
 function noise(at,r){
  if(!at)return;
  for(const w of walkers){
   if(w.joined||Math.abs(w.x-at.x)>w.span+r||Math.abs(w.z-at.z)>w.span+r)continue;
   const d=distanceAlong(w),x=at.x-w.x-w.dx*d,z=at.z-w.z-w.dz*d;
   if(x*x+z*z<r*r)danger(w,at,x,z)
  }
 }
 // The bullet, not just its muzzle. Reject misses behind the impact and
 // above pedestrians. Only occupied routes need this extra check.
 function passing(a,b){
  if(!a||!b)return;
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=dx*dx+dy*dy+dz*dz;
  if(l<1)return;
  for(const w of active){
   const q=w.actors[0]?.root.position;
   if(!q||w.commitUntil>now)continue;
   const t=clamp(((q.x-a.x)*dx+(q.y+1-a.y)*dy+(q.z-a.z)*dz)/l,0,1);
   const point=nearMiss.set(a.x+dx*t,a.y+dy*t,a.z+dz*t);
   if((point.x-q.x)**2+(point.y-q.y-1)**2+(point.z-q.z)**2<(w.pair?3.2:2.7)**2)
    danger(w,point,point.x-q.x,point.z-q.z)
  }
 }
 bus.on('shot',e=>{
  noise(e.pos,e.suppressed?9:52);
  if(e.by==='player'&&e.dir)incoming={event:e,old:g.weapons.lastShot}
 });
 const exchange=({pos,target})=>{noise(pos,52);passing(pos,target)};
 bus.on('resistance:shot',exchange);
 bus.on('resistance:reply',exchange);
 bus.on('explosion',e=>noise(e.pos,80));
 bus.on('city:convoyHit',e=>noise(e.pos,35));
 bus.on('city:resistance',e=>{if(e.kind==='snag')noise(e.pos,42)});
 bus.on('city:fortAlarm',e=>noise(e.pos,55));
 bus.on('vehicle:horn',({pos})=>{
  if(!pos)return;
  for(const w of active){
   const root=w.actors[0]?.root;
   if(!root||w.fear||w.shaken||w.watch||w.browsing||root.position.distanceToSquared(pos)>18**2)continue;
   if(w.cross){
    // No mid-lane U-turns. Clear the lane or wait at the kerb.
    if(w.phase===0||w.phase===w.span)w.wait=Math.max(w.wait,2);
    else w.hurryUntil=now+2;
   }else if(w.cool<=0){
    w.watch=pos.clone();w.signal=w.wave=w.chat=false;w.wait=1.25;w.cool=8
   }
  }
 });
 bus.on('vehicle:stolen',e=>{if(e.driver)noise(e.pos,24)});
 bus.on('city:parcelSeized',e=>noise(e.pos,24));
 bus.on('city:parcelRescued',e=>{
  for(const w of active){
   if(w.cross||w.fear||w.shaken||w.watch||w.browsing||!w.actors.length||
      w.actors[0].root.position.distanceToSquared(e.pos)>13**2)continue;
   w.watch=e.pos;w.signal=false;w.wave=true;w.wait=1.9;w.chat=false;w.cool=9;break
  }
 });
 // A vehicle can turn onto the street after the walker has stepped off.
 // Project its lane onto the zebra. Hurry only if walking would leave us
 // in that lane and our route takes us clear, never rush to meet a car.
 function approaching(w,q,vx,vz){
  const across=vx*w.dz-vz*w.dx;
  if(Math.abs(across)<3)return false;
  const x=q.x-eye.x,z=q.z-eye.z,t=(z*w.dx-x*w.dz)/across;
  if(t<.35||t>2.8||x*x+z*z>44**2||Math.abs(q.y+1.15-eye.y)>3)return false;
  const lane=(x+t*vx)*w.dx+(z+t*vz)*w.dz;
  const margin=1.9*t-(w.phase>w.span?-lane:lane);
  if(margin<0||margin>2.8||Math.abs(distanceAlong(w)+lane-w.span/2)>9)return false;
  nearMiss.copy(q);nearMiss.y+=1.15;
  if(!clearSight(g,eye,nearMiss))return false;
  w.hurryUntil=now+t+.35;return true
 }
 function checkRoad(w,traffic){
  const d=distanceAlong(w),x=w.x+d*w.dx,z=w.z+d*w.dz;
  eye.set(x,world.groundAt(x,z)+1.5,z);
  for(const {body:b} of g.vehicles.cars){
   if(b.vel&&approaching(w,b.pos,b.vel.x,b.vel.z))return
  }
  for(const car of traffic){
   if(!car.away&&!car.wreck&&!car.captured&&car.speed>3&&approaching(w,car.mesh.position,car.dir.x*car.speed,car.dir.z*car.speed))return
  }
 }
 // Cross in a gap, with enough space for a vehicle travelling at the
 // boulevard speed limit. Once committed, finish crossing without stopping.
 function cross(w,dt,traffic){
  const a=w.actors[0],root=a.root,reverse=w.phase>=w.span;
  const x=w.x+w.dx*w.span/2,z=w.z+w.dz*w.span/2;
  const free=(q,dir,r)=>{
   const u=x-q.x,v=z-q.z;
   if(Math.abs(u*w.dz-v*w.dx)<6&&Math.abs(u*w.dx+v*w.dz)<15)return false;
   return !dir||u*u+v*v>r*r||u*dir.x+v*dir.z<=0
  };
  const angle=Math.atan2(-w.dx,-w.dz)+(reverse?Math.PI:0);
  if(w.phase===0||w.phase===w.span){
   w.wait=Math.max(0,w.wait-dt);
   if(!w.wait){
    if(w.fear>0||now<w.quietAt||traffic.some(car=>!free(car.mesh.position,car.wreck?null:car.dir,170))||
       g.vehicles.cars.some(({body:b})=>!free(b.pos,b.speed>1?b.vel:null,b.speed*12+15)))w.wait=.5
   }
  }
  w.fear=Math.max(0,w.fear-dt);
  if(!w.wait&&!w.fear&&w.phase!==0&&w.phase!==w.span&&!(now<w.hurryUntil||now<w.checkRoad)){
   w.checkRoad=now+.15;
   checkRoad(w,traffic)
  }
  const rush=w.fear||now<w.hurryUntil;
  const speed=w.wait?0:rush?3.9:1.9;
  if(speed){
   w.phase+=dt*speed;
   if(w.phase>=(reverse?2*w.span:w.span)){w.phase=reverse?0:w.span;w.wait=12+w.seed%17}
  }
  const d=distanceAlong(w),ax=w.x+d*w.dx,az=w.z+d*w.dz;
  root.position.set(ax,world.groundAt(ax,az),az);
  if(!root.visible||!w.pose)root.rotation.y=angle;
  root.visible=true;
  const look=angle+(w.wait?Math.sin(w.wait*1.5)*.9:0)-root.rotation.y;
  root.rotation.y+=clamp(Math.atan2(Math.sin(look),Math.cos(look)),-dt*5,dt*5);
  const pose=w.fear?'panic':'idle';
  if(pose!==w.pose)a.play?.(pose);
  w.pose=pose;a.setMove(speed)
 }
 // Held: he stands `aside` metres off his line and does what he is told to, for as long as nothing frightens him
 function hold(w){
  if(!w||w.held||w.cross||w.joined||!w.actors.length||w.fear||w.shaken||now<w.quietAt)return null;
  const h={w,broken:'',aside:0,yaw:null,clip:'idle',moving:false,
   set(q){
    Object.assign(h,q);
    // Patrols may order a walker aside. Keep both feet and any companion
    // on the public side of the wall even at the gate.
    if(q.aside&&world.uptown){
     const d=distanceAlong(w),x=w.x+d*w.dx,z=w.z+d*w.dz;
     const {forts,outposts,depots}=world.uptown;
     const off=q.aside+Math.sign(q.aside)*(w.pair?.82:.30);
     const inside=f=>f.inside?.(x+w.dz*off,z-w.dx*off);
     if(forts?.some(inside)||outposts?.some(inside)||depots?.some(inside))h.aside=0
    }
   },
   // away: he hurries off for a while, turning his back on that place
   end(away=null){
    const w=h.w;if(!w)return;free(w,'');
    if(away){
     const d=distanceAlong(w),x=away.x-w.x-w.dx*d,z=away.z-w.z-w.dz*d;
     if((x*w.dx+z*w.dz)*(w.phase>w.span?-1:1)>0)reverse(w);w.brisk=16
    }
   },
   run(at){if(h.w)scatter(h.w,at.x-h.w.actors[0].root.position.x,at.z-h.w.actors[0].root.position.z,6)}};
  if(w.browsing){w.hatch?.stop(w.actors[0]);w.browsing=false;w.wait=0}
  endCourier(w);
  w.held=h;w.watch=null;w.wave=w.signal=w.chat=false;return h
 }
 function stand(w,dt){
  const h=w.held,d=distanceAlong(w),x=w.x+d*w.dx,z=w.z+d*w.dz,go=clamp(h.aside-w.aside,-dt*1.15,dt*1.15);
  w.aside+=go;h.moving=Math.abs(go)>1e-4;
  for(let i=0;i<w.actors.length;i++){
   const a=w.actors[i],root=a.root,off=w.aside+(w.pair?(i?-.52:.52):0),ax=x+w.dz*off,az=z-w.dx*off;
   root.position.set(ax,world.groundAt(ax,az),az);root.visible=true;
   const angle=h.moving?Math.atan2(-w.dz*Math.sign(go),w.dx*Math.sign(go)):h.yaw??root.rotation.y,q=angle-root.rotation.y;
   root.rotation.y+=clamp(Math.atan2(Math.sin(q),Math.cos(q)),-dt*4,dt*4);
   const clip=h.moving||i?'idle':h.clip;
   if(a.heldClip!==clip||w.pose!=='held'){a.heldClip=clip;a.play?.(clip==='idle'?'idle':clip)}
   a.setMove(h.moving?1.15:0)
  }
  w.pose='held'
 }
 function update(w,dt,rain){
  if(w.legs)followLeg(w);
  if(w.held){w.lookIn-=dt;w.fear=0}
  const d=distanceAlong(w),x=w.x+d*w.dx,z=w.z+d*w.dz;
  const px=p.pos.x-x,pz=p.pos.z-z,r=px*px+pz*pz;
  w.fear=Math.max(0,w.fear-dt);w.cool-=dt;
  const armed=g.weapons?.holstered===false&&!g.weapons.hidden&&!p.binoculars&&!p.hidden&&p.mode==='walk';
  w.lookIn-=dt;
  if(armed&&r<12**2&&w.lookIn<=0&&!w.fear&&now>=w.quietAt){
   // Only a weapon directed towards the walker gets a long-range reaction.
   // A shop wall should hide it as effectively as a closed street corner.
   w.lookIn=.26;
   const aimed=g.weapons.aiming&&px*Math.sin(p.yaw)+pz*Math.cos(p.yaw)>.94*Math.sqrt(r);
   if((aimed||r<4**2&&!w.held)&&g.physics.lineOfSight(eye.set(x,world.groundAt(x,z)+1.55,z),p.eye())){
    scatter(w,px,pz,3.3);w.cool=4
   }
  }
  let blocked=false;
  for(const {body:b} of g.vehicles.cars){
   const a=b.pos.x-x,c=b.pos.z-z;
   if(a*a+c*c>15**2)continue;
   const vel=b.vel;
   if(vel&&b.speed>3){
    const t=clamp(-(a*vel.x+c*vel.z)/(b.speed*b.speed),0,1.3);
    if((a+t*vel.x)**2+(c+t*vel.z)**2<3.5**2)scatter(w,a,c,2.5)
   }
   // Leave space for the rider without turning back across a whole pavement.
   const clearance=b.kit?.bike&&b.speed<1?1.75:5;
   if(!w.held&&a*a+c*c<clearance**2&&(a*w.dx+c*w.dz)*(w.phase>w.span?-1:1)>0){
    reverse(w);blocked=true
   }
  }
  if(w.held){w.paper?.clear();stand(w,dt);return}
  if(w.aside)w.aside-=clamp(w.aside,-dt*.9,dt*.9);
  w.brisk=Math.max(0,w.brisk-dt);
  const close=r<(w.pair?2.7:1.45)&&p.mode==='walk';
  if(!w.fear&&now>=w.quietAt&&!close&&w.wait<=0&&(w.chatIn-=dt)<=0){
   w.chat=w.pair&&!w.hurry&&rain<.4;
   w.wait=w.chat?(w.stroll?10:7.2):w.hurry ? .45 : 1.8;
   w.chatIn=15+w.seed%12
  }
  w.wait=Math.max(0,w.wait-dt);
  if(!w.wait){
   w.watch=null;w.wave=false;
   if(w.browsing){
    const a=w.actors[0];
    if(w.hatch){
     w.hatch.stop(a);reverse(w)
    }else if(purchase(w)&&!a.rig?.umbrella&&!a.rig?.shopping)pack(a,w.seed,linen(w));
    w.browsing=false
   }
  }
  const sign=w.phase>w.span?-1:1;
  let speed=w.fear?3.85:1.14+(w.seed%5)*.09+rain*.42+(w.brisk?.75:w.hurry ? .38 : w.stroll&&rain<.4 ? -.21 : 0);
  const facing=w.courier&&courierLook(g,w,dt),listening=facing!=null;
  let pose=w.fear?'panic':'idle';
  if(w.browsing){speed=0;pose='look'}
  else if(w.watch){
   speed=0;
   if(w.wave)pose='wave';
   else if(w.signal&&w.wait<1.96)pose='signal'
  }else if(listening){speed=0;pose='listen'}
  else if(!w.fear&&close){
   speed=0;
   if(!armed&&!w.pair&&nextGreeting<=0&&w.cool<=0){
    pose='wave';nextGreeting=22;w.cool=12
   }
  }else if(w.wait>0){
   speed=0;
   if(w.chat)pose=w.wait>(w.stroll?5:3.5)?'first':'second'
  }
  if(w.fear&&w.shelter)speed=0;
  if(!w.fear&&now<w.quietAt){
   // Keep watch at the end of the safe pavement segment before returning.
   speed=0;pose='idle';w.chat=false;w.chatIn=9;
  }
  if(!w.fear){w.shelter=false;w.threatY=undefined}
  if(blocked||w.resting)speed=0;
  if(w.paper)pose=w.paper.pose(w,pose,dt);
  const y=w.pair?0:world.groundAt(x,z);
  for(let i=0;i<w.actors.length;i++){
   const a=w.actors[i],root=a.root,offset=w.aside+(w.pair?(i?-.52:.52):0);
   const ax=x+w.dz*offset,az=z-w.dx*offset;
   root.position.set(ax,offset?world.groundAt(ax,az):y,az);
   let angle=Math.atan2(-w.dx*sign,-w.dz*sign);
   if(!w.fear&&now<w.quietAt)angle=Math.atan2(ax-w.threatX,az-w.threatZ);
   else if(w.browsing)angle=Math.atan2(ax-w.shop.x,az-w.shop.z);
   else if(w.watch)angle=Math.atan2(ax-w.watch.x,az-w.watch.z);
   else if(listening&&!i)angle=facing;
   else if(close&&!w.fear)angle=Math.atan2(ax-p.pos.x,az-p.pos.z);
   else if(w.wait>0)angle=Math.atan2(w.dz,-w.dx)+((w.pair?offset-w.aside:w.side)<0?Math.PI:0);
   if(!root.visible||!w.pose)root.rotation.y=angle;
   root.visible=true;
   const diff=angle-root.rotation.y;
   root.rotation.y+=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-dt*5,dt*5);
   if(w.pose!==pose){
    const talk=i?pose==='second':pose==='first';
    // A greeting is a one-shot clip. Let it finish when the player passes.
    const point=pose==='signal'&&(!w.pair||i===1)&&!a.rig?.shopping&&!a.rig?.umbrella;
    const clip=pose==='listen'?'idle':pose==='read'?(i?'readPaper':'readAlong'):pose==='tuck'?(i?'tuckPaper':'idle'):
     pose==='wave'&&i?'idle':pose==='look'?'idle':point?'point':pose==='signal'?'idle':talk?'talk':pose==='first'||pose==='second'?'idle':pose;
    if(w.pose!=='wave'||clip!=='idle'||listening)a.play?.(clip)
   }
   if(w.hatch&&w.browsing)w.hatch.reach(a,w.wait,w.seed);
   a.setMove(speed)
  }
  w.pose=pose;
  let next=w.phase+dt*speed;
  if(w.shop&&w.phase<w.shop.d&&next>=w.shop.d&&!w.fear&&!w.hurry&&rain<.35&&
     (!w.hatch||!w.actors[0].rig?.shopping&&!w.actors[0].rig?.umbrella)){
   const hour=g.city?.weather?.hour??8;
   if(hour>=(w.shop.trade==='flowers'?6.5:7)&&hour<20){
    next=w.shop.d;w.browsing=true;w.wait=purchase(w)?4:2.5;w.chat=false;w.chatIn=9
   }
  }
  if(w.shop&&next>=2*w.span&&w.actors[0].rig?.shopping){
   if(!w.hatch)w.actors[0].putAway();
   // Wait by the bridge with the same load until streamed out or startled.
   else if(!w.fear){w.resting=true;next=2*w.span-.001}
  }
  if(speed&&(next>=2*w.span||w.phase<=w.span&&next>w.span)){
   w.chat=false;
   if(w.fear){w.shelter=true;w.wait=w.fear}
   else w.wait=.7+(w.seed%4)*.3
  }
  w.phase=next%(2*w.span)
 }
 // A blocked line to a lowered head means the walker has reached cover.
 // Use actual positions along the authored pavement, never a path through
 // a facade or across the carriageway. Budget one ray for the entire crowd.
 function findCover(){
  if(now<peekAt||!g.physics?.lineOfSight)return;
  peekAt=now+.11;
  for(let i=0;i<active.length;i++){
   cursor=(cursor+1)%active.length;
   const w=active[cursor],root=w.actors[0]?.root;
   if(!root||!w.fear||w.shelter||w.cross||!Number.isFinite(w.threatY))continue;
   source.set(w.threatX,w.threatY+.25,w.threatZ);
   if(source.distanceToSquared(root.position)<6**2)continue;
   eye.copy(root.position);eye.y+=1.04;
   if(!g.physics.lineOfSight(source,eye))w.shelter=true;
   break
  }
 }
 // A squad comes along the paving: those near it stop, step towards the kerb and look
 function makeWay(pos,ahead,r=7){
  for(const w of active){
   const root=w.actors[0]?.root;
   if(!root||w.held||w.cross||w.fear||w.shaken||w.watch||w.browsing||w.cool>0)continue;
   const x=root.position.x-pos.x,z=root.position.z-pos.z;
   if(x*x+z*z>r*r||x*ahead.x+z*ahead.z<-1)continue;
   w.watch=pos;w.signal=w.wave=w.chat=false;w.wait=3+w.seed%3;w.cool=14;w.chatIn=9
  }
 }
 // who comes by here at this hour, whether he is drawn or not: fn(from x,z, to x,z)
 const routes=(at,r,fn)=>{for(const w of walkers)if(!w.cross&&!w.joined&&w.awake&&Math.abs(w.x-at.x)<w.span+r&&Math.abs(w.z-at.z)<w.span+r)fn(w.x,w.z,w.x+w.dx*w.span,w.z+w.dz*w.span)};
 crowds.set(g,{hold,makeWay,routes,near:(at,r,fn)=>{for(const w of active)if(w.actors.length&&w.actors[0].root.visible&&w.actors[0].root.position.distanceToSquared(at)<r*r)fn(w)}});
 return (dt,traffic=[])=>{
  now+=dt;
  if((poll-=dt)<=0){refresh();poll=.28}
  if(incoming){
   const ray=g.weapons.lastShot;
   if(ray&&ray!==incoming.old&&ray.dir?.equals(incoming.event.dir))passing(incoming.event.pos,ray.point);
   incoming=null
  }
  findCover();
  observe(walkers,dt,now);
  nextGreeting-=dt;
  for(const w of active)if(w.actors.length){
   if(w.cross)cross(w,dt,traffic);
   else update(w,dt,g.city?.weather?.rainfall??0);
   for(const a of w.actors)pedestrianImpact(g,a);
   w.shaken=!!w.fear||now<w.quietAt
  }
 }
}
