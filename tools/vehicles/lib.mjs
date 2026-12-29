// Shared by tools/vehicles/build-*.mjs: a downloaded model -> one small glb in assets/ with one texture atlas.
//   const m=await load(file)                    {pieces,images}: loose pieces in the model's own axes, pictures by material
//   place(m.pieces,([x,y,z])=>[...],scale)      into game axes (+Z forward, y 0 the road, metres); a rotation only, no mirror
//   const tiles={Body:[0,0,.5,.5],...}          where each material sits in the atlas, u v w h from the top left
//   geometry(pieces,{tiles,target,error})       one slimmed, indexed mesh; error in metres, target in triangles
//   await atlas(m.images,tiles,{kind:'color',size:1024,edit})   jpg or png; edit(r,g,b,a,u,v)=>[r,g,b,a] per pixel, runs in the browser
//   await save(out,[{name,mesh,at,extras}],{color,normal,orm},{asset})   nodes keep their own pivot `at`
// The models' own material names are the keys everywhere. Raw downloads stay out of the repo.
import fs from 'node:fs';import path from 'node:path';
import {Document,NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,KHRMeshQuantization} from '@gltf-transform/extensions';import {quantize} from '@gltf-transform/functions';
import {MeshoptSimplifier as MS} from 'meshoptimizer';import {chromium} from 'playwright';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);

export async function load(file){
 const doc=await io.read(file),pieces=[],images={};
 for(const m of doc.getRoot().listMaterials()){const pic=t=>t&&{mime:t.getMimeType(),data:Buffer.from(t.getImage())};
  images[m.getName()]={color:pic(m.getBaseColorTexture()),normal:pic(m.getNormalTexture()),orm:pic(m.getMetallicRoughnessTexture()),factor:m.getBaseColorFactor(),alpha:m.getAlphaMode()}}
 for(const q of doc.getRoot().listNodes()){const mesh=q.getMesh();if(!mesh)continue;const M=q.getWorldMatrix();for(const p of mesh.listPrimitives()){
  const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),U=p.getAttribute('TEXCOORD_0'),n=P.getCount(),ix=p.getIndices()?.getArray()??Uint32Array.from({length:n},(_,i)=>i),v=[],key=new Map(),id=new Int32Array(n);
  for(let i=0;i<n;i++){const a=P.getElement(i,[]),b=N?.getElement(i,[])??[0,1,0],pos=[0,1,2].map(k=>M[k]*a[0]+M[4+k]*a[1]+M[8+k]*a[2]+M[12+k]),nor=[0,1,2].map(k=>M[k]*b[0]+M[4+k]*b[1]+M[8+k]*b[2]),l=Math.hypot(...nor)||1;
   v.push({p:pos,n:nor.map(x=>x/l),t:U?.getElement(i,[])??[0,0]})}
  const size=Math.max(...[0,1,2].map(k=>{let a=1e9,b=-1e9;for(const q of v){a=Math.min(a,q.p[k]);b=Math.max(b,q.p[k])}return b-a}))||1;
  v.forEach((q,i)=>{const s=q.p.map(x=>Math.round(x/size*2e5)).join();if(!key.has(s))key.set(s,i);id[i]=key.get(s)});
  const up=Int32Array.from({length:n},(_,i)=>i),f=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},by=new Map();
  for(let i=0;i<ix.length;i+=3){up[f(id[ix[i+1]])]=f(id[ix[i]]);up[f(id[ix[i+2]])]=f(id[ix[i]])}
  for(let i=0;i<ix.length;i+=3){const c=f(id[ix[i]]);if(!by.has(c))by.set(c,[]);by.get(c).push(ix[i],ix[i+1],ix[i+2])}
  for(const list of by.values()){const map=new Map(),w=[],index=list.map(i=>{if(!map.has(i)){map.set(i,w.length);w.push({p:[...v[i].p],n:[...v[i].n],t:[...v[i].t]})}return map.get(i)});pieces.push(bounds({mat:p.getMaterial()?.getName()??'',node:q.getName(),v:w,index}))}}}
 return {pieces,images}
}
export function bounds(p){p.lo=[1e9,1e9,1e9];p.hi=[-1e9,-1e9,-1e9];for(const q of p.v)for(let k=0;k<3;k++){p.lo[k]=Math.min(p.lo[k],q.p[k]);p.hi[k]=Math.max(p.hi[k],q.p[k])}p.mid=p.lo.map((x,k)=>(x+p.hi[k])/2);p.size=p.lo.map((x,k)=>p.hi[k]-x);p.tris=p.index.length/3;return p}
export function place(pieces,turn,scale=1,shift=[0,0,0]){for(const p of pieces){for(const q of p.v){q.p=turn(q.p).map((x,k)=>x*scale+shift[k]);q.n=turn(q.n)}bounds(p)}return pieces}
export const count=pieces=>pieces.reduce((s,p)=>s+p.index.length/3,0);

