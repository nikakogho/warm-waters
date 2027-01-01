import {MMC_RED} from './mmc-paint.js';
import {sportHelm,streetStyle,modernScan,modernBody,modernWheel,modernGlass,modernLights,cabinFor} from './modern.js';
import {fleetGeometry} from './fleet.js';
// The one vehicle: an invented, unmarked, open-top light off-roader. Built in code; heights here are above the ground, shifted to the centre of mass at the end.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CAR,TYRE} from './tune.js';
import {variants} from './transport.js';
import {coachwork,glazing,dials} from './coachwork.js';import {daylit} from './lamps.js';import {hatch,hatchGlass} from './hatch.js';import {lada,drivenBody,drivenWheel,drivenGlass,measures} from './lada.js';import {interior} from './occupant.js';import {buildMilitary} from './military.js';
export const PAINT={sand:0xa8946a,green:0x4b5540,courier:0x9a402c};
const DK=0x1d1e1c,RUB=0x1c1b1a,STEEL=0x74767a,SEAT=0x3a3128,C=new THREE.Color(),Y=-CAR.ride;let shared=null;
const G=(g,hex,p,r)=>{g=g.index?g.toNonIndexed():g;if(r)g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]);if(p)g.translate(...p);const P=g.attributes.position,N=g.attributes.normal,n=P.count,c=new Float32Array(n*3),u=new Float32Array(n*2);C.set(hex);
 for(let i=0;i<n;i++){c.set([C.r,C.g,C.b],i*3);const x=Math.abs(N.getX(i)),y=Math.abs(N.getY(i)),z=Math.abs(N.getZ(i));if(y>=x&&y>=z)u.set([P.getX(i),P.getZ(i)],i*2);else if(x>=z)u.set([P.getZ(i),P.getY(i)],i*2);else u.set([P.getX(i),P.getY(i)],i*2)}
 g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g};
