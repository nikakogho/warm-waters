// Headlights that can be shot out one at a time. `blind` on a car or a traffic record is a mask of
// the dead ones as the driver knows them: 1 left, 2 right. A lamp in the middle (motorcycle) is both.
// Read only when a shot lands or a lamp is drawn; a sound car carries a zero and nothing else.
import * as T from 'three';
export const LEFT=1,RIGHT=2,BOTH=3;
// specs face either way along z, so the driver's left depends on dir
export const sideOf=l=>Math.abs(l.x)<.05?BOTH:l.x*l.dir>0?LEFT:RIGHT;
export const headsOf=spec=>spec.filter(l=>l.role==='head');
export const working=(m=0)=>1-((m&1)+(m>>1&1))/2; // share of the light left: 1, .5, 0
export const unlit=k=>!!k&&(!!k.dark||(k.blind||0)===BOTH);
export const named=m=>m===BOTH?'Headlight':m===LEFT?'Left headlight':'Right headlight';
export const count=m=>m?m===BOTH?2:1:0;
const REACH=1.25,LEAST=.095; // a little forgiving: a compact lens is 17 cm across

const on=(l,x,y)=>((x-l.x)/Math.max(LEAST,l.w*REACH))**2+((y-l.y)/Math.max(LEAST,l.h*REACH))**2<=1;
// which lamp a ray (body axes) meets from in front, no further than the skin it was stopped by
export function lensHit(spec,o,d,max){
 for(const l of spec){
  if(l.role!=='head'||d.z*l.dir>=-.12)continue;
  const t=(l.z-o.z)/d.z;if(t<0||t>max+.12||t<max-.5)continue;
  if(on(l,o.x+d.x*t,o.y+d.y*t))return l
 }
 return null
}
// the same from a point on the skin, for traffic, where only the point is known
export const lensAt=(spec,p)=>headsOf(spec).find(l=>Math.abs(p.z-l.z)<.16&&on(l,p.x,p.y))||null;
// 0 when nothing changed, else the lamps just lost
export function breakHead(k,mask){const lost=mask&~(k.blind||0);if(lost)k.blind=(k.blind||0)|lost;return lost}
export const saveHeads=k=>k.blind||undefined;
export const readHeads=v=>v===1||v===2||v===3?v:0;

// A dead lens is a dark, broken face over the painted one. Made when the first lamp goes.
let paint;const holes=new WeakMap();
export function wound(spec,mask){
 const key=mask,set=holes.get(spec)||holes.set(spec,new Map()).get(spec);if(set.has(key))return set.get(key);
 const p=[],index=[];
 for(const l of headsOf(spec)){
  if(!(sideOf(l)&mask))continue;
  const o=p.length/3,N=11;p.push(l.x,l.y,l.z+.006*l.dir);
  for(let i=0;i<N;i++){const a=i/N*Math.PI*2,r=.78+.24*((i*7+3)%5)/4;p.push(l.x+Math.cos(a)*l.w*r,l.y+Math.sin(a)*l.h*r,l.z+.006*l.dir)}
  for(let i=0;i<N;i++){const a=o+1+i,b=o+1+(i+1)%N;l.dir>0?index.push(o,a,b):index.push(o,b,a)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();set.set(key,g);return g
}
export function dress(parent,spec,mask,was){
 if(!mask){if(was)was.visible=false;return was}
 paint??=new T.MeshStandardMaterial({color:0x0b0c0e,roughness:.55,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
 if(!was){was=new T.Mesh(wound(spec,mask),paint);was.name='Broken headlights';was.raycast=()=>{};parent.add(was)}
 was.geometry=wound(spec,mask);was.visible=true;return was
}
