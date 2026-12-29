// The occupation's battle tank, an invented type: seven road wheels, a wedge turret with armour
// blocks, a long gun. Art only. +Z is forward, y 0 the road, x and z centred on the hull.
//   const t=buildTank();scene.add(t.root)
//   t.turret.rotation.y   traverse, positive to the tank's left (+x)
//   t.barrel.rotation.x   pitch, NEGATIVE raises the gun; -.30 is as high as it looks right,
//                         lowest(yaw) as low as it goes without touching the stowage behind
//   t.muzzle              empty object at the tip, its +Z out of the bore
//   t.roll(left,right)    metres each track has run since the last call; no call, no work
// Five draws, one material. Geometry is shared by all tanks, so dispose only t.dispose().
import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {dynamicGeometry} from './fleet.js';

export const TANK={length:7,width:3.6,deck:1.45,top:2.65,ring:[0,1.47,.1],trunnion:[0,.42,1.05],barrel:4.55,pitch:[-.30,.09],
 track:{x:1.46,width:.54,wheel:.33,axle:.405}};
export const lowest=yaw=>Math.abs(Math.atan2(Math.sin(yaw),Math.cos(yaw)))<1.9?TANK.pitch[1]:0;
const paint=0x646c50,light=0x798264,dark=0x474d39,steel=0x565850,black=0x232624,rubber=0x2b2c2a,glass=0x34484e,cream=0xe0d8ae,red=0x992d1a,canvas=0x6d6a4c,bare=0x7d7f76;
const both=[-1,1],tau=Math.PI*2;

function tools(){
 const B=new Batch({chunk:0});
 const box=(x,y,z,w,h,d,c=paint,l=L.metal)=>B.box(x,y-h/2,z,w,h,d,l,c,{skip:'',ao:.8});
 const rod=(a,b,w=.024,c=steel,h=w)=>B.beam(a,b,w,h,L.metal,c,{caps:1});
 // a flat face turned away from `from`, so corners may come in either order round it
 const face=(q,c,from,l=L.metal)=>{
  const [a,b,e]=[q[0],q[1],q.at(-1)],u=b.map((v,i)=>v-a[i]),w=e.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const mid=[0,1,2].map(i=>q.reduce((s,p)=>s+p[i]/q.length,0));if(n.reduce((s,v,i)=>s+v*(mid[i]-from[i]),0)<0)q=[...q].reverse();
  q.length===3?B.tri(...q,l,c):B.quad(...q,l,c)
 };
 const turned=(m,f)=>{const o=B.M;B.M=m;f();B.M=o};
 // solids of revolution along z, x or y: profile [[radius, distance along the axis],...]
 const alongZ=(x,y,z,p,n,c,l=L.metal)=>turned((a,b,d)=>[x+a,y-d,z+b],()=>B.lathe(0,0,0,p,n,l,c,{smooth:false}));
 const alongX=(x,y,z,p,n,c,l=L.metal)=>turned((a,b,d)=>[x+b,y-a,z+d],()=>B.lathe(0,0,0,p,n,l,c,{smooth:false}));
 const up=(x,y,z,p,n,c,l=L.metal)=>B.lathe(x,y,z,p,n,l,c,{smooth:false});
 return {B,box,rod,face,alongZ,alongX,up,done:()=>{const g=dynamicGeometry(B);g.deleteAttribute('uv');return g}}
}
const drum=(r,h)=>[[0,0],[r,0],[r,h],[0,h]];

