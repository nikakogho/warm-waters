// Imported bodies (Microsoft Rocketbox, MIT), already fitted to our skeleton and rest pose by tools/people. A recipe with
//  body:'rifleman'                                                   the whole figure
//  body:{set:'man',parts:['top','sleeves','elder'],tint:{top,legs,hair,skin}}  only these parts (see tools/people/bodies.mjs), cloth and hair coloured
//  body:[{...},{...}]                                                 pieces of several sets, e.g. one man's head on another's coat
// gets that mesh plus whatever its extras(kit) adds: one geometry with groups, 0 = kit parts, then one per set, then one per set with hair cards.
// `opacity` of a set names its parts that are hair cards; `skins` its colour pictures. Sets are loaded per mission (`people:[...]` in src/missions), all if it does not say.
import * as THREE from 'three';
export const SETS={rifleman:{skins:['a','b']},man:{skins:['a'],mask:true}},bodies=new Map();
const list=b=>!b?[]:Array.isArray(b)?b:[typeof b==='string'?{set:b}:b],G=['position','normal','uv','skinIndex','skinWeight'];
// neutral cloth and hair in the pictures (sRGB .66 and .46, tools/people/civil.py) as linear light: divided out, so a tint is the colour one sees
// dyed cloth is never as pure as a paint swatch, same as in kit.js
const CLOTH=.393,HAIR=.179,mats=new Map(),lin=(c,k=1)=>{const q=new THREE.Color(c??0x808080);return new THREE.Vector3(q.r/k,q.g/k,q.b/k)},dye=c=>{const v=lin(c,CLOTH),g=v.x*.3+v.y*.59+v.z*.11;return v.multiplyScalar(.66).addScalar(g*.34).multiplyScalar(.78)};
export async function loadPeople(names=Object.keys(SETS),url=''){await Promise.all(names.filter(n=>SETS[n]&&!bodies.has(n)).map(async n=>{const s=SETS[n];try{const T=new THREE.TextureLoader(),tx=async(k,srgb,ext='jpg')=>{const t=await T.loadAsync(`${url}assets/people/${n}_${k}.${ext}`);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  const r=await fetch(`${url}assets/people/${n}.bin`);if(!r.ok)throw Error('people '+n+' '+r.status);const b=await r.arrayBuffer(),h=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,h)));let o=4+h;const take=(C,k)=>{const a=new C(b,o,k);o+=Math.ceil(a.byteLength/4)*4;return a};
  const lods=H.lods.map(({verts:v,tris:t,parts})=>({n:v,parts,position:take(Float32Array,v*3),normal:take(Int8Array,v*4),uv:take(Float32Array,v*2),skinIndex:take(Uint8Array,v*4),skinWeight:take(Uint8Array,v*4),color:H.color&&take(Uint8Array,v*4),idx:take(Uint16Array,t*3)}));
  const[normalMap,roughnessMap,mask,hair,...maps]=await Promise.all([tx('n'),tx('r'),s.mask?tx('m',0,'png'):null,s.opacity?tx('o',1,'png'):null,...s.skins.map(k=>tx(k,1))]);bodies.set(n,{lods,shX:H.shX,maps,normalMap,roughnessMap,mask,hair,opacity:s.opacity||[]})}catch(e){console.error('body',n,'missing, using the coded one',e)}}))}
