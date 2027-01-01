// Imported bodies (Microsoft Rocketbox, MIT), already fitted to our skeleton and rest pose by tools/people. A recipe with
//  body:'rifleman'                                                   the whole figure
//  body:{set:'otar',parts:['body','elder','hair'],tint:{top,legs,hair,skin}}  only these parts (see tools/people/bodies.mjs); what `tint` names is dyed, the rest keeps its photographed colour
//  body:[{...},{...}]                                                 pieces of several sets, e.g. one man's head on another's coat
// gets that mesh plus whatever its extras(kit) adds: one geometry with groups, 0 = kit parts, then one per set, then one per set with hair cards.
// `tex`: wears the pictures of another set. `opacity` of a set names its parts that are hair cards; `skins` its colour pictures. Sets are loaded per mission (`people:[...]` in src/missions), all if it does not say.
import * as THREE from 'three';
export const CIV={skins:['a'],mask:true,opacity:['hair']},BARE={skins:['a'],mask:true},SETS={rifleman:{skins:['a','b']},man:BARE,otar:CIV,luka:CIV,gia:BARE,gela:CIV,boy:BARE,nco:{skins:['a'],tex:'rifleman'},officer:BARE,belsky:BARE,sedov:BARE,vetrov:BARE,ostrovoy:BARE,lieutenant:BARE,lyutov:BARE,kruchin:BARE,vazha:BARE,nanuli:CIV,zaira:CIV,maro:CIV,eteri:CIV,tako:CIV},bodies=new Map();
const list=b=>!b?[]:Array.isArray(b)?b:[typeof b==='string'?{set:b}:b],G=['position','normal','uv','skinIndex','skinWeight'];
// how bright cloth and hair are in the pictures (sets.json, from tools/people/civil.py) is divided out, so a tint is the colour one sees;
// dyed cloth is never as pure as a paint swatch, same as in kit.js
let META={};const mats=new Map(),lin=(c,k=1)=>{const q=new THREE.Color(c??0x808080);return new THREE.Vector3(q.r/k,q.g/k,q.b/k)},dye=(c,k)=>{const v=lin(c,k),g=v.x*.3+v.y*.59+v.z*.11;return v.multiplyScalar(.66).addScalar(g*.34).multiplyScalar(.78)};
// Paint subtle creases and contact shade once in bind space. The existing tint
// buffer keeps bruising and baked dirt underneath. Hair cards use a separate map.
function portraitShade(L){
 if(!L.color)return;
 const spot=(x,y)=>Math.max(0,1-x*x-y*y)**2;
 for(let i=0;i<L.n;i++){
  const x=Math.abs(L.position[3*i]),y=L.position[3*i+1],z=L.position[3*i+2];
  if(y<1.29||y>1.82||x>.245)continue;
  const j=i*4;
  // Soft contact beneath the collar and around the inset sleeve seams.
  if(y<1.46){
   const collar=spot(x/.125,(y-1.455)/.113);
   const sleeve=spot((x-.154)/.048,(y-1.32)/.138);
   const shade=1-.20*collar-.18*sleeve;
   for(let c=0;c<3;c++)L.color[j+c]=Math.round(L.color[j+c]*shade);
   continue
  }
  if(x>.105)continue;
  // Rocketbox eyes occupy their own atlas island. Attenuate the exposed
  // upper globe under the eyelid, preserving the photographed catchlight.
  const u=L.uv[2*i],v=L.uv[2*i+1];
  if(u>.60&&u<.664&&v<.13&&z<-.05&&x<.053&&Math.abs(y-1.668)<.023){
   const shade=.69-.42*THREE.MathUtils.smoothstep(y,1.66,1.674);
   for(let c=0;c<3;c++)L.color[j+c]=Math.round(L.color[j+c]*shade);
   continue
  }
  const front=THREE.MathUtils.smoothstep(-z,.022,.064);
  const brow=spot((x-.033)/.037,(y-1.678)/.025);
  const cheek=spot((x-.060)/.032,(y-1.609)/.034);
  const chin=spot(x/.078,(y-1.543)/.048);
  const hairline=spot(x/.097,(y-1.773)/.044);
  const temple=spot((x-.079)/.036,(y-1.691)/.066);
  const shade=1-front*(.36*brow+.14*cheek+.24*hairline)-.33*chin-.13*temple;
  L.color[j]=Math.round(L.color[j]*shade);
  L.color[j+1]=Math.round(L.color[j+1]*shade);
  L.color[j+2]=Math.round(L.color[j+2]*(shade+.035*front*cheek));
 }
}
export async function loadPeople(names=Object.keys(SETS),url=''){META=await fetch(url+'assets/people/sets.json').then(r=>r.json()).catch(()=>({}));await Promise.all(names.filter(n=>SETS[n]&&!bodies.has(n)).map(async n=>{const s=SETS[n];try{const T=new THREE.TextureLoader(),tx=async(k,srgb,ext='jpg')=>{const t=await T.loadAsync(`${url}assets/people/${s.tex||n}_${k}.${ext}`);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  const r=await fetch(`${url}assets/people/${n}.bin`);if(!r.ok)throw Error('people '+n+' '+r.status);const b=await r.arrayBuffer(),h=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,h)));let o=4+h;const take=(C,k)=>{const a=new C(b,o,k);o+=Math.ceil(a.byteLength/4)*4;return a};
  const lods=H.lods.map(({verts:v,tris:t,parts})=>({n:v,parts,position:take(Float32Array,v*3),normal:take(Int8Array,v*4),uv:take(Float32Array,v*2),skinIndex:take(Uint8Array,v*4),skinWeight:take(Uint8Array,v*4),color:H.color&&take(Uint8Array,v*4),idx:take(Uint16Array,t*3)}));
  if(s.mask)lods.forEach(portraitShade);
  const[normalMap,roughnessMap,mask,hair,...maps]=await Promise.all([tx('n'),s.mask?null:tx('r'),s.mask?tx('m',0,'png'):null,s.opacity?tx('o',1,'webp'):null,...s.skins.map(k=>tx(k,1))]);bodies.set(n,{lods,shX:H.shX,maps,normalMap,roughnessMap,mask,hair,opacity:s.opacity||[]})}catch(e){console.error('body',n,'missing, using the coded one',e)}}))}