function hull(){
 const {box,rod,face,alongX,alongZ,up,done}=tools(),mid=[0,1,0];
 // tub and the two sponsons over the tracks, one profile each, [z,y]
 const slab=(profile,x0,x1,c)=>{
  const m=[(x0+x1)/2,profile.reduce((s,p)=>s+p[1]/profile.length,0),profile.reduce((s,p)=>s+p[0]/profile.length,0)];
  profile.forEach(([z,y],i)=>{const [w,v]=profile[(i+1)%profile.length];face([[x0,y,z],[x1,y,z],[x1,v,w],[x0,v,w]],c,m)});
  for(const x of [x0,x1])for(let i=1;i<profile.length-1;i++)face([[x,profile[0][1],profile[0][0]],[x,profile[i][1],profile[i][0]],[x,profile[i+1][1],profile[i+1][0]]],c,m)
 };
 slab([[-3.30,.62],[-2.95,.44],[2.72,.44],[3.42,.92],[2.02,1.45],[-3.38,1.45]],-1.13,1.13,paint);
 for(const s of both)slab([[-3.38,1.08],[3.02,1.08],[2.02,1.45],[-3.38,1.45]],s*1.13,s*1.74,paint);
 // nose edge, mudguards front and back
 rod([-1.13,.93,3.42],[1.13,.93,3.42],.07,dark);
 for(const s of both){
  face([[s*1.13,1.09,3.0],[s*1.77,1.09,3.0],[s*1.77,.98,3.46],[s*1.13,.98,3.46]],light,[s*1.45,.5,3]);face([[s*1.13,1.07,3.0],[s*1.77,1.07,3.0],[s*1.77,.96,3.46],[s*1.13,.96,3.46]],dark,[s*1.45,2,3]);
  box(s*1.45,.84,3.47,.62,.27,.025,rubber,L.cloth);box(s*1.45,.9,-3.43,.62,.42,.025,rubber,L.cloth)
 }
 // armour blocks on the glacis, five by three, each lifted off the slope
 const slope=t=>[1.45-.53*t,2.02+1.40*t];
 for(let r=0;r<3;r++)for(let i=0;i<5;i++){
  const t0=.27+r*.235,t1=t0+.21,x=(i-2)*.435,[y0,z0]=slope(t0),[y1,z1]=slope(t1),w=.2,h=.075,ny=.935*h,nz=.354*h,c=(i*3+r*5)%4?paint:light;
  const p=(dx,y,z,k=1)=>[x+dx,y+ny*k,z+nz*k],m=[x,(y0+y1)/2,(z0+z1)/2];
  face([p(-w,y0,z0),p(w,y0,z0),p(w,y1,z1),p(-w,y1,z1)],c,m);
  face([p(-w,y1,z1),p(w,y1,z1),p(w,y1,z1,0),p(-w,y1,z1,0)],dark,m);face([p(-w,y0,z0),p(w,y0,z0),p(w,y0,z0,0),p(-w,y0,z0,0)],dark,m);
  for(const s of both)face([p(s*w,y0,z0),p(s*w,y1,z1),p(s*w,y1,z1,0),p(s*w,y0,z0,0)],dark,m)
 }
 // driver in the middle, under the gun: hatch, three periscopes, splash rail
 up(0,1.45,1.72,drum(.29,.05),14,light);up(0,1.5,1.72,drum(.2,.025),12,dark);
 for(const x of [-.2,0,.2]){box(x,1.5,2.02-Math.abs(x)*.25,.13,.1,.08,dark);box(x,1.51,2.065-Math.abs(x)*.25,.1,.05,.012,glass)}
 for(const s of both)rod([0,1.33,2.52],[s*.98,1.38,2.2],.03,dark,.07);
 // lights in guards, on the mudguards
 for(const s of both){
  box(s*1.4,1.2,2.86,.24,.2,.13,black);alongZ(s*1.4,1.2,2.925,[[0,.0],[.075,.0],[.075,.012],[0,.012]],10,cream);
  for(const x of [-.14,.14])rod([s*1.4+x,1.09,2.98],[s*1.4+x,1.34,2.98],.02);rod([s*1.4-.15,1.34,2.98],[s*1.4+.15,1.34,2.98],.02);
  box(s*1.62,1.14,3.0,.09,.07,.05,0xd88b36)
 }
 // tow hooks and a cable along the side of the deck
 for(const s of both){rod([s*.72,.72,3.2],[s*.72,.72,3.36],.09,bare);rod([s*.72,.62,3.34],[s*.72,.84,3.34],.05,bare);rod([s*.8,.8,-3.36],[s*.8,.8,-3.5],.08,bare)}
 for(const s of both)for(let i=0;i<6;i++){const z=1.7-i*.8,w=i%2?.02:-.02;rod([s*1.66+w,1.475,z],[s*1.66-w,1.475,z-.8],.035,bare)}
 // side skirts: five armour plates, then rubber; the lower edge leaves the wheels in sight
 for(const s of both){
  for(let i=0;i<7;i++){
   const z=2.6-i*.82,heavy=i<4;box(s*1.755,1.045,z,.05,.42,.79,heavy?i%2?paint:light:dark);
   if(heavy)for(const dz of [-.195,.195])box(s*1.785,1.06,z+dz,.028,.33,.34,i%2?light:paint);
   box(s*1.755,.785,z,.02,.13,.79,rubber,L.cloth);
   for(const dz of [-.3,.3])box(s*1.775,1.24,z+dz,.03,.04,.06,steel)
  }
  // three figures in stencil strokes on the first plain plate: an invented number
  const num={3:'abgcd',1:'bc',2:'abged'},bar={a:[0,1,1],d:[0,-1,1],g:[0,0,1],b:[1,.5,0],c:[1,-.5,0],e:[-1,-.5,0]};
  [...'312'].forEach((n,i)=>{for(const k of num[n]){const [dx,dy,flat]=bar[k];box(s*1.785,1.05+dy*.12,-.68-s*((i-1)*.22+dx*.06),.012,flat?.032:.125,flat?.15:.032,cream)}});
  // return rollers and the arms of the road wheels, behind the wheels
  for(const z of [-1.7,0,1.7])alongX(s*1.36,.93,z,[[0,-.15],[.1,-.15],[.1,.15],[0,.15]],8,steel);
  for(let i=0;i<7;i++)rod([s*1.15,.62,-1.8+i*.7],[s*1.17,.405,-2.1+i*.7],.1,dark)
 }
 // stowage along the sponsons
 for(const s of both)for(const [z,d] of [[-1.35,1.0],[-2.5,1.05]]){box(s*1.5,1.55,z,.42,.2,d,s>0?paint:light);box(s*1.5,1.655,z,.44,.02,d+.02,dark);for(const q of [-.3,.3])box(s*1.715,1.56,z+q*d,.015,.07,.05,steel)}
 // engine deck: louvres, fan covers, hatch lines
 for(const s of both){box(s*.52,1.465,-2.25,.86,.035,1.0,dark);for(let i=0;i<9;i++)box(s*.52,1.49,-2.68+i*.107,.8,.03,.05,i%2?steel:black)}
 for(const s of both){up(s*.52,1.45,-3.05,drum(.25,.05),14,dark);up(s*.52,1.5,-3.05,drum(.17,.012),12,black);for(const a of [0,1.05,2.1])rod([s*.52-Math.cos(a)*.23,1.51,-3.05-Math.sin(a)*.23],[s*.52+Math.cos(a)*.23,1.51,-3.05+Math.sin(a)*.23],.02)}
 // stern: exhaust boxes, tail lamps, brackets, spare links
 for(const s of both){
  box(s*.62,1.18,-3.42,.62,.24,.1,black);for(let i=0;i<5;i++)box(s*.62,1.09+i*.045,-3.475,.6,.015,.02,steel);
  box(s*1.0,.93,-3.40,.15,.07,.06,red);
  for(const x of [.18,.92])rod([s*x,1.4,-3.36],[s*x,1.5,-3.44],.04)
 }
 for(let i=0;i<3;i++)box(-.2+i*.2,.86,-3.4,.17,.22,.06,bare);
 return done()
}

