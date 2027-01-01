// Somebody at the wheel of a civilian street car, seen from close by.
//   const c=occupant(mesh,{seed})        mesh: any car whose geometry came from sedan(), clones too
//   c.sync(dt,distance²,{wreck,driverOut,look})   every frame, look: a world point he turns to, or null
//   c.who, c.change(seed)                which of the six neighbours drives, and another one
//   c.out=true                           pulled out of the car (hijack.js); false: somebody drives again
// Beyond NEAR, wrecked, or never synced, the mesh is exactly the car it was: same
// geometry, no children drawn. Rays always meet the closed car, so shots, damage and
// collision do not depend on what is drawn.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {modernScan,modernPanes} from './modern.js';
import {painted,swatched} from './scans.js';
import {sedan} from './sedan.js';
import {ladaCabin,ladaPanes,onSwatch} from './lada.js';
import {daylit} from './lamps.js';
import {tube} from './figures.js';

export const NEAR=26,FAR=30; // metres: in, out again
export {torso as occupantTorso,headOf as occupantHead};
// left-hand drive; +Z is forward, so his left is +X
export const SEAT=[.37,.60,-.06],NECK=[0,.44,-.012];
// The same six neighbours as civilian0..civilian5 in actors/types.js, in the same order:
// whoever is seen at the wheel is the actor who gets out (hijack.js).
export const DRIVERS=[
 {coat:0x5d5243,collar:0x6b6152,skin:0xb98768,hair:0x9a948a,style:'cap',hat:0x5a5348,lip:0x9a948a},
 {coat:0x2f6f78,collar:0x2f6f78,skin:0xc4977a,hair:0x3a2318,style:'long'},
 {coat:0x6b4a78,collar:0x2c7f7c,skin:0xbd8f74,hair:0x8a847c,style:'kerchief',hat:0x2c7f7c},
 {coat:0xa0713a,collar:0x8a6228,skin:0xb98768,hair:0x1c1411,style:'short'},
 {coat:0xb8543a,collar:0xe0cda0,skin:0xc4977a,hair:0x1d1512,style:'tied'},
 {coat:0x3e6b52,collar:0x365d47,skin:0xb58465,hair:0x2a1f19,style:'beard',apron:0x9a5a36}
];
const both=[-1,1],lerp=T.MathUtils.lerp,clamp=T.MathUtils.clamp;

// the little of the fleet's Batch that tube() needs, for the street cars' plain vertex colours
function sketch(){
 const pos=[],nor=[],col=[],c=new T.Color(),a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
 const face=(p,q,r)=>n.crossVectors(a.fromArray(q).sub(b.fromArray(p)),b.fromArray(r).sub(new T.Vector3(...p))).normalize();
 function tri(p,q,r,_,color,N){
  face(p,q,r);
  if(N&&n.x*N[0][0]+n.y*N[0][1]+n.z*N[0][2]<0){[q,r]=[r,q];N=[N[0],N[2],N[1]]}
  c.set(color);for(const [i,v] of [p,q,r].entries()){pos.push(...v);nor.push(...(N?N[i]:n.toArray()));col.push(c.r,c.g,c.b)}
 }
 return {tri,quad(p,q,r,s,l,color,{nrm}){tri(p,q,r,l,color,[nrm[0],nrm[1],nrm[2]]);tri(p,r,s,l,color,[nrm[0],nrm[2],nrm[3]])},
  add(g,color){g=g.index?g.toNonIndexed():g;c.set(color);pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b)},
  done(){const g=new T.BufferGeometry();for(const [k,v] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));return g}}
}
const box=(B,x,y,z,w,h,d,c,rx=0)=>B.add(new T.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z),c);
const ball=(B,p,s,c,n=14)=>B.add(new T.SphereGeometry(1,n,10).scale(...s).translate(...p),c);

