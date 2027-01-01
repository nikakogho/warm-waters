// CPU-only model inspection. Run from checkout root. No game state or renderer.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pistol} from '../src/weapons/models/pistol.js';
import {createMaterials} from '../src/weapons/mats.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
const dir=process.argv.slice(2).find(a=>!a.startsWith('--'))||'shots/asset-trials/weapons',file=name=>join(dir,name);
import {mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const src='https://dl.polyhaven.org/file/ph-assets/Models/';
mkdirSync(file('textures'),{recursive:true});
for(const [local,path,hash] of [
 ['service_pistol.gltf','gltf/1k/service_pistol/service_pistol_1k.gltf','2c191ca39d102066b0e6b1021f38fc69'],
 ['service_pistol.bin','gltf/4k/service_pistol/service_pistol.bin','d9113b4f3c452ccb58698fde28450546'],
 ...['nor_gl','diff','arm'].map((key,i)=>[`textures/service_pistol_${key}_1k.jpg`,`jpg/1k/service_pistol/service_pistol_${key}_1k.jpg`,['208b6ba1dadddf152899337a0249a158','9954be782e3d946c1c73d7d4f476687e','c5ffe4a53cfb9ab9ceb18c44d5b6270f'][i]])
]){
 if(!existsSync(file(local))&&process.argv.includes('--download'))execFileSync('curl',['-fsSL',src+path,'-o',file(local)]);
 if(createHash('md5').update(readFileSync(file(local))).digest('hex')!==hash)throw Error('Unexpected asset '+local);
}
const gl=JSON.parse(readFileSync(file('service_pistol.gltf'))),bin=readFileSync(file('service_pistol.bin'));
function attr(id,n){
 const a=gl.accessors[id],v=gl.bufferViews[a.bufferView],A={5123:Uint16Array,5126:Float32Array}[a.componentType];
 if(v.byteStride||!A)throw Error('Unexpected glTF format');
 return new T.BufferAttribute(new A(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*n).slice(),n);
}
const raw=gl.nodes.map(node=>{
 const p=gl.meshes[node.mesh].primitives[0],a=p.attributes;
 return new T.BufferGeometry().setAttribute('position',attr(a.POSITION,3)).setAttribute('normal',attr(a.NORMAL,3)).setAttribute('uv',attr(a.TEXCOORD_0,2)).setIndex(attr(p.indices,1)).translate(...(node.translation||[0,0,0]));
});
const M=createMaterials({scene:{environment:new T.Texture()}}),base=pistol(M);
function measure(geos){
 const sum=fn=>geos.reduce((s,g)=>s+fn(g),0);
 return {draws:geos.length,tris:sum(g=>(g.index||g.attributes.position).count/3),verts:sum(g=>g.attributes.position.count),bytes:sum(g=>Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,g.index?.array.byteLength||0))};
}
const geos=root=>{const gs=[];root.traverseVisible(m=>{if(m.isMesh)gs.push(m.geometry)});return gs};
console.log('original',measure(geos(base.root)),'full pack',measure(raw));
const map=await sharp(file(gl.images[1].uri)).ensureAlpha().raw().toBuffer();
const paint=new T.MeshBasicMaterial({map:new T.DataTexture(map,1024,1024)});
const alt=new T.Group();
for(const ids of [[0,5,6],[1],[3]]){
 const g=mergeGeometries(ids.map(i=>raw[i]));
 if(ids[0]===3)g.translate(.09,-.15,0);
 alt.add(new T.Mesh(g,paint));
}
console.log('alternate',measure(geos(alt)));
async function preview(root,name,yaw=0,pitch=0){
 root.updateMatrixWorld();
 const w=1800,h=900,rgb=Buffer.alloc(w*h*3,160),depth=new Float32Array(w*h).fill(-Infinity);
 const view=new T.Matrix4().makeRotationX(pitch).multiply(new T.Matrix4().makeRotationY(yaw));
 root.traverseVisible(m=>{
 if(!m.isMesh)return;
 const g=m.geometry.clone().applyMatrix4(view.clone().multiply(m.matrixWorld));
 const {position:p,normal:n,uv,color:c}=g.attributes,t=m.material.map?.image;
 for(let i=0;i<(g.index||p).count;i+=3){
 const [a,b,d]=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j);
 const [ax,bx,dx]=[a,b,d].map(k=>w/2+4350*p.getX(k));
 const [ay,by,dy]=[a,b,d].map(k=>h/2-4350*p.getY(k));
 const det=(bx-ax)*(dy-ay)-(dx-ax)*(by-ay);if(!det)continue;
 for(let y=Math.max(0,Math.ceil(Math.min(ay,by,dy)));y<=Math.min(h-1,Math.max(ay,by,dy));y++)
 for(let x=Math.max(0,Math.ceil(Math.min(ax,bx,dx)));x<=Math.min(w-1,Math.max(ax,bx,dx));x++){
 const u=((x-ax)*(dy-ay)-(dx-ax)*(y-ay))/det,v=((bx-ax)*(y-ay)-(x-ax)*(by-ay))/det;
 if(u<0||v<0||u+v>1)continue;
 function interp(at,k){const A=at.array,s=at.itemSize;return A[a*s+k]*(1-u-v)+A[b*s+k]*u+A[d*s+k]*v}
 const pix=y*w+x,z=interp(p,2);if(z<=depth[pix])continue;depth[pix]=z;
 const light=.6+Math.max(0,-.4*interp(n,0)+.77*interp(n,1)+.5*interp(n,2));
 const wrap=f=>f-Math.floor(f),idx=t?4*(Math.floor(wrap(interp(uv,0))*t.width)+t.width*Math.floor(wrap(interp(uv,1))*t.height)):0;
 for(let k=0;k<3;k++)rgb[3*pix+k]=Math.min(255,(t?t.data[idx+k]:255)*(c?interp(c,k)**.45:1)*light);
 }
 }
 });
 await sharp(rgb,{raw:{width:w,height:h,channels:3}}).resize(900).png().toFile(file(name+'.png'));
}
alt.position.set(-.06,0,0);
await preview(alt,'poly');
import {MeshoptSimplifier as S} from 'meshoptimizer';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
await S.ready;
function reduce(g,count){
 const p=g.attributes.position;
 const [idx]=S.simplifyWithAttributes(new Uint32Array(g.index.array),p.array,3,g.attributes.uv.array,2,[.5,.5],null,count*3,.03,['Prune']);
 const [remap,size]=S.compactMesh(idx);
 for(const [key,a] of Object.entries(g.attributes)){
 const b=new T.BufferAttribute(new Float32Array(size*a.itemSize),a.itemSize);
 for(let j=0;j<a.count;j++)if(remap[j]<size)b.copyAt(remap[j],a,j);
 g.setAttribute(key,b);
 }
 g.setIndex(new T.BufferAttribute(new Uint16Array(idx),1));
}
alt.position.set(0,0,0);
alt.children.forEach(({geometry:g},i)=>{
 g.translate(-.05,-.027,0).scale(.77,1,1).rotateY(Math.PI/2);
 reduce(g,[2150,1050,360][i]);
});
console.log('reduced body',measure(geos(alt)));
for(const mesh of base.root.getObjectByName('body').children){
 const g=mesh.geometry,p=g.attributes.position,sel=[];
 for(let i=0;i<p.count;i+=3)if(Math.max(p.getZ(i),p.getZ(i+1),p.getZ(i+2))<-.09)sel.push(i,i+1,i+2);
 if(!sel.length)continue;
 const h=g.clone();h.setIndex(sel);
 const reduced=mergeVertices(h,1e-7);
 reduce(reduced,Math.round(sel.length*.22));
 alt.add(new T.Mesh(reduced,mesh.material));
}
const charm=base.parts.charm.clone();charm.position.set(0,-.076,.062);
charm.traverse(m=>{if(m.isMesh)m.geometry=mergeVertices(m.geometry,1e-7)});
alt.add(charm);
console.log('hybrid',measure(geos(alt)),'current reindexed',measure(geos(base.root).map(g=>mergeVertices(g,1e-7))));
for(const [name,obj] of [['current',base.root],['trial',alt]]){
 obj.position.set(0,.04,.08);
 await preview(obj,name,-Math.PI/2);
 obj.position.set(0,.008,.06);
 await preview(obj,name+'-rear',-.53,.38);
}

