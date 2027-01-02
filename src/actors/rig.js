// Procedural animation for one character: pose blending, gait with planted feet, aim, two-bone IK, springs, skinning palette.
// All maths is in character space (feet at origin, facing -z), unscaled; `scale` is applied by the mesh.
import {B,NB,RX,PAR,OFF,LEN,LINEN_GRIP} from './bones.js';import {N,I,CLIPS,ss,relaxed,carry,sit,surrender,bound,panic,grabbed,struggle,ARMS} from './poses.js';
import {qEuler,qMul,rot,unrot,qLimb,qBasis,qSlerp,wrap,damp} from './vmath.js';import {GUN} from './guns.js';
const {sin,cos,PI,abs,max,min,hypot,sqrt,atan2,exp}=Math,cl=(x,a,b)=>x<a?a:x>b?b:x;
const A=new Float32Array(N),C=new Float32Array(N),t3=new Float32Array(48),tq=new Float32Array(64);
const HANDQ=new Float32Array(12); // hand orientation in weapon space: 0 right grip, 1 left foregrip, 2 left pistol support
const hq=(i,f,t,left)=>{const l=hypot(...f),y=f.map(v=>-v/l),m=hypot(...t);let z=t.map(v=>-v/m),x=[y[1]*z[2]-y[2]*z[1],y[2]*z[0]-y[0]*z[2],y[0]*z[1]-y[1]*z[0]];const k=hypot(...x);x=x.map(v=>v/k);z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];qBasis(HANDQ,i*4,...x,...y,...z)};
hq(0,[0,-.06,-1],[0,1,-.06]);
// Facing -Z, the left palm (+X in hand space) points up and inward.
// The thumb stays on the near side while the fingertips curl across.
hq(1,[.66,.04,-.75],[-.55,.50,-.69]);
hq(2,[.42,-.1,-.9],[.1,.98,0]);
const PALM=new Float32Array(3);
rot(PALM,0,HANDQ,4,-.044,.078,-.002);
export class Rig{
 constructor(spec,skinOut,civilian=false){this.civilian=civilian;this.spec=spec;this.out=skinOut;this.P=new Float32Array(N);this.Q=new Float32Array(NB*4);this.X=new Float32Array(NB*3);for(let i=0;i<NB;i++)this.Q[i*4+3]=1;
  this.gun=spec.gun?GUN[spec.gun]:null;this.armed=!!spec.gun;this.hold=this.gun?.hold;this.sniper=spec.gun==='long';this.shield=!!spec.shield;this.scale=spec.scale||1;this.officer=spec.officer;this.shX=spec.shX??0;
  this.seed=Math.random();this.style=this.seed>.62?1:0;this.t=this.seed*50;this.mode='normal';this.modeT=0;this.base=0;
  this.vf=0;this.vs=0;this.vx=0;this.vz=0;this.crouch=0;this.crouchW=0;this.gait=0;this.phase=this.seed;this.aimW=0;this.aimOn=false;this.look=0;this.yaw=0;this.pitch=0;this.ly=0;this.lp=0;this.dirL={x:0,y:0,z:-1};
  this.clip=null;this.clipT=0;this.clipW=0;this.sp=new Float32Array(12);this.kick=0;this.kickV=0;this.blink=2+this.seed*3;this.magT=-1;this.weaponVis=true;this.sitting=false;this.shift=0;
  this.foot=[0,1].map(()=>({x:0,y:0,z:0,yaw:0,p:0,g:0,wx:0,wy:0,wz:0,wyaw:0,step:-1,fx:0,fy:0,fz:0,fyaw:0,planted:false}));this.first=true;this.lean=0;this.leanS=0;this.hipDrop=0;this.lastSpeed=0;this.pq=null}
 // Reassigning a pooled actor to another hillside must discard world-space
 // foot targets and old stride velocity before the first pose on the new path.
 resetStride(){
  this.first=this.snap=true;this.initFeet=false;this.linenReach=this.linenTarget=null;this.linenWeight=0;
  this.vx=this.vz=this.hipDrop=this.lastSpeed=this.gait=0;this.everMoved=false;
  this.clip=null;this.setMode('normal');
  for(const f of this.foot){
   f.planted=f.swing=false;f.gw=undefined;f.g=f.gy=f.k=f.x=f.y=f.z=f.p=f.lift=0;f.step=-1
  }
 }
 play(name,o){switch(name){
  case'idle':this.setMode('normal');this.aimOn=false;this.clipOut();break;case'stand':this.setMode('normal');break;
  case'aim':if(this.mode!=='normal'&&this.mode!=='sit')this.setMode('normal');this.aimOn=true;break;case'lower':this.aimOn=false;break;
  case'fire':this.aimOn=true;if(this.aimW>.5||!this.armed){this.kickV+=this.hold==='mg'?1.3:this.sniper?3.4:this.hold==='pistol'?2.6:1.9;this.sp[1]+=(Math.random()-.5)*.5;this.sp[3]+=.5}break;
  case'hit':this.hit(o);break;case'sit':this.setMode('sit');this.clipOut();break;
  case'surrender':case'panic':case'takedown':case'struggle':case'bound':this.setMode(name);this.aimOn=false;this.clipOut();break;
  default:if(CLIPS[name]){if(name==='reload'&&!this.armed)break;if(['valve','flag','cheer','salute','dig'].includes(name)&&this.mode!=='normal')this.setMode('normal');if(this.clip&&this.clip!==CLIPS[name])this.holdPose();this.clip=CLIPS[name];this.clipT=0;this.clipOutT=-1;if(this.clip.loop)this.clipLoop=true}}}
 holdPose(){} setMode(m){if(m!==this.mode){this.mode=m;this.modeT=0}} clipOut(){if(this.clip&&this.clipOutT<0)this.clipOutT=0}
 hit({dir,part,yaw=0,power=1}={}){let x=(Math.random()-.5),z=1;if(dir){const S=sin(yaw),K=cos(yaw);x=dir.x*K-dir.z*S;z=dir.x*S+dir.z*K}const p=7*power,s=this.sp; // dir: travel direction of the shot, character space
  s[1]+=z*p*.75;s[3]+=-x*p*.6;s[5]+=(Math.random()-.5)*p*.8+x*2;s[7]+=(part==='head'?1.8:.7)*z*p;s[9]+=-x*p*.6;if(part==='legs')s[11]+=3.2;else s[11]+=1.1;this.lidHit=.25}
 // substepped so the stiff springs stay stable at the low update rate of distant actors
 // spring bank: angle/velocity pairs: chest pitch, chest roll, chest yaw, head pitch, head roll, knee dip
 springs(DT){const s=this.sp,n=Math.ceil(DT*60)||1,dt=DT/n;for(let q=0;q<n;q++){for(let i=0;i<12;i+=2){const k=i===10?120:150,c=i===10?15:14;s[i+1]+=(-k*s[i]-c*s[i+1])*dt;s[i]=cl(s[i]+s[i+1]*dt,-.75,.75)}this.kickV+=(-420*this.kick-34*this.kickV)*dt;this.kick+=this.kickV*dt}}
 update(dt,root,ground,lite){
  this.t+=dt;this.modeT+=dt;const rx=root.position.x,ry=root.position.y,rz=root.position.z,ryaw=root.rotation.y,S=sin(ryaw),K=cos(ryaw),sc=this.scale;
  if(this.first||hypot(rx-this.px,rz-this.pz)>1.2){this.first=false;this.px=rx;this.py=ry;this.pz=rz;this.pyaw=ryaw;for(const f of this.foot)f.planted=false;this.avx=this.avz=0;this.moveT=0}
  // measured velocity in character space (scale-free), falls back to the requested one on a treadmill
  if(dt>1e-5){const dx=(rx-this.px)/dt,dz=(rz-this.pz)/dt,k=1-exp(-dt*14);this.avx+=((dx*K-dz*S)-this.avx)*k;this.avz+=((dx*S+dz*K)-this.avz)*k}const real=hypot(this.avx,this.avz);if(real>.12)this.moveT=.4;else this.moveT=max(0,(this.moveT||0)-dt);
  let tx=this.vs,tz=-this.vf;if(this.moveT>0||this.everMoved){if(real>.12)this.everMoved=true;tx=this.avx;tz=this.avz}else if(hypot(tx,tz)>.1)this.tread=true;
  const kv=1-exp(-dt*12);this.vx+=(tx/sc-this.vx)*kv;this.vz+=(tz/sc-this.vz)*kv;const speed=hypot(this.vx,this.vz),mv=speed>.22&&this.mode!=='sit';
  this.px=rx;this.py=ry;this.pz=rz;this.gait=damp(this.gait,mv?1:0,mv?14:10,dt);this.crouchW=damp(this.crouchW,this.crouch?1:0,8,dt);const cw=this.crouchW;
  const acc=dt>1e-5?cl((-this.vz-this.lastSpeed)/dt,-6,6):0;this.lastSpeed=-this.vz;this.leanS=damp(this.leanS,acc*.018,6,dt);this.springs(dt);
  // ---- target pose
  const P=this.P,D=A,m=this.mode;this.sitting=m==='sit';
  if(m==='sit')sit(D,this);else if(m==='surrender')surrender(D,this);else if(m==='panic')panic(D,this);else if(m==='takedown')grabbed(D,this);else if(m==='struggle')struggle(D,this);else if(m==='bound')bound(D,this);else if(this.armed&&this.weaponVis)carry(D,this);else relaxed(D,this);
  const g=this.gait,run=ss(speed,2.2,4.4),ph=this.phase*2*PI,fwd=cl(-this.vz/max(speed,.5),-1,1);
  const walk=this.civilian&&!this.gun&&!this.clip&&m==='normal'&&!this.parcelGrip?
    ss(fwd,.55,.95)*(1-ss(speed,2.1,3.4))*(1-cw):0;
  if(m!=='sit'){ // crouch and locomotion on top of the stance
   if(cw>.01){D[I.hy]-=(this.shield?.08:(.34-.06*g))*cw;D[I.hz]+=(this.shield?.25:.05)*cw;D[I.sx]-=(this.shield?.02:(.30-.1*this.aimW))*cw;D[I.hrx]-=.10*cw;D[I.hdx]+=.28*cw;D[I.hry]-=.22*cw*(1-g)}
   if(g>.01){
    // The right foot lands at phase zero and supports the body until
    // roughly halfway through the cycle. Swing its arm back at contact,
    // then transfer weight over that foot. Lead the smoothed pose slightly.
    const side=sin(ph+.34*walk),sw=walk?lerp(side,cos(ph+.38),walk):side;
    const c2=cos(ph*2+walk*.8);
    D[I.hx]*=1-g;D[I.hrz]*=1-g;D[I.sz]*=1-g;D[I.hy]+=g*(-.012-.012*walk-.040*run+(.016+.024*run)*-c2);D[I.hx]+=g*.022*(1-run*.5)*(2*walk-1)*side;D[I.hrz]+=g*.035*side;D[I.hry]+=g*(.10+.08*run)*sw*fwd;D[I.sy]-=g*(.14+.16*run)*sw*fwd;D[I.sz]-=g*.03*side;
    D[I.sx]-=g*(.05+.17*run)*max(0,fwd)-g*.05*max(0,-fwd);D[I.hrx]-=g*.07*run*max(0,fwd);D[I.sz]-=g*.05*cl(this.vx/3,-1,1);D[I.hdx]+=g*.12*run;D[I.hdy]*=1-g*.6;
    const as=g*(1-cw*.5)*(.17+.13*run),bend=g*run;if(D[I.wr]<.5){D[I.rz]+=as*-sw*fwd*-1;D[I.ry]+=bend*.20+abs(as*sw)*.12;D[I.rx]-=bend*.05;D[I.rcurl]+=.5*bend;D[I.rz]-=bend*.12}if(D[I.wl]<.5){D[I.lz]+=as*sw*fwd*-1;D[I.ly]+=bend*.20+abs(as*sw)*.12;D[I.lx]+=bend*.05;D[I.lcurl]+=.5*bend;D[I.lz]-=bend*.12}
    if(D[I.wr]>.5){D[I.wx]+=.02*sw*g;D[I.wy]+=.014*c2*g+.05*run*g;D[I.wry]+=.10*run*g+.05*sw*g;D[I.wrx]+=.30*run*g;D[I.wrz]+=.04*sw*g}}
   D[I.sx]-=this.leanS}
  // clip layer
  this.magT=-1;if(this.clip){const c=this.clip;this.clipT+=dt;let end=c.loop?1e9:c.dur;if(this.clipOutT>=0)this.clipOutT+=dt;const o=this.clipOutT>=0?1-this.clipOutT/c.out:cl((end-this.clipT)/c.out,0,1),w=ss(min(cl(this.clipT/c.in,0,1),o),0,1);
   if(o<=0)this.clip=null;else{C.set(D);c.fn(C,min(this.clipT,end),this);const mk=c.mask;for(let i=0;i<mk.length;i++){const q=mk[i];D[q]+=(C[q]-D[q])*w}this.clipW=w}}
  // A loaded left arm swings less than a free one. Keep the right arm
  // available for greetings, conversation and shielding the face.
  // At the bath hatch the unparented bag must stay on the sill until
  // contact. Blend the free wrist into actor space before the grip closes.
  if(this.linenReach||this.linenWeight){
   const valid=this.civilian&&!this.gun&&!this.umbrella&&!this.parcelGrip&&m==='normal';
   if(valid&&this.linenReach)this.linenTarget=this.linenReach;
   this.linenWeight=valid?cl((this.linenWeight||0)+dt*(this.linenReach?7:-5),0,1):0;
   if(!this.linenWeight)this.linenTarget=null;
   else{
    // Turn the left shoulder towards the hatch. Shorter pedestrians
    // need the extra reach while lifting the handle clear of the sill.
    const reach=ss(-this.linenTarget.z,.10,.40)*this.linenWeight;
    D[I.sy]-=.25*reach;D[I.sx]-=.11*reach
   }
  }
  if(this.umbrella){
   D[I.lx]=-.194;D[I.ly]=.035-.01*g;D[I.lz]=-.294;
   D[I.lroll]=-.14;D[I.lflex]=-.04;D[I.lcurl]=.99;D[I.lel]=.15
  }else if(this.parcelGrip){
   // Right hand stays on the rifle. Free the support hand for the
   // satchel and blend it back onto the foregrip when interrupted.
   const low=this.parcelGrip==='ground',lift=this.parcelGrip==='tailgate';
   D[I.wl]=0;D[I.lx]=low||lift?-.20:-.355;
   D[I.ly]=lift?.085:low?-.49:-.30+.025*g;
   D[I.lz]=lift?-.50:low?-.32:-.075-.05*g*sin(ph);
   D[I.lroll]=.04;D[I.lflex]=-.04;D[I.lcurl]=.97;D[I.lel]=.07;
   if(low)D[I.sx]-=.25
  }else if(this.shopping||this.linenTarget){
   D[I.lx]=-.345;D[I.ly]=m==='panic'?-.088:-.305+.025*g;
   D[I.lz]=-.065-.058*g*sin(ph);D[I.lroll]=.04;D[I.lflex]=-.04;
   D[I.lcurl]=.97;D[I.lel]=.07
  }
  // A newly dismounted guard absorbs the step down. Keep the live feet,
  // gun and surrender pose driven by their ordinary controllers.
  if(this.dismount>0){
   const bend=this.dismount/.38;
   this.dismount=max(0,this.dismount-dt);
   if(m==='normal'&&!this.aimOn){D[I.hy]-=.15*bend;D[I.sx]-=.22*bend}
  }
  if(this.snap){P.set(D);this.snap=false}else{const k=1-exp(-dt*(m==='takedown'?22:this.clip?20:9));for(let i=0;i<N;i++)P[i]+=(D[i]-P[i])*k}
  // ---- look / aim direction, measured from the eyes
  const canAim=this.aimOn&&this.armed&&this.weaponVis&&(m==='normal'||m==='sit');const rel=this.clip===CLIPS.reload||this.clip===CLIPS.throw||(this.clip===CLIPS.alert);
  this.aimW=damp(this.aimW,canAim&&!rel?1:0,canAim?(this.sniper?6:9):7,dt);let ty=0,tp=0,has=0;
  if(this.target&&m!=='takedown'){const p=this.target,dx=(p.x-rx)/sc,dz=(p.z-rz)/sc,ex=dx*K-dz*S,ez=dx*S+dz*K,oy=(1.42-.36*cw+(m==='sit'?P[I.hy]:0));const d=hypot(ex,ez);ty=atan2(-ex,-ez);tp=atan2((p.y-ry)/sc-oy,max(d,.3));has=1}
  const back=abs(ty)>2.3&&this.aimW<.2;if(back)has=0;this.look=damp(this.look,has,7,dt);const kk=has?1-exp(-dt*(this.aimW>.3?16:7)):0;this.yaw+=wrap(ty-this.yaw)*kk;this.pitch+=(cl(tp,-1.2,1.2)-this.pitch)*kk;if(!has&&canAim){this.yaw=damp(this.yaw,0,6,dt);this.pitch=damp(this.pitch,0,6,dt)}
  const aw=this.aimW,ay=cl(this.yaw,-1.5,1.5),ap=this.pitch,cy=cos(ap),dl=this.dirL;dl.x=-sin(ay)*cy;dl.y=sin(ap);dl.z=-cos(ay)*cy;
  this.feet(dt,root,ground,speed,run,S,K,lite,walk);
  this.solve(aw,ay,ap,speed,run,root)}
 // ---- foot placement: gait cycle while moving, world-locked feet with small corrective steps while standing
 feet(dt,root,ground,speed,run,S,K,lite,walk=0){const g=this.gait,cw=this.crouchW,sc=this.scale,rx=root.position.x,ry=root.position.y,rz=root.position.z,yaw=root.rotation.y;
  const L=cl(.72+.42*speed,.8,3.1)*(1-.12*cw)*(1-.22*abs(this.vx)/(speed+.01)),moving=speed>.22&&this.mode!=='sit';if(moving)this.phase=(this.phase+dt*speed/L)%1;
  const duty=cl(.66-.072*speed,.34,.62),sl=L*duty,ux=this.vx/(speed||1),uz=this.vz/(speed||1),aim=this.aimW,P=this.P;
  const pk=(i)=>i?-1:1;
  for(let i=0;i<2;i++){const f=this.foot[i],sd=i?-1:1;let x,y,z,p=0,yw=0;
   // idle stance target
   const narrow=1-.35*run;let ix=sd*(.098+.03*cw+.022*aim),iz=0,iy=(i?.12:-.20);let ip=0;
   if(aim>.02||cw>.02){const k=max(aim*.8,cw);iz=this.shield&&cw>.02?(i?.08*k:.28*k):(i?-.17*k:.17*k);if(cw>.3&&!i){ip=-.75*cw;iz+=.10*cw}}iy=(i?.10:-.20-.28*aim);
   if(moving||g>.9&&speed>.1){const u0=(this.phase+(i?.5:0))%1,nx=sd*(.092*narrow+.02*cw)+(abs(ux)>.6?sd*.03:0);let al,lift=0;
     // At 24 fps a walker can skip the first 5% of stance. Reset
     // on any planted sample so each new swing probes its own landing.
     if(u0<duty){const u=u0/duty;al=sl*(.5-u);p=u<.16?.30*(1-u/.16)*(1-run*.7)*max(0,-uz):u>.62?-(u-.62)/.38*(.55+.35*run):0;if(f.swing&&(walk||u<.05)){f.swing=false;f.gt=null}}
     else{const u=(u0-duty)/(1-duty),e=u*u*(3-2*u);al=sl*(-.5+e);lift=sin(PI*min(1,u*1.05))*(.055+.12*run+.03*cw)*(1-.25*u);p=u<.5?-(.55+.35*run)-run*.75*sin(u*2*PI)*.8:lerp(-(.55+.35*run)*(1-(u-.5)*2),.30*max(0,-uz)*(1-run*.7),(u-.5)*2);
      if(!f.swing){f.swing=true;f.g0=f.g;const lx=nx+ux*sl*.5,lz=uz*sl*.5,wx=rx+(lx*K+lz*S)*sc+this.vxw(S,K)*(1-duty)*L/speed*sc,wz=rz+(-lx*S+lz*K)*sc+this.vzw(S,K)*(1-duty)*L/speed*sc;f.gw=lite?ry:ground(wx,ry,wz)}
      f.gy=lerp(f.g0*1+0,((f.gw??ry)-ry)/sc,e)}
     if(u0<duty)f.gy=((f.gw??ry)-ry)/sc;f.g=cl(damp(f.g,f.gy||0,18,dt),-.45,.45);
     x=nx+ux*al;z=uz*al+.01+.022*walk;y=lift+f.g;yw=sd*-.06;f.planted=false;f.k=min(1,(f.k??0)+dt*7);
     // blend out of the standing pose
     const k=f.k;f.x+=(x-f.x)*max(k,.0);f.y+=(y-f.y)*k;f.z+=(z-f.z)*k;f.p+=(p-f.p)*max(k*.8,.2);f.yaw+=(yw-f.yaw)*.4;continue}
   // standing: keep the world position, step when it drifts
   f.k=0;if(!f.planted){f.planted=true;f.step=-1;const X=f.x*sc,Z=f.z*sc;f.wx=rx+X*K+Z*S;f.wz=rz-X*S+Z*K;f.wyaw=yaw+f.yaw;f.wy=ry+f.g*sc;f.lift=max(0,f.y-f.g);if(this.initFeet!==true){f.wx=rx+(ix*K+iz*S)*sc;f.wz=rz+(-ix*S+iz*K)*sc;f.wyaw=yaw+iy;f.wy=lite?ry:ground(f.wx,ry,f.wz);f.lift=0}}
   const gx=rx+(ix*K+iz*S)*sc,gz=rz+(-ix*S+iz*K)*sc,o=this.foot[1-i],err=hypot(gx-f.wx,gz-f.wz),ye=wrap(yaw+iy-f.wyaw);
   if(f.step<0&&(o.step<0||o.step>.75)&&(err>.085*(1+.6*(this.mode==='sit'))||abs(ye)>.42||f.lift>.03)){f.step=0;f.fx=f.wx;f.fz=f.wz;f.fy=f.wy;f.fyaw=f.wyaw;f.ty=lite?ry:ground(gx,ry,gz);f.h=min(.07,.03+err*.12)}
   if(f.step>=0){f.step+=dt/.30;const u=min(1,f.step),e=u*u*(3-2*u);f.wx=f.fx+(gx-f.fx)*e;f.wz=f.fz+(gz-f.fz)*e;f.wy=f.fy+(f.ty-f.fy)*e;f.wyaw=f.fyaw+wrap(yaw+iy-f.fyaw)*e;f.lift=max(f.lift*(1-e),sin(PI*u)*f.h);if(u>=1){f.step=-1;f.lift=0}}
   const X=(f.wx-rx)/sc,Z=(f.wz-rz)/sc;f.x=X*K-Z*S;f.z=X*S+Z*K;f.g=cl((f.wy-ry)/sc,-.45,.45);f.y=f.g+f.lift;f.yaw=wrap(f.wyaw-yaw);f.p=damp(f.p,ip-(f.step>=0?sin(PI*min(1,f.step))*.25:0),14,dt)}
  this.initFeet=true}
 vxw(S,K){return this.vx*K+this.vz*S} vzw(S,K){return -this.vx*S+this.vz*K}
 // ---- skeleton
 set(b,x,y,z){const p=PAR[b],Q=this.Q,X=this.X;qEuler(tq,0,x,y,z);qMul(Q,b*4,Q,p*4,tq,0);this.at(b)}
 at(b){const p=PAR[b],X=this.X;rot(X,b*3,this.Q,p*4,OFF[b*3],OFF[b*3+1],OFF[b*3+2]);X[b*3]+=X[p*3];X[b*3+1]+=X[p*3+1];X[b*3+2]+=X[p*3+2]}
 // two-bone IK: root bone a, mid b, end position in t3[o..], pole direction (kx,ky,kz); sign +1 knee, -1 elbow
 ik(a,b,l1,l2,ox,oy,oz,kx,ky,kz,sgn){const X=this.X,Q=this.Q,sx=X[a*3],sy=X[a*3+1],sz=X[a*3+2];let dx=ox-sx,dy=oy-sy,dz=oz-sz,d=sqrt(dx*dx+dy*dy+dz*dz)||1e-3;const mx=(l1+l2)*.997,mn=abs(l1-l2)+.06;dx/=d;dy/=d;dz/=d;const D=cl(d,mn,mx);
  let q=kx*dx+ky*dy+kz*dz;kx-=dx*q;ky-=dy*q;kz-=dz*q;q=sqrt(kx*kx+ky*ky+kz*kz)||1;kx/=q;ky/=q;kz/=q;const c=(l1*l1+D*D-l2*l2)/(2*l1*D),s=sqrt(max(0,1-c*c)),ex=dx*c+kx*s,ey=dy*c+ky*s,ez=dz*c+kz*s;
  X[b*3]=sx+ex*l1;X[b*3+1]=sy+ey*l1;X[b*3+2]=sz+ez*l1;const hx=(ky*dz-kz*dy)*-sgn,hy=(kz*dx-kx*dz)*-sgn,hz=(kx*dy-ky*dx)*-sgn; // hinge axis
  const wx=sx+dx*D,wy=sy+dy*D,wz=sz+dz*D;qLimb(Q,a*4,ex,ey,ez,hx,hy,hz);qLimb(Q,b*4,wx-X[b*3],wy-X[b*3+1],wz-X[b*3+2],hx,hy,hz);const e=b+1;X[e*3]=wx;X[e*3+1]=wy;X[e*3+2]=wz}
 solve(aw,ay,ap,speed,run,root){const P=this.P,Q=this.Q,X=this.X,sp=this.sp,cw=this.crouchW,mg=this.hold==='mg',pistol=this.hold==='pistol',f0=this.foot[0],f1=this.foot[1],fr=P[I.fr],fl=P[I.fl];
  // body turn while aiming: bladed stance for long guns, square for pistols
  const lk=this.look*(1-aw),blade=(pistol?-.10:mg?-.30:-.52)*aw,hy=P[I.hry]*(1-.6*aw)+ay*(.30*aw+.06*lk)+blade*.45,cyaw=ay*(.62*aw+.24*lk)+blade*.55;
  // hips: lowered so both feet stay in reach
  let hx=P[I.hx]+(f0.planted&&f1.planted&&fr<.5?(f0.x+f1.x)*.5:0),hz=P[I.hz]+(f0.planted&&f1.planted&&fr<.5?(f0.z+f1.z)*.5*.8:0),hh=.97+P[I.hy]-sp[10]*.25-.02*aw;const lo=min(f0.g,f1.g)*(1-fr);
  this.hipDrop+=((lo<0?lo:lo*.6)-this.hipDrop)*.25;hh+=this.hipDrop;X[0]=hx;X[1]=hh;X[2]=hz;qEuler(Q,0,P[I.hrx]+sp[0]*.25,hy,P[I.hrz]+sp[2]*.2);
  const bx=P[I.sx]*(1-.35*aw)+sp[0]+ap*(.34*aw)-.09*aw*(pistol?.4:1)*(1-cw*.5),by=P[I.sy]*(1-.6*aw)+cyaw+sp[4],bz=P[I.sz]+sp[2];this.set(B.spine,bx*.42,by*.42,bz*.42);this.set(B.chest,bx*.58,by*.58,bz*.58);
  // head: look direction relative to the chest, plus cheek weld
  const chestYaw=hy+by,ly=cl(wrap(ay-chestYaw),-1.25,1.25),lp=ap-bx-P[I.hrx],hw=min(1,lk+aw);const cheek=aw*(pistol||mg?0:1);const hX=P[I.hdx]*(1-aw)+hw*cl(lp,-.8,.8)*(aw>.5?1:.8)+sp[6]-.05*cheek,hY=P[I.hdy]*(1-hw*.8)+hw*ly,hZ=P[I.hdz]-.17*cheek+sp[8];
  this.set(B.neck,hX*.4-.10*cheek,hY*.42,hZ*.35);this.set(B.head,hX*.6+.10*cheek,hY*.58,hZ*.65);this.set(B.jaw,-P[I.jaw],0,0);
  this.blink-=this.dt;if(this.blink<-.14)this.blink=1.6+Math.random()*4;const lid=max(P[I.lid],this.blink<0?1-abs(this.blink+.07)/.07:0,(this.lidHit=max(0,(this.lidHit||0)-this.dt))>0?.9:0);this.set(B.lid,-lid*.85,0,0);
  const ck=(this.shX?this.shX-.19:0);
  // shoulders
  const sh=P[I.shrug],fwdS=aw*(pistol?.12:.16);const dr=.10;
  for(let i=0;i<2;i++){const c=i?B.clavL:B.clavR,sd=i?-1:1,w=i?P[I.wl]:P[I.wr];const up=i?P[I.ly]:P[I.ry],raise=cl(up*(1-w),0,.5)*.55;qEuler(tq,0,0,sd*(fwdS*(i?1.6:.2)+.05*w),sd*(-dr+sh+raise+(i?0:.10*aw)));qMul(Q,c*4,Q,B.chest*4,tq,0);this.at(c);const a=c+1;rot(X,a*3,Q,c*4,OFF[a*3]+sd*ck,OFF[a*3+1],OFF[a*3+2]);X[a*3]+=X[c*3];X[a*3+1]+=X[c*3+1];X[a*3+2]+=X[c*3+2]}
  // weapon transform: carried pose in chest frame blended with the aimed pose in character space
  const Wq=B.weapon*4,Wx=B.weapon*3,cq=B.chest*4,cx=B.chest*3;
  if(this.gun){if(!this.freeGun){rot(t3,0,Q,cq,P[I.wx],P[I.wy],P[I.wz]);t3[0]+=X[cx];t3[1]+=X[cx+1];t3[2]+=X[cx+2];qEuler(tq,4,P[I.wrx],P[I.wry],P[I.wrz]);qMul(tq,0,Q,cq,tq,4);
    if(aw>.001){const rk=this.kick,G=this.gun;qEuler(tq,8,ap+rk*(pistol?2.6:.55),ay+(mg?.03:0),0);
     if(this.shield&&pistol){const syaw=cl(ay-chestYaw,-.38,.45),spit=cl(ap-bx,-.65,.65);qEuler(tq,12,spit+rk*2.0,syaw,0);qMul(tq,8,Q,cq,tq,12);rot(t3,3,Q,cq,.28,.06,-.42+rk*.45);t3[3]+=X[cx];t3[4]+=X[cx+1];t3[5]+=X[cx+2]}
     else if(pistol){const e=B.head*3;rot(t3,3,Q,B.head*4,0,.075,-.05);t3[3]+=X[e];t3[4]+=X[e+1];t3[5]+=X[e+2];rot(t3,6,tq,8,.01,-.082,-.47+rk*.6);t3[3]+=t3[6];t3[4]+=t3[7];t3[5]+=t3[8]}
     else{if(mg)rot(t3,3,Q,cq,.185,-.02,-.02);else rot(t3,3,Q,cq,.118,.185,-.118);t3[3]+=X[cx];t3[4]+=X[cx+1];t3[5]+=X[cx+2];rot(t3,6,tq,8,-G.butt[0],-G.butt[1],-G.butt[2]+rk*.55);t3[3]+=t3[6];t3[4]+=t3[7];t3[5]+=t3[8]}
     const k=ss(aw,0,1);t3[0]+=(t3[3]-t3[0])*k;t3[1]+=(t3[4]-t3[1])*k;t3[2]+=(t3[5]-t3[2])*k;qSlerp(tq,0,tq,0,tq,8,k)}
    X[Wx]=t3[0];X[Wx+1]=t3[1];X[Wx+2]=t3[2];Q[Wq]=tq[0];Q[Wq+1]=tq[1];Q[Wq+2]=tq[2];Q[Wq+3]=tq[3]}
   // Bring a long weapon back within reach before placing the magazine
   // or either hand. A low heavy stance otherwise leaves the support
   // hand behind when the muzzle dips. Preserve the barrel direction.
   if(!pistol&&this.weaponVis&&!this.freeGun&&!this.clip?.fnFree&&this.clip!==CLIPS.reload){
    const hold=ss(max(P[I.wl],aw),0,1);
    if(hold>.001){
     const s=this.gun.fore,shoulder=B.armL*3;
     rot(t3,27,Q,Wq,s[0]+PALM[0],s[1]-.006+PALM[1],s[2]+PALM[2]);
     const dx=X[Wx]+t3[27]-X[shoulder],dy=X[Wx+1]+t3[28]-X[shoulder+1],dz=X[Wx+2]+t3[29]-X[shoulder+2];
     const reach=(LEN.upper+LEN.fore)*.997,d2=dx*dx+dy*dy+dz*dz;
     if(d2>reach*reach){
      const k=(1-reach/sqrt(d2))*hold;
      X[Wx]-=dx*k;X[Wx+1]-=dy*k;X[Wx+2]-=dz*k
     }
    }
   }
   // magazine comes out and back in during a reload
   const u=this.magT,mb=B.mag,out=u>.18&&u<.60;if(u>=0)this.magOut=out?1:0;else this.magOut=0;qMul(Q,mb*4,Q,Wq,ID,0);this.at(mb)}
  // arms
  for(let i=0;i<2;i++){const sd=i?-1:1,a=i?B.armL:B.armR,F=a+1,H=a+2,o=i?I.lx:I.rx,roll=P[o+3],flex=P[o+4],curl=P[o+5],el=P[o+6];const shieldHold=i&&this.shield&&this.mode==='normal';let w=this.gun&&this.weaponVis&&!this.freeGun&&!shieldHold?(i?P[I.wl]:P[I.wr]):0;if(this.gun&&this.weaponVis&&!this.freeGun&&!shieldHold&&!(i&&this.clip===CLIPS.reload)&&!this.clip?.fnFree)w=max(w,aw);w=ss(w,0,1);
   if(shieldHold)rot(t3,12,Q,cq,-.20,-.11,-.225);else rot(t3,12,Q,cq,P[o]+sd*ck*(P[o+1]<0?1:.6),P[o+1],P[o+2]);
   let x=t3[12]+X[cx],y=t3[13]+X[cx+1],z=t3[14]+X[cx+2];
   if(w>.001){const G=this.gun,s=i?G.fore:ZERO,hqi=i?(pistol?2:1):0,rad=i?(pistol?.040:.026):.014;qMul(tq,16,Q,Wq,HANDQ,hqi*4);rot(t3,15,Q,Wq,s[0],s[1]+(i&&!pistol?-.006:0),s[2]);rot(t3,18,tq,16,sd*(.018+rad),.078,-.002);
    const gx=X[Wx]+t3[15]+t3[18],gy=X[Wx+1]+t3[16]+t3[19],gz=X[Wx+2]+t3[17]+t3[20];x+=(gx-x)*w;y+=(gy-y)*w;z+=(gz-z)*w}
   // Paired vertical handles stay with the traversing gun, independent
   // of the guard's feet and shoulder sway. Release for a duck or grab.
   if(this.mountGrips&&this.mode==='normal'&&cw<.25){
    const h=this.mountGrips.points[i],dx=h.x-root.position.x,dz=h.z-root.position.z;
    const a=root.rotation.y,c=cos(a),s=sin(a),scale=this.scale;
    qEuler(tq,44,0,this.mountGrips.yaw-a,0);qMul(tq,16,tq,44,HANDQ,0);
    rot(t3,18,tq,16,sd*.038,.078,-.002);
    x=(dx*c-dz*s)/scale+t3[18];y=(h.y-root.position.y)/scale+t3[19];z=(dx*s+dz*c)/scale+t3[20];w=1
   }
   const linen=i&&this.linenTarget?ss(this.linenWeight,0,1):0;
   let lift=0;
   if(linen){
    // Keep the palm around the strap as the elbow rises to the side.
    // The route supplies the original nominal hanging-wrist target.
    const h=this.linenTarget;
    lift=ss(h.y,.94,1.45);
    qEuler(tq,40,(.70+.32*ss(h.y,1.49,1.7))*lift,-.12*lift,.38*lift);
    rot(t3,36,tq,40,LINEN_GRIP[0],LINEN_GRIP[1],LINEN_GRIP[2]);
    x+=(h.x-.003-t3[36]-x)*linen;
    y+=(h.y-.071-t3[37]-y)*linen;
    z+=(h.z-.006-t3[38]-z)*linen
   }
   // elbow pole in the chest frame, swung by `el`
   const e0=i&&this.gun?w*(.5-.85*aw):0,ce=cos(el*sd+e0*sd),se=sin(el*sd+e0*sd),kx0=this.shield?(i?-.38:.62):sd*(.42+(i?0:.22*aw*(mg||pistol?0:1))),ky0=this.shield&&i?-.82:-.75,kz0=this.shield&&i?.70:.55;rot(t3,21,Q,cq,kx0*ce-ky0*se,kx0*se+ky0*ce,kz0);
   if(linen){
    const side=linen*lift;
    t3[21]+=(-1-t3[21])*side;t3[22]+=(.30-t3[22])*side;t3[23]+=(.15-t3[23])*side
   }
   this.ik(a,F,LEN.upper,LEN.fore,x,y,z,t3[21],t3[22],t3[23],-1);
   // hand orientation: free = forearm frame with roll + flex, held = grip frame
   qEuler(tq,20,flex,0,0);qEuler(tq,24,0,-roll*1,0);qMul(tq,28,tq,24,tq,20);qMul(tq,20,Q,F*4,tq,28);if(shieldHold){qMul(tq,44,Q,cq,HANDQ,0);Q[H*4]=tq[44];Q[H*4+1]=tq[45];Q[H*4+2]=tq[46];Q[H*4+3]=tq[47]}else if(linen)qSlerp(Q,H*4,tq,20,tq,40,linen);else if(w>.001)qSlerp(Q,H*4,tq,20,tq,16,w);else{Q[H*4]=tq[20];Q[H*4+1]=tq[21];Q[H*4+2]=tq[22];Q[H*4+3]=tq[23]}
   // share half of the wrist twist with the forearm
   {const q=F*4,h=H*4,ax=-Q[q],ay2=-Q[q+1],az=-Q[q+2],aw2=Q[q+3];const ry=ay2*Q[h+3]+aw2*Q[h+1]+az*Q[h]-ax*Q[h+2],rw=aw2*Q[h+3]-ax*Q[h]-ay2*Q[h+1]-az*Q[h+2];let tw=2*atan2(ry,rw);tw=wrap(tw)*.45;tq[32]=0;tq[33]=sin(tw/2);tq[34]=0;tq[35]=cos(tw/2);qMul(tq,36,Q,q,tq,32);Q[q]=tq[36];Q[q+1]=tq[37];Q[q+2]=tq[38];Q[q+3]=tq[39]}
   const g=shieldHold?.96:w>.5?(i?(pistol?.75:.82):1):curl,fa=H+1,pt=curl<-.5&&w<.5&&!shieldHold;const c1=pt?1.3:g*1.35+.04,c2=pt?1.6:g*1.75+.08-(i&&!pistol?w*.46:0);this.set(fa,0,0,-sd*c1);this.set(H+2,0,0,-sd*c2);// Extend the left thumb along the wood, easing out for a reload.
   const support=i&&!pistol?w:0,tx=pt?.2:-.15*g,tz=-sd*(.25+.25*g);
   this.set(H+3,tx+(-.15-tx)*support,0,tz+(-.23-tz)*support)}
  // legs
  const yawH=hy;for(let i=0;i<2;i++){const f=i?f1:f0,sd=i?-1:1,T=i?B.thighL:B.thighR,Sn=T+1,Ft=T+2,Te=T+3,dw=i?fl:fr,o=i?I.flx:I.frx;this.at(T);let x=f.x+(P[o]-f.x)*dw,y=f.y+(P[o+1]-f.y)*dw,z=f.z+(P[o+2]-f.z)*dw,p=f.p+(P[o+3]-f.p)*dw,yw=f.yaw*(1-dw)-sd*.22*dw;
   // pitch pivots on the ball (toe-off) or the heel (strike)
   const pz=p<0?-.115:.06,s=sin(p),c=cos(p),ry=LEN.ankle-.005,rz=-pz;const ayy=ry*c-rz*s+.005,azz=pz+ry*s+rz*c;const sy=sin(yw),cyw=cos(yw);x+=azz*sy;z+=azz*cyw;y+=ayy;
   const kn=-sd*.10+ -yw*.7;this.ik(T,Sn,LEN.thigh,LEN.shin,x,y,z,-sin(yw*.7+hy*.3)+sd*(.06+.10*cw+.25*dw),.0,-1,1);
   qEuler(tq,0,p,yw,0);const h=Ft*4;Q[h]=tq[0];Q[h+1]=tq[1];Q[h+2]=tq[2];Q[h+3]=tq[3];
   this.set(Te,p<0?min(1.0,-p*.9)*(y<.30||f.planted?1:.3):0,0,0)}
  this.skirts();this.palette()}
 skirts(){const Q=this.Q,X=this.X; // tails follow the most forward / most backward thigh, in hips space
  let mxA=-9,mnA=9;for(const T of[B.thighR,B.thighL]){unrot(t3,24,Q,0,X[(T+1)*3]-X[T*3],X[(T+1)*3+1]-X[T*3+1],X[(T+1)*3+2]-X[T*3+2]);const a=atan2(-t3[26],-t3[25]);mxA=max(mxA,a);mnA=min(mnA,a)}
  const fr=mxA*(.58+.34*cl((mxA-.55)/.6,0,1)); // cloth hangs from the knee: only a seated thigh carries all of it
  this.set(B.skirtF,cl(fr,-.05,1.6),0,0);this.set(B.skirtB,cl(mnA*.85,-1.2,mxA>1?1.0:.05),0,0)}
 palette(){const o=this.out,Q=this.Q,X=this.X;for(let b=0;b<NB;b++){const q=b*4,x=Q[q],y=Q[q+1],z=Q[q+2],w=Q[q+3],k=b*16;let s=1;if(b===B.weapon)s=this.weaponVis&&!this.gunGone?1:0;else if(b===B.mag)s=this.weaponVis&&!this.gunGone&&!this.magOut?1:0;
   const xx=2*x*x,yy=2*y*y,zz=2*z*z,xy=2*x*y,xz=2*x*z,yz=2*y*z,wx=2*w*x,wy=2*w*y,wz=2*w*z,a0=(1-yy-zz)*s,a1=(xy+wz)*s,a2=(xz-wy)*s,b0=(xy-wz)*s,b1=(1-xx-zz)*s,b2=(yz+wx)*s,c0=(xz+wy)*s,c1=(yz-wx)*s,c2=(1-xx-yy)*s,rx=RX[b*3],ry=RX[b*3+1],rz=RX[b*3+2];
   o[k]=a0;o[k+1]=a1;o[k+2]=a2;o[k+3]=0;o[k+4]=b0;o[k+5]=b1;o[k+6]=b2;o[k+7]=0;o[k+8]=c0;o[k+9]=c1;o[k+10]=c2;o[k+11]=0;o[k+12]=X[b*3]-(a0*rx+b0*ry+c0*rz);o[k+13]=X[b*3+1]-(a1*rx+b1*ry+c1*rz);o[k+14]=X[b*3+2]-(a2*rx+b2*ry+c2*rz);o[k+15]=1}}
}
const lerp=(a,b,t)=>a+(b-a)*t,ZERO=[0,0,0],ID=new Float32Array([0,0,0,1]);
