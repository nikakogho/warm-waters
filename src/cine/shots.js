import {headlights} from './convoy.js';
// Composed shots: camera moves + staging. Marker-relative, so they survive level changes; vantage() finds a clear camera position.
import * as THREE from 'three';
import * as P from './setdress.js';import {B} from '../actors/bones.js';const CUP=[-.050,-.080,-.010]; // in the right fist
import {veraShots} from './verashots.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),ease=t=>t*t*(3-2*t),cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),io=t=>ease(cl(t)),lerp=THREE.MathUtils.lerp;
export const face=(from,to)=>Math.atan2(-(to.x-from.x),-(to.z-from.z));
export function createShots(ctx,cine,D){
 const W=ctx.world,MK=W.markers||{},A=MK.cineAnchors||{},ph=ctx.physics,gy=(x,z,from)=>D.ground(x,z,from);
 // keys: [k,pos,look,fov]
 const path=(keys)=>(t,k,pos,look,D)=>{let i=0;while(i<keys.length-2&&k>keys[i+1][0])i++;const a=keys[i],b=keys[i+1];let u=(k-a[0])/(b[0]-a[0]);u=keys.length>2?ease(cl(u)):Math.max(0,u);
  pos.lerpVectors(a[1],b[1],u);look.lerpVectors(a[2],b[2],u);D.fov=lerp(a[3],b[3],Math.min(1,u))};
 const clear=p=>{const h={};if(!ph.bvh)return 9;return ph.bvh.closestPointToPoint(p,h)?.distance??9};
 // Clear camera spot around `t`: bearing (deg, compass, from target to camera), distance, height above target; stays clear along `dolly`.
 const vantage=(t,brg,dist,h,{dolly=null,arc=150}={})=>{let best=null,bs=-1e9;for(let da=0;da<=arc;da+=10)for(const s of da?[1,-1]:[1])for(const f of[1,.8,1.25,.62])for(const dh of[0,.6,1.4]){
   const a=(brg+s*da)*Math.PI/180,p=V(t.x+Math.sin(a)*dist*f,t.y+h+dh,t.z-Math.cos(a)*dist*f),g=ph.raycast(p,V(0,-1,0),60);if(!g||p.y-g.point.y<.45)continue;
   if(!ph.lineOfSight(p,t))continue;const c=clear(p);if(c<.45)continue;let sc=-da-Math.abs(1-f)*45-dh*12+Math.min(c,1.5)*6;
   const right=V(Math.cos(a),0,Math.sin(a));for(const o of[-1.1,1.1])if(!ph.lineOfSight(p,t.clone().addScaledVector(right,o)))sc-=25;
   if(dolly&&!ph.lineOfSight(p,p.clone().add(dolly)))sc-=30;if(sc>bs){bs=sc;best=p}}
  return best||V(t.x,t.y+h+4,t.z+dist)};
 const near=(p,r=6)=>{const n=ctx.nav?.nearest?.(p,r);return n?V(n.x,n.y,n.z):p.clone()};
 // level, open ground of radius r near p (sky above, nothing in the way)
 const flat=(p,r=1.6,R=9,{y=null,score=()=>0}={})=>{let best=null,bs=-1e9;const o=V(0,0,0),d=V(0,0,0);for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++){if(a*a+b*b>R*R)continue;const n=ctx.nav?.nearest?.(o.set(p.x+a,p.y,p.z+b),1);if(!n)continue;const q=V(n.x,n.y,n.z);if(Math.abs(q.y-(y??p.y))>2.5)continue;
   let h=0,f=r;if(ph.raycast(o.set(q.x,q.y+1,q.z),d.set(0,1,0),30))continue;for(let i=0;i<8;i++){const c=Math.cos(i*.785),s=Math.sin(i*.785);d.set(c,0,s);for(const k of[.35,1.1]){const w=ph.raycast(o.set(q.x,q.y+k,q.z),d,r);if(w)f=Math.min(f,w.distance)}const g=ph.raycast(o.set(q.x+c*r,q.y+1.5,q.z+s*r),d.set(0,-1,0),6);h=Math.max(h,g?Math.abs(g.point.y-q.y):3)}
   const sc=-h*9+(f-r)*7-Math.hypot(a,b)*.35+score(q);if(sc>bs){bs=sc;best=q}}return best||near(p)};
 const walkers=(list,a,b,speed,phase=0)=>list.map((s,i)=>{const d=b.clone().sub(a).setY(0),L=d.length();d.normalize();const side=V(-d.z,0,d.x),act=D.spawn(s.type||'rifleman',s,a,Math.atan2(-d.x,-d.z));act.play?.('idle');
  return t=>{const q=cl((t*speed+phase-i*1.9)/L,0,1);const p=act.root.position;p.lerpVectors(a,b,q).addScaledVector(side,(i%2?1:-1)*.55);p.y=gy(p.x,p.z,Math.max(a.y,b.y)+2.2);act.setMove?.(q>0&&q<1?speed:0,0,false)}});
 const flag=()=>MK.flag?.pos||V(-18,-1,-22),square=()=>A.square?.look||A.square?.pos||flag();
 const steam=()=>(W.steam?.length?W.steam:[V(8,6,8),V(16,6,6),V(10,6,30)]);
 // slide sideways, but only as far as there is room
 const side=(p,r,m)=>{const h=ph.raycast(p,r,m+.6);return p.clone().addScaledVector(r,h?Math.max(0,h.distance-.6):m)};
 const S={};

 // ---- intro
 S.river={cam:path([[0,V(-150,40,-352),V(6,3,-188),40],[1,V(-118,31,-300),V(14,4,-140),37]]),enter(){D.focus=V(-10,0,-200);D.focusExt=130}};
 S.domes={enter(){const all=steam(),c=V(0,0,0);const n=all.filter(p=>Math.hypot(p.x-14,p.z-8)<26);const l=n.length?n:all;l.forEach(p=>c.add(p));c.divideScalar(l.length);this.c=c;D.focus=c;D.focusExt=40;D.steam=.75;
   const p=vantage(c.clone().add(V(0,.8,0)),302,17,2.2,{dolly:V(3,0,1.5)});this.cam=path([[0,p,c.clone().add(V(4,.8,0)),44],[1,p.clone().add(V(3.4,-.4,1.6)),c.clone().add(V(8,1.2,4)),40]]);
   // patrol: a straight visible walk across frame, between or in front of the domes
   const T=(x,z)=>V(x,gy(x,z,12),z);this.w=walkers([{type:'rifleman'},{type:'rifleman'}],T(17.2,9.6),T(23.4,11.1),.62,1.6)},update(t){this.w?.forEach(f=>f(t))},exit(){D.steam=1}};
 S.loudspeaker={enter(){const f=flag(),p=flat(A.square?A.square.pos.clone().lerp(A.square.look,.5):V(f.x+3,f.y,f.z+5),1.7,6);this.p=p;D.focus=p;D.focusExt=30;const y=.4;
   const cam=vantage(p.clone().add(V(0,1.5,0)),205,5.6,-.3);const yaw=face(p,cam)+y;const m=this.m=D.spawn('officer',{look:'belsky'},p,yaw);m.setWeaponVisible?.(false);m.play?.('idle');
   const side=V(Math.cos(face(p,cam)),0,-Math.sin(face(p,cam)));const back=p.clone().sub(cam).setY(0).normalize();const hp=p.clone().addScaledVector(side,1.55).addScaledVector(back,1.4);hp.y=gy(hp.x,hp.z,p.y+3);const horn=D.prop(P.loudspeaker());horn.position.copy(hp);horn.rotation.y=face(p,cam)+.25;
   const top=hp.clone().add(V(0,3.9,0)),g=p.clone().addScaledVector(back,5).addScaledVector(side,-2.6);g.y=gy(g.x,g.z,p.y+3);const s=D.spawn('rifleman',{},g,face(g,cam)-1);s.play?.('idle');
   const c2=cam.clone().addScaledVector(back,1.2);this.cam=path([[0,cam.clone().add(V(0,-.35,0)),top,30],[.42,cam.clone().add(V(0,-.2,0)),top.clone().lerp(p.clone().add(V(0,2,0)),.35),32],[1,c2,p.clone().add(V(0,1.42,0)).addScaledVector(side,.35),32]])},
  update(t){if(t>5.9&&!this.talk){this.talk=1;this.m.play?.('talk')}},exit(){this.talk=0}};
 S.cage={enter(){const c=(MK.cages||[])[0],p=(c?.pos||near(V(-14,1,16))).clone();D.focus=p;D.focusExt=24;for(const x of ctx.story?.civilians||[])if(x.actor?.root&&x.pos.distanceTo(p)<1.6){x.actor.root.visible=false;this.hid=x.actor.root}
   const cy=c?.yaw||0,fw0=V(-Math.sin(cy+.62),0,-Math.cos(cy+.62)),cam=p.clone().addScaledVector(fw0,1.28).add(V(0,1.02,0));p.addScaledVector(fw0,-.55);const yaw=face(p,cam);const o=D.spawn('captive',{look:'otar'},p,yaw+.35);o.setWeaponVisible?.(false);o.play?.('sit');const b=D.prop(P.bucket());b.position.copy(p);b.rotation.y=yaw+.35;
   const f=p.clone().sub(cam).setY(0).normalize(),r=V(-f.z,0,f.x);this.cam=path([[0,cam.clone().addScaledVector(r,-.22),p.clone().add(V(0,.88,0)),50],[1,cam.clone().addScaledVector(r,.16).addScaledVector(f,.25),p.clone().add(V(0,.95,0)),40]])},exit(){if(this.hid)this.hid.visible=true;this.hid=null}};
 const spawnPt=()=>MK.playerSpawn;
 S.church={enter(){const s=spawnPt(),p=flat(V(s.pos.x-4,s.pos.y,s.pos.z+2),1.1,8);D.focus=p;D.focusExt=26;const cam=vantage(p.clone().add(V(0,.8,0)),70,4.4,.05);const yaw=face(p,cam);
   const h=D.spawn('hero',{look:'tako'},p,yaw-.5);h.setWeaponVisible?.(true);h.play?.('sit');this.h=h;this.r=0;const c=D.prop(P.crate());c.position.copy(p);c.rotation.y=yaw-.5;const f=p.clone().sub(cam).setY(0).normalize(),r=V(-f.z,0,f.x);
   this.cam=path([[0,cam.clone().addScaledVector(r,.7),p.clone().add(V(0,.95,0)).addScaledVector(r,-.3),42],[1,cam.clone().addScaledVector(f,1),p.clone().add(V(0,1.1,0)),36]])},update(t){if(t>1&&!this.r){this.r=1;this.h.play?.('reload')}if(t>4.2&&this.r===1){this.r=2;this.h.play?.('talk')}}};
 // ends exactly in the player's eyes
 S.overlook={still:true,enter(s){const pl=ctx.player,sp=spawnPt(),p=pl?.pos||sp.pos,yaw=pl?.yaw??sp.yaw,e=pl?.eye?.()||p.clone().setY(p.y+1.6),f=V(-Math.sin(yaw),0,-Math.cos(yaw)),r=V(-f.z,0,f.x);this.T=s.seconds;D.focus=p.clone();D.focusExt=46;
   const h=this.h=D.spawn('hero',{look:'tako'},p,yaw);h.setWeaponVisible?.(false);h.play?.('idle');this.q=new THREE.Quaternion().setFromEuler(new THREE.Euler(pl?.pitch||0,yaw,0,'YXZ'));this.q2=new THREE.Quaternion();this.m4=new THREE.Matrix4();
   let a=e.clone().addScaledVector(f,-2.6).addScaledVector(r,.95).add(V(0,.32,0));if(!ph.lineOfSight(e,a)||clear(a)<.3){const b=e.clone().addScaledVector(f,-2.6).addScaledVector(r,-.95).add(V(0,.32,0)),hit=ph.raycast(e,a.clone().sub(e),3.2);a=ph.lineOfSight(e,b)&&clear(b)>.3?b:e.clone().lerp(a,hit?Math.max(0,hit.distance-.5)/a.distanceTo(e):1)}
   const L=flag().clone();L.y+=4;const far=e.clone().addScaledVector(f,60).lerp(L,.35),sd=Math.sign(a.clone().sub(e).dot(r))||1,mid=a.clone().lerp(e,.3).addScaledVector(r,.1*sd),by=e.clone().addScaledVector(r,.62*sd).addScaledVector(f,.02);
   this.cam=(t,k,pos,look,D)=>{const u=io((t-s.seconds*.52)/(s.seconds*.46)),d=io(t/(s.seconds*.6));pos.copy(a).lerp(mid,d*.6);if(u<.62)pos.lerp(by,io(u/.62));else pos.lerpVectors(by,e,io((u-.62)/.38));look.copy(far);this.u=u;if(this.h)this.h.root.visible=!(u>.55||u>.05&&pos.distanceTo(this.h.head?.()||e)<.34);D.fov=lerp(48,ctx.settings.fov||75,u)};
   this.quat=(t,q,look)=>{this.m4.lookAt(ctx.camera.position,look,V(0,1,0));q.setFromRotationMatrix(this.m4).slerp(this.q,io((t-s.seconds*.45)/(s.seconds*.5)))}},
  update(t){if(this.h){if(t>.8&&t<1&&!this.g){this.g=1;this.h.play?.('talk')}}},exit(){this.g=0;this.u=0}};

 // ---- outro
 S.flag={enter(s){const p=flag();D.focus=p;D.focusExt=36;const base=p.clone().add(V(0,2.4,0)),cam=vantage(base,318,8.5,-1.2),f=base.clone().sub(cam).setY(0).normalize(),r=V(-f.z,0,f.x),hp=p.clone().addScaledVector(r,.75).addScaledVector(f,-.35);hp.y=gy(hp.x,hp.z,p.y+2.2);const h=D.spawn('hero',{look:'tako'},hp,face(hp,p));h.setWeaponVisible?.(false);h.play?.('flag');h.play?.('valve');
   this.cam=path([[0,cam.clone(),p.clone().add(V(0,1.7,0)),46],[.55,cam.clone().add(V(0,-.35,0)),p.clone().add(V(0,4.6,0)),46],[1,cam.clone().add(V(0,-.45,0)).addScaledVector(f,-.4),p.clone().add(V(0,5.6,0)),42]])}};
 S.balconies={update(t){this.c?.forEach((a,i)=>{if(t>.4+i*.9&&t-(a._t||-9)>3.4){a._t=t;a.play?.(i%2?'cheer':'wave')}})},enter(){const p=flag(),b=A.balconies;const look=b?.look||p.clone().add(V(-16,6,10)),cam=b?.pos||vantage(p.clone().add(V(0,2.2,0)),70,7,1);D.focus=look;D.focusExt=36;this.c=[];const gp=V(look.x,p.y,look.z);for(let i=0;i<4;i++){const q=flat(cam.clone().lerp(gp,.55+i*.09).add(V((i%2?1:-1)*(1.6+i*.5),-1,(i%2?1:-1)*(1.6+i*.5))),.7,5,{y:cam.y-1.5,score:n=>ph.lineOfSight(cam,n.clone().add(V(0,1.2,0)))?2:-6});const a=D.spawn('civilian',{seed:31+i*7},q,face(q,p));this.c.push(a)}const d=look.clone().sub(cam).setY(0).normalize(),r=V(-d.z,0,d.x);
   this.cam=path([[0,side(cam,r,1.3),look.clone().addScaledVector(r,-2).add(V(0,1.2,0)),48],[1,side(cam,r,.6).add(V(0,.5,0)).addScaledVector(d,1.2),look.clone().addScaledVector(r,2).add(V(0,2.2,0)),42]])}};
 S.valve={enter(){const c=V(0,0,0),l=steam();let best=l[0];const f=flag();for(const q of l)if(q.distanceTo(f)<best.distanceTo(f))best=q;const p=flat(V((best.x+f.x)/2,f.y,(best.z+f.z)/2),1.3,6);this.p=p;D.focus=p;D.focusExt=30;const cam=vantage(p.clone().add(V(0,1,0)),300,3.5,.2),fw=p.clone().sub(cam).setY(0).normalize(),r=V(-fw.z,0,fw.x);
   const v=this.v=D.prop(P.valve());const vp=p.clone().addScaledVector(r,-.62);vp.y=gy(vp.x,vp.z,p.y+2);v.position.copy(vp);v.rotation.y=face(vp,p);const h=D.spawn('hero',{look:'tako'},p,face(p,vp));h.setWeaponVisible?.(false);h.play?.('valve');
   this.cam=path([[0,cam,p.clone().add(V(0,1,0)),40],[.45,cam.clone().addScaledVector(fw,.4),p.clone().add(V(0,1.05,0)),38],[1,cam.clone().add(V(0,2.2,0)).addScaledVector(fw,-.6),best.clone().add(V(0,1.5,0)).lerp(p,.35),50]])},
  update(t){const w=this.v?.userData.wheel;if(w)w.rotation.z=-ease(cl(t/3))*2.4;D.steam=1+1.6*io((t-2.6)/2.5)}};
 S.supra={enter(){const f=flag(),p=flat(V(f.x,f.y,f.z),2.2,14);D.focus=p;D.focusExt=30;const cam=vantage(p.clone().add(V(0,1.3,0)),325,5.2,.4),fw=p.clone().sub(cam).setY(0).normalize(),r=V(-fw.z,0,fw.x),yaw=face(p,cam),at=(a,b)=>{const q=p.clone().addScaledVector(r,a).addScaledVector(fw,b);q.y=gy(q.x,q.z,p.y+2.2);return q};
   const t=D.prop(P.supra());t.position.copy(at(0,0));t.rotation.y=yaw;const sp=(type,look,a,b,anim,to)=>{const q=at(a,b),x=D.spawn(type,{look},q,face(q,to||cam));x.setWeaponVisible?.(false);x.play?.(anim);return x};const mid=at(0,0);
   this.o=sp('captive','otar',.1,1.05,'toast');this.cup=D.prop(P.cup());sp('captive','zaira',-1.55,.35,'cheer',mid);sp('captive','luka',1.6,.45,'talk',mid);sp('rebel','nanuli',-.85,1.25,'idle',mid);const h=sp('hero','tako',1.05,-.95,'idle',mid);h.play?.('sit');
   const c=D.prop(P.crate());c.position.copy(at(1.05,-.95));c.rotation.y=face(at(1.05,-.95),mid);
   this.cam=path([[0,cam.clone().addScaledVector(r,-.8),p.clone().add(V(0,1.1,0)),46],[1,cam.clone().addScaledVector(r,.4).addScaledVector(fw,.8),p.clone().add(V(0,1.35,0)),40]])},
  // the cup stays upright in his fist and tips when he drinks
  update(){const o=this.o,c=this.cup;if(!o)return;c.position.set(...CUP).applyMatrix4(o.bone(B.handR));const t=o.rig.clip?o.rig.clipT:0,d=cl((t-5.3)/.5)*(1-cl((t-6.3)/.5));c.rotation.set(.9*d,o.root.rotation.y,0,'YXZ')},exit(){D.steam=1.8}};
 S.bridge={enter(){D.focus=V(-10,0,-180);D.focusExt=120;const h=this.h=D.prop(headlights());h.rotation.y=Math.atan2(.865,-.5);
   this.cam=path([[0,V(-45,3,-243),V(-30,-1.5,-267),37],[.4,V(-49,9,-222),V(-38,-1,-261),42],[1,V(-62,30,-128),V(-10,4,-300),50]])},update(t){const s=14*(1-ease(cl(t/2.6)));this.h.position.set(-48+.865*s,W.bridgeY??-3.2,-256.8-.5*s)}};

 // ---- slow menu backdrop: drifting high over the overlook, city and river beyond
 S.menu={cam(t,k,pos,look,D){const a=t*.021,s=Math.sin(a),c=Math.cos(a*.7);pos.set(-112+16*s,63+3*c,34-12*s);look.set(-52+16*s,38+2*c,-150);D.fov=48},enter(){D.focus=V(-40,20,0);D.focusExt=130}};
 if(A.menu)S.menu={cam(t,k,pos,look,D){const a=t*.02;pos.copy(A.menu.pos).add(V(9*Math.sin(a),2.5*Math.cos(a*.7),6*Math.sin(a*.8)));look.copy(A.menu.look).add(V(9*Math.sin(a*.9),0,0));D.fov=50},enter(){D.focus=A.menu.look.clone();D.focusExt=130}};
 // plain camera moves between places of the map: anchor 'at:name'; the shot data adds dolly [x,y,z] in metres, fov [from,to] and cast [{type,look,at,to,anim}]
 for(const k in A)S['at:'+k]={enter(s){const p=A[k].pos,l=A[k].look,d=V(...s.dolly||[0,0,0]),[f0,f1]=s.fov||[46,42];D.focus=l.clone();D.focusExt=60;this.cam=path([[0,p.clone(),l.clone(),f0],[1,p.clone().add(d),l.clone().addScaledVector(d,.25),f1]]);
   for(const c of s.cast||[]){const q=V(c.at[0],0,c.at[1]);q.y=gy(q.x,q.z,l.y+3);const a=D.spawn(c.type,{look:c.look,seed:c.at[0]*7|0},q,face(q,V(c.to[0],0,c.to[1])));a.setWeaponVisible?.(false);a.play?.(c.anim||'idle')}}};
 if(W.map==='vera'&&W.mats)veraShots(S,ctx,D);
 const L=(id,seconds)=>({id,seconds,lines:[]});
 Object.assign(S,ctx.world.shots?.(D));return{shots:S,fallback:{intro:[L('river',9),L('domes',9),L('church',8),L('overlook',9)],outro:[L('flag',8),L('supra',8),L('bridge',6)]}}}