export const hasBody=b=>{const L=list(b);return L.length>0&&L.every(p=>bodies.has(p.set))};
// half shoulder width of the piece that has the arms (a woman's shoulders are narrower than our skeleton's)
export const shoulders=b=>{for(const p of list(b)){const s=bodies.get(p.set);if(s?.shX&&(!p.parts||p.parts.some(n=>/sleeve|rolled|arm|body/.test(n))))return s.shX}};
const cards=p=>{const s=bodies.get(p.set);return s.opacity.filter(n=>!p.parts||p.parts.includes(n))};
function material(p,skin,hair){const s=bodies.get(p.set),t=p.tint||{},u=META[p.set]||{},key=[p.set,skin%s.maps.length,hair?1:0,t.top,t.legs,t.hair,t.skin,t.color].join();let m=mats.get(key);if(m)return m;
 m=hair?new THREE.MeshStandardMaterial({map:s.hair,alphaTest:.42,side:THREE.DoubleSide,roughness:.76,metalness:0}):new THREE.MeshStandardMaterial({vertexColors:!!s.lods[0].color,map:s.maps[skin%s.maps.length],normalMap:s.normalMap,roughnessMap:s.roughnessMap||null,roughness:1,metalness:0,...(!s.mask&&t.color!=null?{color:t.color}:{})});
 const off=new THREE.Vector4(1,1,1,0),on=(v,a=1)=>new THREE.Vector4(v.x,v.y,v.z,a);
 // uHair.a = mean brightness of the hair, so that skin showing at the hairline does not light up in a pale tint
 if(hair){const H=t.hair!=null?on(lin(t.hair,u.cards||.03),u.cards||.03):off;m.onBeforeCompile=q=>{q.uniforms.uHair={value:H};q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uHair;').replace('#include <map_fragment>','#include <map_fragment>\nif(uHair.a>0.)diffuseColor.rgb=min(dot(diffuseColor.rgb,vec3(.3,.59,.11)),uHair.a*1.7)*uHair.rgb*.80;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;')};m.customProgramCacheKey=()=>'peopleHair'}
 else if(s.mask){const U={uMask:{value:s.mask},uTop:{value:t.top!=null?on(dye(t.top,u.top||.1)):off},uLegs:{value:t.legs!=null?on(dye(t.legs,u.legs||.1)):off},uHair:{value:t.hair!=null?on(lin(t.hair,u.hair||.03),u.hair||.03):off},uSkin:{value:lin(t.skin??0xffffff)}};
  m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uMask;uniform vec4 uTop,uLegs,uHair;uniform vec3 uSkin;').replace('#include <map_fragment>',`#include <map_fragment>
{vec3 k=texture2D(uMask,vMapUv).rgb;float s=max(0.,1.-k.r-k.g-k.b);vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));
 // Retain cool reflected light in the skin under a warm key and bring
 // down the brightest fabric highlights without clipping their weave.
 vec3 skin=c*uSkin*vec3(.91,.98,1.025);
 vec3 top=l*uTop.rgb;
 top*=1.-.13*smoothstep(.24,.89,dot(top,vec3(.3,.59,.11)));
 diffuseColor.rgb=mix(c,top,uTop.a)*k.r+mix(c,l*uLegs.rgb,uLegs.a)*k.g+(uHair.a>0.?min(l,uHair.a*1.7)*uHair.rgb*.80:c)*k.b+skin*s;}`).replace('#include <roughnessmap_fragment>','vec3 kr=texture2D(uMask,vMapUv).rgb;float roughnessFactor=mix(.64,.93,min(1.,kr.r+kr.g))+kr.b*.10;')};m.customProgramCacheKey=()=>'peopleTint'}
 mats.set(key,m);return m}
export const bodyMaterials=(b,skin=0)=>{const L=list(b);return[...L.map(p=>material(p,p.skin??skin,false)),...L.filter(p=>cards(p).length).map(p=>material(p,p.skin??skin,true))]};
// The rolled sleeves on Gia's mesh repurpose a suit sleeve and neck skin.
// Match the photographed hand at the join, then taper the old cuff inside
// its slightly off-centre oval. The seam has a continuous radial normal.
function rolledArm(A,col,d,rim){
 const i=d*3,x=A.position[i],y=A.position[i+1],z=A.position[i+2];
 if(y<.85||y>1.13||Math.abs(x)<.14||Math.abs(z)>.06)return;
 const u=A.uv[d*2],v=A.uv[d*2+1];
 // Gia's hands and rolled sleeves share a cut ring but the sleeve
 // conversion rescaled its half. Match pairs by the unchanged bind
 // height on each side, across all LODs and either atlas order.
 const hand=v<.15&&u<.5;
 if(!hand&&(u<.64||u>.85||v<.32||v>.45))return;
 // Move off the shadow of the absent shirt cuff in the hand atlas.
 if(hand)A.uv[d*2+1]-=.017*THREE.MathUtils.smoothstep(v,.116,.143);
 if(y<.922){
  const dx=(x-Math.sign(x)*.187)*1.55,dz=z-.009,r=Math.hypot(dx,dz);
  const blend=THREE.MathUtils.smoothstep(y,.859,.878);
  if(r&&blend){
   const nx=A.normal[i]*(1-blend)+dx/r*blend,ny=A.normal[i+1]*(1-blend),nz=A.normal[i+2]*(1-blend)+dz/r*blend,h=Math.hypot(nx,ny,nz)||1;
   A.normal[i]=nx/h;A.normal[i+1]=ny/h;A.normal[i+2]=nz/h
  }
 }
 if(y>.884&&y<.891){
  const key=Math.sign(x)*y,other=rim.get(key);
  if(other===undefined)rim.set(key,i);
  else{
   const a=hand?i:other,b=hand?other:i;
   A.position[b]=A.position[a];A.position[b+2]=A.position[a+2];
   for(let k=0;k<3;k++)A.normal[b+k]=A.normal[a+k];
  }
 }
 if(hand)return;
 const t=1-THREE.MathUtils.smoothstep(y,.88,1.06);
 col[i]*=.90-.10*t;
 col[i+1]*=1.07-.05*t;
 col[i+2]*=1.26+.07*t;
 if(y>=.922||y>.884&&y<.891)return;
 const side=Math.sign(x),dx=Math.abs(x)-.19,dz=z-.008;
 const f=1-THREE.MathUtils.smoothstep(y,.87,.922);
 A.position[i]-=side*f*(.005+.30*dx);
 A.position[i+2]+=f*(.001+.04*dz);
}
// Soldier atlas quadrants let heavy and sniper reuse rifleman.bin without its helmet, perched goggles or loose pouches.
const riflePart=(L,v)=>{const u=L.uv[v*2],w=L.uv[v*2+1];if(u<.5)return w>=.5?'body':'helmet';if(w<.5)return'equip';return L.position[v*3+1]>1.705&&(w<.668||(u>.90&&w<.74))?'goggles':'face'};
// g: geometry from Kit.build() -> same attributes plus uv, the chosen pieces appended. Sets with three levels follow ours, sets with two keep the full one up to the far level
export function withBody(g,b,lod){const a=g.attributes,k=a.position.count,P=list(b),runs=[];const lodOf=p=>{const L=bodies.get(p.set).lods;return L.length>2?L[lod]:L[lod===2?1:0]};
 for(const hair of[false,true])for(const p of P){const L=lodOf(p),op=bodies.get(p.set).opacity;if(hair&&!cards(p).length)continue;const ix=[];
  if(!L.parts&&p.parts&&p.set==='rifleman'){const want=new Set(p.parts);if(want.has('head')){want.add('face');want.add('goggles')}for(let i=0;i<L.idx.length;i+=3)if(want.has(riflePart(L,L.idx[i])))ix.push(L.idx[i],L.idx[i+1],L.idx[i+2])}
  else{const names=L.parts?(p.parts||Object.keys(L.parts)).filter(n=>op.includes(n)===hair):[null];for(const n of names){const r=n===null?[0,L.idx.length]:L.parts[n];if(!r)throw Error('body '+p.set+' has no part '+n);for(let i=r[0];i<r[0]+r[1];i++)ix.push(L.idx[i])}}
  runs.push({L,ix,rolled:p.set==='gia'&&p.parts?.includes('forearm')})}
 let N=k,I=g.index.count;for(const r of runs){r.at=N;const m=r.map=new Map();for(const v of r.ix)if(!m.has(v))m.set(v,m.size);N+=m.size;I+=r.ix.length}
 const o=new THREE.BufferGeometry(),set=(n,arr,z,norm)=>o.setAttribute(n,new THREE.BufferAttribute(arr,z,norm)),A={position:new Float32Array(N*3),normal:new Float32Array(N*3),uv:new Float32Array(N*2),skinIndex:new Uint8Array(N*4),skinWeight:new Uint8Array(N*4)},col=new Float32Array(N*3).fill(1);
 for(const n of G)if(a[n])A[n].set(a[n].array);col.set(a.color.array);const ix=new(N>65535?Uint32Array:Uint16Array)(I);ix.set(g.index.array);o.addGroup(0,g.index.count,0);let q=g.index.count;
 runs.forEach(({L,ix:R,at,map,rolled},j)=>{const rim=rolled?new Map():null;for(const[v,w]of map){const d=at+w;for(let c=0;c<3;c++){A.position[d*3+c]=L.position[v*3+c];A.normal[d*3+c]=L.normal[v*4+c]/127;if(L.color)col[d*3+c]=L.color[v*4+c]/255}A.uv[d*2]=L.uv[v*2];A.uv[d*2+1]=L.uv[v*2+1];if(rolled)rolledArm(A,col,d,rim);for(let c=0;c<4;c++){A.skinIndex[d*4+c]=L.skinIndex[v*4+c];A.skinWeight[d*4+c]=L.skinWeight[v*4+c]}}
  for(let i=0;i<R.length;i++)ix[q+i]=at+map.get(R[i]);o.addGroup(q,R.length,j+1);q+=R.length});
 set('position',A.position,3);set('normal',A.normal,3);set('uv',A.uv,2);set('color',col,3);for(const n of['aMat','aSurf']){const r=new Uint8Array(N*4);r.set(a[n].array);set(n,r,4,true)}set('skinIndex',A.skinIndex,4);set('skinWeight',A.skinWeight,4,true);o.setIndex(new THREE.BufferAttribute(ix,1));g.dispose();return o}
