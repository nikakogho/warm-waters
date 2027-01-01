// Saloon and taxi: "Old Car - VAZ 2107" by Arkady Gribachev (prephonat), CC BY 4.0, from tools/vehicles/build-lada.mjs.
// In traffic it has the axes of sedan.js (+Z forward, road at 0), driven those of hatch.js (-Z forward, fitted to the
// shared chassis). Collision, speeds and seats are those of the cars it replaces. Without the file sedan.js and
// coachwork.js draw them as before.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CAR} from './tune.js';
import {scan,painted,swatched} from './scans.js';

export const lada=variant=>variant==='compact'?null:scan('lada');
export const SIZE=1.04;               // in traffic: a little over life size, still inside the traffic's box
export const SHIFT=.22;             // its boot is longer than its bonnet: moved on, so that both ends stay in that box
export const FIT=[1.08,1.13,1.054];   // driven: axles and roof where the chassis has them
// openings of the model itself, metres: heights, half widths at the sill and under the roof, along z
const K={belt:.972,rail:1.385,low:.745,high:.645,cowl:.765,top:.36,back:-1.15,tail:-1.55};
const mix=T.MathUtils.lerp,both=[-1,1],cache=new Map(),once=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)};
const key=(s,...k)=>s.material.uuid+k.join();
const scaled=(s,g)=>g.clone().scale(...s);
export const measures=()=>({panes:[],belt:K.belt*SIZE,rail:K.rail*SIZE,low:K.low*SIZE,high:(K.high+.02)*SIZE,cowl:K.cowl*SIZE,top:K.top*SIZE,back:K.back*SIZE,tail:-1.13*SIZE,two:false});

// Lamps on the model's own lenses. role, x, y, z, half sizes, the way it faces
const LENS=[['head',.51,.712,1.785,.10,.07,1],['side',.672,.715,1.735,.028,.07,1],['rear',.535,.71,-2.276,.115,.036,-1],['side',.60,.632,-2.27,.06,.034,-1],['back',.42,.632,-2.28,.065,.03,-1]];
const lenses=()=>both.flatMap(s=>LENS.map(([role,x,y,z,w,h,dir])=>({role:role==='side'?s>0?'left':'right':role,x:s*x,y,z,w,h,dir})));
export const streetLamps=()=>[...lenses().map(l=>({...l,x:l.x*SIZE,y:l.y*SIZE,z:l.z*SIZE+SHIFT,w:l.w*SIZE,h:l.h*SIZE})),{role:'pool',x:0,y:.10,z:5.4,w:1.75,h:3.3,dir:1}];
let drive;
export const drivenLamps=()=>drive??=lenses().map(l=>({role:l.role,x:-l.x*FIT[0],y:l.y*FIT[1]-CAR.ride,z:-l.z*FIT[2],w:l.w*FIT[0],h:l.h*FIT[1],dir:-l.dir}));