function turret(){
 const {box,rod,face,alongZ,alongX,up,done}=tools();
 // plan of the right half, front to back; belt is the widest line, the roof lies inside it
 const plan=[[.30,1.62],[1.22,.80],[1.42,.05],[1.36,-1.0],[1.02,-1.72]];
 const loop=(k,dz=0)=>[...plan.map(([x,z])=>[x*k,z*k+dz]),...[...plan].reverse().map(([x,z])=>[-x*k,z*k+dz])];
 const rings=[[loop(.80),.03],[loop(1),.30],[loop(.985),.46],[loop(.76,-.12),.82]],mid=[0,.4,-.1];
 up(0,-.03,0,[[1.05,0],[1.05,.1]],22,dark);
 for(let k=0;k<3;k++)for(let i=0;i<10;i++){const [a,y]=rings[k],[b,v]=rings[k+1],j=(i+1)%10;face([[a[i][0],y,a[i][1]],[a[j][0],y,a[j][1]],[b[j][0],v,b[j][1]],[b[i][0],v,b[i][1]]],k===1?dark:paint,mid)}
 for(const [r,y,c] of [[rings[3][0],.82,light],[rings[0][0],.03,dark]])for(let i=0;i<4;i++)face([r[i],r[i+1],r[8-i],r[9-i]].map(([x,z])=>[x,y,z]),c,mid);
 // wedge blocks on the cheeks, three a side in two rows, following the plan line
 for(const s of both){
  for(let r=0;r<2;r++)for(let i=0;i<3;i++){
   const at=(t,k,y,o)=>{const x=.30+.92*t,z=1.62-.82*t;return [s*(x*k+.665*o),y,z*k-(k<1?.12*(1-k)/.24:0)+.746*o]},t0=.17+i*.285,t1=t0+.26,[k0,y0,k1,y1]=r?[.955,.51,.80,.76]:[.86,.10,.985,.28],c=(i+r)%2?light:paint;
   const q=[at(t0,k0,y0,.09),at(t1,k0,y0,.09),at(t1,k1,y1,.09),at(t0,k1,y1,.09)],b=[at(t0,k0,y0,0),at(t1,k0,y0,0),at(t1,k1,y1,0),at(t0,k1,y1,0)],m=[0,1,2].map(j=>(q[0][j]+q[2][j]+b[0][j]+b[2][j])/4);
   face(q,c,m);for(let j=0;j<4;j++)face([q[j],q[(j+1)%4],b[(j+1)%4],b[j]],dark,m)
  }
  // side blocks, then smoke tubes in two banks
  for(let i=0;i<3;i++)box(s*1.42,.38,-.12-i*.33,.08,.26,.30,i%2?light:paint);
  for(let i=0;i<4;i++){const x=s*(1.02+(i%2)*.13),z=.52-(i>>1)*.17,y=.62;rod([x-s*.02,y,z-.07],[x+s*.08,y+.12,z+.10],.082,dark);rod([x+s*.08,y+.12,z+.10],[x+s*.083,y+.124,z+.105],.06,black)}
 }
 // gun slot, the sight box beside it and the main sight on the roof
 box(0,.42,1.36,.62,.46,.3,dark);box(-.52,.86,.62,.34,.16,.42,dark);box(-.52,.88,.835,.24,.09,.012,glass);box(-.52,.955,.62,.38,.03,.46,paint);
 // commander right, loader left: rings, hatches, periscopes
 for(const [x,z,r,h] of [[.48,-.18,.33,.13],[-.5,-.35,.29,.05]]){
  up(x,.82,z,drum(r,h),16,paint);up(x,.82+h,z,drum(r*.78,.03),14,light);rod([x-.1,.87+h,z-.05],[x+.1,.87+h,z-.05],.022);
  if(h>.1)for(let i=0;i<7;i++){const a=i/7*tau;box(x+Math.sin(a)*r*.97,.90,z+Math.cos(a)*r*.97,.085,.07,.085,black);box(x+Math.sin(a)*r*1.05,.905,z+Math.cos(a)*r*1.05,.055,.035,.055,glass)}
 }
 // remote machine gun and the panoramic sight, the highest things on it
 up(.02,.82,-.72,drum(.1,.14),10,dark);box(.02,1.02,-.70,.13,.13,.42,dark);box(.15,1.0,-.72,.13,.15,.22,paint);rod([.02,1.05,-.5],[.02,1.05,.12],.035,black);rod([.02,1.05,.12],[.02,1.05,.2],.055,black);
 up(.92,.80,.22,drum(.09,.12),10,dark);box(.92,1.05,.22,.2,.26,.2,paint);box(.92,1.06,.326,.14,.13,.012,glass);
 // bustle: basket with rolls and a crate, wind sensor, two aerials
 for(const y of [.2,.42,.64])for(const [a,b] of [[[-1.02,-1.72],[-1.02,-2.22]],[[-1.02,-2.22],[1.02,-2.22]],[[1.02,-2.22],[1.02,-1.72]]])rod([a[0],y,a[1]],[b[0],y,b[1]],.026);
 for(let i=0;i<7;i++){const x=-1.02+i*.34;rod([x,.2,-2.22],[x,.64,-2.22],.022);rod([x,.2,-1.72],[x,.2,-2.22],.022)}
 alongX(-.92,.36,-1.96,[[0,0],[.15,0],[.15,1.0],[0,1.0]],10,canvas,L.cloth);alongX(-.85,.6,-1.92,[[0,0],[.1,0],[.1,.8],[0,.8]],8,dark,L.cloth);for(const x of [-.7,-.2])alongX(x,.36,-1.96,[[.157,0],[.157,.04]],10,black,L.cloth);
 box(.55,.42,-1.96,.6,.4,.34,light);box(.55,.63,-1.96,.62,.03,.36,dark);
 rod([-.75,.8,-1.2],[-.75,1.06,-1.2],.025);box(-.75,1.08,-1.2,.07,.06,.07,black);
 for(const s of both){up(s*.78,.78,-1.38,drum(.045,.1),8,black);rod([s*.78,.88,-1.38],[s*.8,1.85,-1.5],.012,black)}
 return done()
}

