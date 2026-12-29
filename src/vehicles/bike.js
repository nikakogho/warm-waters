// A light single-cylinder motorcycle of invented design. It uses the ordinary vehicle body: two narrow pairs of wheel rays, one pair per wheel,
// and `balance`, which leans it into a turn and keeps it up. Everything else (tyres, engine, theft, saves) sees one more vehicle.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CAR,BIKE} from './tune.js';

export const kit={label:'Motorcycle',bike:true,tall:false,roof:1.25,mass:BIKE.mass,yaw:BIKE.yaw,cover:BIKE.cover,armor:BIKE.armor,
 eye:[0,.93,.30],extents:[.34,1.06],axle:.70,track:.13,face:.19,springs:[.85,.8],wheelAt:[0,.42,-.42],dash:[0,.175,-.045],grip:[.345,.217,.146],
 hull:[...[-.78,-.39,0,.39,.78].map(z=>[0,-.06,z,.21]),[0,.24,-.42,.22],[0,.30,.05,.20],[0,.26,.45,.19]],
 drive:{...CAR.drive,...BIKE.drive},cabin:[-.7,-.6,-1.35,.7,1.7,1.35],box:[[-.17,-.34,-1.02,.17,.36,1.0]]};

const F=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
// Lean angle to the right of vertical, and one step of the rider's (or the stand's) balance. wb: angular speed about the back axis.
export const lean=B=>Math.atan2(B.U.dot(F.crossVectors(UP,B.B).normalize()),B.U.y);
export function balance(B,h,vf,yawRate,grounded){
 // knocked over: he lies on his side until somebody lifts him by getting on
 if(!B.down&&!B.ridden&&!B.dead&&!(B.lift>0)&&B.U.y<.5)B.down=1; // also after loading a save
 if(B.down&&B.ridden){B.down=0;B.lift=1.2}
 if(B.lift>0)B.lift-=h;
 if(B.down&&!B.dead){const l=lean(B),side=l<0?-1:1;return (BIKE.fall*(l-side*1.32)-BIKE.fall*.35*B.w.dot(B.B))*h}
 if(B.dead||!grounded&&!(B.lift>0))return 0;
 const turn=Math.atan2(vf*yawRate,CAR.gravity*.8),want=!B.ridden&&Math.abs(vf)<.6?-BIKE.stand:-Math.min(BIKE.lean,Math.max(-BIKE.lean,turn));
 return (BIKE.k*(lean(B)-want)-BIKE.c*B.w.dot(B.B))*h
}

