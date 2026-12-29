// First-person camera: look, eye height smoothing, bob, landing dip, lean and peek, roll, FOV, death fall.
const clamp=(v,a,b)=>v<a?a:v>b?b:v,damp=(k,dt)=>1-Math.exp(-k*dt),TAU=Math.PI*2;
export const angDiff=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
export function createView(ctx,P,move){
 const{THREE,camera,input,physics,settings}=ctx,a=new THREE.Vector3(),b=new THREE.Vector3(),right=new THREE.Vector3(),f=new THREE.Vector3(),eye=new THREE.Vector3(),fq=new THREE.Quaternion();
 let eyeH=1.62,dip=0,dipV=0,roll=0,lean=0,peek=0,leanT=0,want=0,wantPeek=0,fovNow=0,rec=0,recY=0,punchP=0,punchR=0,deadT=0,bobX=0,bobY=0,amp=0;
 const V={
  reset(){eyeH=1.62;dip=dipV=roll=lean=peek=want=wantPeek=rec=recY=punchP=punchR=deadT=amp=0;fovNow=0;P.lean=0;P.stepOffset=0;P.cam=null;P.bobPhase=0;V.apply(0)},
  eyeHeight:()=>eyeH+peek,
  eye(out){return out.set(P.pos.x+right.x*lean*.42,P.pos.y+eyeH+peek+P.stepOffset,P.pos.z+right.z*lean*.42)},
  recoil(p,y){P.pitch=clamp(P.pitch+p,-1.52,1.52);P.yaw+=y;rec+=p*.55;recY+=y*.4},
  punch(p,r){punchP+=p;punchR+=r},
  look(dt){const base=settings.fov||75,z=Math.tan(camera.fov*Math.PI/360)/Math.tan(base*Math.PI/360),aiming=ctx.weapons?.aiming&&!P.binoculars,s=.0022*(settings.sensitivity??1)*(z<.98?z*(settings.aimSensitivity??1)*.95:1)*(aiming&&z>.98?.75:1);
   const dy=input.dy*s*(settings.invertY?-1:1);if(P.blocked)return;P.yaw-=input.dx*s;P.pitch=clamp(P.pitch-dy,-1.52,1.52);
   // recoil settles unless the player already pulled it down
   if(rec>0){if(dy>0)rec=Math.max(0,rec-dy);const k=rec*damp(9,dt);rec-=k;P.pitch-=k}const ky=recY*damp(9,dt);recY-=ky;P.yaw-=ky;
   // hanging: keep the view within reach of the hold
   if(P.mode==='climb'){const d=angDiff(P.yaw,P.faceYaw);if(Math.abs(d)>1.9)P.yaw=P.faceYaw+Math.sign(d)*1.9}},
  update(dt){
   if(P.landDip>0){dipV-=P.landDip*3.1;P.landDip=0}dipV+=(-dip*150-dipV*17)*dt;dip=clamp(dip+dipV*dt,-.42,.1);
   // Tuck knees over the lip so the eyes follow a shallower arc than the feet.
   const tuck=move.hold?1.21-(move.hold.vault?.45:.29)*Math.sin(P.mantleT*Math.PI):1.25;
   const sk=P.ski?.active?P.ski.cam:null,th=sk?sk.eye:P.sliding?.72:P.mode==='mantle'?tuck:(P.crouched?1.0:1.62)-(sk?0:P.stoop||0)*(P.crouched?.25:.6),wade=P.inWater&&P.grounded?-.32:0;eyeH+=(th+wade-eyeH)*damp(P.sliding?16:11,dt);
   P.stepOffset*=Math.exp(-13*dt);if(Math.abs(P.stepOffset)<.0005)P.stepOffset=0;
   f.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));right.set(-f.z,0,f.x);
   // cover lean / pop-up while aiming next to something solid
   leanT-=dt;if(leanT<=0){leanT=.1;want=0;wantPeek=0;if(ctx.weapons?.aiming&&!P.binoculars&&P.mode==='walk'&&P.speed<3.4&&!P.blocked){a.set(P.pos.x,P.pos.y+eyeH-(P.crouched?.22:0),P.pos.z);
     if(physics.raycast(a,f,1.15)){a.y=P.pos.y+eyeH;if(P.crouched&&eyeH<1.2){b.copy(a);b.y=P.pos.y+1.5;if(!physics.raycast(b,f,1.6)&&!move.motor.ph.raycast(a,b.clone().sub(a),.65))wantPeek=.48}
      if(!wantPeek)for(const s of[1,-1]){b.copy(right).multiplyScalar(s);if(physics.raycast(a,b,.72))continue;b.multiplyScalar(.62).add(a);if(!physics.raycast(b,f,1.6)){want=s;break}}}}}
   lean+=(want-lean)*damp(9,dt);peek+=(wantPeek-peek)*damp(9,dt);if(Math.abs(lean)<.002&&!want)lean=0;P.lean=lean;
   // bob is driven by distance (phase advanced with the footsteps) so feet and head agree
   const bobOn=settings.headBob===false?0:1,ta=P.grounded&&!P.sliding&&P.mode==='walk'?clamp(P.speed/7.3,0,1)*(ctx.weapons?.aiming?.25:1)*(P.binoculars?.15:1):0;amp+=(ta-amp)*damp(8,dt);P.bobAmp=amp;
   bobY=-Math.abs(Math.sin(P.bobPhase))*.062*amp*bobOn+.02*amp*bobOn;bobX=Math.cos(P.bobPhase)*.034*amp*bobOn;
   const strafe=P.mode==='walk'?(P.vel.x*right.x+P.vel.z*right.z):0,tr=-strafe*.0032-lean*.13+(P.sliding?-.055:0)+(P.mode==='zip'?Math.sin(ctx.time*2.1)*.03:0)+(P.mode==='mantle'?Math.sin(P.mantleT*3.14)*.05:0);if(sk)roll=sk.roll;else{const bank=P.flight?.active?P.flight.bank*(settings.reduceMotion?.04:.26):0;roll+=(tr+bank-roll)*damp(9,dt)}
   punchP*=Math.exp(-8*dt);punchR*=Math.exp(-7*dt);
   V.apply(dt)},
  apply(dt){if(P.cam){camera.position.copy(P.cam.pos);camera.rotation.set(P.cam.pitch,P.cam.yaw,P.cam.roll)}
   else{V.eye(eye);if(lean||peek){a.set(P.pos.x,P.pos.y+eyeH,P.pos.z);b.copy(eye).sub(a);const l=b.length();if(l>.05){const h=physics.raycast(a,b,l+.15);if(h)eye.copy(a).addScaledVector(b,Math.max(0,h.distance-.15)/l)}}
    const sk=P.ski?.active?P.ski.cam:null,sx=sk?sk.x:0;camera.position.set(eye.x+right.x*(bobX+sx),eye.y+bobY+dip+(sk?sk.y:0),eye.z+right.z*(bobX+sx));camera.rotation.set(clamp(P.pitch+(sk?sk.pitch:0)+punchP+dip*.12-(P.mode==='mantle'?Math.sin(P.mantleT*3.14)*.1:0),-1.55,1.55),P.yaw,roll+punchR+bobX*.12);if(sk?.flip){const c=Math.cos(sk.axis),s=Math.sin(sk.axis);b.set(c,0,-s);fq.setFromAxisAngle(b,sk.flip);camera.quaternion.premultiply(fq);a.set(P.pos.x,P.pos.y+sk.pivot,P.pos.z);camera.position.sub(a).applyQuaternion(fq).add(a)}}
   // FOV
   const base=settings.fov||75,w=ctx.weapons;let zoom=1,kick=0;if(P.cam?.zoom)zoom=P.cam.zoom;else if(P.binoculars)zoom=P.binocZoom;else if(w?.aiming)zoom=typeof w.zoom==='number'&&w.zoom>0?w.zoom:w.scope?4:1.3;else{if(P.sprinting)kick=5;if(P.sliding)kick=9;if(P.mode==='flight')kick=P.flight.chute?2:9;if(P.mode==='zip')kick=Math.min(14,(P.zipV||0));if(P.ski?.active)kick=P.ski.cam.kick;if(!P.grounded&&P.vel.y<-9)kick=Math.max(kick,Math.min(10,(-P.vel.y-9)*.9))}
   if(settings.reduceMotion)kick*=.25;const t=2*Math.atan(Math.tan((base+kick)*Math.PI/360)/zoom)*180/Math.PI;fovNow=fovNow&&dt?fovNow+(t-fovNow)*damp(zoom>1?14:8,dt):t;
   if(Math.abs(camera.fov-fovNow)>.01){camera.fov=fovNow;camera.updateProjectionMatrix()}},
  dead(dt){deadT+=dt;const t=clamp(deadT/.9,0,1),e=t<1?t*t*(2.2-1.2*t):1;const s=P.mode==='walk'?move.motor.support(P.pos,.5,30):null;if(s?.hit)P.pos.y+=(s.y-P.pos.y)*damp(9,dt);const h=eyeH+(.24-eyeH)*Math.min(1,e);
   camera.position.set(P.pos.x,P.pos.y+h,P.pos.z);camera.rotation.set(P.pitch*(1-e)+.12*e,P.yaw,.95*e+Math.sin(Math.min(1,deadT)*9)*.03*(1-t));const b=settings.fov||75;if(Math.abs(camera.fov-b)>.05){camera.fov+=(b-camera.fov)*damp(8,dt);camera.updateProjectionMatrix()}}};
 return V}