function gun(){
 const {box,rod,alongZ,alongX,done}=tools(),n=16,end=TANK.barrel;
 // mantlet turning in the slot, then sleeve sections with clamps, evacuator, muzzle collar, open bore
 alongX(-.27,0,0,[[0,0],[.21,0],[.21,.54],[0,.54]],14,dark);box(0,0,.42,.44,.36,.36,paint);box(0,0,.62,.34,.28,.08,dark);
 box(.27,.02,.46,.08,.1,.2,black);
 alongZ(0,0,.62,[[.135,0],[.135,.16],[.105,.24],[.105,1.18],[.118,1.18],[.118,1.23],[.102,1.23],[.102,1.62],[.15,1.70],[.15,2.18],[.1,2.26],[.095,3.05],[.108,3.05],[.108,3.1],[.088,3.1],[.084,end-.62-.2],[.105,end-.62-.2],[.105,end-.62],[.062,end-.62],[.06,end-.62-.35]],n,paint);
 alongZ(0,0,end-.36,[[0,0],[.06,0]],n,black);
 box(0,.12,end-.09,.05,.05,.1,dark);
 for(const z of [1.22,2.76])for(const s of both)rod([s*.09,-.09,z],[s*.09,.09,z],.02,dark);
 return done()
}

// ---- running gear: two instanced meshes, turned only by roll()
const Wheels=[...Array.from({length:7},(_,i)=>({z:-2.1+i*.7,y:TANK.track.axle,r:1})),{z:2.86,y:.70,r:.86},{z:-2.86,y:.70,r:.86}];
function wheel(){
 // twin rubber tyres on dished discs with bolts, axle along x, outside at +x
 const {alongX,box,done}=tools(),R=TANK.track.wheel;
 for(const x of [-.23,.05]){alongX(x,0,0,[[R-.06,0],[R,.012],[R,.168],[R-.06,.18]],14,rubber,L.cloth);alongX(x,0,0,[[0,.03],[R-.06,.0]],14,dark);alongX(x+.18,0,0,[[R-.06,0],[R-.09,-.03],[.12,-.05],[.12,.03],[0,.045]],14,x>0?paint:dark)}
 for(let i=0;i<6;i++){const a=i/6*tau;box(.205,Math.sin(a)*.18,Math.cos(a)*.18,.03,.04,.04,steel)}
 return done()
}
function link(){
 // one shoe, outside at -y, running along z: plate, pad, pin through both ends, guide horn
 const {B,box,done}=tools(),w=TANK.track.width;
 box(0,0,0,w-.06,.035,.115,steel);B.box(0,-.037,0,.42,.022,.085,L.cloth,rubber,{skip:'t'});B.box(0,-.0275,0,w,.05,.05,L.metal,bare,{skip:''});
 B.box(0,.015,0,.05,.08,.06,L.metal,dark);return done()
}
// the belt: tightest line round the wheels, as evenly spaced [z,y,angle]
function belt(){
 const pts=[];for(const w of Wheels)for(let i=0;i<48;i++){const a=i/48*tau,r=TANK.track.wheel*w.r+.034;pts.push([w.z+Math.cos(a)*r,w.y+Math.sin(a)*r])}
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
 const half=list=>{const h=[];for(const p of list){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=1e-9)h.pop();h.push(p)}h.pop();return h};
 const line=[...half(pts),...half([...pts].reverse())],len=line.map((p,i)=>{const q=line[(i+1)%line.length];return Math.hypot(q[0]-p[0],q[1]-p[1])}),total=len.reduce((a,b)=>a+b);
 return {total,at(s){s=(s%total+total)%total;let i=0;while(i<len.length-1&&s>len[i])s-=len[i++];const p=line[i],q=line[(i+1)%line.length],t=s/len[i];return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,Math.atan2(q[1]-p[1],q[0]-p[0])]}}
}
let kit;
const make=()=>{const b=belt(),n=Math.round(b.total/.128);return {hull:hull(),turret:turret(),gun:gun(),wheel:wheel(),link:link(),belt:b,links:n,pitch:b.total/n,
 material:new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.05})}};

