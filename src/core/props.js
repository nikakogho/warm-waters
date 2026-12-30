// Scanned objects (assets/props/<id>.glb + .lod1/.lod2). await ctx.props.load(id) -> {parts:[{name,lods:[geometry,geometry,geometry],material}], size:Box3}
// Geometry is baked to metres with the origin at the model's own base. Multi-piece scans (grass, stones, shrubs, moss sets) keep one entry per piece: pick by part name prefix.
// Build InstancedMesh/BatchedMesh from the parts; materials are MeshStandardMaterial and shared per id. Returns null when missing.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {Box3,BufferAttribute,CanvasTexture,MeshLambertMaterial} from 'three';import {PARKED,parkedScan} from '../vehicles/army.js';
// The converted scans lost their leaf transparency (JPEG). These have a black background, so opacity comes back from brightness.
const LUMA=/^(grass_medium|nettle|weed_plant|periwinkle|dandelion|jacaranda|searsia|potted_plant_0[12])/;
const SINGLE={yard_horn:'assets/street/yard_horn.glb',linden:'assets/nature/linden.glb',hydrant:'assets/street/hydrant.glb',
 industrial_wall_lamp:'assets/street/industrial_wall_lamp.glb',planter_box_02:'assets/street/planter_box_02.glb'};
export const leafTime={value:0};
function keyed(t){const s=t.image,c=document.createElement('canvas');c.width=s.width;c.height=s.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s,0,0);const I=g.getImageData(0,0,c.width,c.height),d=I.data;let R=0,G=0,B=0,n=0;for(let i=0;i<d.length;i+=16){const m=Math.max(d[i],d[i+1],d[i+2]);if(m>40){R+=d[i];G+=d[i+1];B+=d[i+2];n++}}n=n||1;R/=n;G/=n;B/=n;
 for(let i=0;i<d.length;i+=4){const m=Math.max(d[i],d[i+1],d[i+2]),a=Math.min(1,Math.max(0,(m-9)/22));if(a<1){d[i]=d[i]*a+R*(1-a);d[i+1]=d[i+1]*a+G*(1-a);d[i+2]=d[i+2]*a+B*(1-a)}d[i+3]=Math.max(1,a*255)}
 g.putImageData(I,0,0);const q=new CanvasTexture(c);q.colorSpace=t.colorSpace;q.wrapS=t.wrapS;q.wrapT=t.wrapT;q.flipY=t.flipY;q.channel=t.channel;return q}
// leaves sway a little and let the sun through
const LEAF=`void RE_Direct_Leaf(const in IncidentLight dl,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 cc,const in PhysicalMaterial mt,inout ReflectedLight r){RE_Direct_Physical(dl,gp,gn,gv,cc,mt,r);float b=clamp(-dot(gn,dl.direction)*.8+.35,0.,1.),fw=pow(clamp(dot(-gv,dl.direction)*.5+.5,0.,1.),4.);r.directDiffuse+=dl.color*mt.diffuseColor*vec3(1.05,1.25,.35)*(b*.24+fw*.30);}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf`;
function leafy(m){m.map=keyed(m.map);m.transparent=false;m.depthWrite=true;m.alphaTest=.45;m.side=2;m.roughness=Math.max(m.roughness,.7);m.metalness=0;m.onBeforeCompile=s=>{s.uniforms.uLeafT=leafTime;s.vertexShader='uniform float uLeafT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
{vec3 q=instanceMatrix[3].xyz;float h=max(0.,transformed.y);transformed.xz+=min(h,3.)*vec2(.035*sin(uLeafT*1.6+q.x*.4+h)+.012*sin(uLeafT*4.7+q.z+transformed.x*3.),.028*sin(uLeafT*1.3+q.z*.5));}
#endif`);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{vec2 tx=vMapUv*1024.;vec2 a=dFdx(tx),b=dFdy(tx);float mip=max(0.,.5*log2(max(dot(a,a),dot(b,b))));diffuseColor.a*=1.+mip*.45;}').replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+LEAF)};m.customProgramCacheKey=()=>'leafscan'}
export function createProps(renderer){const L=new GLTFLoader(),cache=new Map(),aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const read=async f=>{const g=await L.loadAsync('assets/props/'+f);g.scene.updateMatrixWorld(true);const o=[];g.scene.traverse(m=>{if(m.isMesh){const q=m.geometry.clone().applyMatrix4(m.matrixWorld);o.push({name:(m.parent&&m.parent!==g.scene&&m.parent.type==='Group'&&m.parent.name)||m.name,mat:m.material,geo:q})}});return o};
 // quantized: the node carries the scale back to metres, which whole numbers cannot take
 const floats=g=>{const o=g.clone();for(const k of ['position','normal']){const a=o.attributes[k],f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++)for(let j=0;j<3;j++)f[i*3+j]=a.getComponent(i,j);o.setAttribute(k,new BufferAttribute(f,3))}return o};
 // models packed as one file with nodes near, mid and far
 const single=async id=>{try{const g=await L.loadAsync(SINGLE[id]),by={near:[],mid:[],far:[]};g.scene.updateMatrixWorld(true);
   g.scene.traverse(m=>{if(!m.isMesh)return;let n=m;while(n&&!by[n.name])n=n.parent;if(n)by[n.name].push({mat:m.material,geo:floats(m.geometry).applyMatrix4(m.matrixWorld)})});
   const size=new Box3(),matt=m=>m.name==='leaves'?Object.assign(new MeshLambertMaterial({map:m.map,alphaTest:m.alphaTest,side:2,vertexColors:m.vertexColors}),{name:m.name}):m; // a full material on every leaf cost 2 ms
   const parts=by.near.map(p=>{const at=l=>(by[l].find(q=>q.mat.name===p.mat.name)||p).geo;p.geo.computeBoundingBox();size.union(p.geo.boundingBox);if(p.mat.map)p.mat.map.anisotropy=aniso;return{name:p.mat.name,material:matt(p.mat),lods:[p.geo,at('mid'),at('far')]}});
   return{id,parts,size}}catch(e){console.warn('prop',id,e.message);return null}};
 const load=id=>{if(PARKED[id])return Promise.resolve(parkedScan(id));if(SINGLE[id]){if(!cache.has(id))cache.set(id,single(id));return cache.get(id)}if(!cache.has(id))cache.set(id,(async()=>{try{const[a,b,c]=await Promise.all([read(id+'.glb'),read(id+'.lod1.glb'),read(id+'.lod2.glb')]);const size=new Box3();
   const parts=a.map((p,i)=>{p.geo.computeBoundingBox();size.union(p.geo.boundingBox);for(const k of ['map','normalMap','roughnessMap'])if(p.mat[k])p.mat[k].anisotropy=aniso;if(p.mat.userData.done)return{name:p.name,material:p.mat,lods:[p.geo,(b[i]||p).geo,(c[i]||b[i]||p).geo]};p.mat.userData.done=true;if(LUMA.test(id)&&p.mat.transparent&&p.mat.map)leafy(p.mat);else if(p.mat.transparent||p.mat.alphaTest>0){p.mat.transparent=false;p.mat.alphaTest=.4;p.mat.side=2}return{name:p.name,material:p.mat,lods:[p.geo,(b[i]||p).geo,(c[i]||b[i]||p).geo]}});return{id,parts,size}}catch(e){console.warn('prop',id,e.message);return null}})());return cache.get(id)};
 return{load,loadAll:ids=>Promise.all(ids.map(load))}}
