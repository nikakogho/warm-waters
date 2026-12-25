// Game-feel camera. Offsets are applied only around the render call, so gameplay code never sees them.
import * as THREE from 'three';
const n1=(t,s)=>Math.sin(t*1.0+s)*.5+Math.sin(t*2.3+s*1.7)*.3+Math.sin(t*4.1+s*.6)*.2,clamp=THREE.MathUtils.clamp,ease=t=>t*t*(3-2*t);
export function createCamFx(ctx){
 const cam=ctx.camera,sp=new THREE.Vector3(),sq=new THREE.Quaternion(),q=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ'),o=new THREE.Vector3(),d=new THREE.Vector3();let fov=0;
 let shakes=[],kp=0,kv=0,ky=0,kyv=0,kr=0,krv=0,punch=0,punchT=0,punchD=1,t=0,slow=null,dead=null;
 const F={
  shake(a=.3,s=.4){shakes.push({a:Math.min(a,1.5),s,t:0});if(shakes.length>6)shakes.shift()},
  kick(p=.02,y=0,r=0){kv+=p*22;kyv+=y*22;krv+=r*22},
  focus(k=.1,s=.5){punch=k;punchT=punchD=s},
  // eases into slow motion, holds, eases back out. Real seconds.
  slowmo(scale=.3,seconds=1.2){slow={s:scale,d:seconds,t:0}},
  reset(){shakes=[];kp=kv=ky=kyv=kr=krv=punch=punchT=0;dead=null;if(slow){slow=null}ctx.timeScale=1},
  update(raw){t+=raw;const h=Math.min(raw,.033);
   for(const s of shakes)s.t+=raw;if(shakes.length&&shakes[0].t>shakes[0].s)shakes.shift();
   const spr=(x,v)=>v+(-190*x-17*v)*h;kv=spr(kp,kv);kp+=kv*h;kyv=spr(ky,kyv);ky+=kyv*h;krv=spr(kr,krv);kr+=krv*h;punchT=Math.max(0,punchT-raw);
   if(slow&&ctx.state!=='paused'){slow.t+=raw;const k=slow.t/slow.d;if(k>=1||!['playing','dead'].includes(ctx.state)){slow=null;ctx.timeScale=1}else ctx.timeScale=THREE.MathUtils.lerp(1,slow.s,k<.08?ease(k/.08):k>.65?ease(1-(k-.65)/.35):1)}},
  // Death: knees, then the shoulder hits the stones; look drifts toward the shooter.
  die(from){cam.getWorldPosition(o);d.set(0,0,0);if(from)d.copy(from.isVector3?from:from.pos||o).sub(o).setY(0);e.setFromQuaternion(cam.quaternion);
   let turn=0;if(d.lengthSq()>.1)turn=clamp(Math.atan2(Math.sin(Math.atan2(-d.x,-d.z)-e.y),Math.cos(Math.atan2(-d.x,-d.z)-e.y)),-.7,.7);
   const g=ctx.physics.raycast?.(o,new THREE.Vector3(0,-1,0),6),side=new THREE.Vector3(Math.cos(e.y),0,-Math.sin(e.y));let sg=1;const free=s=>ctx.physics.raycast?.(o,side.clone().multiplyScalar(s),1.2)?.distance??1.2;if(free(-1)>free(1)+.1)sg=-1;
   dead={t:0,p:o.clone(),y:e.y,x:e.x,z:e.z,turn,g:g?g.point.y:o.y-1.6,side:side.multiplyScalar(sg),sg,reach:Math.max(0,Math.min(.45,free(sg)-.35))};F.slowmo(.35,2.2)},
  deathCam(raw){if(!dead)return;dead.t+=raw;const T=dead.t,k=ease(clamp(T/.45,0,1)),m=clamp((T-.35)/.55,0,1),f=m*m,b=T>.9?Math.exp(-(T-.9)*5)*Math.sin((T-.9)*16)*.03:0;
   const h0=dead.p.y-dead.g,h=THREE.MathUtils.lerp(THREE.MathUtils.lerp(h0,h0*.62,k),.28,f)+b;
   cam.position.copy(dead.p).addScaledVector(dead.side,dead.reach*f);cam.position.y=dead.g+Math.max(.24,h);
   cam.rotation.set(THREE.MathUtils.lerp(dead.x,.10,ease(clamp(T/.9,0,1)))-.25*k*(1-f),dead.y+dead.turn*ease(clamp(T/1.6,0,1)),-dead.sg*(1.18*f+.12*k*(1-f))+Math.sin(T*.5)*.01)},
  clearDeath(){dead=null},get dying(){return!!dead},
  apply(){sp.copy(cam.position);sq.copy(cam.quaternion);fov=cam.fov;let a=0;for(const s of shakes)a+=s.a*(1-s.t/s.s)**2;a=Math.min(a,1.6);
   const w=t*24,p=punchT>0?punch*ease(punchT/punchD):0;
   if(a>.0005||Math.abs(kp)+Math.abs(ky)+Math.abs(kr)>1e-5||p){e.set(kp+n1(w,1)*a*.035,ky+n1(w*1.1,5)*a*.03,kr+n1(w*.9,9)*a*.045);cam.quaternion.multiply(q.setFromEuler(e));
    o.set(n1(w,12)*a*.05,n1(w*1.2,15)*a*.05,0).applyQuaternion(cam.quaternion);cam.position.add(o);if(p){cam.fov=fov*(1-p);cam.updateProjectionMatrix()}}},
  restore(){cam.position.copy(sp);cam.quaternion.copy(sq);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}}};
 return F}