// side profile [[z,y]...] pressed to a width of w, edges rounded by b
const plate=(prof,w,x,hex,b=.018)=>{const s=new THREE.Shape(prof.map(q=>new THREE.Vector2(...q))),g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.004,w-2*b),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2,curveSegments:8});g.rotateY(-Math.PI/2).translate(x+w/2-b,0,0);return G(g,hex)};
const slab=(x,y,z,sx,sy,sz,hex,b=.015,r)=>{const s=new THREE.Shape([[-sx/2,-sy/2],[sx/2,-sy/2],[sx/2,sy/2],[-sx/2,sy/2]].map(q=>new THREE.Vector2(...q)));b=Math.min(b,sx*.3,sy*.3,sz*.3);const g=new THREE.ExtrudeGeometry(s,{depth:sz-2*b,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:2});g.translate(0,0,-sz/2+b);return G(g,hex,[x,y,z],r)};
const tube=(pts,rad,hex)=>G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'catmullrom',.1),pts.length*7,rad,8),hex);
const cyl=(p,r,h,hex,rot,n=18)=>G(new THREE.CylinderGeometry(r,r,h,n),hex,p,rot);
function body(paint){const o=[],add=(...g)=>o.push(...g),dark=new THREE.Color(paint).multiplyScalar(.72).getHex();
 // hood and nose
 add(plate([[-1.74,.56],[-1.74,.98],[-1.60,1.05],[-.62,1.13],[-.62,.52]],1.06,0,paint,.035),slab(0,1.125,-1.12,.10,.03,.86,dark,.01,[.075,0,0]));
 for(let i=0;i<7;i++)add(slab(-.27+i*.09,.80,-1.752,.045,.26,.03,DK,.006));
 for(const s of[-1,1]){add(cyl([s*.43,.82,-1.755],.095,.05,DK,[Math.PI/2,0,0]),cyl([s*.43,.82,-1.775],.078,.03,0xe9e2c8,[Math.PI/2,0,0]),cyl([s*.70,.98,-1.62],.035,.05,0xd98a2a,[Math.PI/2,0,0]));
  // front wings, running board, sides with a low door cut
  add(plate([[-1.76,.86],[-1.70,.95],[-.80,.95],[-.60,.60],[-.60,.55],[-.66,.55],[-.84,.90],[-1.70,.90]],.34,s*.70,paint,.012));
  add(plate([[-.64,.42],[-.64,1.06],[-.50,1.06],[-.36,.70],[.34,.70],[.50,1.02],[1.74,1.02],[1.74,.74],[1.60,.74],[1.44,.90],[.84,.90],[.68,.74],[.62,.42]],.05,s*.80,paint,.012));
  add(slab(s*.70,.915,1.14,.26,.03,.80,paint,.008),slab(s*.57,.70,1.14,.025,.42,.82,dark,.008),slab(s*.86,.43,-.02,.16,.04,1.1,DK,.01));
  // seats in front
  add(slab(s*.38,.68,.24,.48,.13,.50,SEAT,.04),slab(s*.38,1.00,.53,.46,.56,.11,SEAT,.04,[.16,0,0]),slab(s*.38,.55,.26,.40,.14,.42,DK,.01));
  add(tube([[s*.70,1.0,.74],[s*.70,1.50,.72],[s*.62,1.62,.72],[0,1.64,.72]],.027,DK),tube([[s*.66,1.50,.74],[s*.66,1.05,1.40]],.02,DK));
  add(cyl([s*.72,.80,1.80],.04,.03,0x8a1f18,[Math.PI/2,0,0]),slab(s*.36,.44,-1.93,.05,.10,.10,STEEL,.01),slab(s*.45,.45,0,.09,.12,3.5,DK,.01))}
 add(slab(0,.52,.45,1.56,.05,2.55,0x3d3a33,.01),slab(0,.80,1.735,1.60,.46,.05,paint,.012),slab(0,.56,-1.86,1.62,.15,.10,DK,.02),slab(0,.50,1.84,1.5,.13,.09,DK,.02));
 add(slab(0,1.02,-.60,1.60,.17,.16,dark,.03),slab(-.38,1.115,-.63,.36,.045,.16,DK,.02));for(const x of[-.47,-.31])add(cyl([x,1.07,-.512],.05,.02,0x21282a,[Math.PI/2,0,0],32),G(new THREE.TorusGeometry(.056,.004,6,36),STEEL,[x,1.07,-.504]));
 // The local courier uses the same short wheelbase. Its forward view and
 // side exits stay clear, with a slatted market rack over the rear bench.
 if(paint===PAINT.courier){
  const cream=0xe4d2a9,wood=0x9c683a;
  for(const side of [-1,1]){
   add(slab(side*.831,.963,1.12,.016,.068,1.22,cream,.004));
   add(slab(side*.726,1.23,1.62,.042,.59,.04,STEEL,.008));
   for(let j=0;j<3;j++)add(slab(side*.736,1.07+j*.13,1.17,.032,.10,.98,wood,.006));
   for(const z of [.76,1.6])add(slab(side*.766,1.18,z,.025,.43,.035,DK,.004));
   add(slab(side*.675,1.524,1.17,.045,.046,1,STEEL,.006));
   add(slab(side*.50,.97,.98,.24,.37,.40,0x897a55,.026));
  }
  for(let i=0;i<5;i++)add(slab(0,1.56,.79+i*.198,1.52,.035,.12,wood,.009));
  for(let i=0;i<2;i++){
   const x=i?.344:-.344;
   add(slab(x,1.68,1.14,.63,.20,.67,i?0x766848:0x4c635b,.05));
   for(const dx of [-.19,.19])add(slab(x+dx,1.673,1.14,.045,.235,.69,DK,.012));
  }
  add(slab(0,.8,-1.79,.674,.293,.045,DK,.008));
  for(let i=0;i<4;i++)add(slab(0,.698+i*.064,-1.817,.646,.019,.023,cream,.004));
  // Two small stays support the folded frame above the crown of the hood.
  for(const x of [-.46,.46])add(slab(x,1.115,-1.21,.048,.13,.04,DK,.006));
 }
 // windscreen folded flat on the hood
 for(const x of[-.66,0,.66])add(slab(x,1.165,-.94,.035,.03,.56,DK,.008,[.07,0,0]));add(slab(0,1.18,-1.21,1.36,.035,.035,DK,.008),slab(0,1.145,-.67,1.36,.035,.035,DK,.008));
 // steering column, lever, transfer lever, bench in the bed, spare wheel, can
 add(tube([[-.38,.70,-.62],[-.38,1.10,-.335]],.02,DK),tube([[.02,.55,-.12],[.04,.90,-.02]],.012,STEEL),G(new THREE.SphereGeometry(.028,10,8),DK,[.04,.92,-.02]),tube([[-.05,.55,.05],[-.06,.74,.09]],.011,STEEL));
 add(slab(-.42,.72,1.12,.30,.10,.90,SEAT,.03),slab(.42,.72,1.12,.30,.10,.90,SEAT,.03));
 add(cyl([.12,.92,1.90],.35,.20,RUB,[Math.PI/2,0,0],26),cyl([.12,.92,1.93],.19,.18,dark,[Math.PI/2,0,0]),slab(-.56,.88,1.86,.18,.44,.17,0x59603f,.03),tube([[.55,.40,-.2],[.60,.36,.9],[.62,.38,1.78]],.03,STEEL));
 const g=mergeGeometries(o);g.translate(0,Y,0);g.computeBoundingSphere();return g}