export function interior(k,{wheel=true,seats=true}={}){
 const B=sketch(),card=0x4a453d,seat=0x3b3835,dark=0x1f2123,lining=0x8d887b,X=k.low-.03;
 const wall=(p,c)=>{const q=p.map(v=>new T.Vector3(...v));B.tri(p[0],p[1],p[2],0,c);B.tri(p[0],p[2],p[3],0,c);return q};
 for(const s of both){
  // door cards face the seats, with an arm rest
  const a=[s*X,.54,k.cowl],b=[s*X,.54,k.tail],c=[s*X,k.belt,k.tail],d=[s*X,k.belt,k.cowl];wall(s>0?[a,b,c,d]:[d,c,b,a],card);
  box(B,s*(X-.03),.75,-.12,.06,.05,.5,dark);
  // the sill between card and glass
  box(B,s*(X+.005),k.belt-.004,(k.cowl+k.tail)/2,.07,.012,k.cowl-k.tail-.1,dark)
 }
 // headlining, one sheet facing down
 {const h=k.high-.01,y=k.rail+.008,f=k.top-.03,r=k.back+.03;wall([[-h,y,f],[-h,y,r],[h,y,r],[h,y,f]].reverse(),lining)}
 box(B,0,.552,(k.cowl+k.tail)/2,X*2,.012,k.cowl-k.tail,dark);
 // dash under the windscreen, hood over the dials, bulkhead and shelf behind
 box(B,0,.79,k.cowl-.16,X*2,.27,.24,dark);box(B,0,k.belt-.012,k.cowl-.11,X*2,.02,.34,0x2a2c2d);box(B,SEAT[0],k.belt+.012,k.cowl-.22,.34,.05,.13,dark);
 if(seats){box(B,0,.75,k.tail+.05,X*2,.4,.05,seat);box(B,0,k.belt-.01,k.tail+.12,X*2,.02,.28,dark)}
 if(seats)for(const s of both){
  box(B,s*SEAT[0],SEAT[1]-.045,SEAT[2]+.05,.46,.1,.48,seat);box(B,s*SEAT[0],.86,SEAT[2]-.215,.45,.52,.09,seat,-.13);
  if(!k.two)box(B,s*SEAT[0],1.17,SEAT[2]-.27,.23,.12,.07,seat,-.1)
 }
 const back=k.two?-.86:-.80;if(seats)box(B,0,.60,back+.2,1.3,.1,.4,seat);if(seats)box(B,0,.80,back-.04,1.3,.40,.09,seat,-.2);
 // wheel and column
 if(wheel){
 B.add(new T.TorusGeometry(.175,.013,7,22).rotateX(-.42).translate(SEAT[0],.905,SEAT[2]+.40),0x17181a);
 B.add(new T.BoxGeometry(.33,.026,.014).rotateX(-.42).translate(SEAT[0],.905,SEAT[2]+.40),0x17181a);
 B.add(new T.CylinderGeometry(.022,.026,.26,8).rotateX(Math.PI/2-.42).translate(SEAT[0],.86,SEAT[2]+.51),0x17181a)}
 // mirror
 box(B,0,k.rail-.05,k.top-.05,.2,.055,.02,dark);
 return B.done()
}
function torso(d,seat=SEAT,helm){
 const B=sketch(),T_=(l,c,o)=>tube(B,l,c,o),[x,y,z]=seat;
 T_([[0,0,0,.145,.115],[0,.14,.004,.155,.118],[0,.28,.002,.182,.12],[0,.37,-.006,.182,.102],[0,.418,-.012,.115,.076],[0,.44,-.008,.066,.062]],d.coat,{sides:12});
 if(d.apron)T_([[0,.0,.002,.149,.119],[0,.14,.006,.159,.122],[0,.2,.006,.168,.124]],d.apron,{sides:12});
 T_([[0,.41,-.006,.071,.066],[0,.452,-.004,.063,.06]],d.collar,{sides:12});
 for(const s of both){
  // hands at a quarter to three on the rim
  const rise=helm?helm[1]-y-.318:0,forward=helm?helm[2]-z-.392:0;
  const elbow=[s*.265,.17+rise*.45,.15],wrist=[s*.195,.285+rise,.315+forward],hand=[s*.172,.318+rise,.392+forward];
  T_([[s*.11,.366,-.006,.05],[s*.17,.364,-.003,.062],[s*.212,.335,.006,.06],[s*.24,.25,.07,.052],[...elbow,.049],[s*.232,.225+rise*.73,.23+forward*.5,.044],[...wrist,.034]],d.coat,{sides:9});
  T_([[...wrist,.026],[s*.183,.302+rise,.36+forward,.04,.03],[...hand,.034,.03]],d.skin,{sides:8});
  T_([[s*.085,.045,0,.08,.07],[s*.1,.055,.2,.076,.068],[s*.12,.05,.38,.06,.06]],0x2f3338,{sides:9})
 }
 return B.done().translate(x,y,z)
}
// origin at the neck, so it can turn
function headOf(d){
 const B=sketch(),T_=(l,c,o)=>tube(B,l,c,o),dark=0x35251d,lip=0x8a5a4a;
 T_([[0,-.03,0,.052,.05],[0,.07,.012,.050,.052]],d.skin,{sides:10,cap:false});
 T_([[0,.034,.056,.022,.02],[0,.052,.046,.043,.048],[0,.095,.034,.06,.074],[0,.15,.024,.068,.086],[0,.21,.016,.068,.084],[0,.25,.01,.05,.062],[0,.268,.008,.01,.012]],d.skin,{sides:14});
 B.tri([-.013,.118,.104],[.013,.118,.104],[0,.114,.13],0,d.skin);
 B.tri([.014,.117,.103],[0,.163,.108],[0,.114,.13],0,d.skin);B.tri([0,.163,.108],[-.014,.117,.103],[0,.114,.13],0,d.skin);
 for(const s of both){
  ball(B,[s*.027,.158,.0975],[.0125,.0065,.006],0xe6ddd0,8);ball(B,[s*.027,.158,.1015],[.0055,.006,.004],0x2a1c14,8);
  box(B,s*.028,.176,.102,.031,.0065,.008,d.hair);ball(B,[s*.069,.14,.012],[.009,.028,.017],d.skin,8)
 }
 box(B,0,.084,.1035,.036,.006,.007,lip);
 const cap=(k=1)=>ball(B,[0,.205,.004],[.079*k,.084*k,.1*k],d.hair,18);
 // hair is a shell set back from the brow
 if(d.style==='cap'){
  T_([[0,.205,.006,.079,.094],[0,.235,.008,.086,.104],[0,.262,.006,.078,.094],[0,.278,.002,.03,.04]],d.hat,{sides:14});
  box(B,0,.212,.108,.12,.01,.055,d.hat,.2);for(const s of both)box(B,s*.066,.17,-.02,.012,.06,.07,d.hair);box(B,0,.16,-.066,.11,.08,.03,d.hair)
 if(d.lip)box(B,0,.0995,.108,.052,.013,.013,d.lip)
 }else if(d.style==='kerchief'){
  // tied behind, a rim of hair at the brow
  ball(B,[0,.212,.02],[.066,.05,.078],d.hair,16);T_([[0,.284,.0,.03,.036],[0,.268,.002,.062,.074],[0,.238,.002,.083,.098],[0,.2,-.006,.088,.096],[0,.14,-.02,.086,.08],[0,.06,-.022,.08,.066],[0,-.01,-.02,.074,.062],[0,-.04,-.03,.06,.05]],d.hat,{sides:16});ball(B,[0,.05,-.105],[.03,.026,.022],d.hat,10)
 }else cap();
 if(d.style==='long'){T_([[0,.2,-.035,.079,.066],[0,.12,-.042,.082,.06],[0,.02,-.045,.086,.052],[0,-.045,-.05,.07,.036]],d.hair,{sides:12})}
 if(d.style==='tied'){ball(B,[0,.15,-.05],[.066,.07,.055],d.hair);ball(B,[0,.17,-.112],[.03,.034,.03],d.hair,10)}
 if(d.style==='beard'){T_([[0,.026,.06,.02,.02],[0,.046,.05,.046,.053],[0,.082,.038,.061,.0765],[0,.104,.034,.0635,.077]],d.hair,{sides:14});box(B,0,.0985,.106,.05,.01,.01,d.hair);box(B,0,.084,.1165,.03,.005,.004,lip)}
 return B.done()
}
// Sky in the top of the pane, clear in the middle, a little dust below.
function glazing(panes){
 const parts=panes.map(({rows,out})=>{
  const p=[],c=[],index=[],n=rows[0].length;
  rows.forEach((row,i)=>{const t=i/(rows.length-1),q=[lerp(.16,.30,t),lerp(.20,.37,t),lerp(.22,.42,t),i?lerp(.07,.30,t*t):.18];for(const v of row){p.push(...v);c.push(...q)}});
  for(let i=0;i+1<rows.length;i++)for(let j=0;j+1<n;j++){const a=i*n+j;index.push(a,a+n,a+1,a+1,a+n,a+n+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,4));g.setIndex(index);return g
 });
 const g=mergeGeometries(parts);parts.forEach(v=>v.dispose());return g
}

