// Skiing for the player: keys and look, the ride on the lift, camera, gun, marks in the snow, sound. Motion is in ski-body.js, numbers in ski-tune.js.
// A world with snow makes one: player.ski=createSki(ctx,{ground,snow,tracks,weather,sound,lift}). Without it nothing of this is loaded.
import {SKI as K,AIM,VIEW,LIFT,MAN} from './ski-tune.js';
import {SkiBody,wrap} from './ski-body.js';
import {createSkiView} from './ski-view.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(x,a,b)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,damp=(k,dt)=>1-Math.exp(-k*dt);
export function createSki(ctx,env){const{THREE,input,bus}=ctx,P=ctx.player,V=()=>new THREE.Vector3(),move=P._.move,motor=move.motor,{tracks,weather,sound,lift}=env,a=V(),b=V(),n=V(),sn={powder:0,ice:0};
 const B=new SkiBody({ground:env.ground,snow:env.snow,resolve:(p,air)=>{motor.skip=ctx.physics.surfaces.indexOf('snow');const c=motor.resolve(p,1.6,air);motor.skip=-1;return c}}),view=createSkiView(ctx);
 let on=false,clip=0,clipTo=false,gun=0,pend=0,charge=-1,idle=0,swayT=0,sx=0,sy=0,sway=0,noiseT=0,mark=null,edgeT=0,plant=0,tip=0,wasDir=0,cut=0,stepD=0,trick=false,arriving=false,fidget=0,lagX=0,lagV=0,lag2=0;
 const cam=S_cam();function S_cam(){return{eye:VIEW.eye.stand,roll:0,x:0,y:0,kick:0,pitch:0,flip:0,axis:0,pivot:.92}}
 const two=()=>!AIM.oneHand.includes(ctx.weapons.current?.id);
 const S={B,cam,view,tune:{K,AIM,VIEW,LIFT},get on(){return on},get active(){return P.mode==='ski'||P.mode==='lift'||clip>0},get fall(){return B.fallT+B.upT},get gunOut(){return gun>0},get still(){return P.mode==='lift'&&gun<=0&&fidget<.35},get lean(){return B.lean},get speed(){return P.speed},get twoHands(){return two()},get clipping(){return clip>0?1-clip/K.on.time:0},
  get calm(){return P.mode==='lift'||P.mode==='ski'&&P.speed<4&&!B.down},                      // quiet enough for binoculars and bandages
  lift,get oneHand(){return P.mode==='ski'&&gun>0&&!two()&&P.speed>1&&!ctx.weapons.reloading&&!ctx.weapons.throwing},
  get posed(){return S.active},get charge(){return Math.max(0,charge)},
  // 0 (steady) .. 1 (wild): how much a gun wanders now
  man:null,get trick(){return trick},
  // someone on the back: only a one-handed gun fits
  laden(v){trick=false;gun=0;B.tuck=0;if(v&&two())ctx.weapons.select('pistol');P.setHands()},breathe:(s,c)=>{sound.breath(s,c);if(s)weather.puff(P.pos,cam.eye,B.dir,s)},
  get wander(){return P.mode==='lift'?.1:!B.grounded?1:cl(Math.max(ss(Math.abs(B.lean),AIM.steady,1),B.skid*1.2,B.wob,ss(P.speed,16,30)*.5),0,1)},
  get spreadK(){const s=AIM.spread[two()?'two':'one'];return P.mode==='ski'?mix(s[0],s[1],S.wander):0},
  reset(){S.man=null;fidget=0;arriving=false;B.in.man=0;B.in.trick=null;on=clipTo=false;clip=gun=pend=0;trick=false;lagX=lagV=lag2=0;charge=-1;idle=noiseT=edgeT=plant=0;tip=7;sx=sy=sway=0;mark=null;Object.assign(cam,S_cam());B.place(P.pos,P.yaw);P.wade=1;view.reset();lift?.reset();if(env.startOn)S.put(true)},
  // skis on or off at once (start of a mission, tests)
  put(v){on=v;arriving=false;clip=0;gun=0;mark=null;if(v){B.place(P.pos,P.yaw);P.mode='ski';P.pos.copy(B.pos);P.crouched=false;P.height=1.78;P.sliding=P.sprinting=false}else if(P.mode==='ski'){P.mode='walk';motor.grounded=true;P.grounded=true;P.stepOffset=0}P.setHands();view.set(v)},
  toggle(){if(S.man){ctx.ui?.toast?.('Not with him on your back','warn');return false}if(clip>0||P.mode==='lift'||P.carrying||B.down)return false;if(!P.grounded||P.speed>K.on.maxSpeed){ctx.ui?.toast?.('Stand still first','warn');return false}if(P.mode!=='walk'&&P.mode!=='ski')return false;clip=K.on.time;clipTo=!on;P.vel.set(0,0,0);B.vel.set(0,0,0);P.crouched=false;P.setHands();sound.click(2);return true},
  // ---- lift
  sit(){fidget=0;arriving=false;P.mode='lift';gun=0;clip=0;P.crouched=P.sliding=P.sprinting=false;P.height=1.3;P.grounded=false;P.stepOffset=0;idle=0;P.setHands();sound.chair()},
  unseat(v,yaw){P.vel.copy(v);const y=env.ground(P.pos.x,P.pos.z,n);if(on){P.mode='ski';P.height=1.78;B.place(P.pos,yaw);B.vel.copy(v);if(P.pos.y>y+.4){B.pos.y=P.pos.y-.35;B.grounded=true;B.take();B.vel.y=.4}P.pos.copy(B.pos)}else{P.mode='walk';P.height=1.78;motor.grounded=false;P.pos.y=Math.max(y+.05,P.pos.y-.3)}wasDir=B.dir;P.setHands()},
  before(dt){lift?.update(dt);if(input.pressed('skis')&&!S.toggle.off)S.toggle();if(clip>0){clip-=dt;if(clip<=0){const w=clipTo;clip=0;S.put(w);if(w)tip=8}}
   env.snow(P.pos.x,P.pos.z,sn);P.wade=P.mode==='walk'?mix(1,K.wade,sn.powder):1},
  update(dt){if(P.mode==='lift')return seat(dt);if(clip>0){P.vel.set(0,0,0);P.speed=0;cam.eye+=(VIEW.eye.stand-.55*Math.sin(Math.PI*S.clipping)-cam.eye)*damp(9,dt);return}
   if(P.mode==='ski')ski(dt)},
  // walkers leave prints
  foot(e){if(sn.powder<.05&&P.surface!=='snow')return;tracks.foot(P.pos.x,P.pos.z,Math.atan2(-P.vel.x,-P.vel.z),e.foot,'player',mix(.8,1,sn.powder));sound.step(e.speed,e.crouched,sn.powder>.5)},
  // every frame, whatever the player does
  late(dt){const vis=on||clip>0;view.update(dt,S,P,vis);const l=lift,q=l?Math.min(Math.hypot(P.pos.x-l.ends[0].x,P.pos.z-l.ends[0].z),Math.hypot(P.pos.x-l.ends[1].x,P.pos.z-l.ends[1].z)):999;
   sound.update({on:P.mode==='ski',ground:B.grounded,speed:P.mode==='walk'?P.speed*.3:P.speed,skid:B.skid,carve:Math.abs(B.lean),powder:B.sn.powder,ice:B.sn.ice,gust:weather.gust},{d:q,k:l?l.speed:0});weather.update(dt,P.vel);tracks.update(P.pos.x,P.pos.z,ctx.time)},
  hands:(H,dt)=>view.hands(H,dt,S,P),
  prompt(dt){tip-=dt;const l=lift?.prompt(dt);if(P.mode==='lift'&&ctx.mission?.id==='winter'){
   // The sandbox offers free look. On patrol duty the movement of an armed passenger gives them away.
   if(gun>0)return 'Lower your weapon and sit still to avoid detection';
   if(fidget>.18)return 'Sit still · Quick turns can give you away';
   if(lift.t>lift.len-20)return 'Stay seated to reach cover · [V] Remove skis once stopped';
   if(!lift.running)return 'Sit still · The patrol is watching';
   if(l&&l.includes('[E]'))return l+' · Sit still to stay hidden';
   return 'Sit still · Look around slowly to avoid detection';
  }
  if(l)return l;
  if(P.mode==='ski'&&ctx.mission?.id==='winter'&&ctx.story.phase==='key'&&P.pos.z<-550&&!B.down&&!clip)return P.speed>K.on.maxSpeed||!P.grounded?'[S] Brake, then [V] to remove skis':'[V] Remove skis · Crouch behind the windbreak';
  if(P.mode!=='ski')return null;return B.fallT>0?'[W] Get up':trick||B.airT>.35&&!B.grounded&&!S.man&&tip>-60?'Hold [Space]: [W] [S] flip · [A] [D] spin · mouse button to grab':tip>4?'[A] [D] carve · [S] plough, with [A] or [D] a hard stop':tip>0?'[W] pole and tuck · [Space] jump · [V] skis off':null}};
 function hands(dt){const w=ctx.weapons;gun-=dt;pend-=dt;if(S.man&&two()&&!w.reloading){w.select('pistol');if(ctx.time>cut){cut=ctx.time+6;if(gun>0)ctx.ui?.toast?.('One hand only, with him on your back','warn')}}if(P.blocked||B.down||trick||P.binoculars||P.healing>0){if(gun>0&&(trick||B.down||P.binoculars||P.healing>0))gun=0}
  else{const f=input.pressed('fire'),k=f||input.down('fire')||input.down('aim')||input.pressed('reload')||input.pressed('grenade')||w.throwing||w.reloading||input.wheel||['slot1','slot2','slot3','slot4','nextWeapon'].some(s=>input.pressed(s));if(k){if(gun<=0&&f)pend=.6;gun=AIM.away}
   // the shot that drew the gun goes off once it is up
   if(pend>0&&gun>0&&w.vm&&!w.hidden&&pend<.22){pend=0;input.tap('fire')}}P.setHands();
  // the gun wanders while carving
  const kind=AIM.sway[two()?'two':'one'],amp=gun>0?mix(kind.glide,kind.carve,S.wander)*(w.aiming?.62:1)*(P.speed<.5?.35:1):0;sway+=(amp-sway)*damp(7,dt);swayT+=dt*(1+S.wander*1.4);const x=sway*(Math.sin(swayT*1.9)+.5*Math.sin(swayT*4.3+1)),y=sway*(Math.cos(swayT*1.55)*.8+.45*Math.sin(swayT*5.1));P.yaw+=x-sx;P.pitch+=y-sy;sx=x;sy=y}
 function ski(dt){const I=B.in,ax=input.axis().x&&(input.down('right')-input.down('left')||input.move.x),fw=input.down('forward')||input.move.y>.3,bk=input.down('back')||input.move.y<-.3,calm=ctx.settings.skiComfort,W=ctx.weapons;
  // in the air a second, held press of jump turns the keys into tricks; let go and he straightens out
  if(input.pressed('jump')&&!B.grounded&&B.airT>K.hop.coyote&&!S.man&&!B.down){trick=true;sound.trick()}if(trick&&(B.grounded||!input.down('jump')))trick=false;hands(dt);
  // steering: keys, or the skis follow the look (not while a gun is up, and not when he is only glancing aside)
  let st=-ax,mouse=0;const rel=wrap(P.yaw-B.dir);if(!ax&&gun<=0&&!P.binoculars&&ctx.settings.skiMouse!==false&&!bk&&!trick&&!(B.spun&&!B.grounded)){const m=K.mouse,q=Math.abs(rel);mouse=Math.sign(rel)*ss(q,m.dead,m.full)*(1-ss(q,m.full*1.1,m.off))*m.gain*Math.min(1,P.speed/2.5+(fw?.6:0));st=mouse}
  // A passive rider comes to rest between the windbreaks. Let steering or pushing off override this.
  if(fw||ax||bk||input.pressed('jump')||B.speed<.2&&B.grounded)arriving=false;
  I.steer=st;I.go=fw?1:0;I.skate=input.down('sprint');I.brake=bk||arriving?1:0;I.tuck=!!fw&&B.speed>K.tuckFrom&&gun<=0&&!bk&&!S.man;I.man=S.man?1:0;I.trick=trick?{flip:(bk?1:0)-(fw?1:0),spin:-ax,grab:input.down('fire')?1:input.down('aim')?2:0}:null;I.load=gun>0?.5:1;
  if(input.pressed('jump')&&!B.down&&!trick&&(B.grounded||B.airT<K.hop.coyote))charge=0;if(trick)charge=-1;if(charge>=0){charge=Math.min(1,charge+dt/K.hop.time);if(!input.down('jump')){I.hop=Math.max(.06,charge);charge=-1}}if(B.down&&input.pressed('jump'))I.hop=.1;
  const d0=B.dir,v0=B.speed,ev=B.step(dt);
  // edge of the world
  const Q=ctx.world.bounds;if(Q){const x=cl(B.pos.x,Q.min.x+1.2,Q.max.x-1.2),z=cl(B.pos.z,Q.min.z+1.2,Q.max.z-1.2);if(x!==B.pos.x)B.vel.x*=.0;if(z!==B.pos.z)B.vel.z*=.0;B.pos.x=x;B.pos.z=z}
  P.pos.copy(B.pos);P.vel.copy(B.vel);P.speed=Math.hypot(B.vel.x,B.vel.z);P.grounded=B.grounded;motor.grounded=B.grounded;P.surface='snow';P.crouched=false;P.height=B.tuck>.5?1.2:1.7;
  // ---- look: turns with the skis when keys steer, stays put when the look itself steers, watches the way down in a hard stop
  const dd=wrap(B.dir-d0),sh=calm&&!B.grounded&&(trick||B.spun)?0:B.stopping?.12:ax||!B.grounded?1:mouse?0:.35;if(!B.down)P.yaw+=dd*sh;
  idle=input.dx||input.dy||gun>0||P.binoculars?0:idle+dt;const slope=Math.asin(cl(B.speed>1?B.vel.y/Math.max(B.speed,1):-.05,-.7,.5)),rest=VIEW.rest+slope*VIEW.follow;
  if(idle>VIEW.recentreAfter&&B.grounded&&P.speed>3&&!B.down){const k=damp(VIEW.recentre,dt);if(!mouse&&!B.stopping)P.yaw+=wrap(B.dir-P.yaw)*k;P.pitch+=(rest-P.pitch)*k*.8}
  // ---- camera
  const C=calm?VIEW.comfort:{roll:1,fov:1,rumble:1,dip:1},E=VIEW.eye,q=ss(P.speed,5,VIEW.fovAt),down=B.fallT>0?1:B.upT>0?ss(B.upT,0,K.fall.up):0;
  let h=mix(mix(E.stand,E.tuck,B.tuck),E.brake,B.brake)-Math.abs(B.lean)*.13*q-cl((B.g-1)*.10,-.05,.26)*C.dip-Math.max(0,charge)*.20;h=mix(h,E.down,down);cam.eye+=(h-cam.eye)*damp(down?7:10,dt);
  // the weight on the back swings a moment after every turn and pulls down at every bump
  if(S.man){const M=VIEW.man,k=calm?.35:1;lagV+=((-B.lean*q-lagX)*26-lagV*3.4)*dt;lagX+=lagV*dt;lag2+=((B.g-1)*.055*M.dip*k-lag2)*damp(6,dt);cam.eye+=(M.eye-lag2-Math.max(0,S.man.lifting-.1)*.55*Math.sin(Math.PI*S.man.lifting))*damp(10,dt)}else{lagX*=Math.exp(-5*dt);lagV=0}
  // flips: the whole view goes round; the calm camera only nods and keeps the horizon
  cam.axis=B.dir;cam.flip=calm?-Math.sign(-B.flip)*Math.sin(Math.min(Math.PI,Math.abs(B.flip)%6.2832/2))*VIEW.comfort.flip:B.flip;if(B.fallT>0)cam.flip*=Math.exp(-8*dt);
  const force=cl(B.lat/9.5,-1.2,1.2);cam.roll+=((-force*VIEW.roll*C.roll+B.wob*.10*Math.sin(ctx.time*13)*C.roll+down*(B.fallT>0?.62:.3)*(calm?.25:1))+lagX*VIEW.man.lag*(calm?.25:1)-cam.roll)*damp(down?6:7.5,dt);cam.x+=(-B.lean*VIEW.side*q-cam.x)*damp(7,dt);
  cam.kick=(VIEW.fov*q+VIEW.tuckFov*B.tuck*q)*C.fov;const r=VIEW.rumble*C.rumble*(ss(P.speed,8,28)*(1+B.sn.ice*1.6)+B.skid*1.4)*(B.grounded?1:0);cam.y=r*(Math.sin(ctx.time*61)+Math.sin(ctx.time*97+1));cam.pitch=r*.35*Math.sin(ctx.time*73);
  if(S.man&&B.in.go&&B.phase>0&&!calm)cam.y+=Math.sin(B.phase*6.283)*VIEW.man.bob;events(ev,v0,calm);if(S.man&&B.grounded&&!B.down&&P.speed>5){const r=Math.max(B.skid-MAN.skidFrom,Math.abs(B.lean)-.86);if(r>0)S.man.wear((1+r*2)*MAN.skid,dt);if(P.speed>MAN.fast)S.man.wear(MAN.shake*(1+(P.speed-MAN.fast)*.12),dt)}marks(dt);
  // heard by soldiers
  noiseT-=dt;if(noiseT<=0){noiseT=.4;const R=P.speed<1?0:4+P.speed*.35+B.skid*14;if(R>4)P.makeNoise(R,'step')}}
 function events(ev,v0,calm){if(ev.push){if(B.in.load===1&&!B.in.skate){sound.pole();plant^=1;for(const s of[-1,1]){const c=Math.cos(B.dir),q=Math.sin(B.dir);tracks.add(P.pos.x+c*s*.42-q*.35,P.pos.z-q*s*.42-c*.35,P.pos.x+c*s*.42-q*.33,P.pos.z-q*s*.42-c*.33,{w:.022,depth:.9,berm:.3})}}else sound.stroke(P.speed)}
  if(ev.hop){sound.stroke(8);bus.emit('ski:hop',{pos:P.pos})}if(ev.trick){const t=S.last=ev.trick;t.name=NAME(t);bus.emit('ski:trick',t);if(t.boost)sound.stroke(16)}if(ev.scrape){S.man?.knock(MAN.hit*Math.min(2,ev.scrape/3),'hit');sound.land(ev.scrape*.8,.6);ctx.cine?.shake?.(Math.min(.35,ev.scrape*.05),.2)}
  if(ev.land){const l=ev.land;if(l.v>MAN.land.from&&!ev.fall)S.man?.knock(Math.min(MAN.land.most,(l.v-MAN.land.from)*MAN.land.per),'landing');sound.land(l.v,B.sn.powder);if(l.v>2.2)P.landDip=Math.min(1,l.v/15)*(calm?VIEW.comfort.dip:1);weather.burst(P.pos,cl(l.v/11,.12,.8)*(1+.6*B.sn.powder),P.vel);if(l.v>6)ctx.cine?.shake?.(Math.min(.5,(l.v-5)*.06)*(calm?.3:1),.25);if(l.v>3)P.makeNoise(l.v*1.6,'land');bus.emit('ski:land',{...l,jump:B.last,pos:P.pos});mark=null}
  if(ev.fall){const f=ev.fall;trick=false;S.man?.knock(MAN.fall,'fall');gun=0;charge=-1;sound.fall(f.speed+f.v);weather.burst(P.pos,1.1,P.vel);ctx.cine?.shake?.(calm?.15:.6,.45);const hurt=f.why==='hit'?Math.max(0,f.v-K.hit.free)*K.hit.hurt:f.v*K.fall.hurt;if(hurt>1)P.damage(hurt,{type:'fall',from:P.pos.clone().add(P.vel)});P.makeNoise(16,'land');bus.emit('ski:fall',{...f,pos:P.pos})}}
 const NAME=t=>{const n=k=>['','','Double ','Triple '][Math.min(3,Math.abs(k))],p=[];if(t.flips)p.push(n(t.flips)+(t.flips>0?'back flip':'front flip'));if(t.spins)p.push(Math.abs(t.spins)*360+(t.spins>0?' left':' right'));if(t.grab)p.push(t.grab===1?'nose grab':'safety grab');const s=p.join(', ');return s[0].toUpperCase()+s.slice(1)};
 // two grooves behind the skis, wider the more they slide sideways; snow thrown to the outside
 function marks(dt){const c=Math.cos(B.dir),s=Math.sin(B.dir),p=P.pos,pw=B.sn.powder;if(!B.grounded||P.speed<.05){mark=null;return}const L=[-1,1].map(q=>[p.x+c*q*.115,p.z-s*q*.115]);
  if(mark){const d=Math.hypot(p.x-mark.x,p.z-mark.z);if(d>4)mark=null;else if(d>.24){const w=B.down?.32:.045+.62*Math.min(1,Math.abs(Math.sin(B.slip)))*(P.speed>1?1:.2),o={w,depth:B.down?.8:mix(.42+.5*Math.abs(B.lean)+.3*B.skid,.95,pw),berm:cl(mix(.22+.75*B.skid,.62+.3*B.skid,pw),0,.95),scrape:(1-pw)*cl(B.skid*1.1,0,.9)};if(w>.24){const x=(L[0][0]+L[1][0])/2,z=(L[0][1]+L[1][1])/2;tracks.add((mark.L[0][0]+mark.L[1][0])/2,(mark.L[0][1]+mark.L[1][1])/2,x,z,{...o,w:w+.05})}else for(const q of[0,1])tracks.add(...mark.L[q],...L[q],o);mark={x:p.x,z:p.z,L}}}else mark={x:p.x,z:p.z,L};
  const v=P.speed,k=cl(Math.max(B.skid*1.25*Math.min(1,v/9),Math.abs(B.lean)*.42*ss(v,6,18),pw*.42*ss(v,3,14),B.down?.7*Math.min(1,v/6):0),0,1);if(k>.03){const side=Math.sign(B.lat||1),o=.12;b.crossVectors(a.set(-s,0,-c),B.n).multiplyScalar(side);const t=Math.random()*1.2-.7;weather.spray(p.x+b.x*o-s*t,p.y+.02,p.z+b.z*o-c*t,b.x,b.y,b.z,k,P.vel,pw,dt)}}
 function seat(dt){hands(dt);fidget=Math.max(0,Math.min(1.5,fidget+Math.hypot(input.dx,input.dy)*.0011-dt*.55)); // looking about quickly gives one away
  P.speed=0;P.grounded=false;P.surface='metal';wasDir=lift.yaw;cam.eye+=(VIEW.eye.sit-cam.eye)*damp(6,dt);cam.roll*=Math.exp(-5*dt);cam.x*=Math.exp(-5*dt);cam.y=0;cam.kick=0;cam.pitch=lift.swing*.6;B.pos.copy(P.pos);B.dir=lift.yaw||P.yaw;B.lean=B.skid=B.lat=0;B.tuck=B.brake=0}
 bus.on('player:step',e=>{if(!e.climb&&P.mode==='walk')S.foot(e)});bus.on('lift',e=>{if(e.kind==='tower')sound.tower();if(e.kind==='off'){sound.chair();arriving=e.at==='top'&&ctx.mission?.id==='winter'&&P.mode==='ski'&&P.pos.z<-565}});
 bus.on('player:died',()=>{lift&&lift.reset();on=false;clip=0;view.set(false);sound.hush()});bus.on('state',({state})=>{if(state!=='playing')sound.hush()});
 return S}