function wheel(street=false){const r=CAR.wheel.r,w=CAR.wheel.w/2,o=[],prof=[[.21,-w*.8],[r*.86,-w],[r*.97,-w*.86],[r*.985,-w*.4],[r*.985,w*.4],[r*.97,w*.86],[r*.86,w],[.21,w*.8]].map(q=>new THREE.Vector2(...q)),R=[0,0,Math.PI/2];
 o.push(G(new THREE.LatheGeometry(prof,28),RUB,null,R));if(!street)for(let i=0;i<22;i++)for(const s of[-1,1]){const g=new THREE.BoxGeometry(.05,.022,w*.95);g.translate(0,r*.985,0).rotateY(0);g.applyMatrix4(new THREE.Matrix4().makeRotationZ((i+(s>0?.5:0))/22*Math.PI*2).multiply(new THREE.Matrix4().makeTranslation(0,0,s*w*.48)));o.push(G(g.rotateY(Math.PI/2),0x232220))}
 o.push(G(new THREE.LatheGeometry([[.05,.05],[.12,.055],[.17,.02],[.215,.075],[.222,.08]].map(q=>new THREE.Vector2(...q)),24),street?0x8f999d:0x8a7f62,null,[0,0,-Math.PI/2]),G(new THREE.LatheGeometry([[.222,-.08],[.12,-.05],[.0,-.05]].map(q=>new THREE.Vector2(...q)),24),0x3a382f,null,[0,0,-Math.PI/2]),cyl([.055,0,0],.052,.05,0x55503f,R,14));
 if(street){
  // A pressed steel road rim replaces the scout's projecting tread blocks.
  o.push(G(new THREE.LatheGeometry([[.195,.071],[.204,.09],[.218,.089],[.223,.077]].map(q=>new THREE.Vector2(...q)),24),0xd2d4cd,null,[0,0,-Math.PI/2]));
  for(let i=0;i<10;i++){
   const a=i/10*2*Math.PI;
   o.push(G(new THREE.CircleGeometry(.025,8),0x252827,[.05,Math.sin(a)*.151,Math.cos(a)*.151],[0,Math.PI/2,0]))
  }
 }
 for(let i=0;i<5;i++){const a=i/5*6.283;o.push(cyl([.058,Math.cos(a)*.085,Math.sin(a)*.085],.011,.02,STEEL,R,6))}return mergeGeometries(o)}
function rim(){const o=[G(new THREE.TorusGeometry(.185,.0145,12,64),0x282420),cyl([0,0,-.012],.036,.03,0x16140f,[Math.PI/2,0,0])];o.push(G(new THREE.TorusGeometry(.038,.003,6,28),0x9f9a85,[0,0,.004]));
 for(let i=0;i<56;i++){
  const a=i*Math.PI/28;
  o.push(G(new THREE.BoxGeometry(.005,.0015,.0014),0xa18863,[.177*Math.cos(a),.177*Math.sin(a),.012],[0,0,a+.75]))
 }
 for(const a of[0,2.2,-2.2]){const g=new THREE.BoxGeometry(.022,.17,.008).translate(0,-.09,-.006);g.rotateZ(a);o.push(G(g,STEEL))}return mergeGeometries(o)}