const shells=new Map(),cabins=new Map(),people=new Map();let pane=null;
const once=(m,k,f)=>{if(!m.has(k))m.set(k,f());return m.get(k)};
function shellOf(source){ // one open body per closed one; the clones share both
 return once(shells,source,()=>{const {color,variant}=source.userData;return sedan(color,variant,{open:true})})
}
const person=seed=>((seed%DRIVERS.length)+DRIVERS.length)%DRIVERS.length;
// the scanned car: its own seats and panes, the driver a little higher on them
const UP=.035;
function scanned(shell,who){
 const cabin=once(cabins,'scan',()=>({empty:ladaCabin(interior(shell.userData.cabin,{seats:false})),glass:ladaPanes(),taken:new Map()}));
 const body=once(people,'scan'+who,()=>({torso:onSwatch(torso(DRIVERS[who]),UP,shell.userData.shift),head:onSwatch(headOf(DRIVERS[who]),UP)}));
 return {shell,empty:cabin.empty,glass:cabin.glass,head:body.head,taken:once(cabin.taken,who,()=>mergeGeometries([cabin.empty,body.torso]))}
}
export function parts(source,seed=0){
 const {variant,scan}=source.userData,who=person(seed),shell=shellOf(source);
 const modern=modernScan(scan);
 if(modern){
  const sw=g=>swatched(g,modern.extras.swatch);
  const {extras,parts}=modern;
  // The wedding coupe predates the scan anchor metadata.
  const seat=scan==='coupe'?[.38,.30,-.236]:extras.hip;
  const helm=scan==='coupe'?[.38,.716,.035]:extras.helm;
  const cabin=once(cabins,modern,()=>({
   empty:seat?mergeGeometries([painted(parts.cabin,0xffffff),painted(parts.helm,0xffffff)]):sw(interior(shell.userData.cabin)),
   glass:modernPanes(modern),taken:new Map()
  }));
  const body=once(people,modern.material.uuid+who,()=>({torso:sw(torso(DRIVERS[who],seat,helm)),head:sw(headOf(DRIVERS[who]))}));
  return {shell,seat,empty:cabin.empty,glass:cabin.glass,head:body.head,taken:once(cabin.taken,who,()=>mergeGeometries([cabin.empty,body.torso]))}
 }
 if(scan)return scanned(shell,who);
 const cabin=once(cabins,variant,()=>({empty:interior(shell.userData.cabin),glass:glazing(shell.userData.cabin.panes),taken:new Map()}));
 const body=once(people,who,()=>({torso:torso(DRIVERS[who]),head:headOf(DRIVERS[who])}));
 return {shell,empty:cabin.empty,glass:cabin.glass,head:body.head,taken:once(cabin.taken,who,()=>mergeGeometries([cabin.empty,body.torso]))}
}

