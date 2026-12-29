// The four city variants share moving wheels and the steering column with
// the scout. These static parts bake to one vertex-coloured mesh per body.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CAR} from './tune.js';
import {dusk} from './lamps.js';
import {working} from './headlights.js';
// three dials over the steering column, y above the road
export function dials(G,cyl,y,dash){
 const out=[],box=(x,y,z,w,h,d,c,r)=>out.push(G(new T.BoxGeometry(w,h,d),c,[x,y,z],r));
 for(let i=-1;i<=1;i++){
  const x=-.38+i*.118;
  out.push(cyl([x,y,dash+.19],.053,.015,0x333b3f,[Math.PI/2,0,0]));
  for(let n=0;n<11;n++){
   const a=(n-5)*.44;
   box(x+Math.sin(a)*.043,y+Math.cos(a)*.043,dash+.199,.004,.009,.002,n>8?0xd1441c:0xf9f2d8,[0,0,-a]);
  }
  box(x,y,dash+.2,.006,.075,.005,0xe45333,[0,0,.55+i*.3]);
 }
 return out
}
export function coachwork(key,kit,{G,plate,slab,cyl,color}){
 const out=[],add=(...pieces)=>out.push(...pieces);
 const box=(x,y,z,w,h,d,c,r)=>add(G(new T.BoxGeometry(w,h,d),c,[x,y,z],r));
 const truck=key==='truck',taxi=key==='taxi',bus=key==='bus';
 const paint=color??{sedan:0x40637b,taxi:0xf1bd30,truck:0x58603d,bus:0xf3c145}[key];
 const {tall,roof,eye}=kit,[w,len]=kit.extents,dark=0x202321,chrome=0xbac0ba,seat=truck?0x493e2e:0x393a40;
 const {front,rear,beam,back,belt}=cabin(key,kit);
 const ink=0x16191b;
 const paintTrim=truck?0x303627:0x353839;
 // Wheels sit in open arches. The engine, floor and lower doors are
 // recessed to leave room for the tyres to steer and the springs to move.
 box(0,.48,0,1.12,.24,2*len-.26,dark);
 // Keep the footwell below the dash.
 box(0,.91,(-len+front)/2,w*2-.035,.1,len+front-.12,paint);
 if(!tall)box(0,.91,(len+rear)/2,w*2-.035,.1,len-rear-.12,paint);
 if(!tall)box(0,.53,.16,1.53,.12,2.47,seat);
 if(tall)add(...tallCabin(key,kit,{G,slab,seat,paint}));
 const a=kit.axle;
 for(const s of [-1,1]){
  const x=s*(w-.055);
  add(plate([[-len+.085,.43],[-len+.085,.91],[len-.085,.91],[len-.085,.43],
   [a+.49,.43],[a+.43,.66],[a+.28,.84],[a-.28,.84],[a-.43,.66],[a-.49,.43],
   [-a+.49,.43],[-a+.43,.66],[-a+.28,.84],[-a-.28,.84],[-a-.43,.66],[-a-.49,.43]],
   .096,x,paint));
  box(x,.68,0,.10,.5,2*a-.95,paint);
  box(x,.425,0,.114,.08,2*a-.94,paintTrim);
  if(tall)box(x,belt,0,.12,.055,2*len-.16,chrome);
  else{
   box(x,belt-.022,0,.122,.018,2*len-.17,chrome);
   box(x,belt-.049,0,.119,.032,2*len-.18,paint);
   box(s*(w+.001),.605,0,.022,.034,2*a-.96,paintTrim);
   box(s*(w-.071),belt+.006,.16,.071,.035,2.62,ink);
   // B-pillar and shut lines meet the sill, with the pull above its shadow.
   box(s*(w-.002),.67,-.72,.013,.45,.013,ink);
   box(s*(w-.002),.71,.51,.013,.55,.013,ink)
  }
  const pillar=(z,h,tilt=0)=>box(s*(w-.094),belt+(roof-belt)/2,z,.086,h,.078,paintTrim,[tilt,0,0]);
  pillar((front+beam)/2,Math.hypot(beam-front,roof-belt),Math.atan2(beam-front,roof-belt));
  pillar((rear+back)/2,Math.hypot(rear-back,roof-belt),Math.atan2(back-rear,roof-belt));
  if(!truck)pillar(tall?-.48:.53,roof-belt);
  if(bus)for(const z of [.38,1.43])pillar(z,roof-belt);
  for(const z of [eye[2]+.31,...(truck?[]:[tall?.93:.66])]){
   box(s*w,belt-.18,z,.055,.036,.19,chrome);
   box(s*w,.7,z+.1,.012,.43,.018,dark);
  }
  const mirrorZ=eye[2]-.53;
  box(s*w,belt+.055,mirrorZ,.27,.035,.045,dark);
  add(slab(s*(w+.11),belt+.135,mirrorZ,.18,.12,.09,dark,.026));
  box(s*(w+.11),belt+.135,mirrorZ+.05,.15,.087,.01,0x93aab7);
  if(taxi)for(let i=0;i<16;i++)box(s*w,.91-(i%2)*.063,-.69+i*.092,.013,.065,.093,dark);
  if(bus){
   box(s*(w+.002),1.085,.4,.025,.13,4.15,0x124f78);
   for(const z of [-.48,.4,1.03])box(s*(w+.01),.86,z,.026,.72,.019,dark);
   box(s*(w-.018),roof-.13,.08,.045,.12,4.58,0xf9f4e1);
  }
 }
 add(slab(0,roof,(beam+back)/2,w*2-.09,.123,back-beam+.17,truck?paint:taxi||bus?0xf7edd7:paint,.055));
 // Windshield is deliberately unobstructed from the driver's eyepoint.
 const dash=eye[2]-.78;
 box(0,belt-.055,dash,1.62,.15,.37,dark);
 box(-.38,belt+.035,dash+.1,.43,.17,.17,dark);
 add(...dials(G,cyl,belt+.045,dash));
 if(!tall)add(...rearCabin(kit,{G,slab,seat}));
 for(const s of [-1,1]){
  const x=s*.38;
  for(const z of [eye[2],...(bus?[.18,1.03,1.89]:[])]){
   const y=tall?.94:.56;
   add(slab(x,y,z,.56,.13,.49,seat,.044),slab(x,y+.32,z+.26,.55,.61,.1,seat,.03,[.1,0,0]),slab(x,y+.69,z+.3,.26,.16,.12,seat,.035));
  }
  if(tall)for(const end of [-1,1]){
   const z=end*(len-.09);
   const color=end===1?0xba1d18:0xfff3cd;
   if(s===1)box(0,.62,z,w*2-.12,.53,.115,paint);
   if(s===1)box(0,.454,z+end*.064,w*2,.105,.135,paintTrim);
   box(s*(w-.33),.777,z+end*.069,.332,.128,.075,color);
   box(s*(w-.112),.777,z+end*.069,.093,.128,.075,0xf49725);
   if(s===1)box(0,.564,z+end*.074,.39,.087,.04,0xe9e2cb);
  }
 }
 if(!tall)fascia({G,add,box,slab,cyl,ink,chrome,len,paint});
 const nose=-len+.014;
 if(tall)box(0,.775,nose,.88,.21,.05,dark);
 if(tall)for(let i=-3;i<=3;i++)box(i*.11,.775,nose-.027,.047,.185,.013,truck?paintTrim:chrome);
 if(tall){
  box(0,1.105,(front-len)/2,1.86,.31,front+len-.12,paint);
  if(bus){
   box(0,1.39,2.457,.08,1.98,.081,dark);
   box(0,1.84,2.447,1.78,1.12,.03,0x284258);
   // Route board, upper passenger side. 37 in amber seven-segment numerals.
   box(.52,2.21,-2.047,.57,.29,.05,dark);
   for(const [x,strips] of [[.6,[0,1,2,3,4]],[.42,[0,1,2]]]){
    for(const i of strips){
     const y=[.102,.05,-.05,-.102,0][i],v=i===1||i===2;
     box(x-(v?.064:0),2.21+y,-2.076,v?.018:.14,v?.1:.018,.01,0xffc343);
    }
   }
  }else{
   box(0,1.83,.046,1.89,1.38,.11,paint);
   box(0,1.8,1.323,1.92,1.53,2.33,0x716e57);
   for(const s of [-1,1]){
    for(let i=0;i<4;i++)box(s*.976,1.01+i*.104,1.31,.064,.088,2.42,paint);
    for(let i=0;i<5;i++)box(s*.985,1.8,.17+i*.56,.045,1.55,.051,0x46463b);
   }
   for(let i=0;i<4;i++)box(0,1.01+i*.104,2.506,1.93,.087,.054,paint);
   add(slab(0,2.544,1.32,2,.164,2.38,0x74725a,.08));
  }
 }else{
  add(slab(0,.961,-1.566,1.57,.085,1.056,paint,.025));
  for(const sign of [-1,1]){
   box(.57*sign,1.007,-1.596,.019,.009,.931,paint);
   box(.368*sign,1.052,-1.106,.56,.018,.022,ink,[0,0,.064]);
   box(.368*sign+.085,1.038,-1.127,.24,.015,.022,paintTrim,[0,0,-.124])
  }
  box(0,.977,1.695,1.64,.093,.77,paint);
  if(taxi){
   add(slab(0,1.875,.24,.65,.19,.25,0xffc33a,.04));
   for(const side of [-1,1])for(let i=0;i<6;i++)box(-.24+i*.096,1.843+(i%2)*.071,.24+side*.126,.096,.073,.009,dark);
  }
 }
 const shell=mergeGeometries(out);
 if(!tall)press(shell);
 return shell.translate(0,-CAR.ride,0)
}