const colored=(g,hex)=>{const n=g.attributes.position.count,c=new T.Color(hex),a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g};
// the lamp on the taxi's roof, with a row of checks
function sign(s){
 const box=(x,y,z,w,h,d,c)=>swatched(colored(new T.BoxGeometry(w,h,d).translate(x,y,z),c),s.extras.swatch),out=[box(0,1.485,-.16,.40,.03,.16,0x1b1c1d),box(0,1.545,-.16,.44,.10,.14,0xffc33a)];
 for(const d of both)for(let i=0;i<8;i++)for(const r of [0,1])if((i+r)%2===0)out.push(box(-.1925+i*.055,1.532+r*.026,-.16+d*.071,.055,.026,.004,0x1b1c1d));
 return out
}
// windows from outside when nobody looks in: dark, with some sky at the top
function shut(s){
 const g=swatched(colored(s.parts.glass.clone(),0),s.extras.swatch),p=g.attributes.position,c=g.attributes.color,a=new T.Color(0x18242b),b=new T.Color(0x6f8791),q=new T.Color();
 for(let i=0;i<p.count;i++)q.copy(a).lerp(b,.6*Math.min(1,Math.max(0,(p.getY(i)-K.belt)/(K.rail-K.belt)))**1.6).toArray(c.array,i*3);
 return g
}
function wheels(s,name){
 const {axle:a}=s.extras,out=[];
 for(const x of both)for(const z of [a.front,a.rear]){const g=s.parts[name].clone().translate(-a.x,-a.y,-a.front);if(x<0)g.rotateY(Math.PI);out.push(painted(g.translate(x*a.x,a.y,z),0xffffff))}
 return out
}
// what sedan() returns for this car
export function ladaCar(color,variant='saloon',{open=false,wheels:on=true}={}){
 const s=lada(variant),parts=[painted(s.parts[open?'body':'far'],color)];
 if(!open)parts.push(shut(s));if(on)parts.push(...wheels(s,open?'wheel':'wheel-far'));if(variant==='taxi')parts.push(...sign(s));
 const g=mergeGeometries(parts).scale(SIZE,SIZE,SIZE).translate(0,0,SHIFT);
 g.computeBoundingBox();g.computeBoundingSphere();
 g.userData={color,variant,scan:'lada',shift:SHIFT,material:s.material,lamps:streetLamps()};
 if(open)g.userData.cabin=measures();
 return g
}
// parked in a row, for src/city/parked-cars.js: paint (coloured by instance) and glass, near and far. Without the file the car built in code.
export function ladaStreet(){
 const s=scan('lada'),fit=g=>{g=mergeGeometries(g).scale(SIZE,SIZE,SIZE);g.computeBoundingSphere();return g};
 if(!s)return null;
 const {axle:a}=s.extras,discs=both.flatMap(x=>[a.front,a.rear].map(z=>swatched(colored(new T.CylinderGeometry(a.y,a.y,.17,10).rotateZ(Math.PI/2).translate(x*a.x,a.y,z),0x17181a),s.extras.swatch)));
 // The optional shell is only for the distant row. Keep the detailed car
 // for close views, binoculars, passing traffic and taking the wheel.
 const distant=scan('ladaDistant')?.parts.distant??s.parts.far;
 const far={paint:fit([painted(distant,0xffffff)]),trim:fit([shut(s),...discs])};
 return {material:s.material,near:{paint:fit([painted(s.parts.far,0xffffff)]),trim:fit([shut(s),...wheels(s,'wheel-far')])},far}
}
// seats of the model with the dash, door cards and lining of occupant.js; `made` is what interior() built
export function ladaCabin(made){const s=scan('lada');return mergeGeometries([scaled([SIZE,SIZE,SIZE],painted(s.parts.inside,0xffffff)),swatched(made,s.extras.swatch)]).translate(0,0,SHIFT)}
export const onSwatch=(g,up=0,ahead=0)=>swatched(g,scan('lada').extras.swatch).translate(0,up,ahead);
// clear panes for the near view: a little dust low down, sky at the top
export function ladaPanes(){
 const s=scan('lada'),g=s.parts.glass.clone().scale(SIZE,SIZE,SIZE);g.deleteAttribute('uv');g.deleteAttribute('normal');
 const p=g.attributes.position,c=new Float32Array(p.count*4);
 for(let i=0;i<p.count;i++){const t=Math.min(1,Math.max(0,(p.getY(i)/SIZE-K.belt)/(K.rail-K.belt)));c.set([mix(.16,.30,t),mix(.20,.37,t),mix(.22,.42,t),t<.06?.17:mix(.07,.28,t*t)],i*4)}
 g.setAttribute('color',new T.BufferAttribute(c,4));return g.translate(0,0,SHIFT)
}

// ---- driven: -Z forward, origin at the centre of mass
const turn=g=>g.rotateY(Math.PI).scale(...FIT).translate(0,-CAR.ride,0);
export function drivenBody(kit,color,{taxi,made,extra}){
 const s=scan('lada');return once(key(s,'body',color,taxi),()=>{
  const g=mergeGeometries([painted(s.parts.body,color),painted(s.parts.inside,0xffffff),...(taxi?sign(s):[])]);
  // interior() works in the size of the street car
  const cab=swatched(made,s.extras.swatch).scale(1/SIZE,1/SIZE,1/SIZE);
  return mergeGeometries([turn(mergeGeometries([g,cab])),...extra.map(e=>swatched(e,s.extras.swatch).translate(0,-CAR.ride,0))])})
}
// centred on its axle and as large as the chassis rolls it, outer face to +X
export function drivenWheel(){
 const s=scan('lada'),{axle:a}=s.extras;
 return once(key(s,'wheel'),()=>{const g=painted(s.parts.wheel.clone().translate(-a.x,-a.y,-a.front),0xffffff),k=CAR.wheel.r/a.r;return scaled([FIT[0],k,k],g)})
}
// Four flat panes in the order windows.js wants (windscreen, right, rear, left; two corners below, two above), each
// between the corners of the model's own glass, so windows break and stop shots as elsewhere
const PANES={front:[[.70,1,.65],[.59,1.355,.37]],rear:[[.645,.975,-1.46],[.575,1.33,-1.17]],side:[[.735,.975,.49],[.70,.975,-1.06],[.638,1.325,-.86],[.648,1.34,.25]]};
export function drivenGlass(){
 const {front:[a,b],rear:[c,d],side:e}=PANES,at=(s,[x,y,z])=>[s*x*FIT[0],y*FIT[1],-z*FIT[2]];
 const quads=[[at(-1,a),at(1,a),at(1,b),at(-1,b)],e.map(v=>at(1,v)),[at(1,c),at(-1,c),at(-1,d),at(1,d)],[at(-1,e[1]),at(-1,e[0]),at(-1,e[3]),at(-1,e[2])]],g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(quads.flat(2),3));
 g.setIndex([0,1,2,3].flatMap(i=>[0,3,1,1,3,2].map(k=>i*4+k)));g.computeVertexNormals();return g.translate(0,-CAR.ride,0)
}