if(process.argv.includes('--native')){
 const {open}=await import('./lib/open.mjs');
 const parts=[];
 alt.traverse(m=>{
  if(!m.isMesh)return;
  const part=m.parent===charm?'charm':['body','bolt','mag'][alt.children.indexOf(m)]||'body';
  parts.push({part,geometry:m.geometry.toJSON(),mat:Object.keys(M).find(key=>M[key]===m.material)||'new'});
 });
 const textures=await Promise.all(gl.images.map(async img=>(await sharp(file(img.uri)).resize(512).ensureAlpha().raw().toBuffer()).toString('base64')));
 const {p,close}=await open({page:'?city=1&survey=1&mission=baths&auto=1&hold=1',tag:'weapon-art',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
  const result=await p.evaluate(({parts,textures})=>{
   const g=window.__game,T=g.THREE,W=g.weapons;
   if(g.errors.length)throw Error(g.errors.join());
   for(let j=0;j<6;j++)g.step(1/30);
   W.give('pistol');g.step(1.6);
   const {models,M}=W.vm,model=models.pistol;
   if(W.current.id!=='pistol'||!model.root.visible)throw Error('Pistol unavailable');
   const originals=[],added=[];
   model.root.traverse(m=>{if(m.isMesh)originals.push(m)});
   const [normalMap,map,arm]=textures.map(s=>{
    const t=new T.DataTexture(Uint8Array.from(atob(s),c=>c.charCodeAt(0)),512,512);
    t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
   });
   map.colorSpace=T.SRGBColorSpace;
   const metal=new T.MeshStandardMaterial({map,normalMap,roughnessMap:arm,metalnessMap:arm,metalness:1,envMap:M.env,envMapIntensity:.91});
   metal.onBeforeCompile=M.steel.onBeforeCompile;
   metal.customProgramCacheKey=()=> 'trial-pistol';
   const loader=new T.BufferGeometryLoader();
   for(const {part,geometry,mat} of parts){
    const mesh=new T.Mesh(loader.parse(geometry),mat==='new'?metal:M[mat]);
    mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.renderOrder=5;
    (part==='body'?model.root:model.parts[part]).add(mesh);added.push(mesh);
   }
   const home=model.parts.charm.position.clone(),images={};
   for(const pose of ['hip','aim']){
    if(pose==='aim'){g.input.set('aim',true);g.step(.6);if(!W.aiming)throw Error('Aim unavailable')}
    for(const trial of [false,true]){
     originals.forEach(m=>m.visible=!trial);added.forEach(m=>m.visible=trial);
     const pos=model.parts.charm.position;if(trial)pos.set(0,-.076,.062);else pos.copy(home);
     for(let i=0;i<6;i++)g.render(0);
     images[pose+(trial?'-trial':'-current')]=g.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1];
    }
   }
   return {images,errors:g.errors.map(String)};
  },{parts,textures});
  for(const [name,b64] of Object.entries(result.images))writeFileSync(file(name+'.jpg'),Buffer.from(b64,'base64'));
  if(result.errors.length)throw Error(result.errors.join());
 }finally{await close()}
}