// Roll the shoulders in towards the roof. Use the same linear inset on
// breakable glazing so the glass and pillars keep meeting at both ends.
function inset(y){return Math.min(.115,Math.max(0,(y-.99)*.1643))}
function press(geometry){
 const {position:p,color:c}=geometry.attributes;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(x);
  const end=Math.max(0,(Math.abs(z)-1.53)/.62),edge=Math.max(0,(a-.57)/.33);
  const belt=Math.max(0,Math.min(1,(y-.4)/.56));
  p.setXYZ(i,x-Math.sign(x)*(inset(y)*Math.min(1,Math.max(0,(a-.5)*4))+
   .049*end*end*edge+.024*(1-belt)*edge),y-.074*end*Math.max(0,y-.83)*4,
   z-Math.sign(z)*end*edge*.065);
  // Sky above, road below. The broad fades survive at traffic distance.
  const f=y<1?.48+.58*belt:y<1.57?.72:1;
  c.setXYZ(i,c.getX(i)*f,c.getY(i)*f,c.getZ(i)*f)
 }
 geometry.computeVertexNormals()
}
function fascia({G,add,box,slab,cyl,ink,chrome,len,paint}){
 const rubber=0x282d30,alloy=0xcbd1cf;
 for(const end of [-1,1]){
  const at=d=>end*(len+d);
  add(slab(0,.685,at(-.105),1.776,.49,.165,paint,.049));
  add(slab(0,.445,at(-.028),1.81,.156,.23,rubber,.044));
  box(0,.475,at(.09),1.72,.026,.013,alloy);
  box(0,.367,at(-.074),1.56,.077,.155,ink);
  box(0,.587,at(.002),.474,.129,.055,ink);
  box(0,.587,at(.032),.451,.11,.008,0xf1ebce);
  box(-.206,.587,at(.038),.033,.106,.006,0x244b79);
  // Stamped registration marks, visible even without a texture.
  for(let i=0;i<9;i++)if(i!==2&&i!==6){
   const x=(i-4)*.042;
   box(x,.587,at(.039),.022,.071,.006,ink);
   if(i%3)box(x,.6,at(.043),.009,.022,.004,0xf1ebce)
  }
  for(const side of [-1,1]){
   const x=side*.567;
   add(slab(x,.775,at(-.012),.371,.195,.066,ink,.019));
   box(x,.775,at(.022),.335,.156,.008,alloy);
   box(side*.791,.775,at(.013),.087,.151,.037,0xf3821c);
   if(end<0){
    for(const dx of [-.082,.082]){
     const lamp=(z,r,color)=>add(G(new T.CircleGeometry(r,16),color,[x+dx,.777,at(z)]));
     lamp(.027,.076,0x24292f);lamp(.029,.067,0xfcf2dc);
     box(x+dx,.79,at(.032),.112,.021,.005,0xb9c7c8);
     box(x+dx,.765,at(.035),.055,.023,.004,0xffffff)
    }
   }else{
    box(x,.775,at(.031),.322,.138,.01,0xa42721);
    box(x,.762,at(.039),.31,.013,.007,0xe55234)
   }
   box(side*.713,.441,at(.096),.144,.071,.018,ink)
  }
 }
 box(0,.777,-len-.006,.796,.198,.067,ink);
 for(let i=-3;i<=3;i++)box(i*.11,.775,-len-.04,.012,.161,.009,0x535b60);
 for(let i=-2;i<=2;i++)box(0,.778+i*.037,-len-.048,.78,.011,.013,i===0?chrome:0x899295);
 add(cyl([0,.779,-len-.061],.055,.022,chrome,[Math.PI/2,0,0],12));
 add(cyl([0,.779,-len-.076],.04,.011,0x313f4b,[Math.PI/2,0,0],12));
}

