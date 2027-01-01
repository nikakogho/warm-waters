// Lightweight Verlet ragdoll: 15 body particles + 2 for the dropped weapon. Settles on slopes and stairs, then sleeps for good.
import {Vector3} from 'three';import {B,OFF} from './bones.js';import {qBasis,qLimb,qMul,qEuler,qSlerp,rot} from './vmath.js';
const{sin,cos,sqrt,max,min,abs,hypot,random}=Math;
// 0 pelvis 1 neck 2 head 3 shR 4 shL 5 elR 6 elL 7 haR 8 haL 9 hipR 10 hipL 11 knR 12 knL 13 ftR 14 ftL 15 gun 16 gunTip
const N=17,SRC=[B.hips,B.neck,B.head,B.armR,B.armL,B.foreR,B.foreL,B.handR,B.handL,B.thighR,B.thighL,B.shinR,B.shinL,B.footR,B.footL];
const R=[.115,.10,.115,.085,.085,.05,.05,.045,.045,.10,.10,.065,.065,.055,.055,.035,.03],W=[.5,.8,1,1,1,1.6,1.6,2,2,.6,.6,1.1,1.1,1.6,1.6,1,1]; // inverse masses
const LINK=[[0,9,1],[0,10,1],[9,10,1],[3,4,1],[1,3,1],[1,4,1],[0,1,.8],[9,3,.45],[10,4,.45],[9,4,.4],[10,3,.4],[0,3,.4],[0,4,.4],[1,2,1],[3,5,1],[4,6,1],[5,7,1],[6,8,1],[9,11,1],[10,12,1],[11,13,1],[12,14,1]];
const MIN=[[2,3,.19],[2,4,.19],[2,0,.52],[7,0,.17],[8,0,.17],[7,1,.20],[8,1,.20],[11,12,.17],[13,14,.15],[9,13,.36],[10,14,.36],[3,7,.22],[4,8,.22],[5,0,.24],[6,0,.24],[11,1,.40],[12,1,.40],[7,8,.12]];
const o=new Vector3(),d=new Vector3(),down=new Vector3(0,-1,0),tq=new Float32Array(16);
export class Ragdoll{
 constructor(actor,physics,info){this.start(actor,physics,info)}
 // also run again when a man who was held upright is let go: the same body, from the pose he is in now (Actor.die, `hold`)
 start(actor,physics,info){this.a=actor;this.ph=physics;const rig=actor.rig,s=this.s=actor.scale,p=this.p=new Float32Array(N*3),q=this.q=new Float32Array(N*3);this.gy=new Float32Array(N).fill(-1e9);this.gn=new Float32Array(N*3);this.hit=new Uint8Array(N);this.t=0;this.acc=0;this.still=0;this.done=false;this.turn=0;this.n=rig.gun&&rig.weaponVis?17:15;
  const v=new Vector3();for(let i=0;i<15;i++){actor.world(SRC[i],0,i===2?.09:0,0,v);p[i*3]=v.x;p[i*3+1]=v.y;p[i*3+2]=v.z}if(this.n>15){actor.world(B.weapon,0,.02,.0,v);p.set([v.x,v.y,v.z],45);actor.world(B.weapon,0,.05,rig.gun.muzzle[2]*.8,v);p.set([v.x,v.y,v.z],48);rig.freeGun=true}
  this.len=LINK.map(([a,b])=>hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]));this.glen=this.n>15?hypot(p[45]-p[48],p[46]-p[49],p[47]-p[50]):0;
  // body lengths come from the skeleton, not from the clamped pose
  for(let i=0;i<15;i++){const g=physics.raycast(o.set(p[i*3],p[i*3+1]+.6,p[i*3+2]),down,4);this.gy[i]=g?g.point.y:actor.root.position.y;const n=g&&g.normal.y>.4?g.normal:null;this.gn.set(n?[n.x,n.y,n.z]:[0,1,0],i*3)}for(let i=15;i<17;i++){this.gy[i]=this.gy[7];this.gn.set([0,1,0],i*3)}
  // initial velocity: walking speed + bullet push, stronger near the wound; knees and spine give way unevenly for variety
  const yaw=actor.root.rotation.y,S=sin(yaw),K=cos(yaw),bx=(rig.vx*K+rig.vz*S)*s,bz=(-rig.vx*S+rig.vz*K)*s;let dx=info.dir?.x??S,dy=info.dir?.y??0,dz=info.dir?.z??K;const l=hypot(dx,dz)||1;dx/=l;dz/=l;
  const boom=/explos|gren|molot/.test(info.weapon||'')||info.explosion,td=info.takedown||info.weapon==='takedown',P=(info.drop?1.6:td?.72:boom?4.2:1.25)*(info.power||1)*(.85+random()*.4),part=info.part,sx=-dz,sz=dx,side=(random()-.5)*(td?.3:1.3),tw=(random()-.5)*(td?.4:1.6);
  const wt=[.55,1,part==='head'?2.3:1.05,1,1,.9,.9,.6,.6,.4,.4,part==='legs'?-.7:.05,part==='legs'?-.7:.05,part==='legs'?-1:-.1,part==='legs'?-1:-.1,.7,.5],h=1/60;
  for(let i=0;i<this.n;i++){const k=P*(wt[i]),sg=[0,0,0,1,-1,1,-1,1,-1,.5,-.5,.3,-.3,0,0,0,0][i]*tw,hi=(p[i*3+1]-this.gy[i])/1.5;let vx=bx+dx*k+sx*side*hi+S*0-dx*0+(-S*-sg),vz=bz+dz*k+sz*side*hi+(-K*sg),vy=(boom?1.5+random():td?-.2:.15)*(i<9?1:.6);
   // A grabbed shoulder goes down before the hips. The feet stay planted as the knees fold.
   if(td&&i<15){
    const shoulder=i===3||i===4,upper=i>0&&i<=8;
    vy-=upper?(info.drop?3.6:1.15)*(shoulder?1.25:1):.25;
    if(i===13||i===14){vx*=.12;vz*=.12}
    if(i===3||i===5){vx+=sx*.55;vz+=sz*.55}
   }
   if(!boom){if(i===11)vx+=(-S)*(1.1+random()),vz+=(-K)*(1.1+random());if(i===12)vx+=(-S)*(.6+random()),vz+=(-K)*(.6+random())}if(i>14){vx=bx*.6+dx*.4+(random()-.5)*1.2;vz=bz*.6+dz*.4+(random()-.5)*1.2;vy=.7}
   q[i*3]=p[i*3]-vx*h;q[i*3+1]=p[i*3+1]-vy*h;q[i*3+2]=p[i*3+2]-vz*h}
  this.roll=random()<.5?-1:1;this.gr=0;this.fx=-S;this.fz=-K}
 step(h){const p=this.p,q=this.q,n=this.n,s=this.s;let mx=0;const g=-9.8*h*h,early=max(0,1-this.t/.45);
  for(let i=0;i<n*3;i+=3){const c=this.hit[i/3],dr=c?.90:.992;for(let k=0;k<3;k++){const x=p[i+k],v=(x-q[i+k])*dr;q[i+k]=x;p[i+k]=x+v+(k===1?g*(i<9*3&&i<45?1-.35*early:1):0);mx=max(mx,abs(v))}}
  const con=(a,b,L,st,mode)=>{const A=a*3,C=b*3,x=p[C]-p[A],y=p[C+1]-p[A+1],z=p[C+2]-p[A+2],D=sqrt(x*x+y*y+z*z)||1e-4;if(mode&&D>=L)return;const wa=W[a],wb=W[b],k=(D-L)/D/(wa+wb)*st;p[A]+=x*k*wa;p[A+1]+=y*k*wa;p[A+2]+=z*k*wa;p[C]-=x*k*wb;p[C+1]-=y*k*wb;p[C+2]-=z*k*wb};
  let on=0;for(let i=0;i<15;i++)on+=this.hit[i];const stick=this.t>1&&on>7; // lying, not hanging by an arm
  for(let it=0;it<7;it++){for(let i=0;i<LINK.length;i++)con(LINK[i][0],LINK[i][1],this.len[i],LINK[i][2],0);for(const m of MIN)con(m[0],m[1],m[2]*s,.5,1);if(n>15)con(15,16,this.glen,1,0);if(it%3===0)this.joints();
   for(let i=0;i<n;i++){const j=i*3,nx=this.gn[j],ny=this.gn[j+1],nz=this.gn[j+2],e=(p[j+1]-this.gy[i])*ny-R[i]*s;if(e<0){p[j]-=nx*e;p[j+1]-=ny*e;p[j+2]-=nz*e;this.hit[i]=1;if(it===6&&stick&&hypot(p[j]-q[j],p[j+2]-q[j+2])<.003){p[j]=q[j];p[j+2]=q[j+2];q[j+1]=p[j+1]-(p[j+1]-q[j+1])*.1}else if(it===6){const f=i>14?.4:.55;q[j]+=(p[j]-q[j])*f;q[j+2]+=(p[j+2]-q[j+2])*f;const vy=p[j+1]-q[j+1];q[j+1]=p[j+1]-vy*.1}}else if(it===0&&e>.03)this.hit[i]=0}}
  // (slow contacts stick: static friction, or he would creep down every slope)
  // refresh ground / wall probes for a few particles per step
  for(let c=0;c<4;c++){const i=this.turn=(this.turn+1)%n,j=i*3,r=this.ph.raycast(o.set(p[j],p[j+1]+(p[j+1]-this.gy[i]>.6?.1:.45),p[j+2]),down,60);if(r){this.gy[i]=r.point.y-((r.normal.x||0)*0);if(r.normal.y>.4){this.gn[j]=r.normal.x;this.gn[j+1]=r.normal.y;this.gn[j+2]=r.normal.z}else{this.gn[j]=0;this.gn[j+1]=1;this.gn[j+2]=0}}
   if(i&&i<15){const root=i===1||i===2||i===3||i===4||i===9||i===10?0:i<9?1:0,k=root*3;d.set(p[j]-p[k],p[j+1]-p[k+1],p[j+2]-p[k+2]);const L=d.length();if(L>.05){const w=this.ph.raycast(o.set(p[k],p[k+1],p[k+2]),d,L+R[i]*s*.8);if(w&&w.normal.y<.55){const back=w.point,nn=w.normal,rr=R[i]*s;p[j]=back.x+nn.x*rr;p[j+2]=back.z+nn.z*rr;if(i<3)p[j+1]=max(p[j+1],back.y);q[j]=p[j];q[j+2]=p[j+2]}}}}
  if(this.g0){const g=this.g0,w=this.ph.raycast(o.set(g[0],g[1],g[2]),d.set(p[0]-g[0],p[1]-g[1],p[2]-g[2]),d.length()+.08);if(w&&w.normal.y<.55&&w.normal.y>-.55){p[0]=q[0]=g[0];p[2]=q[2]=g[2];g[1]=p[1]}else{g[0]=p[0];g[1]=p[1];g[2]=p[2]}}
  if(this.t<.1){const w=this.ph.raycast(o.set(this.a.root.position.x,p[1],this.a.root.position.z),d.set(p[0]-this.a.root.position.x,0,p[2]-this.a.root.position.z),.5);if(w){p[0]=q[0]=this.a.root.position.x;p[2]=q[2]=this.a.root.position.z}}
  return mx}
 // knees bend forward, elbows bend back
 joints(){const p=this.p,s=this.s;const ux=p[3]-p[0],uy=p[4]-p[1],uz=p[5]-p[2],rx=p[27]-p[30],ry=p[28]-p[31],rz=p[29]-p[32];let fx=uy*rz-uz*ry,fy=uz*rx-ux*rz,fz=ux*ry-uy*rx,l=hypot(fx,fy,fz)||1;fx/=l;fy/=l;fz/=l; // up x right = forward(-z)
  this.f=[fx,fy,fz];for(const[a,b,c,sg]of[[9,11,13,1],[10,12,14,1],[3,5,7,-1],[4,6,8,-1]]){const e=((p[b*3]-(p[a*3]+p[c*3])*.5)*fx+(p[b*3+1]-(p[a*3+1]+p[c*3+1])*.5)*fy+(p[b*3+2]-(p[a*3+2]+p[c*3+2])*.5)*fz)*sg;const m=sg>0?.02:-.02;if(e<m){const k=(m-e)*.5*sg;p[b*3]+=fx*k;p[b*3+1]+=fy*k;p[b*3+2]+=fz*k;for(const c2 of[a,c]){p[c2*3]-=fx*k*.35;p[c2*3+1]-=fy*k*.35;p[c2*3+2]-=fz*k*.35}}
   if(sg>0){const back=(p[b*3]-p[a*3])*fx+(p[b*3+1]-p[a*3+1])*fy+(p[b*3+2]-p[a*3+2])*fz;if(back<-.12*s){const k=(-.12*s-back)*.4;p[b*3]+=fx*k;p[b*3+1]+=fy*k;p[b*3+2]+=fz*k}}}}
 // carried by the player: hold = fixed pose, drive = physics pulled towards a pose, release = free again, keeping clear of walls seen from `eye`
 hold(g){this.p.set(g);this.q.set(g);this.gy.fill(-1e6);this.apply()}
 drive(dt,g,w){const p=this.p,q=this.q;this.g0=null;this.acc=min(this.acc+dt,.1);let n=0;while(this.acc>=1/60){this.acc-=1/60;this.step(1/60);for(let i=0;i<this.n*3;i++){p[i]+=(g[i]-p[i])*w;q[i]=p[i]}n++}if(n)this.apply()}
 release(v,eye,floor){const p=this.p,q=this.q,h=1/60;this.held=this.done=false;this.still=this.acc=this.ct=0;this.cp=null;this.t=.5;this.hit.fill(0);for(let i=0;i<this.n;i++){const j=i*3;if(eye){d.set(p[j]-eye.x,p[j+1]-eye.y,p[j+2]-eye.z);const L=d.length(),w=L>.05&&this.ph.raycast(eye,d,L+.08);if(w){const k=max(0,w.distance-.1)/L;p[j]=eye.x+(p[j]-eye.x)*k;p[j+1]=eye.y+(p[j+1]-eye.y)*k;p[j+2]=eye.z+(p[j+2]-eye.z)*k}}
   const r=this.ph.raycast(o.set(p[j],p[j+1]+.1,p[j+2]),down,60);this.gy[i]=r?r.point.y:floor;const n=r&&r.normal.y>.4?r.normal:down;this.gn[j]=n===down?0:n.x;this.gn[j+1]=n===down?1:n.y;this.gn[j+2]=n===down?0:n.z;q[j]=p[j]-v.x*h;q[j+1]=p[j+1]-v.y*h;q[j+2]=p[j+2]-v.z*h}this.g0=[p[0],p[1],p[2]]}
 update(dt){if(this.done||this.held)return false;this.acc=min(this.acc+dt,.1);const h=1/60;let mv=0,n=0;while(this.acc>=h){this.acc-=h;this.t+=h;mv=max(mv,this.step(h));n++}if(!n)return false;this.still=mv<(this.t>2?.006:.0022)?this.still+n*h:0;if(this.still>.35||(this.t>7&&mv<.03)||this.t>14)this.done=true;
  // the trunk lies still while a limb hangs over an edge and keeps swinging: asleep too, or he would creep over it. Never asleep in mid-fall.
  if(this.t>2.5&&this.t>(this.ct||0)){const p=this.p,c=this.cp;if(c&&hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])+hypot(p[3]-c[3],p[4]-c[4],p[5]-c[5])<.04)this.done=true;this.cp=[...p.slice(0,6)];this.ct=this.t+.5}
  this.apply();return true}
 apply(){const a=this.a,rig=a.rig,p=this.p,Q=rig.Q,X=rig.X,r=a.root,S=sin(r.rotation.y),K=cos(r.rotation.y),is=1/this.s,c=this.c||(this.c=new Float32Array(N*3));for(let i=0;i<this.n;i++){const x=(p[i*3]-r.position.x)*is,y=(p[i*3+1]-r.position.y)*is,z=(p[i*3+2]-r.position.z)*is;c[i*3]=x*K-z*S;c[i*3+1]=y;c[i*3+2]=x*S+z*K}
  const P=i=>i*3,frame=(q,rA,lA,ux,uy,uz)=>{let l=1/(hypot(ux,uy,uz)||1);ux*=l;uy*=l;uz*=l;let x=c[rA]-c[lA],y=c[rA+1]-c[lA+1],z=c[rA+2]-c[lA+2],k=x*ux+y*uy+z*uz;x-=ux*k;y-=uy*k;z-=uz*k;l=1/(hypot(x,y,z)||1);x*=l;y*=l;z*=l;qBasis(Q,q*4,x,y,z,ux,uy,uz,y*uz-z*uy,z*ux-x*uz,x*uy-y*ux)};
  const mhx=(c[27]+c[30])/2,mhy=(c[28]+c[31])/2,mhz=(c[29]+c[32])/2,msx=(c[9]+c[12])/2,msy=(c[10]+c[13])/2,msz=(c[11]+c[14])/2,ux=msx-mhx,uy=msy-mhy,uz=msz-mhz,ul=hypot(ux,uy,uz)||1;
  frame(B.hips,27,30,c[0]-mhx+ux*.25,c[1]-mhy+uy*.25,c[2]-mhz+uz*.25);frame(B.chest,9,12,c[3]-(c[0]*.3+mhx*.7)+.0,c[4]-(c[1]*.3+mhy*.7),c[5]-(c[2]*.3+mhz*.7));qSlerp(Q,B.spine*4,Q,B.hips*4,Q,B.chest*4,.5);
  X[0]=mhx+ux/ul*.04;X[1]=mhy+uy/ul*.04;X[2]=mhz+uz/ul*.04;rig.at(B.spine);
  rot(X,B.chest*3,Q,B.chest*4,0,-(1.43-1.25),0);X[B.chest*3]+=msx;X[B.chest*3+1]+=msy;X[B.chest*3+2]+=msz;const sx=X[B.chest*3],sy=X[B.chest*3+1],sz=X[B.chest*3+2];X[B.spine*3]=X[B.spine*3]*.5+(X[0]+sx)*.25;X[B.spine*3+1]=X[B.spine*3+1]*.5+(X[1]+sy)*.25;X[B.spine*3+2]=X[B.spine*3+2]*.5+(X[2]+sz)*.25;
  rig.at(B.neck);const nx=c[6]-c[3],ny=c[7]-c[4],nz=c[8]-c[5];frame(B.head,9,12,nx,ny,nz);qSlerp(Q,B.neck*4,Q,B.chest*4,Q,B.head*4,.5);rig.at(B.head);
  const cp=(b,s)=>{Q[b*4]=Q[s*4];Q[b*4+1]=Q[s*4+1];Q[b*4+2]=Q[s*4+2];Q[b*4+3]=Q[s*4+3]};rig.set(B.jaw,-.12,0,0);rig.set(B.lid,-.80,0,0);
  for(const[C,A,sh,el,ha]of[[B.clavR,B.armR,9,15,21],[B.clavL,B.armL,12,18,24]]){cp(C,B.chest);rig.at(C);this.limb(A,sh,el,ha,1,B.chest);const F=A+1,H=A+2,sd=A===B.armR?1:-1;qEuler(tq,0,.15,-sd*.5,0);qMul(Q,H*4,Q,F*4,tq,0);rig.set(H+1,0,0,-sd*.45);rig.set(H+2,0,0,-sd*.6);rig.set(H+3,0,0,-sd*.3)}
  for(const[T,hp,kn,ft]of[[B.thighR,27,33,39],[B.thighL,30,36,42]]){this.limb(T,hp,kn,ft,-1,B.hips);qEuler(tq,0,-.45,T===B.thighR?-.25:.25,0);qMul(Q,(T+2)*4,Q,(T+1)*4,tq,0);
   {const fy=(c[ft+1]-c[kn+1])/.41,g=(p[ft+1]-this.gy[ft/3])/this.s,k=max(0,min(1,(-fy-.45)*3))*max(0,min(1,(.17-g)*14));if(k>0){rot(tq,0,Q,(T+1)*4,0,0,1);const l=hypot(tq[0],tq[2])||1,zx=tq[0]/l,zz=tq[2]/l;qBasis(tq,4,zz,0,-zx,0,1,0,zx,0,zz);qSlerp(Q,(T+2)*4,Q,(T+2)*4,tq,4,k)}}rig.set(T+3,.1,0,0)}
  if(this.n>15){const g=B.weapon;let dx=c[45]-c[48],dy=c[46]-c[49],dz=c[47]-c[50],l=1/(hypot(dx,dy,dz)||1);dx*=l;dy*=l;dz*=l;let hx=dz,hz=-dx;l=hypot(hx,hz);if(l<1e-3){hx=1;hz=0;dx=0;dz=0;dy=dy<0?-1:1}else{hx/=l;hz/=l}qBasis(Q,g*4,hx,0,hz,dy*hz,dz*hx-dx*hz,-dy*hx,dx,dy,dz);if(this.hit[15]||this.hit[16])this.gr+=(1-this.gr)*.16;qEuler(tq,0,0,0,this.roll*1.45*this.gr);qMul(tq,4,Q,g*4,tq,0);Q.set(tq.subarray(4,8),g*4);X[g*3]=c[45];X[g*3+1]=c[46];X[g*3+2]=c[47];cp(B.mag,g);rig.at(B.mag)}
  rig.skirts();rig.palette();const bs=a.mesh.boundingSphere;bs.center.set(X[0],X[1],X[2])}
 limb(b,a,m,e,sgn,ref){const c=this.c,Q=this.a.rig.Q,X=this.a.rig.X;const ux=c[m]-c[a],uy=c[m+1]-c[a+1],uz=c[m+2]-c[a+2],fx=c[e]-c[m],fy=c[e+1]-c[m+1],fz=c[e+2]-c[m+2];let hx=(uy*fz-uz*fy)*sgn,hy=(uz*fx-ux*fz)*sgn,hz=(ux*fy-uy*fx)*sgn;const l=hypot(hx,hy,hz),k=min(1,l/.03);rot(tq,12,Q,ref*4,1,0,0);const n=l>1e-6?k/l:0;hx=hx*n+tq[12]*(1.05-k);hy=hy*n+tq[13]*(1.05-k);hz=hz*n+tq[14]*(1.05-k);
  qLimb(Q,b*4,ux,uy,uz,hx,hy,hz);qLimb(Q,(b+1)*4,fx,fy,fz,hx,hy,hz);for(const[i,s]of[[b,a],[b+1,m],[b+2,e]]){X[i*3]=c[s];X[i*3+1]=c[s+1];X[i*3+2]=c[s+2]}}
}
