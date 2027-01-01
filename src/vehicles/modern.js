// Modern civilian saloons and SUVs. The car's stable street id determines
// its skin both before and after adoption. Chassis and saves stay civilian.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CAR} from './tune.js';
import {scan,painted,swatched} from './scans.js';
const both=[-1,1],white=0xffffff;
const profiles={
 coupe:{low:.69,high:.518,belt:.818,rail:1.105,cowl:.584,top:-.10,back:-1.036,tail:-1.69},
 executive:{low:.706,high:.567,belt:1.056,rail:1.382,cowl:.869,top:.33,back:-1.108,tail:-1.50},
 suv:{low:.72,high:.604,belt:1.025,rail:1.559,cowl:.941,top:.498,back:-1.722,tail:-1.932}
};
export function streetStyle(id,saved){
 let type;
 if(id==='showroom-goblin')type='goblin';
 else if(id==='showroom-fleet')type='executive';
 else if(id==='street-local-Kirile Ukleba')type='offroader';
 else if(id==='street-local-Kostava'||id==='showroom-demo')type='coupe';
 else if(id==='street-saloon'||id==='parked-iveria-suv'||id==='key-escort')type='suv';
 else if(id==='key-sport'&&modernScan('coupe'))type='coupe';
 else if(id==='parked-iveria-executive'||id==='key-sport'||id==='key-staff')type='executive';
 if(saved!==undefined)type=saved;
 return type&&modernScan(type)?type:null
}
export function modernScan(style){
 const edition=style==='estate'||style==='crossover';
 const custom=edition||['van','offroader','exotic','goblin'].includes(style),detailed=custom||style==='coupe';
 if(!custom&&!Object.hasOwn(profiles,style))return null;
 const s=scan(style);
 if(edition&&s?.extras?.dials?.length!==5)return null;
 if(custom&&(!s?.extras?.profile||!s.extras.helm||!s.extras.lenses||!s.parts.distant||!s.parts.distantWheel))return null;
 if(detailed&&s?.extras?.panesEnd?.length!==4)return null;
 if(!s?.extras?.axle||!s.extras.swatch||!(detailed?['body','glass','wheel','helm','cabin']:['body','glass','wheel','near','far']).every(k=>s.parts[k]))return null;
 return s
}
export const streetName=(id,saved)=>({estate:'City hatch',crossover:'Crossover',offroader:'4x4',van:'Delivery van',exotic:'Supercar',goblin:'V12 Goblin',suv:'SUV',coupe:'Sport coup\u00e9'})[streetStyle(id,saved)]??'Saloon';
function lenses(style){
 const lamps=scan(style)?.extras.lenses;
 if(lamps)return both.flatMap(side=>lamps.map(([x,y,z,w,h],i)=>({role:i?'rear':'head',x:x*side,y,z,w,h,dir:i?-1:1})));
 if(style==='coupe')return both.flatMap(side=>[
  {role:'head',x:side*.573,y:.61,z:1.825,w:.275,h:.08,dir:1},
  {role:'rear',x:side*.49,y:.814,z:-1.95,w:.34,h:.06,dir:-1}
 ]);
 const suv=style==='suv',y=suv?.893:.748,f=suv?1.924:1.941,b=suv?-1.971:-1.967;
 return both.flatMap(s=>{
  const side=s>0?'left':'right';
  return [
   {role:'head',x:s*.576,y,z:f,w:.108,h:.038,dir:1},
   {role:side,x:s*.73,y:y+.02,z:f-.069,w:.037,h:.035,dir:1},
   {role:'rear',x:s*.614,y:suv?1.085:.886,z:b,w:.11,h:.045,dir:-1},
   {role:side,x:s*.72,y:suv?1.085:.886,z:b+.046,w:.032,h:.04,dir:-1}
  ]
 })
}
const centre=s=>(s.extras.axle[2]+s.extras.axle[3])/2;
function wheels(s,far){
 const [x,r,front,rear]=s.extras.axle;
 return both.flatMap(side=>[front,rear].map(z=>{
  if(far&&!s.parts.distantWheel){
   const g=new T.CylinderGeometry(r,r,.19,12).rotateZ(Math.PI/2);
   const c=new T.Color(0x17191b),a=new Float32Array(g.attributes.position.count*3);
   for(let i=0;i<a.length;i+=3)c.toArray(a,i);
   g.setAttribute('color',new T.BufferAttribute(a,3));
   return swatched(g.translate(side*x,r,z),s.extras.swatch)
  }
  const g=(far?s.parts.distantWheel:s.parts.wheel).clone().translate(-x,-r,-front);
  if(side<0)g.rotateY(Math.PI);
  return painted(g.translate(side*x,r,z),white)
 }))
}
export function modernCar(style,color,{open=false,far=false}={}){
 const s=modernScan(style),part=open?'body':far?'far':'near';
 const detailed=!!s.parts.cabin;
 const shell=detailed&&far?s.parts.distant:s.parts[part]??s.parts.body;
 const parts=[painted(shell,color),...wheels(s,far)];
 if(detailed&&!open)parts.push(swatched(painted(s.parts.glass,0x23333d),s.extras.swatch));
 const g=mergeGeometries(parts);
 g.computeBoundingBox();g.computeBoundingSphere();
 g.userData={color,variant:style,scan:style,material:s.material,cabin:s.extras.profile??profiles[style],
  lamps:[...lenses(style),{role:'pool',x:0,y:.1,z:5.55,w:1.75,h:3.3,dir:1}]};
 return g
}
// Mask instance colour on the body only. Glass, wheels and cabin may
// share the white atlas swatch used for solid-colour body hardware.
function parkedBatch(parts){
 const g=mergeGeometries(parts),mask=new Uint8Array(g.attributes.position.count);
 mask.fill(1,0,parts[0].attributes.position.count);
 g.setAttribute('bodyPaint',new T.BufferAttribute(mask,1));
 return g
}
function parkedPaint(s){
 const m=s.material.clone(),compile=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'parked-scan-paint';
 m.onBeforeCompile=function(shader){
  compile.call(this,shader);
  shader.vertexShader='attribute float bodyPaint;\n'+shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
 if(bodyPaint<.5)vColor.rgb=color.rgb;
#endif`)
 };
 return m
}
export function modernStreet(style){
 const s=modernScan(style);
 if(!s.parts.cabin)return {near:{paint:modernCar(style,white)},far:{paint:modernCar(style,white,{far:true})},material:s.material};
 const paint=parkedBatch([painted(s.parts.body,white),...wheels(s,false),painted(s.parts.cabin,white),painted(s.parts.helm,white)]);
 const far={paint:parkedBatch([painted(s.parts.distant,white),...wheels(s,true),swatched(painted(s.parts.glass,0x23333d),s.extras.swatch)])};
 return {near:{paint,glass:modernPanes(s)},far,material:parkedPaint(s),
  glassMaterial:new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide})}
}
export function modernPanes(s){
 const g=s.parts.glass.clone(),p=g.attributes.position;
 g.deleteAttribute('normal');g.deleteAttribute('uv');
 const a=new Float32Array(p.count*4);
 for(let i=0;i<p.count;i++)a.set([.21,.28,.34,.14],4*i);
 g.setAttribute('color',new T.BufferAttribute(a,4));return g
}
export const cabinFor=style=>profiles[style];
// +Z facing traffic -> -Z facing chassis. Keep wheel hubs on the same
// suspension hard points used by tyre damage, steering and repair.
function fit(s,kit){
 const [,,f,r]=s.extras.axle;
 return [1,1,2*kit.axle/(f-r)]
}
// The commander's road car keeps its trim after it becomes player-driven.