// Saloon and taxi behind the front seats: housings over the rear tyres and one bench between them.
// ARCH in metres above the road: centre height, reach along the car, height, inner face. The tyre
// takes x .62 to .86 and rises to about .87 on a hard bump.
export const ARCH={y:.42,z:.47,h:.53,x:.585};
const carpet=0x2a2b2d;
function housing(G,s,w,z,color=carpet){
 const deep=w-ARCH.x,tunnel=new T.CylinderGeometry(1,1,deep,14,1,true,0,Math.PI).rotateZ(Math.PI/2).scale(1,ARCH.h,ARCH.z);
 const face=new T.CircleGeometry(1,14,0,Math.PI).rotateY(-s*Math.PI/2).scale(1,ARCH.h,ARCH.z);
 return [G(tunnel,color,[s*(ARCH.x+deep/2),ARCH.y,z]),G(face,color,[s*ARCH.x,ARCH.y,z])]
}
// Van and light truck: a low floor between the wheel housings, walls up to the windows, a footwell.
export const FLOOR=.605;
function tallCabin(key,kit,{G,slab,seat,paint}){
 const {front,rear,belt}=cabin(key,kit),bus=key==='bus',w=kit.extents[0]-.055,a=kit.axle,wall=bus?0x8d8a7a:0x4a5134,rubber=0x34363a,black=0x202321,steel=0x8b9089;
 const out=[],box=(x,y,z,sx,sy,sz,c,r)=>out.push(G(new T.BoxGeometry(sx,sy,sz),c,[x,y,z],r)),span=(x,sx,z0,z1)=>z1-z0>.02&&box(x,FLOOR-.02,(z0+z1)/2,sx,.04,z1-z0,rubber);
 span(0,ARCH.x*2,front,rear);
 // beside the housings the floor stops short of the open wheel arches
 const holes=[-a,...(bus?[a]:[])];
 for(const s of [-1,1]){
  const side=(z0,z1)=>{span(s*(ARCH.x+w)/2,w-ARCH.x,z0,z1);if(z1-z0>.02)box(s*(w-.054),.77,(z0+z1)/2,.012,.34,z1-z0,wall)};
  let z=front;for(const h of holes){side(z,h-ARCH.z);out.push(...housing(G,s,w,h));z=h+ARCH.z}side(z,rear);
  // the side keeps its outer face; the lining hides the thin outer plate from inside
  box(s*(w+.003),1.078,(front+rear)/2,.034,.355,rear-front,paint);
  box(s*(w-.022),1.09,(front+rear)/2,.012,.31,rear-front-.04,wall);
  // armrest and door pull beside the front seats, grab handle on the pillar
  out.push(slab(s*(w-.06),1.13,kit.eye[2]+.02,.07,.05,.40,seat,.015));box(s*(w-.036),1.02,kit.eye[2]-.30,.02,.03,.12,steel);
 }
 // firewall, cowl under the windscreen, lower dash, tunnel over the gearbox with its lever
 box(0,.92,front+.02,w*2,.66,.04,black);box(0,belt-.03,front+.17,w*2,.03,.34,black);
 box(0,.76,front+.62,.26,.30,1.18,rubber);box(.02,1.02,kit.eye[2]-.36,.02,.28,.02,steel,[.18,0,0]);out.push(slab(.02,1.17,kit.eye[2]-.385,.05,.06,.05,black,.015));
 for(const x of [-.50,-.38,-.26])box(x,.74,front+.24,.065,.085,.02,steel,[-.5,0,0]);
 // engine cover between the front seats, seat bases bolted to the floor
 for(const s of [-1,1])for(const z of [kit.eye[2],...(bus?[.18,1.03,1.89]:[])]){box(s*.36,(FLOOR+.88)/2,z+.02,.42,.88-FLOOR,.36,black)}
 if(bus){box(0,1.078,rear-.02,w*2,.355,.04,paint);box(0,.75,rear-.03,w*2,.34,.03,wall);for(let i=0;i<7;i++)box(0,FLOOR+.004,-.35+i*.36,.40,.006,.05,0x4b4e53)}
 else {box(0,.87,.03,w*2,.56,.08,wall);box(0,1.28,-.02,1.5,.30,.02,0x5b6240);for(const x of [-.45,.45])box(x,1.75,-.02,.03,.9,.03,wall)}
 return out
}
function rearCabin(kit,{G,slab,seat}){
 const out=[],w=kit.extents[0]-.055,z=kit.axle,piping=0x55565c;
 for(const s of [-1,1]){
  out.push(...housing(G,s,w,z));
  // shoulder of the backrest above the housing, armrest pad on the door, belt buckle
  out.push(slab(s*.70,1.075,z+.075,.25,.27,.11,seat,.03,[.1,0,0]),slab(s*(w-.075),.80,.62,.06,.05,.42,seat,.015),slab(s*.10,.655,1.06,.035,.05,.025,0x9b3323,.006));
  out.push(slab(s*.30,1.275,z+.115,.26,.15,.10,seat,.035));
 }
 out.push(slab(0,.60,.98,1.15,.17,.52,seat,.045),slab(0,.94,z+.06,1.15,.58,.13,seat,.04,[.1,0,0]));
 for(const x of [-.19,.19])out.push(slab(x,.688,.98,.012,.008,.44,piping,.002),slab(x,.95,z-.008,.012,.48,.012,piping,.002,[.1,0,0]));
 // step under the cushion, and the shelf below the rear window joined to the backrest
 out.push(G(new T.BoxGeometry(1.15,.10,.06),carpet,[0,.62,.74]),G(new T.BoxGeometry(1.62,.02,.17),carpet,[0,1.035,z+.20]));
 return out
}

