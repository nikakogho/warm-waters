// Rigid body on four suspension rays with arcade tyres. Uses the project's collision mesh only: rays for wheels, spheres for the hull.
import * as THREE from 'three';
import {CAR,STEP,TYRE,ENGINE} from './tune.js';import {balance} from './bike.js';
const V=()=>new THREE.Vector3(),{abs,min,max,sign,atan2,sin,cos,hypot,exp}=Math,cl=(v,a,b)=>v<a?a:v>b?b:v;
const ray=new THREE.Ray(),box=new THREE.Box3(),O=V(),r=V(),n=V(),pv=V(),f=V(),s=V(),F=V(),T=V(),t1=V(),t2=V(),t3=V(),cp=V(),imp=V(),dq=new THREE.Quaternion(),iq=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0);
const W=CAR.wheel,HUBS=[[-W.x,W.front],[W.x,W.front],[-W.x,W.rear],[W.x,W.rear]];
const tyre=(a,G)=>{return a<G.peak?a/G.peak*(2-a/G.peak):1-(1-G.slide)*min(1,(a-G.peak)/G.fade)};
// Load on one wheel. Standing height is the same for every vehicle; a kit's springs [stiffness, damping] only change how it moves around it.
const REST=CAR.mass*CAR.gravity/4,SAG=REST/CAR.susp.k;
export function spring(own,comp,up){const S=CAR.susp;if(!own||comp<SAG)return S.k*comp-S.c*(own?.[1]??1)*up;return REST+S.k*own[0]*(comp-SAG)-S.c*own[1]*(up>0?1.2:.85)*up}
export class Body{
 constructor(ph,profile){const kit=profile?.open?undefined:profile;this.ph=ph;this.kit=kit;this.profile=profile;this.radius=kit?.wheelRadius||W.r;this.droop=profile?.droop??SAG;
  const axle=kit?.axle,hubs=kit?HUBS.map(([x,z])=>[kit.track?Math.sign(x)*kit.track:x,Math.sign(z)*axle]):HUBS;this.mk=profile?.mass||1;this.time=this.knock=0;this.ridden=false;this.down=this.lift=0;this.pos=V();this.q=new THREE.Quaternion();this.vel=V();this.w=V();this.p0=V();this.q0=new THREE.Quaternion();this.R=V();this.U=V();this.B=V(); // right, up, back
  this.in={throttle:0,steer:0,hand:false};this.wheels=hubs.map(([x,z])=>({x,z,front:z<0,y:-.3,spin:0,rate:0,load:0,slip:0,ground:false,surface:'',air:1,leak:0,p:V()}));this.steer=0;this.hitV=0;this.hitN=V();this.dead=false;this.power=1;this.still=0;this.asleep=false;this.flipT=0;this.flips=0;this.spheres=(kit?.hull||CAR.hull).map(h=>({l:new THREE.Vector3(h[0],h[1],h[2]),c:V(),r:h[3],d:0,n:V()}));this.place(this.pos,0)}
 place(p,yaw){this.ridden=false;this.pos.copy(p);this.q.setFromAxisAngle(UP,yaw);this.vel.set(0,0,0);this.w.set(0,0,0);this.steer=this.hitV=this.flipT=this.still=this.down=this.lift=0;this.asleep=false;this.in.throttle=this.in.steer=0;this.in.hand=false;this.knock=0;for(const k of this.wheels){k.spin=k.rate=0;k.y=this.radius-CAR.ride-TYRE.drop*(1-k.air);k.slow=undefined;k.quiet=0}this.p0.copy(this.pos);this.q0.copy(this.q);this.axes()}
 axes(){this.R.set(1,0,0).applyQuaternion(this.q);this.U.set(0,1,0).applyQuaternion(this.q);this.B.set(0,0,1).applyQuaternion(this.q)}
 get yaw(){return atan2(this.B.x,this.B.z)}
 get fwd(){return -this.vel.dot(this.B)}
 get speed(){return this.vel.length()}
 get grounded(){let k=0;for(const w of this.wheels)k+=w.ground;return k}
 local(p,o){return o.copy(p).sub(this.pos).applyQuaternion(iq.copy(this.q).invert())}
 world(l,o){return o.copy(l).applyQuaternion(this.q).add(this.pos)}
 at(rr,o){return o.crossVectors(this.w,rr).add(this.vel)}
 // world inverse inertia applied to a vector
 iinv(v,o){o.copy(v).applyQuaternion(iq.copy(this.q).invert());o.x/=CAR.inertia[0];o.y/=CAR.inertia[1];o.z/=CAR.inertia[2];return o.applyQuaternion(this.q)}
 impulse(j,rr,turn=1){this.vel.addScaledVector(j,1/(CAR.mass*this.mk));this.w.addScaledVector(this.iinv(t1.crossVectors(rr,j),t2),turn/this.mk);this.wake()}
 wake(){this.asleep=false;this.still=0}
 step(h=STEP){const I=this.in,D=this.profile?.drive||CAR.drive,G=this.profile?.traction||CAR.grip,S=CAR.susp,M=CAR.mass,reach=S.len+(this.droop-SAG);this.p0.copy(this.pos);this.q0.copy(this.q);
  const idle=!I.throttle&&!I.steer;if(this.asleep){if(idle)return;this.wake()}
  this.time+=h;this.axes();const vf=this.fwd,vr=this.vel.dot(this.R),sp=hypot(vf,vr);
  // steering: narrower with speed, turns into a slide by itself a little
  const Z=this.profile?.steer||CAR.steer,mx=min(Z.max,(this.kit?2*this.kit.axle:2.32)*Z.lat/max(1,vf*vf)+Z.slack);let want=I.steer*mx;if(vf>5&&!this.dead)want-=Z.assist*cl(atan2(vr,vf),-.6,.6);want=cl(want,-Z.max,Z.max);this.steer+=cl(want-this.steer,-(I.steer?Z.rate:Z.back)*h,(I.steer?Z.rate:Z.back)*h);
  let push=0,brake=0;const th=this.dead?0:I.throttle,off=this.off&&!this.dead;
  // engine off: W lets the brakes go so that a slope can take the car, S still brakes, nothing pulls
  if(off)brake=th<0||th>0&&vf<-.6?D.brake:th>0||sp>=1.6?D.coast*ENGINE.roll:D.park;else if(th>0){if(vf<-.6)brake=D.brake;else push=min(D.accel,D.power/max(vf,1))*th*(vf>D.vmax?0:1)*this.power}else if(th<0){if(vf>.6)brake=D.brake;else push=vf<-D.rev?0:D.revAccel*th*this.power}else brake=this.dead?2.5:sp<1.6?D.park:D.coast;
  F.set(0,-CAR.gravity*M,0).addScaledVector(this.vel,-D.drag*M*sp);T.set(0,0,0);let grounded=0;const cs=cos(this.steer),sn=sin(this.steer);
  for(const k of this.wheels){r.set(k.x,W.top,k.z).applyQuaternion(this.q);O.copy(this.pos).add(r).addScaledVector(this.U,.35);ray.origin.copy(O);ray.direction.copy(this.U).negate();const g=this.ph.bvh.raycastFirst(ray,THREE.DoubleSide,0,reach+.35);k.ground=false;k.load=k.slip=0;
   if(g){n.copy(g.face.normal);if(n.dot(ray.direction)>0)n.negate();if(n.dot(this.U)<.35){k.y+=(W.top-reach+this.radius-k.y)*.1;continue}
    const low=1-k.air,comp=S.len-TYRE.drop*low-(g.distance-.35);k.p.copy(g.point);r.copy(g.point).sub(this.pos);this.at(r,pv);const up=pv.dot(this.U);// Vary travel at extension without changing the unloaded body datum or bump stop.
    const load=comp<SAG&&this.droop!==SAG?SAG+(comp-SAG)*SAG/this.droop:comp;
    let N=spring(this.profile?.springs,load,up);
    // a sudden step under the wheel: heard, and felt in the seat. slow follows the ground, so hills and braking stay silent
    k.slow??=comp;const kick=comp-k.slow;k.slow+=kick*min(1,h*12);if(kick>TYRE.knock&&this.time>k.quiet){k.quiet=this.time+.2;this.knock=max(this.knock,(kick-TYRE.knock)/TYRE.knock*.6+.2)}if(comp>S.bump)N+=S.kBump*(comp-S.bump);N=cl(N,0,S.max);k.y=W.top-S.len+comp+this.radius;k.ground=true;k.load=N;grounded++;k.surface=this.ph.surfaces[this.ph.surf[g.faceIndex]];
    F.addScaledVector(n,N);T.add(t1.crossVectors(r,t2.copy(n).multiplyScalar(N)));
    // tyre axes on the ground: f forward, s right
    f.copy(this.B).negate();if(k.front)f.multiplyScalar(cs).addScaledVector(this.R,-sn);f.addScaledVector(n,-f.dot(n)).normalize();s.crossVectors(f,n);
    const a=pv.dot(f),b=pv.dot(s),hb=I.hand&&!k.front&&!this.dead,wetGrip=1-.22*(this.wet||0),mu=(k.front?G.front:G.rear)*(G.off[k.surface]??1)*(1-low*(1-TYRE.grip))*wetGrip,cap=M*.25/h*.38;
    const slip=atan2(abs(b),max(abs(a),1.6));let fy=-sign(b)*min(mu*N*(hb?G.handbrake:1)*tyre(slip,G),abs(b)*cap);k.slip=max(slip-G.peak,hb?abs(a)*.03:0)*min(1,sp/4);
    let fx=push*M*.5*(k.front?1-D.rear:D.rear)*(1-low*(1-TYRE.drive));const br=(hb?mu*N*D.hand:brake*M*.25)+low*TYRE.drag*N;if(br)fx-=sign(a)*min(br,abs(a)*cap);
    const q=hypot(fx,fy),m=mu*N*(hb?.85:1);if(q>m){fx*=m/q;fy*=m/q}
    t3.copy(f).multiplyScalar(fx).addScaledVector(s,fy);F.add(t3);r.addScaledVector(this.U,G.roll*(CAR.ride));T.add(t1.crossVectors(r,t3));k.rate=hb?0:a/this.radius}
   else{k.slow=0;k.y+=(W.top-reach+this.radius-k.y)*.1;k.rate+=(th*30-k.rate)*h*2}k.spin+=k.rate*h}
  this.vel.addScaledVector(F,h/M);this.w.addScaledVector(this.iinv(T,t2),h);
  // damping per axis; in the air the nose follows the horizon
  const A=CAR.damp,wy=this.w.dot(this.U),wz=this.w.dot(this.B),wx=this.w.dot(this.R),ky=exp(-(grounded?this.kit?.yaw??A.yaw:A.air)*h),kr=exp(-(grounded?A.roll:A.air)*h);this.w.set(0,0,0).addScaledVector(this.U,wy*ky).addScaledVector(this.B,wz*kr).addScaledVector(this.R,wx*kr);
  if(this.kit?.bike)this.w.addScaledVector(this.B,balance(this,h,vf,wy,grounded));
  if(!grounded&&this.U.y>.2)this.w.addScaledVector(t1.crossVectors(this.U,UP),A.level*h);
  const wl=this.w.length();if(wl>7)this.w.multiplyScalar(7/wl);this.pos.addScaledVector(this.vel,h);if(wl>1e-6)this.q.premultiply(dq.setFromAxisAngle(t1.copy(this.w).normalize(),min(wl,7)*h)).normalize();
  this.axes();const rest=this.still;this.walls();if(this.down)this.still=rest; // lying on the ground is not a knock
 
  // on its side or roof and slow: back on the wheels, same heading
  this.flipT=this.U.y<.35&&this.vel.length()<2.2?this.flipT+h:0;if(this.flipT>CAR.flipTime&&!this.dead&&!this.down)this.right();
  this.still=idle&&this.vel.length()<(this.down?.3:.12)&&this.w.length()<(this.down?.5:.08)&&(grounded>2||this.dead||this.down)?this.still+h:0;if(this.still>.6){this.asleep=true;this.vel.set(0,0,0);this.w.set(0,0,0)}}
 right(){const y=this.yaw,g=this.ph.groundAt(this.pos.x,this.pos.z,this.pos.y+1);this.flips++;this.pos.y=(g?g.point.y:this.pos.y)+CAR.ride+.35;const nn=g?g.normal:UP;this.q.setFromUnitVectors(UP,nn).multiply(dq.setFromAxisAngle(UP,y));this.vel.set(0,0,0);this.w.set(0,0,0);this.flipT=0;this.axes()}
 balls(){for(const k of this.spheres){this.world(k.l,k.c);k.d=0}}
 walls(){this.balls();box.makeEmpty();for(const k of this.spheres){box.expandByPoint(t1.copy(k.c).addScalar(k.r));box.expandByPoint(t1.copy(k.c).addScalar(-k.r))}const L=this.spheres;let any=false;
  this.ph.bvh.shapecast({intersectsBounds:b=>b.intersectsBox(box),intersectsTriangle:t=>{for(const k of L){t.closestPointToPoint(k.c,cp);const d2=cp.distanceToSquared(k.c);if(d2>=k.r*k.r)continue;const d=Math.sqrt(d2),p=k.r-d;if(p<=k.d)continue;k.d=p;any=true;if(d>1e-5)k.n.copy(k.c).sub(cp).divideScalar(d);else{t.getNormal(k.n);if(k.n.dot(this.vel)>0)k.n.negate()}}return false}});
  if(this.ph.tankHull?.walls(this.pos,L))any=true;
  if(!any)return;L.forEach(k=>k.o=k.d);const done=imp.set(0,0,0);
  for(const k of[...L].sort((a,b)=>b.d-a.d)){if(k.d<=0)continue;const left=k.d-done.dot(k.n);if(left>0){this.pos.addScaledVector(k.n,left);done.addScaledVector(k.n,left)}r.copy(k.c).addScaledVector(k.n,-k.r).sub(this.pos);this.bump(k.n,r,null)}}
 // one contact: stop the approach, scrape along it. other = second body or null for the world
 bump(nn,rr,o,ro){this.at(rr,pv);if(o)pv.sub(o.at(ro,t3));const vn=pv.dot(nn);if(vn>=0)return 0;const turn=CAR.body.spin;
  const K=(b,x)=>1/(CAR.mass*b.mk)+turn/b.mk*t2.crossVectors(b.iinv(t1.crossVectors(x,nn),t3),x).dot(nn);const k=K(this,rr)+(o?K(o,ro):0),j=-(1+(vn<-2?CAR.body.bounce:0))*vn/k;
  const jv=new THREE.Vector3().copy(nn).multiplyScalar(j);s.copy(pv).addScaledVector(nn,-vn);const vt=s.length();if(vt>1e-3)jv.addScaledVector(s,-min(CAR.body.rub*j,vt*CAR.mass*min(this.mk,o?o.mk:1)*.3)/vt);
  this.impulse(jv,rr,turn);if(o)o.impulse(jv.negate(),ro,turn);if(-vn>this.hitV){this.hitV=-vn;this.hitN.copy(nn)}if(o&&-vn>o.hitV){o.hitV=-vn;o.hitN.copy(nn).negate()}return -vn}
 // interpolated pose for drawing
 pose(k,p,q){p.lerpVectors(this.p0,this.pos,k);q.slerpQuaternions(this.q0,this.q,k)}}
export function collide(a,b){const reach=(a.kit?.extents[1]||2)+(b.kit?.extents[1]||2)+1;if(a.pos.distanceToSquared(b.pos)>Math.max(36,reach*reach))return 0;if(a.asleep&&b.asleep)return 0;a.balls();b.balls();let hit=0;const nn=V(),ra=V(),rb=V();
 for(const x of a.spheres)for(const y of b.spheres){nn.copy(x.c).sub(y.c);const d=nn.length(),R=x.r+y.r;if(d>=R||d<1e-4)continue;nn.divideScalar(d);const p=(R-d)*.5;a.pos.addScaledVector(nn,p);b.pos.addScaledVector(nn,-p);for(const q of a.spheres)q.c.addScaledVector(nn,p);for(const q of b.spheres)q.c.addScaledVector(nn,-p);
  ra.copy(x.c).addScaledVector(nn,-x.r).sub(a.pos);rb.copy(y.c).addScaledVector(nn,y.r).sub(b.pos);hit=max(hit,a.bump(nn,ra,b,rb));a.wake();b.wake()}return hit}
