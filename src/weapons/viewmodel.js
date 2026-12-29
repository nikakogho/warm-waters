// First-person rig: weapon models, hands, procedural motion (sway, bob, inertia, recoil springs) and animation playback.
import * as THREE from 'three';
import {createMaterials,weaponReflections,VM} from './mats.js';
import {DEFS as BASE,ANIM,sample} from './defs.js';
import {pistol} from './models/pistol.js';import {ak} from './models/ak.js';import {carbine} from './models/carbine.js';import {crossbow,boltModel} from './models/crossbow.js';import {launcher} from './models/launcher.js';import {shotgun} from './models/shotgun.js';import {smg} from './models/smg.js';import {grenade,molotov} from './models/throwables.js';
import {createArms} from '../actors/arms.js';
const damp=(k,dt)=>1-Math.exp(-k*dt),mix=(a,b,k)=>a+(b-a)*k,ss=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t)};
class Spring{constructor(k,d){this.k=k;this.d=d;this.x=0;this.v=0}step(dt){const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){this.v+=(-this.k*this.x-this.d*this.v)*h;this.x+=this.v*h}return this.x}zero(){this.x=this.v=0}}
export function createViewModel(ctx){
 const M=createMaterials(ctx),reflections=weaponReflections(ctx,M),root=new THREE.Group(),gun=new THREE.Group(),camera=ctx.camera;root.name='viewmodel';root.add(gun);camera.add(root);const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),E=(x,y,z)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'YXZ'));
 const models={pistol:pistol(M),ak:ak(M),carbine:carbine(M),crossbow:crossbow(M),launcher:launcher(M),shotgun:shotgun(M),smg:smg(M)},DEFS={...BASE};for(const k in models){for(const a in models[k].att)models[k].att[a].visible=false;models[k].base={muzzle:models[k].muzzle,sight:models[k].sight};models[k].root.visible=false;gun.add(models[k].root)}
 // Hand targets (palm frame: fingers -z, palm faces -y); shared() maps them onto the character arms
 const hand=m=>{const h=new THREE.Object3D();h.mir=m;h.pose=p=>{h.poseName=p};return h},RH=hand(false),LH=hand(true);
 // Shared character arms: same sleeve and gloves as the hero model
 const arms=createArms(ctx.THREE);{const m=arms.material,ob=m.onBeforeCompile,ck=m.customProgramCacheKey?.bind(m);m.onBeforeCompile=(s,r)=>{ob?.call(m,s,r);Object.assign(s.uniforms,VM);s.vertexShader='uniform float vmK,vmHide;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.xy*=vmK;gl_Position.z=gl_Position.z*.04-gl_Position.w*.96;if(vmHide>.5)gl_Position=vec4(3.,3.,3.,1.);')};m.customProgramCacheKey=()=>'vmarms'+(ck?ck():'');arms.mesh.renderOrder=5;arms.mesh.frustumCulled=false;root.add(arms.group)}
 let one=0;const ONE={thumb:[.3,.5,.9,.5],index:[.55,1.0,.5,.05],middle:[1.42,1.75,1.1,0],ring:[1.45,1.75,1.1,0],pinky:[1.45,1.7,1.1,0]};
 const FP={grip:'trigger',stock:'trigger',support:'foregrip',cup:'grip',mag:'mag',pinch:'pinch',ball:'rock'},GR={grip:.013,stock:.018,support:.022,cup:.03,mag:.02,pinch:.006,ball:.026},fd=V(),td=V();
 // Model anchors specify the centre being held. Convert to the palm frame
 // before interpolating with the older reload and throw animation tracks.
 function centre(p,o,pose){p.add(fd.set(0,.012+GR[pose],.012).applyQuaternion(o))}
 // Palm under the furniture, thumb runs forward along the near face.
 const wrap=(bend,k,thumb)=>({thumb,index:[bend-.1,k+.07,.5,.025],middle:[bend,k+.09,.54,0],ring:[bend+.08,k+.1,.58,-.02],pinky:[bend+.12,k+.1,.6,-.04]});
 const narrow=wrap(1.02,.68,[.16,-.08,.21,.18]),wide=wrap(.91,.68,[.33,-.187,.37,.16]),tube=wrap(.49,.56,[.86,-.44,.82,.32]);
 const stock={thumb:[1.12,.49,.69,.38],index:[.11,.28,.17,.41],middle:[.92,1.2,.76,0],ring:[.97,1.24,.75,0],pinky:[1,1.21,.7,0]};
 // The guard opening and trigger depth differ even among wooden stocks.
 const pull={
  pistol:{index:[.02,1.29,1.1,.15]},ak:{index:[.03,.97,1.08,.34]},smg:{index:[.01,1.24,1.06,.27]},
  carbine:{index:[.21,.52,.86,.21]},crossbow:{index:[.14,.63,.42,.1]},shotgun:{index:[.25,.47,.32,.19]},
  launcher:{index:[.01,1.1,1.04,.36]}
 };
 const cup={...arms.FINGER_POSES.grip,thumb:[-.44,.27,-.04,-.07],index:[.69,1.06,.58,-.06]};
 // Keep both thumbs beside the tiller, clear of the bolt and string.
 const bowStock={...stock,thumb:[-.04,.25,.14,.18]};
 const tiller=wrap(1,.66,[.14,-.07,.22,.18]);
 const ready={...arms.FINGER_POSES.trigger,thumb:[.96,.39,.76,.8],index:[.08,.21,.13,.31]};
 const pistolReady={...ready,thumb:[.77,.47,.65,.51],index:[.04,1.18,.92,.15]};
 const pistolOne={...ONE,thumb:pistolReady.thumb};
 function shared(h,A,dt){const p=h.poseName;fd.set(0,0,-1).applyQuaternion(h.quaternion);td.set(h.mir?1:-1,0,0).applyQuaternion(h.quaternion);A.orient(fd,td);A.radius=GR[p];A.pos.set(0,-(.012+GR[p]),-.012).applyQuaternion(h.quaternion).add(h.position);
  const support=id==='crossbow'?tiller:GR.support>.04?tube:GR.support>.02?wide:narrow;
  const fingers=p==='grip'?(id==='pistol'?pistolReady:ready):p==='stock'?(id==='crossbow'?bowStock:stock):p==='cup'?cup:p==='support'?support:FP[p];
  A.fingers(fingers,dt>0?1-Math.exp(-dt*16):1)
 }
 // throwables
 const thr={grenade:grenade(M),molotov:molotov(M)};for(const k in thr){thr[k].root.visible=false;root.add(thr[k].root)}
 // muzzle flash (view space, additive)
 const fc=document.createElement('canvas');fc.width=fc.height=128;{const x=fc.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.18,'rgba(255,225,150,.95)');g.addColorStop(.45,'rgba(255,140,40,.35)');g.addColorStop(1,'rgba(255,80,0,0)');x.fillStyle='#000';x.fillRect(0,0,128,128);x.globalCompositeOperation='lighter';for(let i=0;i<6;i++){x.save();x.translate(64,64);x.rotate(i*1.047+.3*(i%2));x.scale(1,.16+.05*(i%3));x.translate(-64,-64);x.fillStyle=g;x.fillRect(0,0,128,128);x.restore()}x.save();x.translate(64,64);x.scale(.5,.5);x.translate(-64,-64);x.fillStyle=g;x.fillRect(0,0,128,128);x.restore()}
 const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;const fm=new THREE.MeshBasicMaterial({map:ft,color:new THREE.Color(3.4,2.5,1.7),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});fm.onBeforeCompile=s=>{Object.assign(s.uniforms,VM);s.vertexShader='uniform float vmK,vmHide;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.xy*=vmK;gl_Position.z=gl_Position.z*.04-gl_Position.w*.96;if(vmHide>.5)gl_Position=vec4(3.,3.,3.,1.);')};fm.customProgramCacheKey=()=>'vmflash';
 const flash=new THREE.Group();{const p=new THREE.PlaneGeometry(1,1),a=new THREE.Mesh(p,fm);flash.add(a);for(const r of[0,Math.PI/2]){const g=p.clone();g.scale(1.9,.55,1);g.translate(.62,0,0);g.rotateY(Math.PI/2);g.rotateZ(r);flash.add(new THREE.Mesh(g,fm))}flash.children.forEach(m=>{m.frustumCulled=false;m.renderOrder=22})}flash.visible=false;root.add(flash);let flashT=0,flashS=1,flashR=0;
 // state
 const kz=new Spring(420,30),kp=new Spring(380,26),kr=new Spring(300,20),kx=new Spring(260,22),ix=new Spring(120,15),iy=new Spring(120,15),land=new Spring(170,16),chX=new Spring(70,2.2),chZ=new Spring(70,2.2);
 let id='pistol',aim=0,sprint=0,bobP=0,bobA=0,crouch=0,yaw0=null,pitch0=0,air=0,kick=1,vy=0;const P=[0,0,0,0,0,0],mg=[0,0,0,0,0,0],hd={},q=new THREE.Quaternion(),q2=new THREE.Quaternion(),v=V(),w=V(),e=new THREE.Euler(0,0,0,'YXZ'),z3=V(0,0,1);
 const MAG=E(-.55,-.15,Math.PI/2),PIN=E(-.55,-1.0,-.35),OUTQ=E(-.4,-.4,1),SHQ=E(.6,-.75,Math.PI/2+.55),BLQ=E(-.35,-1.25,.35);
 // Left-hand anchor -> position/orientation in weapon space
 function anchor(a,m,d,p,o){let pose=m.support.pose;if(a==='s'){p.fromArray(m.support.p);if(d.id==='shotgun')p.z+=bolt*m.travel;e.set(...m.support.r);o.setFromEuler(e);centre(p,o,pose)}
  else if(a==='m'){p.fromArray(m.magHold.p);v.set(mg[0],mg[1],mg[2]);p.add(v);p.x-=.030;p.z+=.02;o.copy(MAG);e.set(mg[3],mg[4],mg[5]);q2.setFromEuler(e);o.premultiply(q2);pose='mag'}
  else if(a==='o'){p.set(-.16,-.42,.10);o.copy(OUTQ);pose='mag'}
  else if(a==='b'){pose='ball';if(d.id==='crossbow'){p.set(-.012,.068,-.232+str*.215+.012);o.copy(BLQ)}else if(d.id==='ak'){p.set(-.022,.094,-.060+bolt*.075);o.copy(BLQ)}else if(d.id==='smg'){p.set(-.062,.072,-.098+bolt*m.travel);o.copy(BLQ)}else{p.set(-.034,.066,.046+bolt*.022);o.copy(BLQ)}}
  else{pose='pinch';const r=m.parts.round;p.copy(r.position);if(d.id==='shotgun'){if(a==='q')p.set(-.085,-.120,.010);else p.add(v.set(-.048,-.046,.032));o.copy(SHQ);return pose}if(d.id==='launcher'){pose='mag';p.add(v.set(-.052,-.006,-.02));o.copy(MAG);return pose}if(d.id==='carbine')p.add(v.set(-.034,.044,.030));else p.add(v.set(-.034,.044,.03));o.copy(PIN);if(a==='q'){p.set(-.12,-.10,.06)}}
  return pose}
 const im=new THREE.Matrix4();let bolt=0,str=1,lift=0;const pa=V(),pb=V(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
 const api={root,M,models,thr,VM,flash,setCoat:arms.setCoat,
  get aim(){return aim},springs:{kz,kp,kr},
  // attachments: list of ids on that gun, d: its numbers with them
  fit(n,list,d){const m=models[n];DEFS[n]=d;m.muzzle=m.base.muzzle;m.sight=m.base.sight;for(const a in m.att){const g=m.att[a],on=list.includes(a);g.visible=on;if(on){m.muzzle=g.userData.muzzle||m.muzzle;m.sight=g.userData.sight||m.sight}}if(m.std)m.std.visible=!list.includes('bigmag')},
  select(n){for(const k in models)models[k].root.visible=k===n;id=n;chX.v+=1.2},
  kick(mult=1){const d=DEFS[id].kick,a=1-aim*.45;kz.v+=d.z*32*mult*(1-aim*.25);kp.v+=d.p*30*mult*a*(1-aim*.45);kr.v+=(Math.random()<.5?-1:1)*d.r*24*mult;kx.v+=(Math.random()-.5)*.10*mult*(1-aim);chX.v+=1.6*mult;chZ.v+=(Math.random()-.5)*3;if(!DEFS[id].suppressed){flash.visible=true;flashT=.042;flashS=(id==='launcher'?.46:DEFS[id].big?.34:id==='smg'?.17:.21)*(.85+Math.random()*.35);flashR=Math.random()*6.28}else if(id!=='crossbow'){flash.visible=true;flashT=.02;flashS=.035}},
  land(s){land.v-=Math.min(1,s*.09)},
  // point in weapon space -> true world position that appears at the same pixel
  toWorld(a,out){const m=models[id];out.fromArray(a);gun.updateMatrixWorld(true);m.root.localToWorld(out);camera.worldToLocal(out);out.x*=VM.vmK.value;out.y*=VM.vmK.value;return camera.localToWorld(out)},
  rootToWorld(p,out){out.copy(p);out.x*=VM.vmK.value;out.y*=VM.vmK.value;return camera.localToWorld(out)},
  // where the sight line projects (NDC); used by tests to prove sights == shot
  sightNdc(){const m=models[id],r=[];for(const k of['rear','front']){const p=V(...m.sight[k]);root.updateMatrixWorld(true);m.root.localToWorld(p);camera.worldToLocal(p);p.applyMatrix4(camera.projectionMatrix);r.push([p.x*VM.vmK.value,p.y*VM.vmK.value])}return r},
  update(dt,S){ // S:{aiming,sprinting,speed,crouched,grounded,vy,bobPhase,draw 0..1,action:{kind,t,dur}|null,empty,loaded,throw:{k,kind,released}|null,yaw,pitch,scoped}
   reflections(dt);
   const d=DEFS[id],m=models[id],pl=ctx.player;
   aim+=Math.max(-dt/(d.adsT*.85),Math.min(dt/d.adsT,(S.aiming?1:0)-aim));const a=ss(aim),ia=1-a;sprint+=((S.sprinting?1:0)-sprint)*damp(S.sprinting?9:14,dt);crouch+=((S.crouched?1:0)-crouch)*damp(8,dt);air+=((S.grounded===false?1:0)-air)*damp(7,dt);
   const bobT=S.grounded===false?0:Math.min(1.25,S.speed/4.2);bobA+=(bobT-bobA)*damp(8,dt);bobP+=dt*(2.2+S.speed*1.55);const ph=S.bobPhase??bobP;
   if(yaw0===null){yaw0=S.yaw;pitch0=S.pitch}let dy=S.yaw-yaw0;if(dy>3)dy-=6.283;if(dy<-3)dy+=6.283;const dp=S.pitch-pitch0;yaw0=S.yaw;pitch0=S.pitch;if(dt>0){ix.v+=Math.max(-.06,Math.min(.06,dy))*7;iy.v+=Math.max(-.06,Math.min(.06,dp))*7;chX.v+=dy*-9;chZ.v+=dp*5}
   for(const s of[kz,kp,kr,kx,ix,iy,land,chX,chZ])s.step(dt);
   // animation tracks
   let L='s',L2='s',Lk=0,Rk=0,Ra='g',Rb='g';P.fill(0);mg.fill(0);bolt=S.empty&&id==='pistol'?1:0;lift=0;let round=null;str=id==='crossbow'?(S.empty?0:1):1;const A=S.action;
   if(A){const T=ANIM[id][A.kind],t=Math.min(1,A.t/A.dur);if(T){if(T.root)sample(T.root,t,P);if(T.mag)sample(T.mag,t,mg);if(T.bolt)bolt=sample(T.bolt,t);if(T.lift)lift=sample(T.lift,t);if(T.string)str=S.empty||t<.6?sample(T.string,t):1;if(T.hand){sample(T.hand,t,hd);L=hd.a;L2=hd.b;Lk=hd.k}if(T.rhand){sample(T.rhand,t,hd);Ra=hd.a;Rb=hd.b;Rk=hd.k}if(T.round&&t>=T.round[0][0])round=sample(T.round,t,[0,0,0,0,0,0])}
    if(A.kind==='open'||A.kind==='round'||A.kind==='close'){if(!T.hand){L=L2='s';if(A.kind==='open'&&t>.6){L2='q';Lk=ss((t-.6)/.4)}if(A.kind==='close'&&t<.35){L='q';L2='s';Lk=ss(t/.35)}}}}
   // body pose
   const breathe=Math.sin(ctx.time*1.35),br2=Math.sin(ctx.time*.83+1),idle=ia*.9+.02,b=bobA*(1-a*.93),sB=Math.sin(ph),cB=Math.cos(ph),tz=S.draw<1?1-ss(S.draw):0,th=S.throw?S.throw.k:0,sp=sprint*(1-a)*(A?.25:1);
   const hx=mix(d.hip[0],-m.sight.rear[0],a),hy=mix(d.hip[1],-m.sight.rear[1],a),hz=mix(d.hip[2],-d.adsZ,a);
   gun.position.set(hx+P[0]*(1-a*.2)+cB*b*.0085-ix.x*.10*(1-a*.96)+br2*.0012*idle+kx.x*.05*ia-.045*sp-.10*th,
    hy+P[1]-Math.abs(sB)*b*.0095+breathe*.0016*idle-iy.x*.08*(1-a*.96)+land.x*.12*(1-a*.8)-crouch*ia*.004-.035*sp-tz*.24-.26*th-air*.012*ia,
    hz+P[2]+kz.x*(1-a*.2)+.03*sp+tz*.03+crouch*ia*.012);
   e.set(d.hipR[0]*ia+P[3]+kp.x-iy.x*.55*(1-a*.97)+sB*cB*b*.018-.30*sp-tz*.85-.5*th+land.x*.25*ia+breathe*.003*idle+air*.05*ia,
    d.hipR[1]*ia+P[4]+ix.x*.75*(1-a*.97)+cB*b*.012+.62*sp+tz*.25+.3*th,
    d.hipR[2]*ia+P[5]+kr.x*(1-a*.5)+ix.x*.9*ia-cB*b*.02-.22*sp+tz*.3-crouch*ia*.05);
   // one hand on skis: arm out further, the gun tipped inwards around the line of sight
   one+=(((pl.ski?.oneHand||pl.oneHand)?1:0)-one)*(1-Math.exp(-9*dt));if(one>.002){const r=.24*one,h=m.sight.rear[1];e.z+=r;gun.position.x+=h*Math.sin(r)*a+.02*one*ia;gun.position.y+=h*(1-Math.cos(r))*a-.012*one*ia;gun.position.z-=.13*one}gun.quaternion.setFromEuler(e);
   // moving parts
   const pt=m.parts;if(pt.mag){pt.mag.position.set(mg[0],mg[1],mg[2]);pt.mag.rotation.set(mg[3],mg[4],mg[5]);pt.mag.visible=mg[1]>-.4}
   if(!A&&S.cyc>0&&!d.manual)bolt=Math.max(bolt,Math.sin(Math.min(1,S.cyc)*Math.PI));if(id==='pistol')pt.bolt.position.z=bolt*.022;if(id==='ak')pt.bolt.position.z=bolt*.075;if(m.travel)pt.bolt.position.z=bolt*m.travel;if(id==='carbine'){pt.bolt.rotation.z=lift*1.15;pt.bolt.position.z=bolt*.088}if(m.setString)m.setString(str);
   if(pt.round){const r=pt.round,R0=m.round0||(id==='carbine'?[.004,.050,-.012]:[0,.0415,-.022]);if(round){r.visible=true;r.position.set(R0[0]+round[0],R0[1]+round[1],R0[2]+round[2]);r.rotation.set(round[3],round[4],0)}else{r.position.fromArray(R0);r.rotation.set(0,0,0);r.visible=(id==='crossbow'||id==='launcher')&&S.loaded&&(!A||A.kind!=='tac')}}
   pt.charm.rotation.set(chX.x*.35-e.x*.8,0,chZ.x*.3-e.z+.0);
   GR[m.grip.pose]=m.grip.radius;GR[m.support.pose]=m.support.radius;
   // left hand
   const p1=anchor(L,m,d,pa,qa),p2=anchor(L2,m,d,pb,qb);pa.lerp(pb,Lk);if(L!==L2)pa.y-=Math.sin(Lk*Math.PI)*.025,pa.x-=Math.sin(Lk*Math.PI)*.02;qa.slerp(qb,Lk);LH.pose(Lk<.5?p1:p2);
   m.root.updateMatrix();gun.updateMatrix();{const g=m.att?.reddot,u=g?.userData;if(g?.visible){v.set(0,0,0).applyMatrix4(im.copy(gun.matrix).invert());const x=v.x-u.win[0],y=v.y-u.win[1];u.dot.visible=Math.abs(x)<u.win[2]&&Math.abs(y)<u.win[3];u.dot.position.x=x;u.dot.position.y=u.win[1]+y-g.position.y}} // the dot sits where the eye looks along the gun
   LH.position.copy(pa).applyMatrix4(gun.matrix);LH.quaternion.copy(gun.quaternion).multiply(qa);
   // right hand
   pa.fromArray(m.grip.p);e.set(...m.grip.r);qa.setFromEuler(e);let rp=m.grip.pose;centre(pa,qa,rp);if(Ra==='b'||Rb==='b'){const k=Ra==='b'?(Rb==='b'?1:1-Rk):Rk;const an=lift*1.15;pb.set(.046*Math.cos(an)+.030*Math.sin(an)+.012,.044+.046*Math.sin(an)-.030*Math.cos(an)+.020,.075+bolt*.088);e.set(-.35,.55,-.75);qb.setFromEuler(e);pa.lerp(pb,k);qa.slerp(qb,k);if(k>.45)rp='mag'}
   RH.pose(rp);RH.position.copy(pa).applyMatrix4(gun.matrix);RH.quaternion.copy(gun.quaternion).multiply(qa);
   // throwing hand replaces the gun hand
   for(const k in thr)thr[k].root.visible=false;if(S.throw&&th>.02){const T=S.throw,o=thr[T.kind].root,s=ss(T.swing);pa.set(mix(.20,-.02,s),mix(-.19,-.06,s)-(1-th)*.35-(s>.5?(s-.5)*.6:0),mix(-.34,-.62,s));e.set(mix(.55,-.9,s),mix(-.15,.1,s),mix(-.25,.1,s));q.setFromEuler(e);RH.pose('ball');RH.position.copy(pa);e.set(.15,.1,-Math.PI/2+.25);RH.quaternion.copy(q).multiply(q2.setFromEuler(e));if(!T.released){o.visible=true;o.position.set(T.kind==='molotov'?-.047:-.044,T.kind==='molotov'?.01:.012,-.030).applyQuaternion(q).add(pa);o.quaternion.copy(q);if(thr[T.kind].pin)thr[T.kind].pin.visible=T.t<.22}
    LH.position.y-=.15*th}
   shared(RH,arms.right,dt);shared(LH,arms.left,dt);arms.left.visible=!(pl.ski?.oneHand||pl.oneHand);if(one>.01)arms.right.fingers(id==='pistol'?pistolOne:ONE,one);if(S.fire&&!S.throw)arms.right.fingers(pull[id],.96);arms.update()
   // muzzle flash follows the muzzle
   if(flashT>0){flashT-=dt;v.fromArray(m.muzzle).applyMatrix4(gun.matrix);flash.position.copy(v);flash.quaternion.copy(gun.quaternion).multiply(q2.setFromAxisAngle(z3,flashR));flash.scale.setScalar(flashS);if(flashT<=0)flash.visible=false}
   const fov=mix(d.vmFov,d.adsFov,a);VM.vmK.value=1/(camera.projectionMatrix.elements[5]*Math.tan(fov*Math.PI/360))},
  reset(){for(const s of[kz,kp,kr,kx,ix,iy,land,chX,chZ])s.zero();aim=sprint=bobA=air=crouch=0;yaw0=null;flashT=0;flash.visible=false}};
 return api}
