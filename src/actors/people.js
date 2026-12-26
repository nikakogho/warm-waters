// Imported bodies (Microsoft Rocketbox, MIT), already fitted to our skeleton and rest pose by tools/people. A recipe with `body:'rifleman'` gets that
// mesh plus whatever its build(kit) adds (gun, pack): one geometry with two groups, 0 = kit parts, 1 = the imported body.
import * as THREE from 'three';
const SETS={rifleman:{skins:['a','b']}},bodies=new Map();
export async function loadPeople(url=''){await Promise.all(Object.entries(SETS).map(async([n,s])=>{try{const T=new THREE.TextureLoader(),tx=async(k,srgb)=>{const t=await T.loadAsync(`${url}assets/people/${n}_${k}.jpg`);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  const r=await fetch(`${url}assets/people/${n}.bin`);if(!r.ok)throw Error('people '+n+' '+r.status);const b=await r.arrayBuffer(),h=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,h)));let o=4+h;const take=(C,k)=>{const a=new C(b,o,k);o+=Math.ceil(a.byteLength/4)*4;return a};
  const lods=H.lods.map(({verts:v,tris:t})=>({n:v,pos:take(Float32Array,v*3),nor:take(Int8Array,v*4),uv:take(Float32Array,v*2),si:take(Uint8Array,v*4),sw:take(Uint8Array,v*4),idx:take(Uint16Array,t*3)}));
  const[nm,rm,...maps]=await Promise.all([tx('n'),tx('r'),...s.skins.map(k=>tx(k,1))]);bodies.set(n,{lods,mats:maps.map(map=>new THREE.MeshStandardMaterial({map,normalMap:nm,roughnessMap:rm,roughness:1,metalness:0}))})}catch(e){console.error('body',n,'missing, using the coded one',e)}}))}
export const hasBody=n=>bodies.has(n);
export const bodyMaterial=(n,skin)=>{const m=bodies.get(n).mats;return m[skin%m.length]};
// g: geometry from Kit.build() -> same attributes plus uv, body appended
export function withBody(g,n,lod){const L=bodies.get(n).lods,b=L[lod===2?1:0],a=g.attributes,k=a.position.count,N=k+b.n,o=new THREE.BufferGeometry(),F=(A,z,fill)=>{const r=new A(N*z);fill(r);return r},set=(nm,arr,z,norm)=>o.setAttribute(nm,new THREE.BufferAttribute(arr,z,norm));
 set('position',F(Float32Array,3,r=>{r.set(a.position.array);r.set(b.pos,k*3)}),3);set('normal',F(Float32Array,3,r=>{r.set(a.normal.array);for(let i=0;i<b.n;i++)for(let q=0;q<3;q++)r[(k+i)*3+q]=b.nor[i*4+q]/127}),3);set('uv',F(Float32Array,2,r=>r.set(b.uv,k*2)),2);set('color',F(Float32Array,3,r=>{r.fill(1);r.set(a.color.array)}),3);
 for(const q of['aMat','aSurf'])set(q,F(Uint8Array,4,r=>r.set(a[q].array)),4,true);set('skinIndex',F(Uint8Array,4,r=>{r.set(a.skinIndex.array);r.set(b.si,k*4)}),4);set('skinWeight',F(Uint8Array,4,r=>{r.set(a.skinWeight.array);r.set(b.sw,k*4)}),4,true);
 const i0=g.index.array,ix=new(N>65535?Uint32Array:Uint16Array)(i0.length+b.idx.length);ix.set(i0);for(let i=0;i<b.idx.length;i++)ix[i0.length+i]=b.idx[i]+k;o.setIndex(new THREE.BufferAttribute(ix,1));o.addGroup(0,i0.length,0);o.addGroup(i0.length,b.idx.length,1);g.dispose();return o}