export const hasBody=b=>{const L=list(b);return L.length>0&&L.every(p=>bodies.has(p.set))};
// half shoulder width of the piece that has the arms (a woman's shoulders are narrower than our skeleton's)
export const shoulders=b=>{for(const p of list(b)){const s=bodies.get(p.set);if(s?.shX&&(!p.parts||p.parts.some(n=>/sleeve|rolled|arm|body/.test(n))))return s.shX}};
const cards=p=>{const s=bodies.get(p.set);return s.opacity.filter(n=>!p.parts||p.parts.includes(n))};
function material(p,skin,hair){const s=bodies.get(p.set),t=p.tint||{},key=[p.set,skin%s.maps.length,hair?1:0,t.top,t.legs,t.hair,t.skin].join();let m=mats.get(key);if(m)return m;
 m=hair?new THREE.MeshStandardMaterial({map:s.hair,alphaTest:.42,side:THREE.DoubleSide,roughness:.62,metalness:0}):new THREE.MeshStandardMaterial({vertexColors:!!s.lods[0].color,map:s.maps[skin%s.maps.length],normalMap:s.normalMap,roughnessMap:s.roughnessMap,roughness:1,metalness:0});
 if(hair)m.color.copy(new THREE.Color().setRGB(...lin(t.hair??0x2a1d16,HAIR).toArray()));
 else if(s.mask){const U={uMask:{value:s.mask},uTop:{value:dye(t.top)},uLegs:{value:dye(t.legs)},uHair:{value:lin(t.hair??0x2a1d16,HAIR/.75)},uSkin:{value:lin(t.skin??0xffffff)}};
  m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uMask;uniform vec3 uTop,uLegs,uHair,uSkin;').replace('#include <map_fragment>',`#include <map_fragment>
{vec3 k=texture2D(uMask,vMapUv).rgb;float s=max(0.,1.-k.r-k.g-k.b);vec3 c=diffuseColor.rgb;diffuseColor.rgb=c*(uTop*k.r+uLegs*k.g+uHair*k.b+uSkin*s);}`)};m.customProgramCacheKey=()=>'peopleTint'}
 mats.set(key,m);return m}
export const bodyMaterials=(b,skin=0)=>{const L=list(b);return[...L.map(p=>material(p,p.skin??skin,false)),...L.filter(p=>cards(p).length).map(p=>material(p,p.skin??skin,true))]};
// g: geometry from Kit.build() -> same attributes plus uv, the chosen pieces appended. Sets with three levels follow ours, sets with two keep the full one up to the far level
export function withBody(g,b,lod){const a=g.attributes,k=a.position.count,P=list(b),runs=[];const lodOf=p=>{const L=bodies.get(p.set).lods;return L.length>2?L[lod]:L[lod===2?1:0]};
 for(const hair of[false,true])for(const p of P){const L=lodOf(p),op=bodies.get(p.set).opacity;if(hair&&!cards(p).length)continue;const names=L.parts?(p.parts||Object.keys(L.parts)).filter(n=>op.includes(n)===hair):[null],ix=[];for(const n of names){const r=n===null?[0,L.idx.length]:L.parts[n];if(!r)throw Error('body '+p.set+' has no part '+n);for(let i=r[0];i<r[0]+r[1];i++)ix.push(L.idx[i])}runs.push({L,ix})}
 let N=k,I=g.index.count;for(const r of runs){r.at=N;const m=r.map=new Map();for(const v of r.ix)if(!m.has(v))m.set(v,m.size);N+=m.size;I+=r.ix.length}
 const o=new THREE.BufferGeometry(),set=(n,arr,z,norm)=>o.setAttribute(n,new THREE.BufferAttribute(arr,z,norm)),A={position:new Float32Array(N*3),normal:new Float32Array(N*3),uv:new Float32Array(N*2),skinIndex:new Uint8Array(N*4),skinWeight:new Uint8Array(N*4)},col=new Float32Array(N*3).fill(1);
 for(const n of G)if(a[n])A[n].set(a[n].array);col.set(a.color.array);const ix=new(N>65535?Uint32Array:Uint16Array)(I);ix.set(g.index.array);o.addGroup(0,g.index.count,0);let q=g.index.count;
 runs.forEach(({L,ix:R,at,map},j)=>{for(const[v,w]of map){const d=at+w;for(let c=0;c<3;c++){A.position[d*3+c]=L.position[v*3+c];A.normal[d*3+c]=L.normal[v*4+c]/127;if(L.color)col[d*3+c]=L.color[v*4+c]/255}A.uv[d*2]=L.uv[v*2];A.uv[d*2+1]=L.uv[v*2+1];for(let c=0;c<4;c++){A.skinIndex[d*4+c]=L.skinIndex[v*4+c];A.skinWeight[d*4+c]=L.skinWeight[v*4+c]}}
  for(let i=0;i<R.length;i++)ix[q+i]=at+map.get(R[i]);o.addGroup(q,R.length,j+1);q+=R.length});
 set('position',A.position,3);set('normal',A.normal,3);set('uv',A.uv,2);set('color',col,3);for(const n of['aMat','aSurf']){const r=new Uint8Array(N*4);r.set(a[n].array);set(n,r,4,true)}set('skinIndex',A.skinIndex,4);set('skinWeight',A.skinWeight,4,true);o.setIndex(new THREE.BufferAttribute(ix,1));g.dispose();return o}