export function sportTrim(s){
 const parts=[],red=0x9c2125,dark=0x212327;
 const box=(x,y,z,w,h,d,c,rx=0)=>{
  const g=new T.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z);
  parts.push(swatched(painted(g,c),s.extras.swatch))
 };
 for(const side of both){
  box(.846*side,.275,.063,.049,.078,1.687,dark);
  box(.87*side,.290,.063,.009,.024,1.684,red);
  box(.863*side,.371,.066,.018,.018,1.669,red);
  box(.49*side,1.107,-1.855,.042,.16,.096,dark,-.2);
  box(.741*side,1.193,-1.888,.019,.082,.231,red,.12);
  box(.508*side,.261,1.959,.33,.045,.10,dark);
  box(.508*side,.279,2.007,.33,.015,.012,red)
 }
 box(0,1.187,-1.888,1.469,.038,.172,dark,.12);
 box(0,1.193,-1.969,1.468,.021,.018,red,.12);
 box(0,.254,2.019,.712,.043,.145,dark);
 box(0,.264,2.091,.707,.014,.008,red);
 return mergeGeometries(parts)
}
export function modernBody(s,kit,color,cabin,extra,sport=false){
 const turn=g=>g.translate(0,0,-centre(s)).rotateY(Math.PI).scale(...fit(s,kit));
 const sw=g=>swatched(g,s.extras.swatch);
 if(s.parts.cabin)return turn(mergeGeometries([painted(s.parts.body,color),painted(s.parts.cabin,white)])).translate(0,-CAR.ride,0);
 return mergeGeometries([turn(painted(s.parts.body,color).clone()),turn(sw(cabin)),...(sport?[turn(sportTrim(s))]:[]),...extra.map(sw)]).translate(0,-CAR.ride,0)
}
// Keep the scanned rim centred about its steering shaft.
export function sportHelm(s){
 const [x,y,z]=s.extras.helm??[.38,.716,.035];
 return painted(s.parts.helm,white).clone().translate(-x,-y,-z).rotateY(Math.PI).rotateX(.40)
}
export function modernWheel(s){
 const [x,r,front]=s.extras.axle;
 return painted(s.parts.wheel.clone().translate(-x,-r,-front),white)
}
export function modernLights(s,kit){
 const [,sy,sz]=fit(s,kit);
 return lenses(s.extras.style).map(l=>({...l,x:-l.x,y:l.y*sy-CAR.ride,z:-(l.z-centre(s))*sz,dir:-l.dir}))
}
export function modernGlass(s,kit){
 const k=s.extras.profile??profiles[s.extras.style],[,sy,sz]=fit(s,kit),z=q=>-(q-centre(s))*sz;
 const b=k.belt*sy-.02,y=k.rail*sy+.01,w=k.low,v=k.high;
 const van=s.extras.style==='van',end=z(.59);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([
  -w,b,z(k.cowl),w,b,z(k.cowl),w,b,z(k.tail),-w,b,z(k.tail),
  -v,y,z(k.top),v,y,z(k.top),v,y,z(k.back),-v,y,z(k.back),
  ...(van?[w,b,end,v,y,end,-w,b,end,-v,y,end]:[])],3));
 g.setIndex(van?[0,4,1,1,4,5,1,5,8,8,5,9,2,6,3,3,6,7,10,11,0,0,11,4]:[0,4,1,1,4,5,1,5,2,2,5,6,2,6,3,3,6,7,3,7,0,0,7,4]);
 if(s.parts.cabin){
  // The four planes still resolve hits and generate edge shards. Draw the
  // scanned glass until its corresponding plane takes a hit.
  const curved=s.parts.glass.clone().rotateY(Math.PI).scale(1,sy,sz);
  const p=g.attributes.position,indices=Array.from(curved.index.array,i=>i+p.count);
  g.setAttribute('position',new T.Float32BufferAttribute([...p.array,...curved.attributes.position.array],3));
  g.userData.curvedPanes=s.extras.panesEnd.map((end,i,a)=>indices.slice(a[i-1]??0,end))
 }
 g.computeVertexNormals();return g.translate(0,-CAR.ride,0)
}
