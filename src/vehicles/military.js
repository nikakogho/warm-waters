// The boulevard truck and carrier, as the player drives them once their crew is gone.
// Same bodies as in traffic (fleet.js), turned to face -Z, with tyres that roll and steer.
// Physics is the shared four-ray body; every extra axle is drawn where the rigid body puts it.
import * as T from 'three';
import {CAR,TYRE} from './tune.js';
import {fleetGeometry} from './fleet.js';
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
  eye:[-.65,1.86,-1.06],wheelAt:[-.65,1.36,-1.25],dash:[-.65,1.47,-1.47],springs:[1.7,1.05],armor:2.6,
  drive:{accel:4.1,power:36,vmax:17,brake:8.4},
  hull:[...row([-2.85,-1.7,-.55,.55,1.7,2.85],.98,.16,.46),...row([-1.2,0,1.2],.6,1.0,.4)],
  cabin:[-1.5,-.6,-3.3,1.5,2.6,3.3],
  box:[[-1.4,-.1,-3.2,1.4,1.4,3.2],[-.8,1.4,-.6,.8,1.97,1.2]]})
};
const shared={};
const turn=g=>g.rotateY(Math.PI);
export function militaryParts(kind){
 return shared[kind]??=(()=>{
  // UVs come with the fleet batch; the metal material reads them as it does on the scout's armour
  const body=turn(fleetGeometry(kind,'near',{tires:false,wheel:false})).translate(0,-R,0);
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
