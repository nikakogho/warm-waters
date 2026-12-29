// Carrying a dead soldier over the left shoulder: hold [E] to lift, [E] to lay him down, [F] or fire lets go at once. Both hands are taken: no weapon.
// lift and put: the ragdoll is steered along a path. carry: a fixed pose with a little swing. Afterwards the ragdoll is free again and settles by itself.
const LIFT=.55,PUT=.7,SLOW=.6,BLOCK=['jump','binoculars','throwRock','grenade','heal','place'],smooth=t=>t*t*(3-2*t),clamp=(v,a,b)=>v<a?a:v>b?b:v;
export function createCarry(ctx,P,move,view){const{THREE,bus,input,physics}=ctx,V=()=>new THREE.Vector3(),items=[],goal=new Float32Array(51),from=new Float32Array(51),lay=new Float32Array(51),mix=new Float32Array(51),b=V(),F=V(),L=V(),u=V(),w=V(),a=V(),v0=V(),sw={x:0,z:0,vx:0,vz:0};
 let cur=null,phase=null,t=0,told=false,yaw=0;
 const pelvis=(i,o)=>o.set(i.rag.p[0],i.rag.p[1],i.rag.p[2]),busy=()=>P.handsBusy||P.blocked||!P.grounded||P.sliding;
 bus.on('city:reserveRetired',({enemy})=>{
  for(let k=items.length-1;k>=0;k--)if(items[k].enemy===enemy){items[k].off?.();items.splice(k,1)}
 });
 bus.on('enemy:killed',({enemy:e})=>{const rag=e?.actor?.rag;if(!rag||items.some(i=>i.enemy===e))return;const i={enemy:e,actor:e.actor,rag,pos:e.pos.clone(),t:0,off:null,rest:false,moved:false};items.push(i);
  i.off=P.addInteractable({kind:'carry',id:e.id,pos:i.pos,radius:1.9,low:2,once:false,hold:.6,text:'Carry the body',deny:e.type==='heavy'?'Too heavy to carry':null,enabled:()=>!P.carrying&&!ctx.weapons?.aiming&&!busy()&&(rag.done||i.t>1.2),onUse:()=>lift(i)})});
 // shoulder pose, relative to the eye: s to the left, y up, z ahead. Belly on the shoulder, legs in front, head behind.
 function pose(o,i){const N=i.rag.len,k=i.rag.s,bob=P.bobAmp||0;view.eye(b);b.y+=-.11-Math.abs(Math.sin(P.bobPhase))*.03*bob;F.set(-Math.sin(yaw),0,-Math.cos(yaw));L.set(F.z,0,-F.x);const lo=P.pos.y+.08;
  const put=(n,s,y,z,h=0)=>{s+=sw.x*h;z+=sw.z*h;o[n*3]=b.x+L.x*s+F.x*z;o[n*3+1]=Math.max(lo,b.y+y);o[n*3+2]=b.z+L.z*s+F.z*z};
  const S=.31,Z=.02,hy=-.024,hz=Z+.032,ny=-.9*N[6],nz=Z-.436*N[6];put(0,S,0,Z);put(1,S,ny,nz,.2);put(2,S-.02,ny-.93*N[13],nz-.36*N[13],.5);
  for(const[q,sh,el,ha,hp,kn,ft,A,T]of[[1,3,5,7,9,11,13,14,18],[-1,4,6,8,10,12,14,15,19]]){const ss=S+q*.19*k,sy=ny+.04,sz=nz+.02;put(sh,ss,sy,sz,.2);put(el,ss,sy-N[A],sz+.02,.6);put(ha,ss-q*.03,sy-N[A]-.98*N[A+2],sz+.02+.18*N[A+2],1);
   const d=q>0?.05:0,c=S+q*.095*k,x=.80-d,y=.60+d;put(hp,c,hy,hz);put(kn,c-q*.01,hy-y*N[T],hz+x*N[T],.25);put(ft,c-q*.03,hy-y*N[T]-(y-.04)*N[T+2],hz+x*N[T]+(x+.03)*N[T+2],.6)}
  put(15,S+.1,ny+.25,nz-.2);put(16,S+.1,ny+.25-(i.rag.glen||.5),nz-.2)}
 // where to lay him: ahead of the player if there is floor for his whole length, else beside or underfoot; never through a wall or over an edge
 function floor(x,z){const h=move.motor.down(x,P.pos.y+.9,z,1.8);if(!h||Math.abs(h.face.normal.y)<.6)return null;a.set(P.pos.x,P.pos.y+1,P.pos.z);w.set(x,h.point.y+.35,z);return physics.lineOfSight(a,w)?h.point.y:null}
 function spot(i){const f=[-Math.sin(P.yaw),-Math.cos(P.yaw)],l=[f[1],-f[0]],g=i.rag.len,k=i.rag.s;let best=null;
  for(const[d,dir]of[[.85,f],[.85,l],[.85,[-l[0],-l[1]]],[0,f],[.85,[-f[0],-f[1]]]])for(const q of[l,[-l[0],-l[1]],f]){const x=P.pos.x+dir[0]*d,z=P.pos.z+dir[1]*d,y=floor(x,z);if(y==null)continue;const s=1+(floor(x+q[0]*.75,z+q[1]*.75)!=null)+(floor(x-q[0]*.85,z-q[1]*.85)!=null);if(!best||s>best.s)best={s,x,y,z,q}}
  best||={s:0,x:P.pos.x,y:P.pos.y,z:P.pos.z,q:l};u.set(best.q[0],0,best.q[1]);w.set(u.z,0,-u.x);const ux=u.x,uz=u.z,rx=w.x,rz=w.z; // face up: his right = up x head direction
  const put=(n,al,r,h=.12)=>{const x=best.x+ux*al+rx*r,z=best.z+uz*al+rz*r,y=floor(x,z);lay[n*3]=x;lay[n*3+1]=(y??best.y)+h;lay[n*3+2]=z};
  put(0,0,0);put(1,g[6],0);put(2,g[6]+g[13],0);for(const[q,sh,el,ha,hp,kn,ft,A,T]of[[1,3,5,7,9,11,13,14,18],[-1,4,6,8,10,12,14,15,19]]){const s=g[6]-.045;put(sh,s,q*.19*k);put(el,s-g[A]*.94,q*(.19*k+g[A]*.34),.07);put(ha,s-g[A]*.94-g[A+2],q*(.2*k+g[A]*.34),.07);put(hp,-.04,q*.095*k);put(kn,-.04-g[T],q*.12*k,.1);put(ft,-.04-g[T]-g[T+2],q*.15*k,.08)}
  put(15,.2,.55,.06);put(16,.2-(i.rag.glen||.5),.55,.06);return best}
 const show=i=>{i.actor.root.position.copy(P.pos);i.actor.pal.dirty=true};
 function lift(i){if(cur||busy())return;cur=i;phase='lift';t=0;yaw=P.yaw;sw.x=sw.z=sw.vx=sw.vz=0;from.set(i.rag.p);i.rag.held=true;i.rag.done=false;i.rest=false;i.moved=true;P.carrying=i.enemy;P.loadK=.2;P.sprinting=false;P.dropBinoculars?.();P.rockAim=false;ctx.ai?.liftBody?.(i.enemy);P.setHands();bus.emit('body:lift',{enemy:i.enemy,pos:P.pos})}
 function put(){if(!cur||phase!=='carry')return;if(!P.grounded)return free('drop');phase='put';t=0;from.set(cur.rag.p);spot(cur);P.loadK=.2}
 // the body is on its own again; push: extra velocity
 function free(how,push=null){const i=cur;if(!i)return;cur=phase=null;P.carrying=null;P.loadK=1;P.stoop=0;v0.set(0,0,0);if(how!=='put'){v0.set(-Math.sin(P.yaw)*.5,0,-Math.cos(P.yaw)*.5).addScaledVector(P.vel,.7);if(push)v0.add(push)}
  a.set(P.pos.x,P.pos.y+1.1,P.pos.z);i.rag.release(v0,how==='put'?null:a,P.pos.y);i.t=0;pelvis(i,b);i.actor.root.position.set(b.x,Math.min(b.y,P.pos.y),b.z);i.rag.apply();i.actor.pal.dirty=true;ctx.ai?.placeBody?.(i.enemy,b);P.setHands();if(ctx.state==='playing')P.makeNoise(how==='put'?1.5:6,'bodyfall');bus.emit('body:drop',{enemy:i.enemy,how,pos:b.clone()})}
 // he has come to rest: this is where the patrols can find him
 function rest(i){i.rest=true;pelvis(i,i.pos);if(!i.moved){ctx.ai?.placeBody?.(i.enemy,i.pos);return}
  i.actor.root.position.set(i.pos.x,i.pos.y-.1,i.pos.z);i.rag.apply();i.actor.pal.dirty=true;const q=ctx.ai?.placeBody?.(i.enemy,i.pos);if(q?.hidden&&!q.found){bus.emit('body:hidden',{enemy:i.enemy,where:q.where,pos:i.pos});if(!told){told=true;ctx.ui?.toast?.('Hidden','info')}}}
 P.putDown=put;
 bus.on('state',({state})=>{if(cur&&state!=='playing'&&state!=='paused')free('drop')});
 bus.on('explosion',({pos,radius=6})=>{if(!cur)return;const d=pos.distanceTo(P.pos);if(d>radius)return;a.copy(P.pos).sub(pos).setY(0);if(a.lengthSq()<.01)a.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw));const k=1-d/radius*.6;free('drop',a.normalize().multiplyScalar(4*k).setY(2.2*k).clone())});
 return{items,lift,put,drop:()=>free('drop'),get phase(){return phase},get item(){return cur},
  reset(){if(cur)cur.rag.held=false;cur=phase=null;items.length=0;told=false;P.carrying=null;P.loadK=1;P.stoop=0},
  // before everything else reads the keys
  before(){if(!cur||P.blocked)return;const e=input.edge;if(e.has('melee')||e.has('fire')){e.delete('melee');e.delete('fire');return free('drop')}let no=false;for(const k of BLOCK)if(e.delete(k))no=true;if(no)ctx.ui?.toast?.('Put him down first.','warn')},
  // after the camera has moved
  update(dt){for(const i of items){if(i===cur)continue;i.t+=dt;if(i.rest)continue;pelvis(i,i.pos);if(i.rag.done)rest(i)}
   if(!cur)return;const i=cur,dy=Math.atan2(Math.sin(P.yaw-yaw),Math.cos(P.yaw-yaw)),k=clamp(dy*(1-Math.exp(-16*dt)),-9,9),r0=yaw;yaw+=k;yaw=P.yaw-clamp(Math.atan2(Math.sin(P.yaw-yaw),Math.cos(P.yaw-yaw)),-.12,.12);
   const S=Math.sin(P.yaw),C=Math.cos(P.yaw),vs=-(P.vel.x*C-P.vel.z*S),vz=-(P.vel.x*S+P.vel.z*C),turn=clamp((yaw-r0)/Math.max(dt,.001),-4,4); // limbs trail behind speed and turns
   const tx=-vs*.03-turn*.025+Math.sin(P.bobPhase)*.05*(P.bobAmp||0),tz=-vz*.03;sw.vx+=((tx-sw.x)*70-sw.vx*7)*dt;sw.vz+=((tz-sw.z)*70-sw.vz*7)*dt;sw.x=clamp(sw.x+sw.vx*dt,-.16,.16);sw.z=clamp(sw.z+sw.vz*dt,-.16,.16);
   if(phase==='put'){t=Math.min(1,t+dt/PUT);const e=smooth(t);for(let n=0;n<51;n++)mix[n]=from[n]+(lay[n]-from[n])*e;P.stoop=Math.sin(t*3.14);i.rag.drive(dt,mix,.45);show(i);if(t>=1)free('put');return}
   pose(goal,i);if(phase==='lift'){t=Math.min(1,t+dt/LIFT);const e=smooth(t);for(let n=0;n<51;n++)mix[n]=from[n]+(goal[n]-from[n])*e;P.stoop=Math.cos(t*1.57);show(i);i.rag.drive(dt,mix,.3+.7*t*t);if(t>=1){phase='carry';P.loadK=SLOW;P.stoop=0}}
   else{show(i);i.rag.hold(goal)}i.actor.mesh.castShadow=false}}} // the player has no shadow, so his load has none either
