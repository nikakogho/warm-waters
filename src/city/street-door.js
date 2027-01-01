// A house door on the surveyed streets that can be knocked at, opened, broken in and shut again. The facades are flat pictures of
// walls, so the open door is one: a single rectangle in front of the painted door, whose shader follows the eye into a dark hall and
// draws the swinging leaves. Whoever walks through its plane disappears in the dark, exactly at the doorstep.
//   doorPlaces(uptown)  -> [{id,x,y,z,yaw,w,h,leaves,color,shop,scanned,seed}] all front doors. y is the pavement, (sin yaw, cos yaw)
//                          points out into the street, w x h is the opening. scanned: a downloaded door stands there, leave it alone.
//   const kit=streetDoors(g)   shared by everybody who asks (at most POOL doors are open at the same time)
//   const d=kit.take(place)    null when all are in use. Until open() or smash() the street looks as it always did
//     d.knock(hard)   sound only, hard: with the fist or the butt      d.open(seconds=.9)   by its handle
//     d.smash()       flies open with splinters   d.close(seconds=.8)  and the painted door is back when it is shut
//     d.out(m,side=0) the point m metres in front of the doorstep, side metres to the right seen from the street; negative m is inside
//     d.openness 0..1, d.shut, d.broken                                 d.end()  gives it back at once: only out of sight, or when shut
//   kit.update(dt)   once per frame, whoever calls it; a second call at the same game time does nothing
import * as T from 'three';
import {buildings} from '../world/frontage-data.js';
import {doorSafeRuns} from './sadarbazo.js';
import {walkupLot} from './sadarbazo-sites.js';
import {wallOpenings} from './side-routes.js';
import {isShowroom} from './showroom-shell.js';
import {northHome} from './houses-north.js';

const POOL=4,IN=.081,WOOD=[0x3e7a7b,0x893e38,0x557548,0x365478,0xb96939,0x8c5b46,0x22645b,0x5e3348];

// The same arithmetic as in frontage.js and frontage-trim.js, which paint these doors (tools/street-door-test.mjs compares them)
export function doorPlaces(u,list=buildings){
 if(u.doorPlaces)return u.doorPlaces;
 const out=[],scans=u.frontage?.service||[];
 for(const [seed,n,flags,poly] of list){
  if(northHome(seed,poly))continue;   // these doors are real and belong to the house
  // Real vestibules have no painted door. Raids can't use an open staircase
  // as a scripted doorway where people disappear.
  const holes=wallOpenings(seed,poly),lot=walkupLot(seed,poly);
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[a,b]=poly[(i+1)%poly.length],dx=a-x,dz=b-z,width=Math.hypot(dx,dz);
   if(width<=3||holes?.[i]||(i===3&&u.survey&&isShowroom(seed,poly)))continue;
   const cx=(x+a)/2,cz=(z+b)/2,d=u.distance(cx,cz);
   if(!(d<23)||!(u.distance(cx-dz/width,cz+dx/width)<d-.45))continue;
   const y0=u.ground(x,z),y1=u.ground(a,b),slope=Math.abs(y0-y1);
   const preferred=Math.max(1,Math.min(Math.floor(width/6),Math.ceil(slope/1.25)||1));
   // Only the section occupied by the real vestibule loses its painted
   // door. Neighbouring shopfronts on a stepped wall still have theirs.
   const count=Math.max(1,Math.round(width/3.16));
   const centre=lot?.edge===i?(Math.floor(count/2)+.5)*width/count+lot.offset:null;
   const runs=centre===null?preferred:doorSafeRuns(width,centre,preferred);
   const skip=centre===null?-1:Math.floor(centre*runs/width);
   const w=width/runs,bays=Math.max(1,Math.round(w/3.16)),bay=w/bays;
   for(let run=0;run<runs;run++){
    if(run===skip)continue;
    const along=(run+(Math.floor(bays/2)+.5)/bays)/runs,X=x+dx*along,Z=z+dz*along,y=u.ground(X,Z);
    if(!Number.isFinite(y))continue;
    const s=seed+i,dw=Math.min(1.55,bay*.76),kind=(s*5+(s>>3))%3,single=kind===2&&dw>1.4,shop=!!(flags&1);
    const k=new T.Color(WOOD[s%8]);if(s%4)k.multiplyScalar(1.48);else k.set(0x8b5640);k.multiplyScalar(.24);   // the photograph of the door is that dark
    out.push({id:seed+'-'+i+'-'+run,x:X,y,z:Z,yaw:Math.atan2(-dz,dx),w:single?.92:dw,h:kind===1?2.06:2.46,leaves:single?1:2,color:k.getHex(),shop,seed:s,
     scanned:scans.some(q=>Math.hypot(q.x-X,q.z-Z)<1.6)})
   }
  }
 }
 return u.doorPlaces=out
}