function cabin(key,{tall}){
 const front=tall?-2.24:-1.13,rear=key==='truck'?.01:tall?2.44:1.46;
 return {front,rear,beam:tall?front+.22:front+.54,back:key==='truck'?rear:rear-(tall?.04:.42),belt:tall?1.26:.99}
}
// Exterior faces only. From inside each pane is back-facing and transparent,
// including when leaning out with the pistol.
export function glazing(key,kit){
 const {front,rear,beam,back,belt}=cabin(key,kit);
 const w=kit.extents[0]-.094,y=kit.roof-.03;
 const corners=[[-w,belt,front],[w,belt,front],[w,belt,rear],[-w,belt,rear],
  [-w,y,beam],[w,y,beam],[w,y,back],[-w,y,back]];
 if(!kit.tall)for(const p of corners)p[0]-=Math.sign(p[0])*inset(p[1]);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));
 geometry.setIndex([0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,7,3,7,0,0,7,4]);
 geometry.computeVertexNormals();
 return geometry.translate(0,-CAR.ride,0)
}

// One combined low beam. Keep its scene membership constant, even when parked,
// so getting in and out never changes lighting shader permutations.
export function lowBeam(scene){
 const lamp=new T.SpotLight(0xfff0cf,0,44,.55,.87,1.42);
 lamp.name='Campaign dipped headlights';
 scene.add(lamp,lamp.target);
 return (car,daylight=1)=>{
  lamp.intensity=car&&!car.wreck&&!car.dark?120*dusk(daylight)*working(car.blind):0;
  if(!lamp.intensity)return;
  const root=car.view.root;
  // with one lamp gone the beam comes from the other, a little to its own side
  const one=car.blind===1?.5:car.blind===2?-.5:0;
  lamp.position.set(one,.23,-(car.body.kit?.extents[1]??1.92)-.05).applyQuaternion(root.quaternion).add(root.position);
  lamp.target.position.set(one*2.4,-1.5,-18).applyQuaternion(root.quaternion).add(lamp.position)
 }
}
