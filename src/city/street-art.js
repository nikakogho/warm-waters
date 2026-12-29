// Scanned Tbilisi service doors and the spray tags lifted off them, on the surveyed streets.
//   await loadStreetArt()       once, before the frontages. Without the files the streets keep their ordinary doors
//   const art=streetArt(height); art.door(B,x,bay,seed) -> true when a scanned door takes this doorway
//                               art.tag(B,x,seed,room) maybe a tag on the bare wall round x, room metres wide
//   art.build(layer)            the meshes, and where they are
// B is a Batch inside at(): x along the wall, z out of it, y 0 the pavement. Both were scanned from one place, so they stand far apart.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const APART={door:120,tag:21,same:150};
const PAINT=[0xe9e6dc,0x17181b,0x9c2620,0xe9e6dc,0x1f4f86,0xd6b21c,0x17181b,0x2d6b46],BLACK=[0x1b1c1f];
// place on the sheet x y w h (of 2048 x 1024), size on the wall in metres, its own colours, height of the foot where it matters
const TAGS=[[4,4,500,443,1.6,1.42],[516,4,500,245,1.7,.83],[516,256,330,252,1.15,.88],[1540,4,500,343,1.5,1.03],[1040,4,186,366,.76,1.49],
 [1032,388,330,234,.72,.51,BLACK,.12],[1370,388,670,256,1.9,.73,[0x9c2620,0x9c2620,0x1b1c1f]],[4,516,780,233,2.3,.69,[0x1f4f86,0x17181b,0x9c2620],.3],
 [4,760,900,239,2.4,.64,[0xe9e6dc,0x1b1c1f],1.05],[1032,650,740,370,2.1,1.05]];
let scan=null,sheet=null;
export const setStreetArt=(doors,tags)=>{scan=doors;sheet=tags}; // tests
export async function loadStreetArt(){
 if(scan||sheet||typeof document==='undefined')return;
 try{
  const {scene}=await new GLTFLoader().loadAsync('assets/doors/tbilisi-doors.glb'),got={};let material=null;
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{if(!o.isMesh)return;
   const g=new T.BufferGeometry();
   for(const [k,n] of [['position',3],['normal',3],['uv',2]]){const a=o.geometry.attributes[k],f=new Float32Array(a.count*n);for(let i=0;i<a.count;i++)for(let j=0;j<n;j++)f[i*n+j]=a.getComponent(i,j);g.setAttribute(k,new T.BufferAttribute(f,n))}
   g.setIndex(o.geometry.index);g.applyMatrix4(o.matrixWorld);g.computeBoundingBox();
   const b=g.boundingBox;g.translate(-(b.min.x+b.max.x)/2,0,0); // on its own middle
   got[o.name]=g;material=o.material});
  for(const k of ['map','normalMap'])if(material[k])material[k].anisotropy=8;
  if(got.door_a&&got.door_b)scan={a:got.door_a,b:got.door_b,material}
 }catch(e){console.warn('Scanned doors not used: '+(e?.message||e))}
 try{const t=await new T.TextureLoader().loadAsync('assets/doors/graffiti.png');t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;sheet=t}
 catch(e){console.warn('Spray tags not used: '+(e?.message||e))}
}
// height(x,z): the pavement, for walls along a slope
export function streetArt(height=null){
 const doors=[],tags=[],far=(list,x,z,d)=>list.every(q=>Math.hypot(q.x-x,q.z-z)>=d);
 const spot=(B,x,z=0)=>{const [a,y,c]=B.M(x,0,z),[b,,d]=B.M(x,0,z+1);return {x:a,y,z:c,nx:b-a,nz:d-c}};
 return {
  door(B,x,bay,seed){
   if(!scan||bay<2.6)return false;
   const s=spot(B,x);if(!far(doors,s.x,s.z,APART.door))return false;
   s.kind=doors.length%2?'b':'a';doors.push(s);return true
  },
  tag(B,x,seed,room=2.7){
   if(!sheet)return;
   const s=spot(B,x,.03),h=Math.abs(Math.imul(seed+11,2654435761)>>>7);
   if(h%5>2||!far(tags,s.x,s.z,APART.tag))return;
   // never the same tag twice in sight
   const k=TAGS.map((_,i)=>(i*3+h)%TAGS.length).find(i=>tags.every(q=>q.k!==i||Math.hypot(q.x-s.x,q.z-s.z)>=APART.same));if(k===undefined)return;
   const [u,v,w,t,W,H,paint=PAINT,foot]=TAGS[k],z=Math.min(.82+(h>>3)%5*.09,room*.9/W),a=x-W*z/2,b=x+W*z/2,lo=(foot??.5+(h>>6)%6*.09)+(height?height(s.x+s.nx*.3,s.z+s.nz*.3)-s.y:0),tilt=((h>>9)%7-3)*.02,p=(x,y)=>B.M(x,y,.03);
   s.k=k;s.color=paint[(h>>4)%paint.length];s.at=[p(a,lo-tilt),p(b,lo+tilt),p(b,lo+H*z+tilt),p(a,lo+H*z-tilt)];
   s.uv=[u/2048,1-(v+t)/1024,(u+w)/2048,1-(v+t)/1024,(u+w)/2048,1-v/1024,u/2048,1-v/1024];tags.push(s)
  },
  build(layer){
   for(const s of doors){const m=new T.Mesh(scan[s.kind],scan.material);m.name='scanned-door';m.position.set(s.x,s.y,s.z);m.rotation.y=Math.atan2(s.nx,s.nz);m.receiveShadow=true;layer.add(m)}
   if(tags.length){
    // one mesh for a whole neighbourhood, so that the ones behind you are not drawn
    const mat=new T.MeshStandardMaterial({map:sheet,vertexColors:true,transparent:true,opacity:.93,depthWrite:false,roughness:.82,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),chunks=new Map();
    for(const s of tags){const k=Math.floor(s.x/310)+','+Math.floor(s.z/310);if(!chunks.has(k))chunks.set(k,[]);chunks.get(k).push(s)}
    for(const list of chunks.values()){
     const P=[],N=[],U=[],C=[],I=[],c=new T.Color();
     list.forEach((s,i)=>{P.push(...s.at.flat());U.push(...s.uv);c.set(s.color);for(let j=0;j<4;j++){N.push(s.nx,0,s.nz);C.push(c.r,c.g,c.b)}I.push(...[0,1,2,0,2,3].map(j=>j+i*4))});
     const g=new T.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.setIndex(I);
     const m=new T.Mesh(g,mat);m.name='spray-tags';m.receiveShadow=true;layer.add(m)
    }
   }
   const say=({x,y,z,nx,nz})=>({x,y,z,nx,nz});return {service:doors.map(say),tags:tags.map(say)}
  }
 }
}
