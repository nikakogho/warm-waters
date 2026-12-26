// A person on skis: motion only, no camera, keys or sound, so that soldiers can use it later. Give it `in` and call step(dt).
//   const B=new SkiBody({ground,snow,resolve}); B.place(pos,dir); B.in={steer -1..1 (+ = left), go 0..1, skate, brake 0..1, tuck, hop}; B.step(dt)
//   in.trick={flip -1 front..1 back, spin -1..1 (+ = left), grab 0|1|2} while in the air, else null; in.man: someone on the back. ev.trick={flips,spins,grab,clean,boost} at a landing
//   ground(x,z,n) -> height, writes the normal into n; snow(x,z,o) -> o.powder, o.ice 0..1; resolve(pos,air) -> {wall,normal} pushes pos out of walls
// Events of the last step() are in `ev`: {land:{v,q}, fall:{v,why}, hop, push, scrape}
import * as THREE from 'three';
import {SKI as K,STEP} from './ski-tune.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,ss=(x,a,b)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2;
export const wrap=x=>{x%=TAU;return x>Math.PI?x-TAU:x<-Math.PI?x+TAU:x};
const N=new THREE.Vector3(),F=new THREE.Vector3(),S=new THREE.Vector3();
export class SkiBody{
 constructor(env){this.env=env;this.pos=new THREE.Vector3();this.vel=new THREE.Vector3();this.n=new THREE.Vector3(0,1,0);this.in={steer:0,go:0,skate:false,brake:0,tuck:false,hop:0,load:1,trick:null,man:0};this.sn={powder:0,ice:0};this.ev={};this.place(this.pos,0)}
 place(p,dir=this.dir){this.pos.copy(p);this.vel.set(0,0,0);this.dir=dir;this.lean=0;this.held=0;this.grounded=true;this.airT=0;this.fallT=0;this.upT=0;this.grace=0;this.tuck=0;this.brake=0;this.slip=0;this.skid=0;this.lat=0;this.g=1;this.phase=0;this.wob=0;this.hop0=0;this.stopping=0;this.flip=0;this.flipV=0;this.spun=0;this.grab=0;this.grabT=0;this.grabbed=0;this.travel=dir;this.from=new THREE.Vector3().copy(p);this.top=p.y;this.pos.y=this.env.ground(p.x,p.z,this.n);return this}
 get speed(){return this.vel.length()}
 get down(){return this.fallT>0||this.upT>0}
 // mixture of the three kinds of snow under the skis
 get stuff(){const o=this.sn,q=K.snow,m=this.mixd||(this.mixd={});for(const k in q.piste)m[k]=mix(mix(q.piste[k],q.ice[k],o.ice),q.powder[k],o.powder);return m}
 step(dt){this.ev={};this.env.snow(this.pos.x,this.pos.z,this.sn);const n=Math.max(1,Math.ceil(dt/STEP-1e-6)),h=dt/n;for(let i=0;i<n;i++)this.sub(h);const v=this.vel;this.travel=Math.hypot(v.x,v.z)>.5?Math.atan2(-v.x,-v.z):this.dir;return this.ev}
 sub(h){const I=this.in,M=I.man?K.man:null,p=this.pos,v=this.vel,sf=this.stuff,T=K.turn;this.grace-=h;this.tuck+=((I.tuck?1:0)-this.tuck)*(1-Math.exp(-K.stance*h));this.brake+=(I.brake-this.brake)*(1-Math.exp(-7*h));this.wob*=Math.exp(-2.6*h);if(this.grounded&&this.flip)this.flip=Math.abs(this.flip)<.004?0:this.flip*Math.exp(-11*h);
  if(this.fallT>0)return this.tumble(h);if(this.upT>0){this.upT-=h;v.multiplyScalar(Math.exp(-6*h));this.move(h,true);return}
  let st=cl(I.steer,-1,1);const sp=v.length();
  // the lean builds; held long enough it goes past what the edges can hold
  this.held=Math.abs(st)>.85&&Math.sign(st)===Math.sign(this.lean||st)?this.held+h:0;const want=st*(Math.abs(st)>.85?mix(T.hold,1,ss(this.held,T.overT*.4,T.overT*1.5)):T.hold),rate=(want*this.lean<0||Math.abs(want)<Math.abs(this.lean)?T.back:T.lean)*(M?M.lean:1);this.lean+=cl(want-this.lean,-rate*h,rate*h);
  if(!this.grounded)return this.fly(h,st);
  this.airT=0;N.copy(this.n);F.set(-Math.sin(this.dir),0,-Math.cos(this.dir));F.addScaledVector(N,-F.dot(N)).normalize();S.crossVectors(F,N);
  // ---- turning
  const mul=mix(1,T.plough,I.brake)*(I.load<1?T.gun:1)*mix(1,T.tuck,this.tuck)*(M?M.turn:1),e=this.lean*mul,fast=ss(sp,2,T.pivotTo),carve=Math.sign(e)*Math.min(T.maxRate,T.ask*Math.abs(e)/Math.max(sp,3)),va=sp>.6?Math.atan2(-v.x,-v.z):this.dir;let sl=wrap(this.dir-va);const back=Math.abs(sl)>2.2;if(back)sl=wrap(sl+Math.PI);
  let om=mix(e*T.pivot*sf.pivot*(sp<.6?.7:1),carve,fast);if(sl*om>0)om*=1-ss(Math.abs(sl),.30,.66)*fast;let grip=sf.grip;
  const stop=I.brake>.5&&Math.abs(st)>.5&&(sp>1.6||this.stopping);if(stop&&!this.stopping)this.stopping=Math.sign(st);if(!stop||!I.brake)this.stopping=0;
  if(this.stopping){if(sp>1.2){const w=wrap(va+this.stopping*K.stop.angle-this.dir);om=cl(w*9,-K.stop.rate,K.stop.rate)}else om=0;grip*=K.stop.grip*(M?M.stop:1)}
  // edges let the tails follow slowly once the turn ends
  else if(Math.abs(st)<.1&&sp>3&&!back)om-=sl*2.4;
  this.dir=wrap(this.dir+om*h);
  // ---- forces
  v.y-=K.gravity*h;const vn=v.dot(N);v.addScaledVector(N,-vn);let vf=v.dot(F),vs=v.dot(S);const dv=Math.min(Math.abs(vs),grip*N.y*h);v.addScaledVector(S,-Math.sign(vs)*dv);const lat=dv/h;this.lat+=(lat*Math.sign(vs)-this.lat)*(1-Math.exp(-14*h));
  const sn=Math.abs(Math.sin(sl));this.slip=sl;this.skid+=((sp>1?sn*Math.min(1,lat/4):0)-this.skid)*(1-Math.exp(-16*h));
  let dec=sf.mu*K.gravity*N.y+T.cost*Math.min(lat,grip)*fast*(this.stopping?0:1),s2=v.length();dec+=s2*s2*(mix(mix(K.drag.stand,K.drag.tuck,this.tuck),K.drag.brake,this.brake)+K.powderDrag*this.sn.powder);
  if(I.brake&&!this.stopping)dec+=sf.plough*this.brake*(M?M.plough:1);const still=I.brake||!I.go&&Math.abs(N.y)>.996;
  if(vf<-.05)dec+=6.5;                                       // sliding backwards: the skier digs in
  if(s2>1e-6)v.multiplyScalar(Math.max(0,s2-dec*h)/s2);if(s2<.22&&(still||vf<0||this.stopping))v.multiplyScalar(Math.exp(-30*h));
  // ---- poles and skating
  if(I.go&&!I.brake){const A=K.pole,sk=I.skate,top=sk?A.skate:A.top,f=(sk?A.skateForce:A.force)*(I.load<1?.55:1)*(M?M.pole:1);if(sp<top){const p0=this.phase;this.phase+=h/(A.period*mix(1.15,.8,sp/top));if(this.phase>=1){this.phase-=1}if(p0>this.phase||p0===0)this.ev.push=true;if(this.phase<A.push){const up=Math.max(0,F.y)*K.gravity;v.addScaledVector(F,(f*(1-Math.pow(sp/top,2)*.9)+Math.min(up,2.6)*(sp<A.climb?1.6:.5))*h)}}else this.phase=0}else this.phase=0;
  if(I.hop>0){this.jump(I.hop);I.hop=0;return this.move(h)}
  this.move(h)}
 jump(k){const v=this.vel,vn=v.dot(this.n);if(vn<0)v.addScaledVector(this.n,-vn);v.y+=(K.hop.v+K.hop.charge*cl(k-.05,0,1))*(this.in.man?K.man.hop:1);this.take();this.ev.hop=true}
 take(){if(!this.grounded)return;this.grounded=false;this.airT=0;this.flip=this.flipV=this.spun=this.grab=this.grabT=this.grabbed=0;this.from.copy(this.pos);this.top=this.pos.y}
 // flips and spins turn the man, never his path. Let go and he finishes the turn he is in, if there is air left for it
 tricks(h){const I=this.in.trick,T=K.trick,g=k=>1-Math.exp(-k*h);if(I?.flip){this.flipV+=(I.flip*T.rate-this.flipV)*g(T.soon)}else if(this.flip){const n=this.flip/TAU,to=(Math.abs(this.flipV)>1.5?(this.flipV>0?Math.ceil(n-.3):Math.floor(n+.3)):Math.round(n))*TAU;this.flipV+=(cl((to-this.flip)*T.home,-T.rate,T.rate)-this.flipV)*g(16)}
  this.flip+=this.flipV*h;this.grab=I?.grab||0;if(this.grab){this.grabT+=h;if(this.grabT>T.need)this.grabbed=this.grab}
  if(I?.spin){const d=I.spin*T.spin*h;this.dir=wrap(this.dir+d);this.spun+=d;return true}return false}
 fly(h,st){const v=this.vel,I=this.in,A=K.air;this.airT+=h;if(I.hop>0){if(this.airT<K.hop.coyote){v.y=Math.max(v.y,0);v.y+=K.hop.v+K.hop.charge*cl(I.hop-.05,0,1);this.ev.hop=true;this.airT=K.hop.coyote}I.hop=0}
  v.y-=K.gravity*h;const s=v.length();v.multiplyScalar(1-Math.min(.5,s*K.drag.air*h));const va=Math.hypot(v.x,v.z)>1?Math.atan2(-v.x,-v.z):this.dir;if(this.tricks(h));else if(Math.abs(st)>.1)this.dir=wrap(this.dir+st*A.spin*h);else{const w=wrap(va-this.dir),d=w*(1-Math.exp(-(this.spun?K.trick.align:A.align)*h));this.dir=wrap(this.dir+d);if(this.spun)this.spun+=d}
  this.slip=wrap(this.dir-va);this.skid*=Math.exp(-8*h);this.lat*=Math.exp(-6*h);this.g*=Math.exp(-9*h);this.top=Math.max(this.top,this.pos.y);this.move(h)}
 // advance, follow the snow or leave it, meet walls
 move(h,soft=false){const p=this.pos,v=this.vel;p.addScaledVector(v,h);
  // poling nose first into a trunk: he works his way round it instead of standing there
  const c=this.env.resolve(p,!this.grounded);if(c?.wall&&this.in.go&&this.grounded&&!this.down&&v.lengthSq()<2){const n=c.normal,s=-Math.sin(this.dir)*n.z+Math.cos(this.dir)*n.x<0?-1:1;p.x+=n.z*s*.7*h;p.z-=n.x*s*.7*h}
  if(c?.wall){const d=v.x*c.normal.x+v.z*c.normal.z;if(d<0){v.x-=c.normal.x*d;v.z-=c.normal.z*d;if(-d>K.hit.fall&&!this.down)this.fall(-d,'hit');else if(-d>1){v.multiplyScalar(1-K.hit.scrape*Math.min(1,-d/K.hit.fall));this.ev.scrape=Math.max(this.ev.scrape||0,-d)}}}
  const y=this.env.ground(p.x,p.z,N),vn=v.dot(N);
  if(this.grounded){if(vn>K.absorb*h&&!soft){this.n.copy(N);if(p.y>y-.02){this.take();p.y=Math.max(p.y,y);return}}
   const hard=-vn-K.gravity*h;p.y=y;v.addScaledVector(N,-vn);this.n.copy(N);this.g+=(cl(1+(-vn/h-K.gravity*N.y)/K.gravity,0,4)-this.g)*(1-Math.exp(-22*h));if(hard>2.6&&!soft)this.land(hard,true);return}
  if(p.y<=y){const i=Math.max(0,-vn);p.y=y;this.n.copy(N);if(vn<0)v.addScaledVector(N,-vn);this.grounded=true;if(!soft)this.land(i,false)}}
 land(i,ground){const L=K.land,v=this.vel,sp=v.length(),off=sp>4?Math.abs(this.slip):0,f=mix(1,L.powder,this.sn.powder)*(this.in.man?K.man.fall:1),x=i/f,T=K.trick,tilt=ground?0:Math.abs(wrap(this.flip)),tk=ground?null:{flips:Math.round(this.flip/TAU),spins:Math.trunc((this.spun+Math.sign(this.spun)*.9)/TAU),grab:this.grabbed,held:!!this.grab};let q='clean';if(!ground){this.flip=wrap(this.flip);this.flipV=0;this.grab=0}
  if(!ground)this.last={air:this.airT,length:Math.hypot(this.pos.x-this.from.x,this.pos.z-this.from.z),drop:this.from.y-this.pos.y,height:this.top-Math.max(this.from.y,this.pos.y),impact:i};this.airT=0;
  if(this.grace<=0&&tilt>T.fallFlip){this.ev.land={v:i,q:'fall'};return this.fall(2,'flip')}
  if(this.grace<=0&&(x>L.fall||off>L.yawFall&&sp>6)){this.ev.land={v:i,q:'fall'};return this.fall(Math.max(0,x-L.fall),x>L.fall?'landing':'sideways')}
  const r=Math.max(ss(x,L.soft,L.fall),ss(off,L.yawOk,L.yawFall)*(sp>6?1:.3),ss(tilt,T.okFlip,T.fallFlip),tk?.held?.5:0);if(tk&&(tk.flips||tk.spins||tk.grab)){const n=Math.abs(tk.flips)+Math.abs(tk.spins),ok=!tk.held&&x<L.fall*.94&&off<L.yawOk&&tilt<T.okFlip;tk.clean=ok;tk.boost=0;if(ok&&sp>1){const to=Math.max(sp,Math.min(T.top,sp+Math.min(T.most,T.boost+T.more*Math.max(0,n-1+(tk.grab&&n?1:0)))));tk.boost=to-sp;v.multiplyScalar(to/sp)}this.ev.trick=tk;if(ok){if(i>.9||!ground)this.ev.land={v:i,q};if(this.last)this.last.q=q;this.g=1+Math.min(2.5,i*.35);return}}
  if(r>.02){v.multiplyScalar(1-L.keep*r);this.wob=Math.max(this.wob,r);q=x>L.rough||r>.45?'rough':'soft'}
  if(i>.9||!ground){this.ev.land={v:i,q};if(this.last&&!ground)this.last.q=q}this.g=1+Math.min(2.5,i*.35)}
 fall(v,why){if(this.grace>0&&why!=='hit'||this.down)return;this.fallT=K.fall.time+(this.in.man?K.man.up:0);this.stopping=0;this.lean=0;this.ev.fall={v,why,speed:this.vel.length()}}
 tumble(h){const v=this.vel;if(this.grounded){N.copy(this.n);v.y-=K.gravity*h;v.addScaledVector(N,-v.dot(N));const s=v.length(),d=(K.fall.slide+K.gravity*.35*N.y+this.sn.powder*3)*h;if(s>0)v.multiplyScalar(Math.max(0,s-d)/s)}else v.y-=K.gravity*h;this.lat=0;this.skid=Math.min(1,v.length()/8);this.move(h,this.grounded);this.fallT-=this.in.go||this.in.hop?h*(1+K.fall.quick):h;this.in.hop=0;
  if(this.fallT<=0){if(v.length()>5||!this.grounded){this.fallT=.12;return}this.fallT=0;this.upT=K.fall.up;this.grace=K.fall.grace+K.fall.up;
   // get up with the skis across the slope, on the side he already faced
   const n=this.n;if(n.y<.995){const a=Math.atan2(-n.x,-n.z),l=a+Math.PI/2,r=a-Math.PI/2;this.dir=Math.abs(wrap(l-this.dir))<Math.abs(wrap(r-this.dir))?wrap(l):wrap(r)}}}}