export function buildTank(){
 kit??=make();
 const mesh=(g,name)=>{const m=new T.Mesh(g,kit.material);m.name=name;m.castShadow=m.receiveShadow=true;return m};
 const root=new T.Group();root.name='Tank';
 const body=mesh(kit.hull,'Tank hull'),tower=mesh(kit.turret,'Tank turret'),barrel=mesh(kit.gun,'Tank gun'),muzzle=new T.Object3D();
 tower.position.set(...TANK.ring);barrel.position.set(...TANK.trunnion);muzzle.position.z=TANK.barrel;muzzle.name='Tank muzzle';
 barrel.add(muzzle);tower.add(barrel);root.add(body,tower);
 const wheels=new T.InstancedMesh(kit.wheel,kit.material,Wheels.length*2),links=new T.InstancedMesh(kit.link,kit.material,kit.links*2);
 wheels.name='Tank wheels';links.name='Tank tracks';for(const m of [wheels,links]){m.castShadow=m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m)}
 const run=[0,0],m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),k=new T.Vector3();
 function lay(side){
  const s=side?-1:1,d=run[side]; // 0 is the tank's left, +x
  for(const [i,w] of Wheels.entries()){q.setFromEuler(e.set(d/(TANK.track.wheel*w.r)*s,s>0?0:Math.PI,0,'YXZ'));wheels.setMatrixAt(side*Wheels.length+i,m.compose(p.set(s*TANK.track.x,w.y,w.z),q,k.set(1,w.r,w.r)))}
  // the lower run stays on the road while the tank goes forward, so the belt turns backwards there
  for(let i=0;i<kit.links;i++){const [z,y,a]=kit.belt.at(i*kit.pitch-d);q.setFromEuler(e.set(-a,0,0));links.setMatrixAt(side*kit.links+i,m.compose(p.set(s*TANK.track.x,y,z),q,k.set(1,1,1)))}
 }
 function roll(left=0,right=left){
  if(!left&&!right)return;
  if(left){run[0]+=left;lay(0)}if(right){run[1]+=right;lay(1)}
  wheels.instanceMatrix.needsUpdate=links.instanceMatrix.needsUpdate=true
 }
 lay(0);lay(1);wheels.computeBoundingSphere();links.computeBoundingSphere();
 return {root,turret:tower,barrel,muzzle,roll,dispose(){wheels.dispose();links.dispose();root.removeFromParent()}}
}
