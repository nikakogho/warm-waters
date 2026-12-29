// The boulevard truck and carrier, as the player drives them once their crew is gone.
// Same bodies as in traffic (fleet.js), turned to face -Z, with tyres that roll and steer.
// Physics is the shared four-ray body; every extra axle is drawn where the rigid body puts it.
import * as T from 'three';
import {CAR,TYRE} from './tune.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fleetGeometry,dynamicGeometry} from './fleet.js';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {MILITARY} from './traffic-lamps.js';

const R=CAR.ride;
// axles from the front, as drawn in fleet.js (z there is forward), track, tyre radius and width
const AXLES={
 shuttle:{z:[2.2,-1.15,-2.3],x:1,r:.5,w:.34,steer:1},
 apc:{z:[2.17,.75,-.75,-2.17],x:1.22,r:.55,w:.39,steer:2}
};
function kit(kind,{label,half,width,roof,axle,eye,wheelAt,dash,box,cabin,hull,drive,springs,armor,mass}){
 return {military:kind,label,tall:true,roof,eye,extents:[width,half],axle,track:AXLES[kind].x,springs,armor,mass,wheelAt,dash,cabin,box,hull,drive:{...CAR.drive,...drive}}
}
const row=(zs,x,y,r)=>zs.flatMap(z=>[[-x,y,z,r],[x,y,z,r]]);
export const military={
 shuttle:kit('shuttle',{label:'Army truck',half:3.4,width:1.2,roof:2.87,axle:1.96,mass:3,
  eye:[-.51,1.83,-1.30],wheelAt:[-.51,1.43,-1.83],dash:[-.51,1.48,-2.0],springs:[1.5,.95],armor:1.65,
  drive:{accel:4.7,power:42,vmax:19,brake:8.6},
  hull:[...row([-3,-1.8,-.6,.6,1.8,3],.78,.12,.42),...row([-1.1,.4,2.6],.75,1.55,.4)],
  cabin:[-1.25,-.6,-3.4,1.25,2.6,3.4],
  box:[[-1.17,-.2,-3.3,1.17,1.2,3.3],[-1.17,1.2,-.93,1.17,2.35,3.25]]}),
 apc:kit('apc',{label:'Carrier',half:3.3,width:1.46,roof:2.65,axle:1.8,mass:5,
  eye:[-.65,1.86,-1.06],wheelAt:[-.65,1.36,-1.25],dash:[-.65,1.595,-1.50],springs:[1.7,1.05],armor:2.6,
  drive:{accel:4.1,power:36,vmax:17,brake:8.4},
  hull:[...row([-2.85,-1.7,-.55,.55,1.7,2.85],.98,.16,.46),...row([-1.2,0,1.2],.6,1.0,.4)],
  cabin:[-1.5,-.6,-3.3,1.5,2.6,3.3],
  box:[[-1.4,-.1,-3.2,1.4,1.4,3.2],[-.8,1.4,-.6,.8,1.97,1.2]]})
};
// What the carrier's driver has around his open hatch, only on the drivable copy. In the axes of
// the drivable body: -Z ahead, the deck at DECK, the hatch opening from z -1.40 to -.84.
const DECK=1.40;
function hatchFront([dx,dy,dz]){
 const B=new Batch({chunk:0}),paint=0x646c50,light=0x798264,dark=0x474d39,steel=0x7d7f76,black=0x232624,rubber=0x2f302d,canvas=0x6d6a4c;
 const box=(x,y,z,w,h,d,c=paint,l=L.metal)=>B.box(x,y-h/2,z,w,h,d,l,c,{skip:'',ao:.8});
 const rod=(a,b,w=.02,c=steel,h=w)=>B.beam(a,b,w,h,L.metal,c,{caps:1});
 // round, along z from a to b, closed at both ends
 const roll=(a,b,r,c,l=L.cloth,n=10)=>{const p=(e,i,q=r)=>[e[0]+Math.cos(i*Math.PI*2/n)*q,e[1]+Math.sin(i*Math.PI*2/n)*q,e[2]];for(let i=0;i<n;i++){B.quad(p(a,i),p(a,i+1),p(b,i+1),p(b,i),l,c);B.tri(p(a,i+1),p(a,i),a,l,c);B.tri(p(b,i),p(b,i+1),b,l,c)}};
 // spray shield: a bent plate round the front of the hatch, lower in the middle for the road
 const foot=[[-.40,-1.02],[-.40,-1.30],[-.27,-1.47],[-.15,-1.56],[.15,-1.56],[.27,-1.47],[.40,-1.30],[.40,-1.02]],rise=[.07,.13,.15,.13,.13,.15,.13,.07];
 const at=(i,u,o=0)=>{const [x,z]=foot[i],r=1+.10*u+o;return [dx+x*r,DECK-.01+rise[i]*u,dz+.44+(z+1.06)*r]};
 for(let i=0;i+1<foot.length;i++){
  B.quad(at(i,0),at(i+1,0),at(i+1,1),at(i,1),L.metalWorn,paint);
  B.quad(at(i+1,0,.05),at(i,0,.05),at(i,1,.03),at(i+1,1,.03),L.metalWorn,light);
  rod(at(i,1,.015),at(i+1,1,.015),.024,rubber);rod(at(i,.06,-.015),at(i+1,.06,-.015),.018,dark);
  if(i!==3)for(const t of [.25,.75]){const p=at(i,.5,-.008),q=at(i+1,.5,-.008);box(...p.map((v,k)=>v+(q[k]-v)*t),.014,.014,.014,steel)}
 }
 // instrument housing, square to the dials (they lean back by .62)
 const c=Math.cos(.62),s=Math.sin(.62),P=(x,y,z)=>[dx+x,dy+y*c+z*s,dz-y*s+z*c];
 const slab=(x,y,z,w,h,d,col,l=L.metal)=>{const X=w/2,Y=h/2,Z=d/2,q=(...v)=>B.quad(...v.map(([i,j,k])=>P(x+i*X,y+j*Y,z+k*Z)),l,col);
  q([-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]);q([1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]);q([1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]);q([-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]);q([-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]);q([-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1])};
 slab(0,-.005,-.055,.36,.145,.10,dark,L.metalWorn);slab(0,.070,-.028,.37,.012,.06,rubber);
 for(const x of [-1,1]){
  slab(x*.176,-.005,-.002,.010,.145,.012,black);
  for(const y of [-.062,.052])slab(x*.160,y,-.001,.010,.010,.010,steel);
  rod(P(x*.13,-.07,-.07),[dx+x*.13,DECK-.02,dz-.02],.026,dark)
 }
 // a warning lamp between the dials, three switches and a plate below them
 slab(0,.030,.001,.016,.016,.012,0x9b3323);
 for(const x of [-.028,0,.028])slab(x,-.066,.004,.008,.014,.018,x?steel:0xb89a4e);
 for(const x of [-.095,.095])slab(x,-.067,-.002,.07,.009,.006,0xb8b08c);
 // armoured cable from the housing into the hatch
 const cable=[P(.15,-.06,-.09),[dx+.215,dy-.07,dz+.03],[dx+.25,DECK+.04,dz+.13],[dx+.25,DECK-.10,dz+.22]];for(let i=0;i<3;i++)rod(cable[i],cable[i+1],.016,rubber);
 // three periscope heads ahead of the shield, and a rolled tarpaulin strapped to the deck
 for(const x of [-.20,0,.20]){box(dx+x,DECK+.028,dz-.17,.13,.056,.07,dark);box(dx+x,DECK+.034,dz-.207,.104,.03,.008,0x34484e);box(dx+x,DECK+.060,dz-.17,.138,.008,.082,light)}
 roll([dx-.60,DECK+.05,-.80],[dx-.60,DECK+.05,-1.45],.057,canvas);for(const z of [-.95,-1.3])roll([dx-.60,DECK+.05,z+.012],[dx-.60,DECK+.05,z-.012],.061,black);
 // grab rails either side of the opening
 for(const x of [-.49,.47]){rod([dx+x,DECK+.055,-1.38],[dx+x,DECK+.055,-1.12]);for(const z of [-1.38,-1.12])rod([dx+x,DECK-.01,z],[dx+x,DECK+.055,z])}
 // travel lock: the barrel is clamped to the deck, which is why it cannot be used
 const by=z=>1.77+(-z-.55)*.13/1.93,lz=-1.93,bore=by(lz);
 for(const x of [-1,1])rod([x*.20,DECK-.20,lz+.04],[x*.055,bore-.03,lz],.030,dark);
 box(0,bore,lz,.135,.130,.055,paint);box(0,bore+.074,lz,.05,.03,.04,steel);rod([.066,bore,lz],[.115,bore-.03,lz],.014,steel);
 for(const z of [-1.27,-1.62])box(0,by(z),z,z<-1.5?.10:.165,z<-1.5?.10:.165,.03,steel);
 // canvas cover over the muzzle
 roll([0,by(-2.34),-2.34],[0,by(-2.60),-2.60],.094,canvas);roll([0,by(-2.39),-2.39],[0,by(-2.415),-2.415],.098,black);
 return dynamicGeometry(B)
}
const shared={};
const turn=g=>g.rotateY(Math.PI);
export function militaryParts(kind){
 return shared[kind]??=(()=>{
  // UVs come with the fleet batch; the metal material reads them as it does on the scout's armour
  let body=turn(fleetGeometry(kind,'near',{tires:false,wheel:false})).translate(0,-R,0);
  if(kind==='apc')body=mergeGeometries([body,hatchFront(military.apc.dash)]);
  const tire=fleetGeometry(kind,'near',{part:'tire'}); // hub cap at +x, the left ones are turned over
  return {body,tire}
 })()
}
export function militaryLamps(kind){
 return MILITARY[kind].filter(l=>l.role!=='pool').map(l=>({...l,x:-l.x,y:l.y-R,z:-l.z,dir:-l.dir}))
}
// local height of a hub anywhere along one side, from the two rays on that side
export const hub=(B,side,z)=>{const f=B.wheels[side],b=B.wheels[side+2];return f.y+(b.y-f.y)*(z-f.z)/(b.z-f.z)};
// same shape as the result of buildCar
export function buildMilitary(S,kind){
 const p=militaryParts(kind),A=AXLES[kind],k=military[kind],root=new T.Group();root.name='vehicle';
 const mk=(g,to=root)=>{const m=new T.Mesh(g,S.m);m.castShadow=m.receiveShadow=true;to.add(m);return m};
 const body=mk(p.body),col=new T.Group();col.position.set(...k.wheelAt);col.rotation.x=-.62;root.add(col);const rim=mk(S.rim,col);rim.castShadow=false;
 const tyres=A.z.flatMap((z,i)=>[0,1].map(side=>{const g=new T.Group(),m=mk(p.tire,g);if(!side)m.rotation.z=Math.PI;g.position.set((side?1:-1)*A.x,0,-z);root.add(g);return {g,m,side,z:-z,front:i<A.steer,part:i?.6:1}}));
 return {root,windows:null,mount:null,recoil:0,body,rim,column:col,
  // damage works on four wheels: the first and the last axle
  wheels:[tyres[0],tyres[1],tyres.at(-2),tyres.at(-1)].map(({g,m})=>({g,m})),
  burn(on){for(const m of [body,rim,...tyres.map(t=>t.m)])m.material=on?S.burnt:S.m;rim.visible=!on},
  sync(B,t){
   B.pose(t,root.position,root.quaternion);
   for(const y of tyres){
    const w=B.wheels[y.side+(y.z<0?0:2)],low=1-w.air;
    y.g.position.y=hub(B,y.side,y.z)+A.r-CAR.wheel.r;
    y.g.scale.set(1+.1*low,1-TYRE.drop/A.r*low,1);
    y.g.rotation.y=y.front?B.steer*y.part:0;
    // the rays turn at the speed of a car's smaller wheel
    y.m.rotation.x=-w.spin*CAR.wheel.r/A.r
   }
   rim.rotation.z=B.steer*3.4;root.updateMatrixWorld(true)
  }}
}