export async function geometry(pieces,{tiles=null,target=Infinity,error=.004,at=[0,0,0]}={}){
 await MS.ready;const P=[],N=[],U=[],I=[];
 for(const p of pieces){const o=P.length/3,[tx,ty,tw,th]=tiles?.[p.mat]??[0,0,1,1];if(tiles&&!tiles[p.mat])throw Error('no tile for '+p.mat);
  for(const q of p.v){P.push(...q.p.map((x,k)=>x-at[k]));N.push(...q.n);const w=x=>{const f=x-Math.floor(x);return x>=0&&x<=1?x:f};U.push(tx+w(q.t[0])*tw,ty+w(q.t[1])*th)}for(const i of p.index)I.push(i+o)}
 const pos=new Float32Array(P),nor=new Float32Array(N),uv=new Float32Array(U);let index=new Uint32Array(I),got=error;
 if(index.length/3>target){const a=new Float32Array(pos.length/3*5);for(let i=0;i<pos.length/3;i++)a.set([nor[i*3],nor[i*3+1],nor[i*3+2],uv[i*2],uv[i*2+1]],i*5);
  // the cheapest mesh inside `error`; when that is still over the target, further, down to the target
  for(let e=error;;e*=1.35){const [r]=MS.simplifyWithAttributes(new Uint32Array(I),pos,3,a,5,[.02,.02,.02,.6,.6],null,Math.floor(target)*3,e,['ErrorAbsolute','Prune']);index=r;got=e;if(r.length/3<=target*1.02||e>.2)break}}
 const map=new Map(),out={position:[],normal:[],uv:[],index:[]};for(const i of index){if(!map.has(i)){map.set(i,map.size);out.position.push(...pos.subarray(i*3,i*3+3));out.normal.push(...nor.subarray(i*3,i*3+3));out.uv.push(...uv.subarray(i*2,i*2+2))}out.index.push(map.get(i))}
 out.tris=index.length/3;out.error=got;return out
}

let browser;
export async function atlas(images,tiles,{kind='color',size=1024,edit=null,type='image/jpeg',quality=.86,blank=kind==='normal'?'#8080ff':kind==='orm'?'#00ff00':'#808080'}={}){
 browser??=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage();
 try{const list=Object.entries(tiles).map(([m,t])=>{const p=images[m]?.[kind];return {m,t,url:p&&`data:${p.mime};base64,${p.data.toString('base64')}`,factor:kind==='color'?images[m]?.factor:null}});
  const s=await page.evaluate(async({list,size,edit,type,quality,blank})=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle=blank;g.fillRect(0,0,size,size);const fn=edit&&(0,eval)('('+edit+')');
   for(const {m,t,url,factor} of list){const [x,y,w,h]=t.map(v=>Math.round(v*size));if(url){const i=new Image();i.src=url;await i.decode();g.imageSmoothingQuality='high';g.clearRect(x,y,w,h);g.drawImage(i,x,y,w,h)}else if(factor){const q=v=>Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255);g.fillStyle=`rgb(${q(factor[0])},${q(factor[1])},${q(factor[2])})`;g.fillRect(x,y,w,h)}
    if(fn){const d=g.getImageData(x,y,w,h),a=d.data;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4,r=fn(a[k],a[k+1],a[k+2],a[k+3],(i+.5)/w,(j+.5)/h,m);if(r)for(let n=0;n<4;n++)a[k+n]=r[n]}g.putImageData(d,x,y)}}
   return c.toDataURL(type,quality)},{list,size,edit:edit&&edit.toString(),type,quality,blank});
  return {mime:s.slice(5,s.indexOf(';')),data:Buffer.from(s.slice(s.indexOf(',')+1),'base64')}}finally{await page.close()}
}
export async function close(){await browser?.close();browser=null}

export async function save(out,nodes,pics={},{asset='',roughness=1,metalness=0}={}){
 const d=new Document(),b=d.createBuffer(),scene=d.createScene(),mat=d.createMaterial('atlas').setRoughnessFactor(roughness).setMetallicFactor(metalness);d.getRoot().getAsset().copyright=asset;
 const tex=(p,n)=>p&&d.createTexture(n).setMimeType(p.mime).setImage(new Uint8Array(p.data));
 if(pics.color)mat.setBaseColorTexture(tex(pics.color,'color'));if(pics.normal)mat.setNormalTexture(tex(pics.normal,'normal'));if(pics.orm)mat.setMetallicRoughnessTexture(tex(pics.orm,'orm'));
 for(const {name,mesh,at=[0,0,0],extras} of nodes){const a=(t,v)=>d.createAccessor().setType(t).setArray(v).setBuffer(b),n=mesh.position.length/3;
  const p=d.createPrimitive().setMaterial(mat).setAttribute('POSITION',a('VEC3',new Float32Array(mesh.position))).setAttribute('NORMAL',a('VEC3',new Float32Array(mesh.normal))).setAttribute('TEXCOORD_0',a('VEC2',new Float32Array(mesh.uv))).setIndices(a('SCALAR',n>65535?new Uint32Array(mesh.index):new Uint16Array(mesh.index)));
  const q=d.createNode(name).setMesh(d.createMesh(name).addPrimitive(p)).setTranslation(at);if(extras)q.setExtras(extras);scene.addChild(q)}
 d.createExtension(KHRMeshQuantization);await d.transform(quantize({quantizePosition:14,quantizeNormal:8,quantizeTexcoord:12}));
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,await io.writeBinary(d));return fs.statSync(out).size
}
