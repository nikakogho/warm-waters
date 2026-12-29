// First-person arms. createArms(THREE,opts) -> {group, left, right, update(), setVisible(b), setCoat(worn)}
// One skinned draw call for both arms. Work in `group` space (parent it to the camera or viewmodel: -z forward, +x right).
//
//   const arms=createArms(THREE); viewmodel.add(arms.group);
//   arms.right.hold('pistolGrip', gripPos);            // gripPos = centre of the pistol grip, group space
//   arms.left.hold('foregrip', foreEndCentre);         // horizontal tube along -z held from below
//   arms.right.fingers('trigger'); arms.left.fingers('open',.5)   // blends from the current pose by the amount
//   arms.update();                                     // once a frame after you moved things
//
// Per arm: .pos (Vector3, grip centre) .quat (Quaternion; identity = fist around a VERTICAL grip, pointing -z, thumb on top)
//   .hold(preset,pos,extraQuat?) .orient(fingerDir,thumbDir) .fingers(name|{thumb,index,middle,ring,pinky},blend=1) .lerpTo(pos,quat,k)
//   .shoulder (Vector3) .pole (Vector3, elbow direction) .radius (grip radius offset) .visible
//   .palm(target)/.wrist(target) world positions after update().
// hold presets: pistolGrip foregrip verticalGrip overBarrel sideGrip bolt magazine fist knife rock palmDown
// finger presets: relaxed fist grip trigger triggerPull foregrip thumbUp open flat point pinch knife rock mag
import * as T3 from 'three';
import {Kit,charMaterial,M,S,shade} from './kit.js';import {buildHand,FINGERS,THUMB,thumbRest} from './hand.js';
const BPA=18; // upper fore hand + 5*3
const L1=.29,L2=.262,SHW=.02;
export const FINGER_POSES={ // per finger [mcp,pip,dip,spread]; thumb [oppose, abduct, mid, tip]
 relaxed:{thumb:[0.3, 0.0, 0.2, 0.15],index:[.25,.35,.2,.04],middle:[.32,.42,.25,0],ring:[.38,.48,.28,-.02],pinky:[.42,.5,.3,-.06]},
 open:{thumb:[-0.05, -0.35, -0.05, -0.05],index:[.02,.08,.05,.14],middle:[.02,.06,.05,.03],ring:[.04,.08,.05,-.08],pinky:[.08,.1,.05,-.2]},
 flat:{thumb:[-0.15, 0.05, 0.05, 0.0],index:[0,.05,.03,.0],middle:[0,.05,.03,0],ring:[0,.05,.03,0],pinky:[0,.05,.03,0]},
 fist:{thumb:[0.85, 0.35, 0.95, 0.75],index:[1.45,1.6,1.0,0],middle:[1.5,1.65,1.0,0],ring:[1.5,1.65,1.0,0],pinky:[1.5,1.6,1.0,0]},
 grip:{thumb:[0.8, 0.3, 0.75, 0.5],index:[1.05,1.25,.75,0],middle:[1.1,1.3,.8,0],ring:[1.12,1.3,.8,0],pinky:[1.15,1.25,.8,0]},
 trigger:{thumb:[0.72, 0.2, 0.6, 0.35],index:[.42,.75,.35,.1],middle:[1.08,1.28,.8,0],ring:[1.12,1.3,.8,0],pinky:[1.15,1.25,.8,0]},
 triggerPull:{thumb:[0.72, 0.2, 0.6, 0.35],index:[.45,1.0,.5,.1],middle:[1.08,1.28,.8,0],ring:[1.12,1.3,.8,0],pinky:[1.15,1.25,.8,0]},
 foregrip:{thumb:[0.55, -0.2, 0.35, 0.2],index:[.75,.8,.55,.05],middle:[.78,.85,.55,.02],ring:[.8,.85,.55,-.02],pinky:[.85,.85,.5,-.06]},
 mag:{thumb:[0.6, -0.1, 0.35, 0.2],index:[.55,.8,.5,.06],middle:[.6,.85,.5,.02],ring:[.65,.85,.5,-.02],pinky:[.7,.8,.5,-.06]},
 thumbUp:{thumb:[-0.2, -0.75, -0.1, -0.15],index:[1.45,1.6,1.0,0],middle:[1.5,1.65,1.0,0],ring:[1.5,1.65,1.0,0],pinky:[1.5,1.6,1.0,0]},
 point:{thumb:[0.8, 0.15, 0.9, 0.7],index:[.0,.08,.04,0],middle:[1.4,1.6,1.0,0],ring:[1.5,1.65,1.0,0],pinky:[1.5,1.6,1.0,0]},
 pinch:{thumb:[0.65, 0.05, 0.45, 0.25],index:[.8,.85,.5,0],middle:[.9,.9,.5,0],ring:[1.0,1.0,.5,0],pinky:[1.1,1.0,.5,-.05]},
 knife:{thumb:[0.78, 0.1, 0.7, 0.5],index:[1.15,1.35,.8,0],middle:[1.2,1.4,.85,0],ring:[1.22,1.4,.85,0],pinky:[1.25,1.35,.8,0]},
 rock:{thumb:[0.65, -0.15, 0.45, 0.3],index:[.55,.75,.5,.12],middle:[.58,.8,.5,.03],ring:[.62,.8,.5,-.07],pinky:[.7,.75,.5,-.16]}};
