// The compact, as the player drives it: the street car's own body (sedan.js) with real
// openings and cabin (occupant.js), turned to face -Z and fitted to the shared chassis,
// whose wheels are a little larger. Same colour, roof, lamps and lines as the car he took.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CAR} from './tune.js';
import {sedan,SHAPES,WHEEL} from './sedan.js';
import {interior} from './occupant.js';

export const FIT=[1.05,1.13,1.08];
const COLOR=0x8b4341,S=SHAPES.compact;
const place=new T.Matrix4().makeRotationY(Math.PI).scale(new T.Vector3(...FIT));
// the kit in transport.js: axle under the arches, eye under this roof
export const HATCH={roof:S.roof*FIT[1]+.10,axle:WHEEL.z*FIT[2],half:(S.len+.10)*FIT[2]};

// the painted-metal material reads uv, which the street cars do without
function mapped(g){
 g=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(place);g.userData={};
 const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));u.set(y>=x&&y>=z?[p.getX(i),p.getZ(i)]:x>=z?[p.getZ(i),p.getY(i)]:[p.getX(i),p.getY(i)],2*i)}
 g.setAttribute('uv',new T.BufferAttribute(u,2));return g
}
let plan;const shell=color=>{const g=sedan(color,'compact',{open:true,wheels:false});plan??=g.userData;return g};
export function hatch(kit,{G,color=COLOR}){
 const body=shell(color),box=(x,y,z,w,h,d,c)=>G(new T.BoxGeometry(w,h,d),c,[x,y,z]),dash=kit.eye[2]-.78,dark=0x1f2123;
 // the shared dials and steering wheel need their dashboard where the other cars have it
 const parts=[mapped(body),mapped(interior(body.userData.cabin,{wheel:false})),box(0,.925,dash-.02,1.52,.15,.33,dark),box(-.38,1.025,dash+.10,.43,.17,.17,dark)];
 for(const z of [-1,1])parts.push(box(0,.38,z*kit.axle,1.3,.10,.10,0x1b1c1d));
 const g=mergeGeometries(parts).translate(0,-CAR.ride,0);parts.forEach(v=>v.dispose());return g
}
// eight corners like glazing() in coachwork.js, so windows break and stop shots as elsewhere
export function hatchGlass(){
 if(!plan)shell(COLOR);
 const k=plan.cabin,[sx,sy,sz]=FIT,w=(k.low-.004)*sx,v=(k.high-.004)*sx,b=k.belt*sy,y=k.rail*sy,z=[k.cowl-.035,k.tail+.035,k.top-.035,k.back+.035].map(q=>-q*sz);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([[-w,b,z[0]],[w,b,z[0]],[w,b,z[1]],[-w,b,z[1]],[-v,y,z[2]],[v,y,z[2]],[v,y,z[3]],[-v,y,z[3]]].flat(),3));
 g.setIndex([0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,7,3,7,0,0,7,4]);g.computeVertexNormals();return g.translate(0,-CAR.ride,0)
}
let lamps;
export function hatchLamps(){
 if(!plan)shell(COLOR);
 return lamps??=plan.lamps.filter(l=>l.role!=='pool').map(l=>({role:l.role,x:-l.x*FIT[0],y:l.y*FIT[1]-CAR.ride,z:-l.z*FIT[2],w:l.w*FIT[0],h:l.h*FIT[1],dir:-l.dir}))
}