const PAINT=0x7c2f27,DK=0x1c1c1c,ST=0x8d9091,RUB=0x191919,SEAT=0x2a231e,R=.34,HEAD=[0,.88,-.44],RAKE=.44;
let shared=null;
function parts({G,slab,cyl,tube}){
 const X=[0,0,Math.PI/2],Z=[Math.PI/2,0,0],frame=[],fork=[],wheel=[],stand=[];
 const ball=(p,s,c)=>G(new THREE.SphereGeometry(1,20,14).scale(...s),c,p);
 // tank, seat, side covers
 frame.push(ball([0,.87,-.17],[.135,.125,.275],PAINT),ball([0,.835,-.12],[.142,.075,.25],PAINT),cyl([0,.995,-.2],.035,.022,ST),ball([0,.87,-.17],[.1385,.011,.2795],0xd9c9a2));
 frame.push(slab(0,.845,.35,.24,.095,.60,SEAT,.04),slab(0,.80,.36,.19,.05,.60,DK,.015));
 for(const s of [-1,1])frame.push(slab(s*.105,.655,.23,.03,.20,.25,PAINT,.012,[0,0,s*.06]));
 // cradle frame
 for(const s of [-1,1])frame.push(
  tube([[s*.03,.90,-.42],[s*.085,.55,-.34],[s*.09,.30,-.22],[s*.09,.27,.16],[s*.10,.42,.30],[s*.095,.77,.40]],.017,DK),
  tube([[s*.03,.86,-.40],[s*.08,.79,0],[s*.10,.77,.40],[s*.11,.79,.74]],.017,DK),
  // swing arm and shock
  tube([[s*.095,.37,.17],[s*.105,.35,.70]],.018,DK),cyl([s*.12,.565,.565],.020,.36,ST,[-.32,0,0],10),cyl([s*.12,.555,.56],.033,.20,DK,[-.32,0,0],12));
 // engine: crankcase, finned cylinder leaning forward, carburettor
 frame.push(slab(0,.375,-.02,.22,.21,.40,ST,.04),cyl([.125,.375,.04],.085,.035,0x9da0a0,X),cyl([-.125,.375,-.03],.095,.035,0x9da0a0,X),cyl([0,.60,-.09],.058,.28,DK,[-.16,0,0]));
 for(let i=0;i<7;i++)frame.push(cyl([0,.505+i*.031,-.072-i*.005],.092,.010,0x74777a,[-.16,0,0],20));
 frame.push(slab(0,.745,-.115,.12,.06,.15,ST,.015),cyl([.02,.60,.07],.032,.12,ST,Z));
 // exhaust on the right, footrests, stand, tail
 frame.push(tube([[.03,.655,-.17],[.07,.56,-.30],[.125,.34,-.26],[.145,.29,.02]],.021,ST),cyl([.155,.345,.47],.042,.90,ST,[Math.PI/2-.08,0,0]),cyl([.155,.382,.925],.026,.03,DK,Z));
 for(const s of [-1,1])frame.push(cyl([s*.20,.33,.10],.016,.17,RUB,X),slab(s*.12,.62,.735,.03,.03,.10,DK,.005));
 stand.push(tube([[0,0,0],[-.07,-.12,.05],[-.135,-.225,.09]],.011,ST),slab(-.14,-.226,.095,.05,.012,.03,ST,.003));
 frame.push(fender(.74,.40),slab(0,.775,.755,.05,.02,.20,DK,.005),slab(0,.79,.85,.08,.06,.05,0xa01b14,.012),slab(0,.665,.955,.19,.12,.008,0xe9e2cb,.003,[.25,0,0]));
 function fender(z,y){ // a strip over the rear wheel
  const g=new THREE.CylinderGeometry(R+.055,R+.055,.13,18,1,true,-.55,1.95);g.rotateZ(Math.PI/2);g.rotateX(-Math.PI/2+.35);return G(g,PAINT,[0,y-.055,z-.03])
 }
 // everything that turns with the bars, around the steering head
 const at=(x,y,z)=>[x-HEAD[0],y-HEAD[1],z-HEAD[2]];
 for(const s of [-1,1])fork.push(tube([at(s*.085,1.0,-.40),at(s*.085,.66,-.555),at(s*.085,.35,-.70)],.019,ST),tube([at(s*.085,.60,-.583),at(s*.085,.34,-.704)],.026,DK),
  tube([at(s*.03,1.02,-.40),at(s*.13,1.10,-.40),at(s*.23,1.11,-.355),at(s*.40,1.09,-.265)],.0125,ST),cyl(at(s*.345,1.097,-.294),.0185,.13,RUB,[0,-s*.49,Math.PI/2]),
  tube([at(s*.22,1.105,-.375),at(s*.29,1.09,-.385),at(s*.42,1.075,-.325)],.006,ST),tube([at(s*.17,1.10,-.375),at(s*.24,1.22,-.40)],.005,DK),slab(...at(s*.26,1.25,-.40),.11,.07,.018,DK,.012),
  // what a mirror shows behind him: sky, the houses, the road
  slab(...at(s*.26,1.2695,-.389),.098,.019,.004,0x6f8391,.001),slab(...at(s*.26,1.2505,-.389),.098,.020,.004,0x4b4a42,.001),slab(...at(s*.26,1.231,-.389),.098,.020,.004,0x2d2f31,.001));
 fork.push(slab(...at(0,.985,-.405),.23,.03,.07,DK,.01),slab(...at(0,.78,-.50),.23,.035,.07,DK,.01),cyl(at(0,.93,-.55),.092,.13,DK,Z,24),cyl(at(0,.93,-.622),.082,.02,0xf2e9cb,Z,24));
 // instrument cups with a bright rim, switch and key between them
 for(const s of [-1,1])fork.push(cyl([s*.08,.175-.017,-.045-.024],.061,.052,DK,[.951,0,0],24),cyl([s*.08,.175-.0060,-.045-.0084],.0635,.006,ST,[.951,0,0],24));
 fork.push(cyl([0,.14,-.045],.020,.04,DK,[.951,0,0],14),cyl([0,.158,-.020],.012,.006,ST,[.951,0,0],12),slab(0,.172,-.004,.003,.022,.014,ST,.001),slab(0,.125,-.055,.19,.012,.05,DK,.004));
 {const g=new THREE.CylinderGeometry(R+.045,R+.045,.115,16,1,true,-.9,1.5);g.rotateZ(Math.PI/2);g.rotateX(-Math.PI/2-.1);fork.push(G(g,PAINT,at(0,.34,-.70)))}
 // wheel: tyre, rim, hub, spokes
 wheel.push(G(new THREE.TorusGeometry(R-.048,.048,12,36).rotateY(Math.PI/2),RUB),G(new THREE.TorusGeometry(R-.092,.013,8,36).rotateY(Math.PI/2),ST),cyl([0,0,0],.05,.13,ST,X,16),cyl([.05,0,0],.085,.02,0x6b6d6e,X,20));
 for(let i=0;i<18;i++){const a=i/18*Math.PI*2,b=a+(i%2?.5:-.5),s=i%3-1;wheel.push(tube([[s*.045,Math.cos(b)*.05,Math.sin(b)*.05],[0,Math.cos(a)*(R-.095),Math.sin(a)*(R-.095)]],.0024,ST))}
 return {frame:mergeGeometries(frame).translate(0,-CAR.ride,0),fork:mergeGeometries(fork),wheel:mergeGeometries(wheel),stand:mergeGeometries(stand)}
}
 // the rider's own legs, seen when he looks down: thigh, shin and boot, joined at the knee by two-bone reach
