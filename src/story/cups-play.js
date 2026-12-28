// "Two Cups", step by step: the walk home, the table, the knife, the look, the soldiers. The text is story/cups.js, every spoken line voices/cups.js, the house world/cups.js.
// A script is a generator: `yield 2` waits two seconds, `yield f` waits until f(dt) is true. S.step: roofs table knife stare arms floor alive shoot. A checkpoint keeps the step and starts its script again.
// Nanuli is an actor of this file and never one of ctx.ai.enemies: nothing a player can fire, throw or swing reaches her.
import * as THREE from 'three';
import {CUPS} from './voices/cups.js';import {FORM,MAJOR} from './cups.js';import {TABLE,SEAT,HATCH} from '../world/cupsprops.js';import {CLIPS,BODY,I,rh,lh} from '../actors/poses.js';import {B} from '../actors/bones.js';import {go,halt} from '../ai/move.js';import {def} from '../audio/registry.js';import {modes,mix,buf,env,norm} from '../audio/dsp.js';
const Y2=6.4,HX=HATCH.slice(0,2),HZ=HATCH.slice(2),SX=-3.2+Y2/.7,stairY=x=>Math.max(0,Math.min(Y2,(SX-x)*.7)),cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=t=>{t=cl(t);return t*t*(3-2*t)},lerp=(a,b,k)=>a+(b-a)*k,wrap=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a},yawAt=(x,z,X,Z)=>Math.atan2(-(X-x),-(Z-z));
export const KNIFE={wind:.85,lunge:.34,open:1.35,cuts:5,limit:80,dmg:12},ORDER=4,ALIVE_FLOOR=14;
// how she stands with the knife: 0..1 each, set by the fight below
const K={reach:0,close:0,back:0,thrust:0,held:0,shake:0,push:0};
CLIPS.cupsKnife={dur:4,loop:1,mask:BODY,in:.25,out:.35,fn(P,t){const j=Math.sin(t*23)*.008+Math.sin(t*31)*.006,b=K.back,u=K.thrust,h=K.held,m=(a,b,k)=>a+(b-a)*k;let x=m(.21,.32,b),y=m(-.04,.11,b),z=m(-.32,-.21,b);x=m(x,.10,u);y=m(y,.055,u);z=m(z,-.52,u);x=m(x,.04+.10*K.push,h);y=m(y,.17,h);z=m(z,-.42,h);const r=K.reach;
 rh(P,m(x+j,.24,r),m(y+j,-.015,r),m(z,-.52,r),m(.05+.36*b+.72*u-.16*h,.16,r),-.16,m(.85,.14+.71*K.close,r),-.2);lh(P,m(-.25,-.11,h),m(-.21,.02,h)-j,m(-.19,-.34,h),m(.5,-.6,h),.08,.14+.31*h,.16);
 P[I.sx]=-.10-.26*u+.10*b-.12*h;P[I.sy]=-.18*b+.30*u;P[I.hy]=-.05-.04*u;P[I.hz]=-.10*u;P[I.shrug]=.05;P[I.jaw]=.06+.05*Math.sin(t*5);P[I.hdx]=.02;
 if(r){P[I.sx]=m(P[I.sx],-.53,r);P[I.hz]=-.16*r;P[I.hy]=m(P[I.hy],-.01,r);P[I.hdx]=-.20*r}
}};
CLIPS.cupsSpent={dur:5,loop:1,mask:BODY,in:.5,out:.5,fn(P,t){const b=Math.sin(t*3.1);rh(P,.07,-.05+.006*b,-.21,.9,-.2,.55,.1);lh(P,-.05,-.08+.006*b,-.22,-.9,-.2,.55,-.1);P[I.sx]=-.10+.035*b;P[I.hdx]=-.10;P[I.shrug]=.04+.02*b;P[I.hy]=-.03;P[I.jaw]=.05}};
CLIPS.cupsStrike={dur:.95,mask:BODY,in:.1,out:.25,fn(P,t){const u=sm(t/.38),v=sm((t-.42)/.14);P[I.wr]=0;rh(P,.24-.16*v,-.05+.50*u-.52*v,-.12-.32*v+.08*u*(1-v),1.6,-.2,.95,-.4);P[I.sx]=.10*u-.34*v;P[I.sy]=-.35*u+.60*v}};
def('cups_ring',{db:-17,ref:3,max:45,roll:1,cap:2,prio:6,send:.35},r=>{const n=1.7,x=buf(2.6),g=[[1180,.42,1],[1476,.36,.8],[2890,.16,.35],[3610,.1,.2]];for(let t=0,k=0;t<n;t+=.042,k++)mix(x,modes(.5,g.map(([f,a,q])=>[f*(k%2?1.034:1),a,q*(.8+.2*r())])),t,.4);return norm(env(x,t=>t<n?1:Math.exp(-(t-n)*3.2)),.8)});
export function cupsPlay(ctx,world,{D,light,prop,V}){const{bus,input}=ctx,P=()=>ctx.player,v=V(0,0,0),w=V(0,0,0);let S={},nan=null,batons=null,engine=null,shotNan=false,seed=0;
 const actorsOK=()=>!!ctx.actors?.spawn,play=(n,p,o)=>p?ctx.audio?.playAt?.(n,p,o):ctx.audio?.play?.(n,o),at=()=>S.nanHold;
 // ---- speech
 const say=(id,o={})=>{const l=CUPS[id];S.said?.push(id);return ctx.voice.say(l,o).seconds};
 const nanSay=id=>say(id,{follow:S.nanHold,pos:nan?.root.position});
 // ---- Nanuli
 const N={x:0,z:0,yaw:0,clip:''};
 const nanAt=(x,z,yaw)=>{N.x=x;N.z=z;N.yaw=yaw;if(!nan)return;nan.root.position.set(x,Y2,z);nan.root.rotation.y=yaw;nan.setMove?.(0,0)},nanPlay=c=>{if(N.clip===c)return;N.clip=c;nan?.play(c)};
 const nanWalk=(x,z,sp,dt,face)=>{const dx=x-N.x,dz=z-N.z,d=Math.hypot(dx,dz),m=Math.min(d,sp*dt),s=d>.02?sp:0;if(d>.001){N.x+=dx/d*m;N.z+=dz/d*m}const f=face??(d>.05?Math.atan2(-dx,-dz):N.yaw);N.yaw=wrap(N.yaw+cl(wrap(f-N.yaw)*8,-6,6)*dt);nan?.root.position.set(N.x,Y2,N.z);if(nan)nan.root.rotation.y=N.yaw;const sy=Math.sin(N.yaw),c=Math.cos(N.yaw),ux=dx/(d||1),uz=dz/(d||1);nan?.setMove?.(-(ux*sy+uz*c)*s,(ux*c-uz*sy)*s);return d<.06};
 const nanSit=()=>{
  // Place the bread knife by the near edge, handle toward the seated woman.
  prop.knife.position.set(-5.375,TABLE.y+.024,-12.22);
  prop.knife.rotation.set(0,-Math.PI/2,Math.PI/2,'YXZ');
  nanAt(SEAT.nanuli[0]-.02,SEAT.nanuli[1],-Math.PI/2);nanPlay('sit')},nanStill=()=>{nanAt(.12,-12.75,Math.PI/2);nanPlay('cupsSpent')};
 const ensure=()=>{if(nan&&!nan.gone||!actorsOK())return;nan=ctx.actors.spawn('civilian',{look:'nanuli',seat:.45});S.nanHold={pos:nan.root.position,actor:nan};N.clip=''};
 // ---- the player inside a scene: mode 'scene', the camera is ours
 const hold=(eye=1.62)=>{const p=P();p.dropBinoculars?.();p._.move.setCrouch?.(false);p.mode='scene';p.blocked=true;p.vel.set(0,0,0);p.speed=0;p.sprinting=p.sliding=false;p.scene={hands:null};p.cam={pos:ctx.camera.position.clone(),yaw:p.yaw,pitch:p.pitch,roll:0};S.eye=eye;S.off={y:0,p:0}},
  free=()=>{const p=P();if(p.mode!=='scene')return;p.yaw=p.cam.yaw;p.pitch=cl(p.cam.pitch,-1.4,1.4);p.cam=null;p.blocked=false;p.scene=null;p.mode='walk';p._.move.motor.grounded=p.grounded=true};
 const mouse=()=>{const s=.0022*(ctx.settings.sensitivity??1);return[-input.dx*s,-input.dy*s*(ctx.settings.invertY?-1:1)]};
 // camera towards a yaw and pitch, the player may look about as far as `room`; ease: how fast it follows
 const look=(dt,yaw,pitch,room,ease=5,back=1.2)=>{const c=P().cam,o=S.off,[a,b]=mouse();o.y=cl(o.y+a,-room,room);o.p=cl(o.p+b,-room*.6,room*.6);if(back){const k=Math.exp(-back*dt);o.y*=k;o.p*=k}const e=1-Math.exp(-ease*dt),br=Math.sin(ctx.time*3.4)*.006*(S.breath||0);c.yaw=c.yaw+wrap(yaw+o.y-c.yaw)*e;c.pitch=lerp(c.pitch,cl(pitch+o.p+br,-1.4,1.3),e);c.roll*=Math.exp(-6*dt);P().yaw=c.yaw;P().pitch=c.pitch};
 const eyeTo=(dt,ease=9)=>{const p=P(),c=p.cam,e=1-Math.exp(-ease*dt);c.pos.x=lerp(c.pos.x,p.pos.x,e);c.pos.z=lerp(c.pos.z,p.pos.z,e);c.pos.y=lerp(c.pos.y,p.pos.y+S.eye+Math.sin(ctx.time*3.4)*.006*(S.breath||0),e)};
 const face=(o,h=0)=>{const c=P().cam.pos;return[yawAt(c.x,c.z,o.x,o.z),Math.atan2(o.y+h-c.y,Math.hypot(o.x-c.x,o.z-c.z))]};
 const glide=(x,z,k)=>{const p=P();p.pos.x=lerp(p.pos.x,x,k);p.pos.z=lerp(p.pos.z,z,k);p.pos.y=Y2};
 const prompt=(t,p,o)=>{S.prompt=[t,p,o]},key=(k,t)=>input.usingTouch?t:'['+k+'] '+t;
 // ---- story
 const done=id=>bus.emit('stage:done',{id}),save=why=>ctx.story?.checkpoint?.save?.(why),kitchen=p=>p.x>-6.95&&p.x<1&&p.z>-15.9&&p.z<-10.35&&Math.abs(p.y-Y2)<.35;
 const unarm=on=>{P().unarmed=on;P().setHands?.()};
 const lines=function*(L){for(const x of L){if(typeof x==='number'){yield x;continue}const[id,by,gap=.45]=x;yield(by?nanSay(id):say(id,{}))+gap}};
 // ---- 5b, 5c: home, the table
 function* evening(){S.step='roofs';yield 2.4;yield say('call',{radio:true});
  // The kitchen footprint also covers a walkable roof. Wait until Tako
  // has crossed the open doorway, cleared its swing and planted both feet.
  yield()=>{
   const p=P(),d=D.get('kitchen');
   if(p.mode!=='walk'||!p.grounded||!kitchen(p.pos)||p.pos.z>-11.04)return false;
   if(d.open&&!D.set(d,false,{who:'house'}))return false;
   d.locked=true;
   return true;
  };
  yield* table()}
 function* table(){S.step='table';unarm(true);prop.guns.visible=true;play('cloth',null,{volume:.7});play('body_fall',V(-.6,Y2,-10.6),{volume:.25});done('home');yield 1.1;
  nanSay('sit');S.sit=true;let t=0;yield dt=>(t+=dt)>(S.seated?6:17);
  prop.setTruck(true);S.idle=0;engine=play('diesel',V(0,1,14),{volume:1,fade:1.2});yield dt=>{S.idle+=dt;prop.setTremble(cl(S.idle/.8)*(1+.3*Math.sin(S.idle*2)));if((S.clink=(S.clink||0)-dt)<=0){S.clink=.09+Math.random()*.05;play('ui_page',prop.cupT.position,{volume:.10,pitch:2.6})}return S.idle>6};engine?.stop?.(.25);engine=null;prop.setTremble(0);yield 1.8;
  yield* lines([['truck'],['baker',1,.5],['midnight',0,1.6],['alive',1,.7],['who',0,.6],['box',1,1.4],['many',0,2.8]]);
  S.sit=false;if(S.seated){S.seated=false;S.eye=1.62;let k=0;play('cloth');
   const a=P().pos.clone();
   yield dt=>{k+=dt/.8;const u=sm(k);P().pos.set(lerp(a.x,-2.95,u),Y2,lerp(a.z,-11.9,u));eyeTo(dt,8);look(dt,...face(headOf()),.7);return k>=1};free()}
  done('table');yield .05;save('table');yield* knife()}
 const headOf=()=>v.set(N.x,Y2+(N.clip==='sit'?1.12:1.42),N.z).clone();
 // ---- 5d: the knife. Three times: step aside, catch the wrist, turn it
 function* knife(){S.step='knife';if(ctx.story?.phase!=='knife')return;unarm(true);hold();prop.knife.visible=true;S.breath=.6;S.knifeIn='table';let t=0;const sx=-1.5,sz=-12.6;nanPlay('stand');play('step_wood',V(N.x,Y2,N.z));
  // A standing player can be by the far window. Go around the table and
  // its chairs on that side, then step back into the open floor at walking speed.
  const p=P(),lane=p.pos.z<TABLE.z?-13.62:-11.42,way=[];
  if(p.pos.x<-2.95)way.push([p.pos.x,lane],[-2.87,lane]);
  way.push([sx,sz]);let foot=0;
  yield dt=>{
   const [x,z]=way[0]||[sx,sz],d=Math.hypot(x-p.pos.x,z-p.pos.z);
   glide(x,z,Math.min(1,2.2*dt/(d||1)));
   if(d<.02&&way.length)way.shift();
   if(d>.10&&(foot-=dt)<=0){foot=.39;play('step_wood',p.pos,{volume:.36})}
   eyeTo(dt);look(dt,...face(headOf()),.5);
   if(p.pos.x>=-3.02)t+=dt;
   if(t>.45)nanWalk(-6.04,-12.36,.74,dt,-Math.PI/2);
   return t>1.02&&!way.length
  };
  nanPlay('cupsKnife');Object.assign(K,{back:0,thrust:0,held:0,push:0,reach:0,close:0});t=0;
  yield dt=>{t+=dt;K.reach=sm(t/.48);K.close=sm((t-.41)/.18);eyeTo(dt);look(dt,...face(headOf(),-.22),.5);return t>.59};
  S.pickup=prop.knife.quaternion.clone();S.pickupT=0;S.knifeIn='her';play('weapon_switch',prop.knife.position,{volume:.6});t=0;
  yield dt=>{t+=dt;S.pickupT=sm(t/.23);K.reach=1-sm(t/.38);eyeTo(dt);look(dt,...face(headOf(),-.22),.5);return t>.38};S.pickup=null;
  yield dt=>{eyeTo(dt);look(dt,...face(headOf()),.5);return nanWalk(-5.85,-11.51,1.4,dt,-Math.PI/2)};
  prop.photo.position.set(-3.1,Y2+.012,-11.15);prop.photo.rotation.set(0,.9,0);t=0;Object.assign(K,{back:0,thrust:0,held:0,push:0,reach:0,close:0});
  yield dt=>{t+=dt;eyeTo(dt);look(dt,...face(headOf()),.5);return nanWalk(-3.5,-11.45,1.7,dt,yawAt(N.x,N.z,P().pos.x,P().pos.z))||t>2.4};
  P().scene.hands=fightHands;const F=S.fight={n:0,ph:'circle',t:0,all:0,cuts:0,bar:0,dir:[0,0],from:[0,0],side:1,hint:0};let end=null;yield dt=>end=fight(F,dt);S.fight=null;
  if(end==='lost'){yield* lost();return}yield* stare()}
 // her own hands: open and up while they circle, both on the wrist once it is caught
 const fightHands=({go,poses,cur,arms,E,camera})=>{const F=S.fight;if(!F||F.ph!=='bar'){const k=E(9);go('left',F?'guard':'hid',k,0,-.03);go('right',F?'open':'hid',k,0,-.03);return!!F}const k=E(20);camera.updateMatrixWorld();for(const[sd,q]of[['right',.10],['left',.17]]){const W=poses.get('grab'+sd),c=cur[sd],R=arms[sd];camera.worldToLocal(nan.world(B.foreR,0,-q-.04,0,w));w.z+=.045;w.x+=sd==='right'?.03:-.03;c.p.lerp(w,k);c.q.slerp(W.q,k);R.pos.copy(c.p);R.quat.copy(c.q);R.fingers(W.g,k)}return true};
 function phase(F,ph){F.ph=ph;F.t=0}
 function cut(F,deep){const p=P(),k=ctx.difficulty?.enemyDamage??1,a=Math.min(KNIFE.dmg*k*(deep?1:.6),Math.max(0,p.health-6));F.cuts+=deep?1:.5;if(a>0)p.damage(a,{type:'knife',from:V(N.x,Y2+1.1,N.z)});p._.view.punch(.05,-.05);p.cam.roll+=.07*(F.n%2?1:-1);ctx.cine?.shake?.(.3,.22);play('melee_hit',p.pos,{volume:.5,pitch:1.5});play('cloth')}
 function fight(F,dt){const p=P(),hold=!!ctx.settings.struggleHold;F.t+=dt;F.all+=dt;const ax=input.axis(),c=p.cam,sn=Math.sin(c.yaw),cs=Math.cos(c.yaw),px=p.pos.x,pz=p.pos.z,ang=yawAt(N.x,N.z,px,pz),dist=Math.hypot(px-N.x,pz-N.z);
  if(F.ph!=='bar'){const quick=F.ph==='wind'||F.ph==='lunge',sp=quick?3.1:1.9,mx=ax.x*cs-ax.y*sn,mz=-ax.x*sn-ax.y*cs;let X=cl(px+mx*sp*dt,-2.95,0),Z=cl(pz+mz*sp*dt,-14.9,-10.95);const d=Math.hypot(X-N.x,Z-N.z);if(d<.62){X=N.x+(X-N.x)/d*.62;Z=N.z+(Z-N.z)/d*.62}p.pos.set(X,Y2,Z);if(Math.abs(ax.x)>.3)c.roll=lerp(c.roll,-ax.x*(quick?.05:.02),1-Math.exp(-8*dt))}
  const e=k=>1-Math.exp(-k*dt);eyeTo(dt,14);look(dt,...face(headOf(),-.34),.45,F.ph==='lunge'?3:7,2.5);
  F.dodge=F.ph==='wind'||F.ph==='lunge'?(F.dodge||0)+(Math.abs(ax.x)>.3&&(F.ph==='lunge'||F.t>KNIFE.wind-.4)?dt:0):0;
  // she keeps the middle of the room behind her, so there is always room to step aside
  const step=(k,s)=>{const mx=-1.45-px,mz=-12.7-pz,ml=Math.hypot(mx,mz),b=cl((ml-.5)/1.2)*.85;let ux=(N.x-px)/(dist||1),uz=(N.z-pz)/(dist||1);if(ml>.01){ux+=mx/ml*b*1.4;uz+=mz/ml*b*1.4}const ul=Math.hypot(ux,uz)||1,tx=px+ux/ul*k,tz=pz+uz/ul*k;nanWalk(cl(tx,-3.05,0),cl(tz,-14.9,-10.9),s,dt,ang)};
  switch(F.ph){
  case'circle':K.back+=(0-K.back)*e(8);K.thrust+=(0-K.thrust)*e(8);K.held+=(0-K.held)*e(8);step(1.65,1.25);prompt(F.n||F.all>5?null:'Keep moving. Step aside when she draws back');if(F.t>1.5+(F.n?.2:1)&&dist<2.15&&dist>.9)phase(F,'wind');else if(F.t>6)phase(F,'wind');break;
  case'wind':K.back+=(1-K.back)*e(9);nan?.setMove?.(0,0);if(F.t<KNIFE.wind-.16)nanWalk(N.x,N.z,0,dt,ang);prompt(key('A / D','Step aside'),undefined,{action:'left'});if(F.t>=KNIFE.wind){F.dir=[-Math.sin(ang),-Math.cos(ang)];F.from=[N.x,N.z];F.hit=false;phase(F,'lunge');play('melee_swing',V(N.x,Y2+1.1,N.z),{volume:.7});F.lock=[px,pz]}break;
  case'lunge':{K.back+=(0-K.back)*e(24);K.thrust+=(1-K.thrust)*e(24);const u=sm(F.t/KNIFE.lunge),far=Math.min(1.0,Math.max(.2,Math.hypot(F.lock[0]-F.from[0],F.lock[1]-F.from[1])-.6));N.x=cl(F.from[0]+F.dir[0]*far*u,-3.1,.05);N.z=cl(F.from[1]+F.dir[1]*far*u,-14.9,-10.85);nan?.root.position.set(N.x,Y2,N.z);nan?.setMove?.(2.4,0);prompt(key('A / D','Step aside'),undefined,{action:'left'});
   if(!F.hit&&F.t>KNIFE.lunge*.75){F.hit=true;const rx=px-F.from[0],rz=pz-F.from[1],lat=Math.abs(rx*F.dir[1]-rz*F.dir[0]),on=rx*F.dir[0]+rz*F.dir[1];F.cutNow=lat<.36&&F.dodge<.26&&on<far+1.0&&on>0;if(F.cutNow)cut(F,true)}
   if(F.t>=KNIFE.lunge)phase(F,F.cutNow?'part':'open');break}
  case'open':nan?.setMove?.(0,0);K.thrust+=(.8-K.thrust)*e(6);prompt(key('F','Catch her wrist'),1-F.t/KNIFE.open,{action:'melee',hold:true});if(input.pressed('melee')||hold&&input.down('melee')&&F.t>.12){phase(F,'bar');F.bar=.34;F.lines=false;play('cloth');play('melee_hit',V(N.x,Y2+1,N.z),{volume:.18});F.side=1;F.p0=[px,pz]}else if(F.t>KNIFE.open)phase(F,'part');break;
  case'bar':{K.held+=(1-K.held)*e(12);K.thrust+=(0-K.thrust)*e(8);const g=sm(F.t/.25),tx=px-Math.sin(ang)*0,want=.86;if(dist>.01){const k=e(9);p.pos.x+=((N.x+(px-N.x)/dist*want)-px)*k;p.pos.z+=((N.z+(pz-N.z)/dist*want)-pz)*k}nanWalk(N.x,N.z,0,dt,ang);
   if(F.t>.2){if(hold){if(input.down('melee'))F.bar+=.62*dt}else if(input.pressed('melee')){F.bar+=.115;c.roll+=.012*(F.side*=-1);if(Math.random()<.5)play('cloth',null,{volume:.5})}F.bar-=(.24+.05*F.n)*dt}F.bar=cl(F.bar);K.push=1-F.bar*2+Math.sin(F.t*9)*.1;c.roll+=Math.sin(F.t*7)*.0012;
   prompt(key('F',hold?'Hold: turn the knife out':'Tap: turn the knife out'),F.bar,{action:'melee',hold:true});
   if(F.bar<=0){cut(F,false);phase(F,'part')}else if(F.bar>=1){F.n++;if(F.n===1)S.talk=nanSay('son');else if(F.n===2){S.talk=nanSay('otar')+.35;S.yes=S.talk}if(F.n>=3){prompt(null);return'won'}phase(F,'part')}break}
  case'part':K.held+=(0-K.held)*e(9);K.thrust+=(0-K.thrust)*e(7);prompt(null);step(1.9,1.7);if(F.t<.35&&dist<1.7){p.pos.x=cl(px+(px-N.x)/(dist||1)*1.6*dt,-2.95,0);p.pos.z=cl(pz+(pz-N.z)/(dist||1)*1.6*dt,-14.9,-10.95)}if(F.t>(F.n===2&&S.yes>0?S.yes+1.6:1.1))phase(F,'circle')}
  if(S.yes>0&&(S.yes-=dt)<=0)say('yes',{});
  if(F.cuts>=KNIFE.cuts||F.all>KNIFE.limit){prompt(null);return'lost'}return null}
 // she holds on until the door comes in
 function* lost(){S.step='lost';let t=0;K.held=1;const p=P();yield dt=>{t+=dt;K.push=Math.sin(t*8)*.2;const a=yawAt(N.x,N.z,p.pos.x,p.pos.z);nanWalk(p.pos.x+Math.sin(a)*.62,p.pos.z+Math.cos(a)*.62,2.2,dt,a);eyeTo(dt);look(dt,...face(headOf(),-.1),.2);return t>1.5};
  const d=D.get('kitchen');d.locked=false;D.set(d,true,{who:'guard'});play('door_wood',V(-1.5,Y2,-10.2),{volume:2,pitch:.7});play('impact_wood',V(-1.5,Y2+1,-10.2),{volume:1.5});ctx.cine?.shake?.(.5,.4);const e=man('baton');if(e){place(e,-1.5,Y2,-9.3,0);e.asleep=true;e.duty=()=>true;e.actor.play?.('aim')}t=0;yield dt=>{t+=dt;eyeTo(dt);look(dt,yawAt(p.pos.x,p.pos.z,-1.5,-10),-.05,.2,4);return t>1.5};free();ctx.story.lose?.('form',FORM)}
 // ---- 5e: the look; the knife; the photograph
 function* stare(){S.step='stare';S.knifeIn='me';play('weapon_switch',null,{volume:.4,pitch:.8});S.breath=1;const p=P();p.scene.hands=kit=>{const k=kit.E(9);kit.go('left','hid',k);kit.go('right',S.knifeIn==='me'?'low':'hid',k);return S.knifeIn==='me'};let t=0;
  yield dt=>{t+=dt;K.held*=Math.exp(-7*dt);K.thrust*=Math.exp(-7*dt);if(t>.25)nanPlay('cupsSpent');glide(-1.55,-12.5,1-Math.exp(-2.2*dt));eyeTo(dt);look(dt,...face(headOf(),-.05),.3);const at=nanWalk(.12,-12.75,1.15,dt,Math.PI/2);return at&&t>1.6};nanStill();
  t=0;S.staring=true;yield dt=>{t+=dt;eyeTo(dt,4);look(dt,...face(headOf(),-.03),.55,2.2,.35);S.breath=1-.5*t/8;if(t>1)prompt(key('E','Lower the knife'),undefined,{action:'interact'});return t>=8||t>1&&input.pressed('interact')};prompt(null);S.staring=false;
  t=0;const T=V(TABLE.x+.42,TABLE.y+.024,TABLE.z+.24);yield dt=>{t+=dt;glide(-3.35,-11.55,1-Math.exp(-3*dt));eyeTo(dt,6);look(dt,...face(T),.3,3.5);return t>1.5};
  const a=prop.knife.position.clone(),q=prop.knife.quaternion.clone(),to=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.PI/2,Math.PI/2));S.knifeIn='table';t=0;yield dt=>{t+=dt/.8;const k=sm(t);prop.knife.position.lerpVectors(a,T,k);prop.knife.position.y+=Math.sin(k*Math.PI)*.05;prop.knife.quaternion.slerpQuaternions(q,to,k);eyeTo(dt);look(dt,...face(T),.3);return t>=1};play('weapon_switch',T,{volume:.35,pitch:.6});S.knifeLaid=true;yield dt=>{eyeTo(dt);look(dt,...face(T),.3);return(t+=dt)>1.9};
  const ph=prop.photo.position;t=0;yield dt=>{t+=dt;S.eye=lerp(S.eye,1.05,1-Math.exp(-4*dt));glide(-2.75,-11.75,1-Math.exp(-3*dt));eyeTo(dt,6);look(dt,...face(ph),.25,4);return t>1.7};
  const from=ph.clone(),rq=prop.photo.quaternion.clone(),cq=new THREE.Quaternion(),tilt=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,0));t=0;play('ui_page');yield dt=>{t+=dt;const k=sm(t/.7),c=p.cam;S.eye=lerp(S.eye,1.62,1-Math.exp(-3*dt));eyeTo(dt,6);look(dt,yawAt(c.pos.x,c.pos.z,TABLE.x,TABLE.z),-.42,.2,3);S.photoCam=()=>{ctx.camera.updateMatrixWorld();prop.photo.position.lerpVectors(from,ctx.camera.localToWorld(w.set(0,-.02,-.25)),k);cq.copy(ctx.camera.quaternion).multiply(tilt);prop.photo.quaternion.slerpQuaternions(rq,cq,k)};return t>3.6};S.photoCam=null;prop.photo.visible=false;play('cloth');
  p.scene.hands=null;yield say('surrounded',{pa:true,pos:V(1,0,1)})+.2;free();S.breath=0;done('knife');yield* arms()}
 function* arms(){S.step='arms';S.take=true;yield()=>!S.take;prop.guns.visible=false;unarm(false);ctx.weapons.select?.('ak');play('lock_snap',null,{volume:.6});done('arms');yield .1;save('knife');yield* house()}
 // ---- 5f: the house. Ten men; four down and the order changes
 const man=id=>ctx.ai?.enemies.find(e=>e.id===id&&e.alive),left=()=>(ctx.ai?.enemies||[]).filter(e=>e.alive&&e.state!=='surrender').length;
 function place(e,x,y,z,yaw=0){const p=ctx.ai.debug.paths.snap(v.set(x,y,z),new THREE.Vector3(),3)||v;e.pos.copy(p);e.gy=p.y;e.home.copy(p);e.yaw=e.postYaw=yaw;e.actor.root.rotation.y=yaw;e.eye.set(p.x,p.y+1.64,p.z);e.path=null;e.asleep=false;e.duty=null;e.actor.root.visible=true;const m=S.men[e.id];m.in=true}
 function deploy(id,hold){const e=man(id),A=ctx.ai?.debug;if(!e||S.men[id].in)return;const[x,y,z,yaw]=POST[id];place(e,x,y,z,yaw);S.men[id].hold=!!hold;e.mem.pos.copy(P().pos);e.mem.t=A.t;A.squad.pos.copy(P().pos);A.squad.t=A.t;A.squad.known=true;A.engage(e,{quiet:true})}
 const POST={floor1:[2.6,2.4,-14.55,Math.PI/2],floor2:[4.6,.9,-14.55,Math.PI/2],baton:[-7,Y2,1.4,0],gallery1:[7,3.2,1.6,0],gallery2:[-7,3.2,-6.4,Math.PI],yard1:[-4.4,0,-5.4,0],yard2:[4.4,0,-3,0],yard3:[3.4,0,1.4,0],truck:[-3.4,0,12,0],sergeant:[.4,0,1.6,0]};
 function* house(){const resumed=S.step==='alive'||S.step==='shoot';ctx.audio?.music?.(S.step==='shoot'?'combat':'none');prop.closeShutters(true,resumed);D.get('kitchen').locked=false;
  if(!resumed){S.step='floor';yield 1.2;prop.moveRug(true);play('cloth',V(-1.7,Y2,-14.5),{volume:1.4});yield 1.1;deploy('floor1');yield .5;openHatch();S.step='alive';yield 2.0;deploy('floor2');yield 1.2;say('taken',{follow:man('sergeant'),pos:V(.4,0,1.6)});for(const id of['sergeant','yard1','yard2','yard3','truck'])deploy(id,true);yield 3.5;deploy('baton');yield dt=>(S.wait=(S.wait||0)+dt)>16||!kitchen(P().pos);deploy('gallery1');deploy('gallery2')}
  else{prop.moveRug(true,true);prop.hatchTo(true,true);yield 1.5;for(const id in POST)deploy(id,S.step==='alive'&&/yard|truck|serg/.test(id));if(S.step==='shoot')freeAll()}
  yield()=>false}
 const openHatch=()=>{prop.hatchTo(true);S.shutT=0;play('door_wood',V(-1.7,Y2,-14.5),{volume:1.6,pitch:.8});play('step_wood',V(-1.7,Y2,-14.5))};
 const under=e=>e.pos.x>HX[0]-.3&&e.pos.x<4.4&&e.pos.z<HZ[1]+.4&&e.pos.z>HZ[0]-.4&&e.pos.y<Y2-.3&&e.pos.y>Y2-4.6;
 function kick(){prop.hatchTo(false);S.shutT=0;S.kicked=(S.kicked||0)+1;play('door_wood',V(-1.7,Y2,-14.5),{volume:2,pitch:.6});play('impact_wood',V(-1.7,Y2,-14.5),{volume:1.4});P()._.view.punch(-.05,.02);ctx.cine?.shake?.(.35,.25);P().makeNoise(9,'door');
  for(const e of ctx.ai.enemies)if(e.alive&&under(e)&&e.pos.y>Y2-2.6){halt(ctx.ai.debug,e);e.pos.x=Math.min(4.2,e.pos.x+1.3);e.gy=e.pos.y=stairY(e.pos.x);e.stagger=1.6;e.actor.play?.('hit',{dir:V(1,0,0),part:'body',power:1.4});play('body_fall',e.pos,{volume:.8})}}
 function freeAll(){for(const id in S.men){S.men[id].hold=false;const e=man(id);if(e&&S.men[id].in){e.actor.setWeaponVisible?.(true);e.canShoot=true}}}
 function change(){S.step='shoot';const s=man('sergeant');say(s?'forget':'forget2',s?{follow:s,pos:s.pos}:{});for(const id in POST)deploy(id);freeAll();ctx.audio?.music?.('combat')}
 // The order "alive": they come close, two at a time, with hands and batons. Called by ai/combat.js in place of the firefight.
 function takeAlive(A,e,dt){const m=S.men?.[e.id];if(!m||S.step==='shoot')return false;e.canShoot=false;e.crouch=false;const p=P(),d=Math.hypot(p.pos.x-e.pos.x,p.pos.z-e.pos.z),level=Math.abs(p.pos.y-e.pos.y)<.7;m.cd-=dt;m.re-=dt;
  if(S.step!=='alive'&&S.step!=='floor'){halt(A,e);return true}
  if(e.stagger>0||e.busyT>0){m.wind=0;return true}
  if(m.hold){if(p.pos.y<3&&d<15&&e.sees>0||level&&d<7||p.pos.z>4.4&&p.pos.y<3)m.hold=false;else{if(e.path)halt(A,e);return true}}
  if(A.squad.known&&A.squad.t>e.mem.t){e.mem.pos.copy(A.squad.pos);e.mem.t=A.squad.t}
  if(m.wind>0){if((m.wind-=dt)<=0){m.cd=1.5+Math.random()*.5;play('melee_swing',e.pos);const to=Math.atan2(-(p.pos.x-e.pos.x),-(p.pos.z-e.pos.z));if(d<1.75&&level&&p.mode==='walk'&&Math.abs(wrap(to-e.yaw))<.9){p.damage(13*(ctx.difficulty?.enemyDamage??1),{type:'melee',from:e.pos.clone(),enemy:e});play('melee_hit',p.pos);p._.view.punch(.06,.05);ctx.cine?.shake?.(.3,.2)}}return true}
  const mine=ctx.ai.enemies.filter(q=>q.alive&&S.men[q.id]?.in&&!S.men[q.id].hold&&Math.abs(q.pos.y-p.pos.y)<2).sort((a,b)=>a.pos.distanceToSquared(p.pos)-b.pos.distanceToSquared(p.pos)).indexOf(e);
  if(d<1.45&&level&&e.sees>0){if(e.path)halt(A,e);const g=p._.combat.grip;if(m.cd<=0&&p.mode==='walk'&&!g.active){if(!m.baton&&mine<1&&g.can(e)&&!(S.gripT>0)&&g.start(e)){S.gripT=9;S.grips=(S.grips||0)+1;m.cd=2.5;if(Math.random()<.6)say('give',{follow:e,pos:e.pos});else say('drop',{follow:e,pos:e.pos})}else if(mine<2){m.wind=.5;e.actor.play?.('cupsStrike')}}return true}
  const queue=mine>=2&&d<4.2&&level;if(queue){if(e.path)halt(A,e);return true}
  if(m.re<=0&&!e.waiting){m.re=.45;const to=e.sees>0?p.pos:e.mem.pos;if(e.sees>0||Math.hypot(to.x-e.pos.x,to.z-e.pos.z)>1.2)go(A,e,to,d>3?4.3:2.8);else if(A.t-e.mem.t>5){const n=A.paths.near(e.mem.pos,7,new THREE.Vector3());if(n)go(A,e,n,2.4);m.re=2.5}}return true}
 // ---- reset, saves
 function reset(){engine?.stop?.(0);engine=null;S={step:'roofs',said:[],men:{},off:{y:0,p:0},eye:1.62,breath:0,knifeIn:'table',lampsOff:[],kills:0};for(const id in POST)S.men[id]={in:false,hold:false,cd:.4,re:0,wind:0,baton:id==='baton'||id==='gallery2'};if(ctx.player){ctx.player.unarmed=false;ctx.player.scene=null}
  if(!light.ready)return;prop.reset();prop.guns.visible=false;ensure();if(nan){S.nanHold={pos:nan.root.position,actor:nan};nan.root.visible=true;N.clip='';nanSit()}Object.assign(K,{back:0,thrust:0,held:0,push:0,reach:0,close:0});start(evening())}
 const start=g=>{S.co=g;S.wt=0},lampOff=id=>{if(!prop.lamp(id,false))return;S.lampsOff.push(id);const T=ctx.weapons.ball?.traps,i=T?.findIndex(t=>t.lamp===id)??-1;if(i>=0)T.splice(i,1);bus.emit('cups:lamp',{id})};
 function offers(){D.offer();const p=P(),add=o=>p.addInteractable({kind:'job',once:false,blind:true,...o});
  add({id:'seat',pos:V(SEAT.tako[0],Y2-.3,SEAT.tako[1]),radius:1.5,text:'Sit down',enabled:()=>S.sit&&!S.seated&&p.mode==='walk',onUse(){S.seated=true;hold(1.17);play('cloth')}});
  add({id:'guns',pos:V(-.5,Y2-.4,-10.7),radius:1.9,text:'Pick up your guns',enabled:()=>S.take,onUse(){S.take=false}});
  add({id:'kick',pos:V(-1.75,Y2-.9,-14.4),radius:2.3,text:'Kick the hatch shut',enabled:()=>S.step==='alive'&&prop.hatchOpen&&p.pos.y>Y2-.25&&!onHatch(p.pos),onUse:kick});
  add({id:'lift',low:true,pos:V(-1.75,Y2-.9,-14.4),radius:2,hold:.7,text:'Open the hatch',enabled:()=>/alive|shoot/.test(S.step)&&!prop.hatchOpen&&p.pos.y>Y2-.25&&!onHatch(p.pos),onUse:openHatch});
  for(const l of prop.lamps)if(!l.fixed){const f=l.pos.clone();f.y-=1.35;add({id:'lamp:'+l.id,low:true,pos:f,radius:1.35,hold:.6,text:'Unscrew the bulb',enabled:()=>light.on(l.id),onUse(){lampOff(l.id);play('relay',l.pos)}});ctx.weapons.ball?.traps?.push({lamp:l.id,p:l.pos,r:.13,hit(){lampOff(l.id);play('impact_glass',l.pos)}})}}
 const onHatch=p=>p.x>HX[0]-.1&&p.x<HX[1]+.1&&p.z>HZ[0]-.1&&p.z<HZ[1]+.1;
 function men(){for(const e of ctx.ai?.enemies||[]){e.asleep=true;e.duty=()=>true;e.actor.root.visible=false;const m=S.men[e.id];let can=false;Object.defineProperty(e,'canShoot',{configurable:true,get:()=>can&&S.step==='shoot',set:x=>{can=x}});Object.defineProperty(e,'surrender',{configurable:true,get:()=>S.step==='shoot'?undefined:0});if(m?.baton)e.actor.setWeaponVisible?.(false)}}
 function restore(s){S.step=s.step;S.kills=s.kills;prop.setTruck(true);unarm(s.step==='knife');D.get('kitchen').locked=s.step==='knife';for(const id of s.lamps)lampOff(id);
  if(s.step==='knife')return start(function*(){yield .3;yield* knife()}());
  prop.knife.position.set(TABLE.x+.42,TABLE.y+.024,TABLE.z+.24);prop.knife.rotation.set(0,Math.PI/2,Math.PI/2);S.knifeLaid=true;prop.photo.visible=false;prop.guns.visible=false;nanStill();if(s.gate)gate();start(house())}
 const gate=()=>{const g=D.get('gate');if(S.gate)return;S.gate=true;g.locked=false;D.set(g,true,{who:'house',quiet:true});g.auto=0;play('mesh_door',g.pos,{volume:.8});const o=ctx.story?.objectives?.find(x=>x.id==='away');if(o)o.text='Get out of the house: the passage to the street, or over the roofs to the east'};
 // ---- each frame
 // A right fist curls toward -X around a line from little finger to thumb.
 // The knife model's origin is the blade heel, 75 mm ahead of the handle centre.
 // Orient the blade in the moving hand frame, then align the handle to the palm.
 const gripQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.38,0,.12)),
  handMatrix=new THREE.Matrix4(),handle=V(0,0,0),scale=V(0,0,0);
 function follow(){ // things held in a hand, after everybody has moved
  if(!nan)return;const k=prop.knife;if(S.knifeIn==='her'){nan.bone(B.handR,handMatrix).decompose(k.position,k.quaternion,scale);
   k.quaternion.multiply(gripQ);if(S.pickup)k.quaternion.slerp(S.pickup,1-S.pickupT);
   k.position.set(-.034,-.078,0).applyMatrix4(handMatrix).sub(handle.set(0,.001,.075).applyQuaternion(k.quaternion))}else if(S.knifeIn==='me'&&P().cam){const h=P()._.hands.arms.right;ctx.camera.updateMatrixWorld();ctx.camera.localToWorld(k.position.copy(h.pos));k.quaternion.copy(ctx.camera.quaternion).multiply(h.quat).multiply(TW)}
  if(S.photoCam)S.photoCam();
  if(!batons){batons={};const g=new THREE.CylinderGeometry(.013,.016,.52,9).translate(0,.2,0),m=new THREE.MeshStandardMaterial({color:0x161616,roughness:.45});for(const id in S.men)if(S.men[id].baton){const b=batons[id]=new THREE.Mesh(g,m);b.castShadow=true;b.visible=false;ctx.scene.add(b)}}
  for(const id in batons){const e=man(id),b=batons[id];b.visible=!!e&&S.men[id].in&&S.step!=='shoot'&&e.actor.root.visible;if(b.visible){e.actor.world(B.handR,0,-.085,0,b.position);const up=S.men[id].wind>0?.2:1.05;b.rotation.set(-up,e.yaw,0,'YXZ')}}}
 const TW=new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,0,0));
 const play_=()=>ctx.state==='playing';
 const o={get S(){return S},get holdFire(){return S.step!=='shoot'},K,get nan(){return nan},N,kick,openHatch,change,lampOff,deploy,done,gate,FORM,MAJOR,
  init(){bus.on('reset',()=>{offers();men()});const out=({enemy:e})=>{const m=S.men?.[e?.id];if(!m||m.out)return;m.out=true;S.kills++;const L=S.step==='alive';if(L&&S.kills>=ORDER)change();else if(L&&S.kills===1){const q=ctx.ai.enemies.find(q=>q.alive&&q!==e&&S.men[q.id]?.in);if(q)say(Math.random()<.5?'hold':'shift',{follow:q,pos:q.pos})}if(left()===0||ctx.ai.enemies.every(q=>q===e||!q.alive||q.state==='surrender'))gate()};bus.on('enemy:killed',out);bus.on('enemy:surrender',out) /* a man who gave up is out of it too */;
   bus.on('player:melee',({hit,enemy})=>{if(hit&&enemy&&S.step==='alive'&&!S.cry){S.cry=true;say('knife',{follow:enemy,pos:enemy.pos})}});bus.on('alert',()=>{if(!S.men||!/alive|shoot|floor/.test(S.step))return;ctx.audio?.music?.(S.step==='shoot'?'combat':'none')});
   bus.on('cups:shutter',({pos})=>play('door_wood',pos,{volume:.5,pitch:1.35}));bus.on('state',({state,prev})=>{if(prev==='intro'&&state==='playing'){shotNan=false;stage()}if(state==='menu'||state==='dead')engine?.stop?.(.3);if(state==='dead'){prompt(null)}});reset()},
  reset,snapshot:()=>({step:/roofs|table/.test(S.step)?'roofs':/stare|lost/.test(S.step)?'knife':S.step==='arms'?'floor':S.step,kills:S.kills,lamps:[...S.lampsOff],gate:!!S.gate}),restore(s){if(s.step!=='roofs')restore(s)},takeAlive,
  speak:(id,l)=>say(id,l?.via==='live'?{follow:S.nanHold,pos:nan?.root.position}:{phone:true,pos:V(TABLE.x,Y2-.7,TABLE.z-.2)}),
  update(dt,raw){if(ctx.state==='outro'||ctx.state==='complete'){if(S.black>0&&(S.black-=raw)<=0)ctx.ui.fade?.(0,1.2);return}if(!play_()||!(dt>0)||!S.co)return;S.prompt=null;const p=P();if(S.gripT>0)S.gripT-=dt;
   if(p.unarmed)for(const a of['fire','aim','melee','reload','grenade','throwRock','place','detonate','nextWeapon','slot1','slot2','slot3','slot4','slot5','binoculars'])if(p.mode!=='scene'||a!=='melee'){input.edge.delete(a);input.held.delete(a)}
   if(S.seated&&p.mode==='scene'){glide(SEAT.tako[0]+.02,SEAT.tako[1],1-Math.exp(-5*dt));eyeTo(dt,6);const L=S.off,[a,b]=mouse();L.y=cl(L.y+a,-1.7,1.7);L.p=cl(L.p+b,-.8,.6);const h=face(headOf(),-.08),c=p.cam,e=1-Math.exp(-(S.sitT=Math.min(14,(S.sitT||2)+dt*8))*dt);c.yaw+=wrap(h[0]+L.y-c.yaw)*e;c.pitch=lerp(c.pitch,h[1]+L.p,e);p.yaw=c.yaw;p.pitch=c.pitch}
   if(S.co){let g=0;S.wt-=dt;while(g++<6){if(typeof S.wf==='function'){if(!S.wf(g===1?dt:0))break}else if(S.wt>0)break;const r=S.co.next();if(r.done){S.co=null;break}if(typeof r.value==='function')S.wf=r.value;else{S.wf=null;S.wt=r.value||0;if(S.wt>0)break}}}
   if(/alive|shoot|floor/.test(S.step)){if(S.step==='alive'&&p.alive&&p.health<=ALIVE_FLOOR&&p.mode!=='struggle')return ctx.story.lose?.('caught',MAJOR);
    if(!prop.hatchOpen&&S.kicked){let any=false;for(const e of ctx.ai.enemies)if(e.alive&&under(e)){any=true;e.stagger=Math.max(e.stagger,.3)}S.shutT=any?S.shutT+dt:0;if(any&&(S.shutT%1.1)<dt)play('impact_wood',V(-1.7,Y2,-14.5),{volume:.9});if(S.shutT>5.5)openHatch()}
    if(!kitchen(p.pos)&&!S.atWindow){S.atWindow=true;nanAt(-4.9,-10.95,Math.PI);nanPlay('stand')}
    const q=p.pos;if(S.step!=='floor'&&p.mode!=='struggle'&&(q.x<-19&&q.z>10&&q.y<3||q.x>15.5&&q.z>2&&q.y>4.8&&q.y<7.4))done('away')}},
  lateUpdate(){if(ctx.state!=='playing'){if(shotNan)follow();return}follow();if(S.prompt)ctx.ui?.prompt?.(...S.prompt)},
  shots};
 const stage=()=>{prop.cupT.visible=prop.cupN.visible=prop.plate.visible=prop.board.visible=prop.knife.visible=prop.spoon.visible=true;prop.photo.visible=true;prop.photo.position.set(TABLE.x-.32,TABLE.y+.012,TABLE.z-.16);prop.photo.rotation.set(0,.35,Math.PI);if(S.step==='roofs')nanSit()};
 // ---- the watched scenes
 function shots(DR){const y=Y2,cam=(a,b,la,lb,fov)=>(t,k,pos,lk,D)=>{const e=k*k*(3-2*k);pos.set(...a).lerp(v.set(...b),e);lk.set(...la).lerp(v.set(...lb),e);D.fov=fov},ringAt=V(TABLE.x,TABLE.y+.1,TABLE.z-.2),rings=(L,t,s)=>{for(let i=0;i<L.length;i++)if(t>=L[i]&&!s.has(i)){s.add(i);play('cups_ring',ringAt)}};let done_=new Set(),cue=0;const spoken=s=>Math.max(0,...(s.lines||[]).map(l=>l.at+l.seconds)); // recorded lines may run longer than planned: what happens after them waits
  const HN=[SEAT.nanuli[0]+.08,y+1.1,SEAT.nanuli[1]];
  const alone=()=>{ensure();shotNan=true;nan.root.visible=true;nanPlay('');nanSit();prop.cupT.visible=prop.spoon.visible=prop.plate.visible=prop.photo.visible=prop.knife.visible=prop.guns.visible=false;done_=new Set()};
  return{
   cupsRing:{enter:alone,update(t){rings([.3,2.9],t,done_);if(t>5&&!done_.has(9)){done_.add(9);play('relay',ringAt)}},cam:cam([-1.9,y+1.62,-10.95],[-3.0,y+1.45,-11.3],[-5.3,y+1.0,-12.6],[-5.7,y+1.02,-12.5],38)},
   cupsNews:{enter(s){alone();cue=Math.max(8.6,spoken(s)+.6);s.seconds=Math.max(s.seconds,cue+5.6)},update(t){const k=sm((t-cue-.8)/.9);prop.photo.visible=t>cue+.6;prop.photo.position.set(-1.62,y+.012,-10.02-.62*k);prop.photo.rotation.set(0,.5+.35*k,0);if(t>cue+.7&&!done_.has(1)){done_.add(1);play('ui_page',prop.photo.position,{volume:1.4})}},cam(t,k,pos,lk,D){if(t<cue){const u=t/cue;pos.set(-4.55+.1*u,y+1.22,-11.75-.06*u);lk.set(HN[0],HN[1]+.03,HN[2]);D.fov=34}else{const u=(t-cue)/6;pos.set(-2.75+.12*u,y+.42,-12.0+.12*u);lk.set(-1.6,y+.08,-10.4);D.fov=40}}},
   cupsPhoto:{enter(){alone();prop.photo.visible=true;prop.photo.position.set(-1.62,y+.012,-10.64);prop.photo.rotation.set(0,0,0)},cam(t,k,pos,lk,D){const e=k*k*(3-2*k);pos.set(-1.62+.02*e,y+.46-.12*e,-10.50+.02*e);lk.set(-1.62,y+.012,-10.645);D.fov=38}},
   cupsForm:{enter(s){alone();prop.photo.visible=true;cue=Math.max(12.3,spoken(s)+.4);s.seconds=Math.max(s.seconds,cue+2.6)},update(t){const f=sm((t-cue-.7)/.7);prop.photo.position.set(TABLE.x-.32,TABLE.y+.012+Math.sin(f*Math.PI)*.07,TABLE.z+.02);prop.photo.rotation.set(0,-Math.PI/2+.25,f*Math.PI);if(t>cue+.6&&!done_.has(1)){done_.add(1);play('ui_page',prop.photo.position)}if(t>cue&&!done_.has(2)){done_.add(2);play('relay',ringAt)}},cam:cam([-4.35,y+1.42,-11.5],[-4.75,y+1.34,-11.72],[-5.95,y+1.02,-12.48],[-5.95,y+.98,-12.48],38)},
   cupsBack:{enter(){ensure();shotNan=true;prop.closeShutters(true,true);prop.lamp('kitchen',true);nan.root.visible=true;nanAt(-5,-10.66,Math.PI);nanPlay('');nanPlay('stand');prop.photo.visible=false;S.knifeIn='table'},cam:cam([4.5,y+1.72,2.45],[4.9,y+1.72,2.75],[-4.6,y+1.2,-10],[-4.8,y+1.3,-10],24)},
   cupsKeeps:{enter(){alone();prop.cupT.visible=prop.spoon.visible=prop.plate.visible=prop.knife.visible=true;S.knifeIn='table';prop.knife.position.set(TABLE.x-.1,TABLE.y+.024,TABLE.z+.27);prop.knife.rotation.set(0,-Math.PI/2,Math.PI/2)},update(t){rings([.7,3.5,6.3,9.1,11.8],t,done_);if(t>11.4&&!done_.has(20)){done_.add(20);ctx.ui.fade?.(1,.05);S.black=2.6}},cam:cam([-3.35,y+1.62,-11.05],[-3.75,y+1.45,-11.3],[-5.3,y+.95,-12.5],[-5.35,y+.92,-12.5],44)}}}
 return o}