export function occupant(mesh,{seed=0}={}){
 const source=mesh.geometry;
 if(!source.userData?.variant)throw Error('occupant() needs a car made by sedan()');
 let p=parts(source,seed),who=person(seed);const at=new T.Vector3();
 pane??=daylit(new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
 const child=(g,m,name)=>{const x=new T.Mesh(g,m);x.name=name;x.visible=false;x.raycast=()=>{};mesh.add(x);return x};
 const cabin=child(p.taken,mesh.material,'Street car cabin'),head=child(p.head,mesh.material,'Street car driver'),glass=child(p.glass,pane,'Street car glass');
 cabin.receiveShadow=head.receiveShadow=true;glass.renderOrder=2;
 const seat=p.seat||SEAT;
 head.position.set(seat[0]+NECK[0],seat[1]+NECK[1],seat[2]+NECK[2]+(source.userData.shift||0));
 mesh.raycast=function(ray,hits){const g=this.geometry;this.geometry=source;try{T.Mesh.prototype.raycast.call(this,ray,hits)}finally{this.geometry=g}};
 let near=false,yaw=0;
 const o={out:false,cabin,head,glass,get near(){return near},
  // index into DRIVERS, which is also the actor variant
  get who(){return who},
  change(seed){who=person(seed);p=parts(source,seed);head.geometry=p.head;yaw=0},
  sync(dt,d2,{wreck=false,driverOut=false,look=null}={}){
   near=!wreck&&d2<(near?FAR:NEAR)**2;
   mesh.geometry=near?p.shell:source;cabin.visible=glass.visible=near;
   const driver=near&&!driverOut&&!o.out;head.visible=driver;
   if(!near)return;
   // the car darkens with damage through its own material
   cabin.material=head.material=mesh.material;cabin.geometry=driver?p.taken:p.empty;
   if(!driver)return;
   let want=0;
   if(look){mesh.updateWorldMatrix(true,false);mesh.worldToLocal(at.copy(look)).sub(head.position);want=clamp(Math.atan2(at.x,at.z),-1.2,1.2)}
   yaw+=(want-yaw)*(1-Math.exp(-5*Math.max(0,dt)));head.rotation.y=yaw
  },
  // hand the plain car back
  remove(){mesh.geometry=source;delete mesh.raycast;mesh.remove(cabin,head,glass);near=false}
 };
 return o
}