// The dials and steering wheel are the shared ones, so the dashboard stands where the other cars have it.
function ladaBody(kit,paint,color=paint==='taxi'?0xf1bd30:0x40637b,G){
 const box=(x,y,z,w,h,d,c)=>G(new THREE.BoxGeometry(w,h,d),c,[x,y,z]),dash=kit.eye[2]-.78,dark=0x1f2123;
 return drivenBody(kit,color,{taxi:paint==='taxi',made:interior(measures(),{wheel:false,seats:false}),extra:[box(0,.925,dash-.02,1.44,.15,.33,dark),box(-.38,1.025,dash+.10,.43,.17,.17,dark),...dials(G,cyl,1.035,dash)]})
}
import {createWindows} from './windows.js';import {buildBike} from './bike.js';
import {armed,gunParts} from './mounted.js';import {MOUNT} from './tune.js';
import {vehicleProfile} from './profiles.js';
function cityBody(s,kit,color,sport){
 if(s.parts.cabin)return modernBody(s,kit,color);
 const dash=kit.eye[2]-.78,box=(x,y,z,w,h,d,c)=>G(new THREE.BoxGeometry(w,h,d),c,[x,y,z]);
 const cab=interior(cabinFor(s.extras.style),{wheel:false});
 return modernBody(s,kit,color,cab,[box(0,.925,dash-.02,1.44,.15,.33,0x202328),
  box(-.38,1.025,dash+.10,.43,.17,.17,0x171a1d),...dials(G,cyl,1.035,dash)],sport)
}
export function buildCar(ctx,paint='sand',color,id,streetBody){
 if(!shared){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.15,side:THREE.DoubleSide});if(ctx.mats?.apply(m,'metal_painted',{normalScale:.5})){m.map=null;m.metalness=.25}m.name='vehicle';const burnt=new THREE.MeshStandardMaterial({color:0x2a2521,vertexColors:true,roughness:.95,metalness:.1,side:THREE.DoubleSide});shared={m,burnt,wheel:wheel(),rim:rim(),body:{}}}
 const S=shared;if(variants[paint]?.bike)return buildBike(S,{G,slab,cyl,tube});if(variants[paint]?.military)return buildMilitary(S,paint);const root=new THREE.Group(),mk=(g,p=root)=>{const m=new THREE.Mesh(g,S.m);m.castShadow=m.receiveShadow=true;p.add(m);return m};root.name='vehicle';
 const style=paint==='sedan'||paint==='truck'&&streetBody==='van'?streetStyle(id,streetBody):null;
 const kit=vehicleProfile(paint,style),street=paint==='sedan'||paint==='taxi'||!!style,modern=modernScan(style),real=street&&!modern?lada():null;
 const sport=id==='key-sport'&&style==='executive';if(id==='key-sport')color??=MMC_RED;
 const b=mk(S.body[(sport?'sport':style||paint)+(color??'')+(real?' scan':'')]||=(modern?cityBody(modern,kit,color,sport):kit?.hatch?hatch(kit,{G,color}):real?ladaBody(kit,paint,color,G):kit?coachwork(paint,kit,{G,plate,slab,cyl,color}):body(PAINT[paint]))),wheels=CAR.hull&&[0,1,2,3].map(i=>{const g=new THREE.Group(),m=mk(modern?(S[style+'Wheel']??=modernWheel(modern)):real?drivenWheel():street?(S.streetWheel??=wheel(true)):S.wheel,g);if(i%2===0)m.scale.x=-1;root.add(g);return{g,m}}),col=new THREE.Group();col.position.set(...(kit?.wheelAt||CAR.wheelAt));col.rotation.x=-.62;root.add(col);const sw=mk(modern?.parts.cabin?(S[style+'Rim']??=sportHelm(modern)):S.rim,col);
 let dash=null;
 if(modern?.parts.cabin){
  sw.material=modern.material;col.rotation.x=-.40;col.position.set(...kit.wheelAt);
  // Seat the shared live speed and hull gauges in the smaller binnacle.
  // The shared dashboard is positioned from the base paint in instruments.js.
  // Map its two dial centres onto each model's instrument cluster.
  const [x,y,z,sx,sy]=modern.extras.dials??{
   coupe:[.38,.7588,.203,.55,.64],exotic:[.36,.7328,.386,.55,.64],
   goblin:[.285,.7168,.378,.49,.64],
   van:[.428,1.294,1.408,.84,.94],offroader:[.34,1.343,.483,.8,.94]
  }[style];
  const base=variants[paint];
  dash=new THREE.Group();dash.scale.set(sx,sy,1);
  dash.position.set(-x+.38*sx,y-CAR.ride-((base.tall?1.26:.99)+.045-CAR.ride)*sy,.575-z-base.eye[2]);
  root.add(dash)
 }
 sw.castShadow=false;
 if(real||modern)for(const m of [b,...wheels.map(w=>w.m)])m.material=(real||modern).material;const own=new Map([b,sw,...wheels.map(w=>w.m)].map(m=>[m,m.material]));
 const glass=kit?new THREE.Mesh(modern?modernGlass(modern,kit):kit.hatch?hatchGlass():real?drivenGlass():glazing(paint,kit),S.glass??=daylit(new THREE.MeshBasicMaterial({color:0x3f6076,transparent:true,opacity:.53,depthWrite:false}))):null;
 const windows=glass?createWindows(glass.geometry):null;if(glass)root.add(glass);
 if(street){
  // Tint after the shatter geometry has appended its edge shards.
  const p=glass.geometry.attributes.position,tints=new Float32Array(p.count*3);
  const dark=new THREE.Color(0x17292e),sky=new THREE.Color(0x73898c);
  for(let i=0;i<p.count;i++)C.copy(dark).lerp(sky,Math.min(1,Math.max(0,(p.getY(i)+CAR.ride-.99)/.70))).toArray(tints,3*i);
  glass.geometry.setAttribute('color',new THREE.BufferAttribute(tints,3));
  glass.material=S.streetGlass??=daylit(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.62,depthWrite:false}))
 }
 let mount=null,post=null,barrel=null;if(armed(paint)){const p=S.gun??=(q=>({post:mergeGeometries(q.post).translate(0,Y,0),gun:mergeGeometries(q.gun)}))(gunParts({G,slab,cyl,tube}));post=mk(p.post);mount=new THREE.Group();mount.position.set(...MOUNT.pivot);mount.rotation.order='YXZ';mount.name='mounted gun';root.add(mount);barrel=mk(p.gun,mount)}
 const armor=paint==='green'?mk(S.armor??=fleetGeometry('scout','street').rotateY(Math.PI).translate(0,Y,0)):null;
 return{root,style,dash,eye:modern?kit.eye:undefined,modernLights:modern&&modernLights(modern,kit),lada:!!real,windows,mount,recoil:0,body:b,wheels,rim:sw,column:col,burn(on){if(glass)glass.visible=!on;if(armor)armor.material=on?S.burnt:S.m;for(const m of[b,sw,...wheels.map(w=>w.m),...(mount?[post,barrel]:[])])m.material=on?S.burnt:own.get(m)||S.m;sw.visible=!on},
  sync(B,k){B.pose(k,root.position,root.quaternion);if(barrel){barrel.position.z=this.recoil;this.recoil*=.7}if(armor)armor.visible=!ctx.camera||ctx.camera.position.distanceToSquared(root.position)<110*110;B.wheels.forEach((w,i)=>{const g=wheels[i];g.g.position.set(w.x,w.y,w.z);g.g.scale.set(1+.14*(1-w.air),1-TYRE.drop/(kit?.wheelRadius||CAR.wheel.r)*(1-w.air),1);g.g.rotation.y=w.front?B.steer:0;g.m.rotation.x=(i%2===0?-1:-1)*w.spin});sw.rotation.z=B.steer*3.4;root.updateMatrixWorld(true)}}}
