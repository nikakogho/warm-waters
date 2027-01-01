// Downloaded vehicle models, packed by tools/vehicles/build-*.mjs. Loaded once at boot, before anything asks for a car.
//   await loadScans()          main.js. A file that is missing or broken leaves its car as built in code
//   scan('lada')               null, or {parts:{name:geometry},nodes:{name:{at,extras}},extras,material}; `extras` is all nodes' together
// Geometry comes as plain floats with a `color` that is white; a car's paint goes there, see painted().
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const FILES={crossover:'assets/vehicles/crossover.glb',estate:'assets/vehicles/estate.glb',goblin:'assets/vehicles/goblin.glb',van:'assets/vehicles/van.glb',offroader:'assets/vehicles/offroader.glb',exotic:'assets/vehicles/exotic.glb',coupe:'assets/vehicles/coupe.glb',executive:'assets/vehicles/executive.glb',suv:'assets/vehicles/suv.glb',lada:'assets/vehicles/lada.glb',ladaDistant:'assets/vehicles/lada-distant.glb',btr:'assets/vehicles/btr.glb',ural:'assets/vehicles/ural.glb'};
const got=new Map();
export const scan=name=>got.get(name)||null;
export const setScan=(name,s)=>{s?got.set(name,s):got.delete(name)}; // tests, and pictures of the old cars

// One texture set for every colour: vertex colour is the paint and shows only where the mask (red of the
// roughness map) says so. Inner faces are bare dark metal. A subclass, so that clone() keeps it (convoy.js).
export class ScanPaint extends T.MeshStandardMaterial{
 constructor(p){super(p);this.name='scan paint'}
 customProgramCacheKey(){return 'scan-paint'}
 onBeforeCompile(s){
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','').replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
#ifdef USE_ROUGHNESSMAP
diffuseColor.rgb*=mix(vec3(1.),vColor.rgb,texelRoughness.r);
#else
diffuseColor.rgb*=vColor.rgb;
#endif
#ifdef DOUBLE_SIDED
if(!gl_FrontFacing){diffuseColor.rgb=diffuse*vec3(.055,.052,.048);roughnessFactor=.95;}
#endif`)}
}
const plain=(a,n)=>{const f=new Float32Array(a.count*n);for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)f[i*n+k]=a.getComponent(i,k);return new T.BufferAttribute(f,n)};
export async function readScan(buffer){
 const {scene}=await new GLTFLoader().parseAsync(buffer,''),parts={},nodes={},extras={};let material=null;
 scene.updateMatrixWorld(true);
 scene.traverse(o=>{if(!o.isMesh)return;
  const g=new T.BufferGeometry(),q=o.geometry.attributes;
  g.setAttribute('position',plain(q.position,3));g.setAttribute('normal',plain(q.normal,3));g.setAttribute('uv',plain(q.uv,2));
  // quantized: the node carries the scale back to metres
  g.applyMatrix4(o.matrixWorld);g.setIndex(new T.BufferAttribute(Uint16Array.from(o.geometry.index.array),1));
  parts[o.name]=g;Object.assign(extras,o.userData);nodes[o.name]={at:o.getWorldPosition(new T.Vector3()).toArray(),extras:{...o.userData}};
  const m=o.material;material??=new ScanPaint({vertexColors:true,map:m.map,normalMap:m.normalMap,roughnessMap:m.roughnessMap,metalnessMap:m.metalnessMap,roughness:1,metalness:m.metalnessMap?1:0,side:T.DoubleSide});
  o.geometry.dispose()});
 for(const k of ['map','normalMap','roughnessMap'])if(material[k])material[k].anisotropy=4;
 return {parts,nodes,extras,material}
}
export async function loadScans(names=Object.keys(FILES),url=''){
 await Promise.all(names.map(async n=>{if(got.has(n))return;
  try{const r=await fetch(url+FILES[n]);if(!r.ok)throw Error(r.status);got.set(n,await readScan(await r.arrayBuffer()))}
  catch(e){console.warn('Vehicle model '+n+' not used: '+(e?.message||e))}}))
}
// the same mesh in one colour; everything but the colour is shared
export function painted(g,color){
 const o=new T.BufferGeometry();for(const k of ['position','normal','uv'])o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);
 const c=new T.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);
 o.setAttribute('color',new T.BufferAttribute(a,3));return o
}
// a mesh made in code with vertex colours, laid on the white patch of the atlas
export function swatched(g,[u,v]){
 const n=g.attributes.position.count,a=new Float32Array(n*2);for(let i=0;i<n;i++)a.set([u,v],i*2);
 const o=g.clone();o.setAttribute('uv',new T.BufferAttribute(a,2));if(!o.index)o.setIndex([...Array(n).keys()]);return o
}