const KEYS=['index','middle','ring','pinky'];
export function createArms(THREE=T3,{sleeve=0x35505e,cuffColor,glove=0x4a3527,skin=0xc68e6c,accent=0x2b2520,strap=0xa8452c,bare=false,tips=!bare,lod=0}={}){
 const sleeves=[],k=new Kit({lod}),cc=cuffColor??shade(sleeve,.72);
 for(const side of[0,1]){const o=side*BPA,U=o,F=o+1,Hd=o+2,fi=[0,1,2,3].map(i=>[0,1,2].map(j=>o+6+i*3+j)),th=[o+3,o+4,o+5];
  // rest: right arm hanging, wrist at origin, elbow at y=L2, shoulder at y=L1+L2. Left is mirrored.
  k.at(M(0,0,0,0,0,0,side?-1:1,1,1),()=>{const f=[[F,1]],u=[[U,1]];
   buildHand(k,{hand:Hd,f:fi,th},{c:bare?skin:glove,s:bare?S.skin:S.leather,skin,bare,accent:bare?null:accent,tips});
   // Player-only glove construction, skinned into the existing two-arm draw.
   if(!bare&&accent)k.fine(()=>k.bone(Hd,()=>{
    const seam=0xb69b74,trim=shade(glove,1.38);
    for(let i=0;i<4;i++){
     const z=(i-1.5)*.0175,edge=i===0||i===3;
     k.at(M(.020,-.079+(edge?.003:0),z,0,0,.12),()=>{
      k.ball(.005,.012,.008,{c:trim,s:S.leather,seg:12,rings:6});
      k.at(M(.004,-.001,0),()=>k.box(.003,.011,.012,{b:.001,c:accent,s:S.rubber}));
     });
    }
    // Double-stitched suede panel and the diagonal repair in red thread.
    k.at(M(.017,-.037,0,0,0,.06),()=>k.box(.005,.045,.049,{b:.002,c:trim,s:S.leather}));
    for(const sign of [-1,1])for(let i=0;i<7;i++){
     const y=-.018-i*.006;
     k.at(M(.0196-(y+.037)*.06,y,sign*.021,0,0,.06),()=>k.box(.0009,.0039,.0009,{c:seam,s:S.cloth,b:.0003}));
    }
    for(let i=-2;i<=2;i++)k.at(M(.020,-.035+.003*i,.005*i,-.6,0,.06),()=>k.box(.0012,.009,.0016,{c:strap||trim,b:.0004,s:S.canvas}));
    // Webbing tab with a brass snap, pulled tight over the wrist.
    k.at(M(.0235,-.005,.001),()=>k.box(.004,.015,.040,{b:.0018,c:glove,s:S.canvas}));
    k.at(M(.026,-.005,.013),()=>k.ball(.002,.0049,.0049,{seg:12,rings:6,c:0xc19965,s:S.metal}));
   }));
   k.loft([{y:-.012,rx:.0215,rz:.031,w:[[Hd,1]]},{y:.012,rx:.022,rz:.030,w:[[Hd,.5],[F,.5]]},{y:.05,rx:.026,rz:.033,w:f},{y:.09,rx:.03,rz:.036,w:f}],{seg:18,c:skin,s:S.skin,cap0:false,cap1:false});
   const wob=(q,t,r)=>{const a=r.fold||0;if(!a)return q;const d=1+a*(Math.sin(t*2+q[1]*90)*.5+Math.sin(t*3-q[1]*61+1.3)*.5);return[q[0]*d,q[1]+a*.03*Math.sin(t*2+1),q[2]*d]};
   const start=k.c.length;
   k.loft([{y:.036,rx:.031,rz:.038,w:f,ao:.35,sharp:true},{y:.03,rx:.036,rz:.043,w:f},{y:.033,rx:.0385,rz:.0455,w:f,sharp:true},{y:.066,rx:.040,rz:.0465,w:f},{y:.0675,rx:.0385,rz:.045,w:f,ao:.7,c:sleeve,sharp:true},{y:.074,rx:.043,rz:.05,w:f,fold:.05},{y:.088,rx:.0455,rz:.0525,w:f,fold:.05},{y:.1,rx:.0425,rz:.0495,w:f,fold:.045,ao:.86},{y:.118,rx:.0465,rz:.054,w:f,fold:.05},{y:.14,rx:.0455,rz:.0525,w:f,fold:.035},{y:.16,rx:.0485,rz:.055,w:f,fold:.04},{y:.19,rx:.0505,rz:.0565,w:f,fold:.03},{y:.225,rx:.052,rz:.058,w:[[F,.85],[U,.15]],fold:.04},{y:.245,rx:.0505,rz:.057,w:[[F,.65],[U,.35]],fold:.05,ao:.88},{y:.265,rx:.0545,rz:.061,w:[[F,.45],[U,.55]],fold:.05},{y:.285,rx:.052,rz:.059,w:[[F,.2],[U,.8]],fold:.05,ao:.9},{y:.32,rx:.056,rz:.063,w:u,fold:.03},{y:.42,rx:.062,rz:.07,w:u,fold:.02},{y:.56,rx:.068,rz:.078,w:u}],{seg:26,c:cc,s:S.cloth,cap0:false,f:wob});
   sleeves.push({start,end:k.c.length});
   // cuff button and stitched seam
   k.bone(F,()=>{k.at(M(.0395,.049,.012,0,0,-Math.PI/2),()=>k.ball(.0065,.003,.0065,{c:0xb79a63,s:S.metal,seg:10,rings:4}));k.tube([[.0,.068,.047,.0016],[.0,.1,.0525,.0016],[0,.15,.0565,.0016],[0,.2,.059,.0016]],{c:shade(sleeve,.6),seg:4});
    if(!side&&strap)k.loft([{y:.128,rx:.049,rz:.0565,sharp:true,ao:.8},{y:.131,rx:.0515,rz:.059,sharp:true},{y:.149,rx:.0515,rz:.059,sharp:true},{y:.152,rx:.049,rz:.0565,sharp:true,ao:.8}],{seg:24,c:strap,cap0:false,cap1:false})})})}
 const geo=k.build({ao:false}),mat=charMaterial(),bones=Array.from({length:BPA*2},()=>new THREE.Bone()),inv=[];
 // Only the sleeve loft changes. Preserve the cuff shading and leave bare
 // wrists, fingers, button, strap and gloves in their original colours.
 let wearing=false;
 function setCoat(worn){
  if(wearing===!!worn)return;
  wearing=!!worn;
  const color=geo.attributes.color,values=color.array;
  color.clearUpdateRanges();
  const khaki=shade(0x76734d,1/Math.max(...shade(sleeve,1),.001));
  for(const span of sleeves){
   const {start,end}=span;
   span.original??=values.slice(start,end);
   if(wearing)for(let i=start;i<end;i+=3){
    const light=Math.max(values[i],values[i+1],values[i+2]);
    values[i]=khaki[0]*light;values[i+1]=khaki[1]*light;values[i+2]=khaki[2]*light
   }
   else values.set(span.original,start);
   color.addUpdateRange(start,end-start)
  }
  color.needsUpdate=true
 }
 const REST=[];const thR=thumbRest();
 for(const side of[0,1]){const sx=side?-1:1,m=(x,y,z)=>new THREE.Matrix4().makeTranslation(x*sx,y,z);REST.push(m(0,L1+L2,0),m(0,L2,0),m(0,0,0));
  // thumb joints carry the angled rest frame so flexion is about a sensible axis
  const mir=new THREE.Matrix4().makeScale(sx,1,1);let y=0;for(let j=0;j<3;j++){REST.push(mir.clone().multiply(thR).multiply(new THREE.Matrix4().makeTranslation(0,-y,0)).multiply(mir));y+=THUMB.l[j]}
  for(const f of FINGERS){let y=f.y;for(let j=0;j<3;j++){REST.push(m(0,y,f.z));y-=f.l[j]}}}
 for(const r of REST)inv.push(r.clone().invert());
 const skel=new THREE.Skeleton(bones,inv),mesh=new THREE.SkinnedMesh(geo,mat);mesh.bindMode=THREE.DetachedBindMode;mesh.bind(skel,new THREE.Matrix4());mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;
 const group=new THREE.Group();group.name='fpArms';group.add(mesh);
 const Rx90=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2),ONE=new THREE.Vector3(1,1,1);
 const V=(x,y,z)=>new THREE.Vector3(x,y,z),a=V(),b=V(),c=V(),X=V(),Y=V(),Z=V(),bm=new THREE.Matrix4(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),e=new THREE.Euler(),lm=new THREE.Matrix4(),pm=new THREE.Matrix4();
 const mk=side=>{const sx=side?-1:1,o=side*BPA,cur=JSON.parse(JSON.stringify(FINGER_POSES.relaxed));
  const arm={side:side?'left':'right',pos:V(sx*.12,-.2,-.4),quat:new THREE.Quaternion(),shoulder:V(sx*.2,-.36,.16),pole:V(sx*.55,-1,.25),radius:.016,visible:true,curls:cur,bones:bones.slice(o,o+BPA),
   // fingerDir: where straight fingers would point; thumbDir: thumb/index side of the fist
   orient(fd,td){Y.copy(fd).normalize().negate();Z.copy(td).normalize().negate();X.crossVectors(Y,Z).normalize();Z.crossVectors(X,Y);bm.makeBasis(X,Y,Z);arm.quat.setFromRotationMatrix(bm).multiply(q1.copy(Rx90).invert());return arm},
   hold(name,pos,extra){const h=HOLD[name]||HOLD.pistolGrip;arm.orient(a.set(h[0][0]*sx,h[0][1],h[0][2]),b.set(h[1][0]*sx,h[1][1],h[1][2]));arm.radius=h[2]??.016;if(extra)arm.quat.premultiply(extra);if(pos)arm.pos.copy(pos);if(h[3])arm.fingers(h[3]);return arm},
   fingers(p,t=1){const s=typeof p==='string'?FINGER_POSES[p]:p;if(s)for(const n in s)for(let i=0;i<4;i++)cur[n][i]+=((s[n][i]??0)-cur[n][i])*t;return arm},
   lerpTo(pos,quat,t){if(pos)arm.pos.lerp(pos,t);if(quat)arm.quat.slerp(quat,t);return arm},
   wrist(t=V()){return t.setFromMatrixPosition(bones[o+2].matrixWorld).applyMatrix4(group.matrixWorld)},palm(t=V()){return t.copy(arm.pos).applyMatrix4(group.matrixWorld)},
   solve(){const B=i=>bones[o+i].matrixWorld;if(!arm.visible){for(let i=0;i<BPA;i++)B(i).makeScale(0,0,0);return}
    q2.copy(arm.quat).multiply(Rx90); // wrist-space orientation
    a.set(-sx*(.018+arm.radius),-.078,.002).applyQuaternion(q2);const W=b.copy(arm.pos).sub(a); // wrist position
    c.copy(arm.shoulder);X.subVectors(W,c);let d=X.length(),mx=(L1+L2)*.985;if(d>mx){c.addScaledVector(X,(d-mx)/d);d=mx}X.normalize(); // X: shoulder->wrist, shoulder follows when out of reach
    const d2=Math.max(d,.08),ca=(L1*L1+d2*d2-L2*L2)/(2*L1*d2),s=Math.sqrt(Math.max(0,1-ca*ca));Y.copy(arm.pole).addScaledVector(X,-arm.pole.dot(X)).normalize();const E=Z.copy(c).addScaledVector(X,ca*L1).addScaledVector(Y,s*L1);
    const seg=(i,from,to)=>{const up=V().subVectors(from,to).normalize(),fw=V(0,0,1).applyQuaternion(q2);if(i===0)fw.copy(Y).negate();fw.addScaledVector(up,-fw.dot(up)).normalize();const rt=V().crossVectors(up,fw);bm.makeBasis(rt,up,fw).setPosition(from);B(i).copy(bm)};
    seg(0,c,E);seg(1,E,W);B(2).compose(W,q2,ONE);
    const chain=(base,i,ang)=>{const J=o+base+i,par=i?o+base+i-1:o+2;pm.copy(inv[par]).multiply(REST[J]);lm.makeRotationFromEuler(ang);bones[J].matrixWorld.multiplyMatrices(bones[par].matrixWorld,pm).multiply(lm)};
    const t=cur.thumb;e.set(-t[1],0,-sx*t[0],'XYZ');chain(3,0,e);e.set(0,0,sx*t[2]);chain(3,1,e);e.set(0,0,sx*t[3]);chain(3,2,e);
    KEYS.forEach((n,i)=>{const p=cur[n];e.set(p[3],0,-sx*p[0],'XYZ');chain(6+i*3,0,e);e.set(0,0,-sx*p[1]);chain(6+i*3,1,e);e.set(0,0,-sx*p[2]);chain(6+i*3,2,e)})}};
  return arm};
 // [fingerDir, thumbDir, grip radius, finger preset] for the RIGHT hand; x is mirrored for the left.
 const HOLD={pistolGrip:[[0,-.05,-1],[0,1,-.05],.014,'trigger'],verticalGrip:[[0,0,-1],[0,1,0],.014,'grip'],foregrip:[[-.62,.5,-.6],[-.45,.12,-.88],.02,'foregrip'],overBarrel:[[-.7,-.3,-.65],[-.6,.2,-.78],.02,'foregrip'],sideGrip:[[0,.25,-1],[0,1,.25],.018,'foregrip'],bolt:[[-.5,.2,-.85],[-.3,.9,.3],.01,'pinch'],magazine:[[-.25,.85,-.45],[-.2,.45,-.87],.016,'mag'],fist:[[0,0,-1],[-1,.2,0],.012,'fist'],knife:[[-.35,-.1,-1],[-.2,1,-.1],.012,'knife'],rock:[[0,.55,-.83],[-1,0,0],.026,'rock'],palmDown:[[-.15,.05,-1],[-1,0,.1],.014,'open']};
 const right=mk(0),left=mk(1);right.hold('pistolGrip',V(.14,-.2,-.35));left.hold('foregrip',V(.09,-.17,-.62));
 const api={group,mesh,material:mat,right,left,setCoat,update(){right.solve();left.solve()},setVisible(b){group.visible=b},FINGER_POSES,HOLD};api.update();return api}
