// A single shared-material draw. The same object changes parents as the
// parcel changes hands. Only the incident code decides who owns the battery.
import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {bare,tailboard} from '../vehicles/army.js';

const builtAnchor=new T.Vector3(0,1.426,-3.44);
const foot=.174;
function battery(){
 const B=new Batch({chunk:0});
 const lemon=0xffc71c,ochre=0xc78d18,web=0x343730,rubber=0x24252a,steel=0xb3b6ac;
 const both=[-1,1];
 const box=(x,y,z,w,h,d,c)=>B.box(x,y-h/2,z,w,h,d,L.paint,c,{skip:'',ao:.78});
 // Chamfered canvas with a reinforced base, folded seam and cap.
 function band(y,w,d,Y,W,D,c){
  const corners=(y,w,d)=>[[-w+.026,y,d],[w-.026,y,d],[w,y,d-.026],[w,y,.026-d],
   [w-.026,y,-d],[.026-w,y,-d],[-w,y,.026-d],[-w,y,d-.026]];
  const a=corners(y,w,d),b=corners(Y,W,D);
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   B.quad(a[i],a[j],b[j],b[i],L.cloth,c,{ao:[.71,.74,1,1]});
   if(y===-foot)B.tri([0,y,0],a[j],a[i],L.cloth,c);
   if(Y===.151)B.tri([0,Y,0],b[i],b[j],L.cloth,c)
  }
 }
 band(-foot,.203,.1,-.144,.222,.12,rubber);
 band(-.144,.222,.12,-.119,.222,.12,ochre);
 band(-.119,.222,.12,.079,.218,.115,lemon);
 band(.079,.218,.115,.089,.228,.122,ochre);
 band(.089,.228,.122,.133,.228,.122,lemon);
 band(.133,.228,.122,.151,.208,.106,0xffd13e);
 for(const s of both){
  const x=.139*s;
  box(x,0,0,.041,.34,.251,web);
  // Short handle and its reinforced attachment to the two belly straps.
  B.beam([x,.16,0],[.093*s,.245,0],.031,.026,L.cloth,web);
  B.cyl(s*.069,.151,.026,.029,.025,10,L.metal,rubber);
  B.cyl(s*.069,.176,.026,.026,.031,10,L.paint,s<0?0xbf3323:web);
  B.cyl(s*.069,.207,.026,.015,.012,6,L.metal,steel);
  for(const t of both){
   box(x,.021,t*.128,.055,.047,.008,steel);
   box(x,.021,t*.133,.043,.029,.005,rubber);
   box(x,.021,t*.137,.041,.009,.004,ochre)
  }
  // Worn stencil on both broad faces, visible even after the drop.
  const p=(u,h)=>[s*u,h,s*(.119-.025*h)];
  B.tri(p(.007,.058),p(-.047,-.026),p(.001,-.026),L.paint,web);
  B.tri(p(-.007,-.089),p(.047,-.006),p(-.001,-.006),L.paint,web);
  for(let i=0;i<5;i++){
   const u=-.103+i*.008,h=i*.011-.102;
   B.tri(p(u,h),p(u+.008,h+.002),p(u+.014,h+.015),L.paint,ochre)
  }
 }
 box(0,.245,0,.203,.029,.034,rubber);
 // Fold-down carrier on the tailgate. Keep its triangles at the end of
 // the same buffer so a guard never carries the steel shelf away.
 const buffer=B.b.values().next().value,bodyVertices=buffer.v;
 const iron=0x44483e,zinc=0x93937a;
 box(0,-foot-.014,-.015,.599,.028,.302,iron);
 box(0,-.157,-.161,.598,.058,.018,zinc);
 for(const s of both){
  const x=s*.269;
  box(x,-.01,.118,.072,.382,.036,iron);
  for(const y of [.144,-.143])box(x,y,.093,.032,.032,.019,steel);
  box(x,-.143,-.014,.035,.072,.269,iron);
  B.beam([x,.089,.098],[x,-.125,-.15],.025,.032,L.metal,zinc,{caps:1});
  box(x,-.126,-.153,.046,.044,.042,iron);
  box(x,-.126,-.18,.024,.024,.014,steel);
  // Short cinch between each belt buckle and the adjacent mounting eye.
  const corner=[s*.235,.041,-.132];
  B.beam([s*.154,.021,-.129],corner,.019,.028,L.cloth,web,{caps:1});
  B.beam(corner,[x,.099,.103],.019,.028,L.cloth,web,{caps:1})
 }
 const geometry=B.geometry(buffer);
 const looseCount=geometry.index.array.findIndex(i=>i>=bodyVertices);
 const looseBounds=new T.Box3().setFromArray(buffer.p.subarray(0,bodyVertices*3));
 const mountedBounds=geometry.boundingBox;

 // Fleet materials expect linear RGB. Unpack the static atlas batch once.
 const source=geometry.attributes.color.array,rgb=new Float32Array(source.length/4*3);
 for(let i=0;i<source.length/4;i++)for(let c=0;c<3;c++)rgb[3*i+c]=(source[4*i+c]/255)**2;
 geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
 geometry.deleteAttribute('fx');
 geometry.deleteAttribute('uv');
 return {geometry,looseCount,looseBounds,mountedBounds}
}

export function parcelModel(g,truck){
 let parcel,parts;
 const rearAnchor=tailboard()||builtAnchor;
 const rear=()=>truck.mesh.localToWorld(rearAnchor.clone());
 function show(mode,pos){
  if(!parcel){
   parts=battery();bare(parts.geometry);
   parcel=new T.Mesh(parts.geometry,truck.mesh.material);
   parcel.name='Seized radio battery';parcel.receiveShadow=true
  }
  const loaded=mode==='truck',parent=loaded?truck.mesh:g.scene;
  if(parcel.parent!==parent){
   const {geometry,looseCount,looseBounds,mountedBounds}=parts;
   geometry.setDrawRange(0,loaded?geometry.index.count:looseCount);
   geometry.boundingBox=loaded?mountedBounds:looseBounds;
   parent.add(parcel)
  }
  parcel.position.copy(loaded?rearAnchor:pos);
  if(mode==='ground')parcel.position.y+=foot
 }
 function hide(){parcel?.removeFromParent()}
 return {show,rear,hide}
}