const LEG=[.45,.44],HIP=[.115,.90,.40],PEG=[.205,.425,.135],DOWN=[.375,.105,.20],TROUSER=0x39423f,BOOT=0x2b2119;
let limbs=null,cloth=null;
function legs({G,slab},root){
 const m=cloth??=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0});
 limbs??=(()=>{
  // cloth with folds; along -Y from the joint
  const tube=(r0,r1,l,seed)=>{const g=new THREE.CylinderGeometry(r0,r1,l,16,9,true).translate(0,-l/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.035*Math.sin(y*38+a*2+seed)+.025*Math.sin(a*3+y*17);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();return G(g,TROUSER)};
  const ball=(r,y)=>G(new THREE.SphereGeometry(r,14,10),TROUSER,[0,y,0]);
  return {thigh:mergeGeometries([tube(.092,.074,LEG[0],0),ball(.0745,-LEG[0]),ball(.0925,0)]),shin:mergeGeometries([tube(.072,.058,LEG[1]-.05,2),G(new THREE.CylinderGeometry(.056,.054,.13,14).translate(0,-LEG[1]+.03,0),BOOT)]),
   boot:mergeGeometries([slab(0,-.045,-.065,.094,.085,.27,BOOT,.036),slab(0,-.088,-.065,.098,.022,.285,0x141210,.008)])}
 })();
 const Y=new THREE.Vector3(0,-1,0),hip=new THREE.Vector3(),foot=new THREE.Vector3(),knee=new THREE.Vector3(),d=new THREE.Vector3(),pole=new THREE.Vector3(),mk=g=>{const x=new THREE.Mesh(g,m);x.receiveShadow=true;x.visible=false;root.add(x);return x};
 const L=[-1,1].map(s=>({s,thigh:mk(limbs.thigh),shin:mk(limbs.shin),boot:mk(limbs.boot)}));let down=0;
 return (B,on)=>{
  for(const l of L)l.thigh.visible=l.shin.visible=l.boot.visible=on;if(!on){down=0;return}
  // left foot on the ground while he stands
  down+=((Math.abs(B.fwd)<1.1&&B.grounded&&!(B.lift>0)?1:0)-down)*.14;
  for(const {s,thigh,shin,boot} of L){const k=s<0?down:0;
   hip.set(s*HIP[0],HIP[1]-CAR.ride,HIP[2]);foot.set(...PEG).lerp(d.set(...DOWN),k);foot.x*=s;foot.y+=-CAR.ride+.10*Math.sin(k*Math.PI)*.6;
   d.subVectors(foot,hip);const D=Math.min(d.length(),LEG[0]+LEG[1]-.004);d.normalize();const c=(LEG[0]**2+D*D-LEG[1]**2)/(2*D),h=Math.sqrt(Math.max(0,LEG[0]**2-c*c));
   pole.set(s*(.20+.25*k),.35,-1);pole.addScaledVector(d,-pole.dot(d)).normalize();knee.copy(hip).addScaledVector(d,c).addScaledVector(pole,h);
   thigh.position.copy(hip);thigh.quaternion.setFromUnitVectors(Y,pole.subVectors(knee,hip).normalize());shin.position.copy(knee);shin.quaternion.setFromUnitVectors(Y,pole.subVectors(foot,knee).normalize());boot.position.copy(foot);boot.rotation.set(k?0:.06,-s*(.10+.12*k),0)}
 }
}
// same shape as the result of buildCar
export function buildBike(S,tools){
 shared??=parts(tools);
 const root=new THREE.Group(),mk=(g,p=root)=>{const m=new THREE.Mesh(g,S.m);m.castShadow=m.receiveShadow=true;p.add(m);return m};root.name='vehicle';
 const body=mk(shared.frame),bars=new THREE.Group();bars.position.set(HEAD[0],HEAD[1]-CAR.ride,HEAD[2]);root.add(bars);
 const fork=mk(shared.fork,bars),rear=mk(shared.wheel),front=mk(shared.wheel,bars),axis=new THREE.Vector3(0,Math.cos(RAKE),Math.sin(RAKE)),stand=mk(shared.stand),all=[body,fork,rear,front,stand];stand.position.set(-.10,.30-CAR.ride,.05);const ride=legs(tools,root);
 return {root,windows:null,mount:null,recoil:0,body,bars,rim:bars,column:bars,dash:bars,wheels:[{g:front,m:front},{g:rear,m:rear}],
  burn(on){for(const m of all)m.material=on?S.burnt:S.m},
  sync(B,k){B.pose(k,root.position,root.quaternion);const [f,,r]=B.wheels,drop=CAR.wheel.r-R;
   bars.quaternion.setFromAxisAngle(axis,B.steer*.85);
   front.position.set(0,f.y-drop-bars.position.y,-kit.axle-HEAD[2]);rear.position.set(0,r.y-drop,kit.axle);
   for(const [m,w] of [[front,f],[rear,r]]){m.rotation.x=-w.spin;m.scale.set(1+.35*(1-w.air),1-.09*(1-w.air),1-.09*(1-w.air))}
   ride(B,B.ridden&&!B.dead);stand.rotation.set(B.ridden||B.down?-1.35:0,0,B.ridden||B.down?-.5:0);root.updateMatrixWorld(true)}}
}