const VERT=`varying vec3 dP,dE;
void main(){`;
// local frame: x along the wall, y up, z out. The hall is a box behind z=0, each leaf a plate that turns inwards on its outer edge
const HALL=`uniform vec3 dSize;uniform vec2 dTurn;uniform vec3 dWood;varying vec3 dP,dE;
float dLit;
vec3 leafPaint(vec2 q,float w){ // q: metres from the hinge and from the floor
 vec2 e=min(q,vec2(w,dSize.y)-q);float rim=smoothstep(.0,.012,min(e.x,e.y)),p=0.;
 vec2 c=vec2(q.x-w*.5,0.);
 for(int i=0;i<3;i++){float lo=i==0?.14:i==1?.86:1.62,hi=i==0?.74:i==1?1.5:dSize.y-.12;vec2 b=vec2(w*.5-.11-abs(c.x),min(q.y-lo,hi-q.y));float m=min(b.x,b.y);p+=smoothstep(-.012,0.,m)*(1.-smoothstep(.02,.045,m));}
 float grain=.93+.07*sin(q.x*190.+sin(q.y*7.)*2.);
 vec3 col=dWood*grain*(.62+.38*rim)*(1.-.45*p);
 float h=length(vec2((q.x-w+.075)*2.2,q.y-1.05));return mix(vec3(.55,.40,.17),col,smoothstep(.10,.115,h));
}
vec3 doorView(){
 vec3 d=normalize(dP-dE);d.z=min(d.z,-.015);
 float hw=dSize.x*.5,best=1e9;vec3 lo=vec3(-hw-.35,0.,-3.4),hi=vec3(hw+.35,dSize.y+.35,0.);
 vec3 t=max((lo-dP)/d,(hi-dP)/d);if(d.x==0.)t.x=1e9;if(d.y==0.)t.y=1e9;
 float k=min(t.x,min(t.y,t.z));vec3 q=dP+d*k;
 // daylight on the first metres of the floor, then nothing but a far lamp
 vec3 c=t.y<=k&&d.y<0.?vec3(.20,.17,.13)*(.75+.25*step(.5,fract((q.x+q.z)*2.5))):t.y<=k?vec3(.05):q.y<1.05?vec3(.10,.13,.11):vec3(.20,.18,.14);
 dLit=exp(q.z*1.15)*.5;
 vec3 lamp=vec3(.11,.055,.018)*exp(-dot(q-vec3(.5,1.7,-3.4),q-vec3(.5,1.7,-3.4))*1.1);
 for(int i=0;i<2;i++){
  float s=i==0?1.:-1.,a=i==0?dTurn.x:dTurn.y,w=dSize.z>1.5?hw:hw*2.;if(i==1&&dSize.z<1.5)break;
  vec2 along=vec2(cos(a)*s,-sin(a)),n=vec2(-along.y,along.x);float v=dot(d.xz,n);if(abs(v)<1e-4)continue;
  float g=dot(vec2(-hw*s,0.)-dP.xz,n)/v;if(g<-.0005||g>k||g>best)continue;
  vec3 r=dP+d*g;float u=dot(r.xz-vec2(-hw*s,0.),along);if(u<0.||u>w||r.y>dSize.y)continue;
  best=g;c=leafPaint(vec2(u,r.y),w);dLit=mix(1.,.20+.35*exp(r.z*1.6),smoothstep(.02,.35,a));lamp=vec3(0.);
 }
 totalLamp=lamp;return c*dLit;
}`;
export function doorMaterial(){
 const m=new T.MeshStandardMaterial({roughness:.8,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 m.name='street door';m.uniformsOf={dSize:{value:new T.Vector3(1.4,2.4,2)},dTurn:{value:new T.Vector2()},dWood:{value:new T.Color(0x8b5640)}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.uniformsOf);
  s.vertexShader=s.vertexShader.replace('void main() {',VERT).replace('#include <begin_vertex>','#include <begin_vertex>\ndP=position*vec3(1.);dE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('void main() {','vec3 totalLamp;\n'+HALL+'\nvoid main() {').replace('#include <map_fragment>','diffuseColor.rgb=doorView();').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=totalLamp;')
 };
 m.customProgramCacheKey=()=>'street-door';return m
}
// metres and seconds of a leaf: a blow throws it against the wall and it swings back a little
export function swing(t){return t<.2?1.5*Math.sin(t/.2*Math.PI/2):1.5-.22*Math.exp(-(t-.2)*2.6)*Math.abs(Math.sin((t-.2)*6.5))}

export function streetDoors(g){
 if(g.city?.streetDoorKit)return g.city.streetDoorKit;
 const pool=[],V=(...a)=>new T.Vector3(...a);let frame=NaN,warm=4;
 for(let i=0;i<POOL;i++){
  // corners are set per door, so that the shader's metres are the real ones
  const geo=new T.PlaneGeometry(1,1),mesh=new T.Mesh(geo,doorMaterial());mesh.name='street-door';mesh.receiveShadow=true;mesh.frustumCulled=i>0;mesh.position.y=-80;mesh.visible=i===0;
  g.scene.add(mesh);pool.push({mesh,door:null})
 }
 const sound=(name,at,volume,pitch=1,delay=0)=>g.audio?.playAt?.(name,at,{volume,pitch,delay});
 function take(place){
  const slot=pool.find(s=>!s.door);if(!slot||!place)return null;
  const {mesh}=slot,U=mesh.material.uniformsOf,sn=Math.sin(place.yaw),cs=Math.cos(place.yaw),w=place.w,h=place.h;
  const p=mesh.geometry.attributes.position,x=[-w/2,w/2,-w/2,w/2],y=[h,h,.02,.02];for(let i=0;i<4;i++)p.setXYZ(i,x[i],y[i],0);p.needsUpdate=true;mesh.geometry.computeBoundingSphere();
  mesh.position.set(place.x+sn*IN,place.y,place.z+cs*IN);mesh.rotation.y=place.yaw;mesh.updateMatrixWorld(true);mesh.visible=false;mesh.frustumCulled=true;
  U.dSize.value.set(w,h,place.leaves||2);U.dWood.value.set(place.color??0x8b5640);U.dTurn.value.set(0,0);
  const at=V(place.x+sn*.15,place.y+1.2,place.z+cs*.15);let mode='shut',t=0,time=1,from=0;
  const d={place,mesh,broken:false,
   get openness(){return Math.min(1,Math.max(U.dTurn.value.x,U.dTurn.value.y)/1.3)},get shut(){return mode==='shut'},
   out(m,side=0,o=V()){return o.set(place.x+sn*m+cs*side,place.y,place.z+cs*m-sn*side)},
   knock(hard=false){for(let i=0;i<(hard?4:3);i++)sound('impact_wood',at,hard?2.6:1.1,(hard?.5:.8)+.04*(i%2),i*(hard?.2:.24))},
   open(s=.9){if(mode==='open'||mode==='smash')return;from=U.dTurn.value.x;mode='open';t=0;time=s;mesh.visible=true;sound('lock_snap',at,.6);sound('impact_wood',at,.35,.7,s*.8)},
   smash(){if(mode==='smash')return;mode='smash';t=0;d.broken=true;mesh.visible=true;sound('impact_wood',at,3,.42);sound('melee_hit',at,1.6,.7,.02);sound('impact_wood',at,1.8,.7,.17);
    const n=V(sn,0,cs);for(let i=0;i<4;i++)g.weapons?.fx?.impact?.(d.out(.12,(i-1.5)*.16).setY(place.y+.8+i*.2),n,'wood',1)},
   close(s=.8){if(mode==='shut'||mode==='close')return;from=Math.max(U.dTurn.value.x,U.dTurn.value.y);mode='close';t=0;time=s;sound('impact_wood',at,.7,.6,s*.9)},
   end(){if(slot.door!==d)return;slot.door=null;mode='shut';mesh.visible=false},
   step(dt){
    if(mode==='shut')return;t+=dt;const T2=U.dTurn.value,k=Math.min(1,t/time),e=k*k*(3-2*k);
    if(mode==='smash')T2.set(swing(t),swing(Math.max(0,t-.05))*.93);
    else if(mode==='open')T2.setScalar(from+(1.35-from)*e);
    else{T2.setScalar(from*(1-e));if(k>=1){mode='shut';d.broken=false;mesh.visible=false}}
   }};
  slot.door=d;return d
 }
 const kit={take,
  get busy(){return pool.filter(s=>s.door).length},
  update(dt){
   const n=g.time??NaN;if(n===frame)return;frame=n;
   if(warm>0&&--warm===0&&!pool[0].door){pool[0].mesh.visible=false;pool[0].mesh.frustumCulled=true}
   for(const s of pool)s.door?.step(dt)
  }};
 g.bus?.on('reset',()=>{for(const s of pool)s.door?.end()});
 if(g.city)g.city.streetDoorKit=kit;return kit
}
