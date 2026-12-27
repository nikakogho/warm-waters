// node tools/people/mesh.mjs <body> [source dir]  Fits the Rocketbox character(s) of one entry in bodies.mjs to our skeleton (src/actors/bones.js) in our rest pose.
// Source vertices are re-skinned: every source bone gets a map from its bind pose to our rest pose, then the weights are renamed to our bones.
// Output assets/people/<body>.bin: uint32 header length, JSON header {lods:[{verts,tris,parts:{name:[first index,count]}}],shX}, then per level
// position f32x3, normal i8x4, uv f32x2, skinIndex u8x4, skinWeight u8x4, with `color` in the header u8x4, index u16. shX = half shoulder width, the rig moves the arms there.
import fs from 'fs';import path from 'path';import * as THREE from 'three';
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}})};globalThis.window=globalThis.self=globalThis;
const {FBXLoader}=await import('three/examples/jsm/loaders/FBXLoader.js'),{SimplifyModifier}=await import('three/examples/jsm/modifiers/SimplifyModifier.js'),{mergeVertices}=await import('three/examples/jsm/utils/BufferGeometryUtils.js');
const {B,RX}=await import('../../src/actors/bones.js'),{BODIES}=await import('./bodies.mjs');const root=path.resolve(import.meta.dirname,'../..'),[name,dir=root+'/assets/rocketbox']=process.argv.slice(2),CFG=BODIES[name];if(!CFG)throw Error('no such body: '+name+' ('+Object.keys(BODIES).join(' ')+')');
const V=(x,y,z)=>new THREE.Vector3(x,y,z),J=n=>V(RX[B[n]*3],RX[B[n]*3+1],RX[B[n]*3+2]),id=new THREE.Quaternion(),fr=x=>x-Math.floor(x),cl=x=>Math.max(0,Math.min(1,x));
// ---- one source file -> {corner(i): vertex in our rest pose with our weights, mat(i), uv(i)}
function source(file){const b=fs.readFileSync(dir+'/'+file),o=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
 let mesh;o.traverse(m=>{if(m.isSkinnedMesh)mesh=m});const bones=mesh.skeleton.bones,P={};
 // bind-pose joints from the inverse bind matrices, in the mesh's own space, then to world
 const FLIP=new THREE.Matrix4().makeRotationY(Math.PI),W=FLIP.clone().multiply(mesh.bindMatrix); // it faces +z, we face -z
 bones.forEach((q,i)=>{P[q.name.replace('Bip01_','')]??=V(0,0,0).setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert()).applyMatrix4(FLIP)});
 const g=mesh.geometry,pos=g.attributes.position,box=new THREE.Box3();for(let i=0,p=V(0,0,0);i<pos.count;i++)box.expandByPoint(p.fromBufferAttribute(pos,i).applyMatrix4(W));
 const eye=P.LEye.y-box.min.y,G=1.668/eye;for(const k in P){P[k].y-=box.min.y;P[k].multiplyScalar(G)}
 // torso: source is upright already; heights go through anchors, depth shifts so the neck and hips sit on our joints
 const lerpT=(T,y)=>{let i=0;while(i<T.length-2&&y>T[i+1][0])i++;const[a,A]=T[i],[c,C]=T[i+1];return A+(C-A)*(y-a)/(c-a)};
 const hipY=P.R_Thigh.y,HY=[[0,0],[hipY,.93],[P.Neck.y,1.475],[P.LEye.y,1.668],[P.LEye.y+1,2.668]],HZ=[[0,0-P.Pelvis.z],[P.Pelvis.y,-P.Pelvis.z],[P.Neck.y,.018-P.Neck.z],[P.LEye.y,-.067-P.LEye.z],[3,-.067-P.LEye.z]];
 const torso=p=>V(p.x,lerpT(HY,p.y),p.z+lerpT(HZ,p.y));torso.q=id;
 const qd=(a,c)=>new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(),c.clone().normalize());
 const seg=(a,c,A,C)=>{const d=c.clone().sub(a),D=C.clone().sub(A),k=D.length()/d.length(),n=d.clone().normalize(),q=qd(d,D);const f=p=>{const r=p.clone().sub(a),u=r.dot(n);r.addScaledVector(n,u*(k-1));return r.applyQuaternion(q).add(A)};f.q=q;f.k=k;return f};
 const maps={},ren={},put=(n,f,w)=>{maps[n]=f;ren[n]=w};
 for(const n of Object.keys(P))put(n,torso,[[B.head,1]]);put('Bip01',torso,[[B.hips,1]]);put('Pelvis',torso,[[B.hips,1]]);put('Spine',torso,[[B.spine,.7],[B.hips,.3]]);put('Spine1',torso,[[B.spine,.4],[B.chest,.6]]);put('Spine2',torso,[[B.chest,1]]);put('Neck',torso,[[B.neck,1]]);
 for(const n of['MJaw','MBottomLip','MTongue','LMouthBottom','RMouthBottom'])put(n,torso,[[B.jaw,1]]);
 if(CFG.blink)for(const s of['L','R'])put(s+'EyeBlinkTop',torso,[[B.lid,1]]); // our lid bone turns about the line through both eyes
 for(const s of['R','L']){const q=n=>P[s+'_'+n],j=n=>J(n+s);put(s+'_Clavicle',torso,[[B['clav'+s],1]]);
  const up=seg(q('UpperArm'),q('Forearm'),j('arm'),j('fore')),fo=seg(q('Forearm'),q('Hand'),j('fore'),j('hand')),hd=q('Finger2').clone().sub(q('Hand')),hq=qd(hd,V(0,-1,0)),ha=p=>p.clone().sub(q('Hand')).applyQuaternion(hq).add(j('hand'));ha.q=hq;
  put(s+'_UpperArm',up,[[B['arm'+s],1]]);put(s+'_Forearm',fo,[[B['fore'+s],1]]);put(s+'_Hand',ha,[[B['hand'+s],1]]);for(let f=0;f<5;f++)for(const e of['','1','2'])put(s+'_Finger'+f+e,ha,[[B[(f?(e?'fb':'fa'):'th')+s],1]]);
  const th=seg(q('Thigh'),q('Calf'),j('thigh'),j('shin')),ca=seg(q('Calf'),q('Foot'),j('shin'),j('foot')),ky=.09/q('Foot').y,ft=p=>V(j('foot').x+p.x-q('Foot').x,p.y*ky,j('foot').z+p.z-q('Foot').z);ft.q=id;put(s+'_Thigh',th,[[B['thigh'+s],1]]);put(s+'_Calf',ca,[[B['shin'+s],1]]);put(s+'_Foot',ft,[[B['foot'+s],1]]);put(s+'_Toe0',ft,[[B['toe'+s],1]]);
  if(s==='R')console.log(file,'eye',eye.toFixed(3),'scale',G.toFixed(5),'upper',up.k.toFixed(2),'fore',fo.k.toFixed(2),'thigh',th.k.toFixed(2),'shin',ca.k.toFixed(2),'ankle',ky.toFixed(2),'shoulder',torso(q('UpperArm')).toArray().map(v=>v.toFixed(3)).join(' '))}
 const names=bones.map(q=>q.name.replace('Bip01_','')),nor=g.attributes.normal,uv=g.attributes.uv,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,mats=[].concat(mesh.material),NM=new THREE.Matrix3().getNormalMatrix(W),MD=mesh.morphTargetDictionary||{},MA=g.morphAttributes.position||[];
 const groups=(g.groups.length?g.groups:[{start:0,count:pos.count,materialIndex:0}]).map(q=>({start:q.start,count:q.count,mat:mats[q.materialIndex].name}));
 const morphs=m=>Object.entries(m||{}).map(([k,w])=>{const n=Object.keys(MD).find(q=>q.endsWith(k));if(!n)throw Error('no expression '+k+' in '+file);return[MA[MD[n]],w]});
 // skirt:{top}: cloth that hangs from the hips and swings on our two skirt bones instead of following each leg
 const corner=(i,mo,skirt)=>{const p=V(0,0,0).fromBufferAttribute(pos,i);for(const[a,w]of mo){p.x+=a.getX(i)*w;p.y+=a.getY(i)*w;p.z+=a.getZ(i)*w}p.applyMatrix4(W);p.y-=box.min.y;p.multiplyScalar(G);const n=V(0,0,0).fromBufferAttribute(nor,i).applyMatrix3(NM).normalize(),P2=V(0,0,0),N2=V(0,0,0),w={};let T=0;for(let k=0;k<4;k++){const a=sw.getComponent(i,k);if(a>0)T+=a}
  for(let k=0;k<4;k++){const a=sw.getComponent(i,k)/T;if(!(a>0))continue;const nm=names[si.getComponent(i,k)],f=skirt?torso:maps[nm];P2.addScaledVector(f(p),a);N2.addScaledVector(n.clone().applyQuaternion(f.q),a);for(const[bn,x]of ren[nm])w[bn]=(w[bn]||0)+a*x}
  if(skirt){const t=cl((skirt.top-P2.y)/.16),f=cl(.5-P2.z*5);if(t>0){for(const k in w)w[k]*=1-t;w[B.hips]=(w[B.hips]||0)+t*(1-t*.92);w[B.skirtF]=t*t*.92*f;w[B.skirtB]=t*t*.92*(1-f)}}
  const L=Object.entries(w).sort((x,y)=>y[1]-x[1]).slice(0,4),S=L.reduce((x,y)=>x+y[1],0);while(L.length<4)L.push([0,0]);return{p:P2,n:N2.normalize(),L,S}};
 return{groups,corner,morphs,uv:i=>[uv.getX(i),uv.getY(i)],shX:torso(P.R_UpperArm).x}}
// ---- parts. at: [x,y,w,h] of its texture inside the atlas (y up); uv: only triangles whose centre lies in one of these boxes [x0,y0,x1,y1] of its own texture (y down); not: except these; pick(x,y,p): or any other choice, p = its centre in rest pose;
// to(p)->[x,y]: wears another piece of the picture
// shape(p): moves a vertex; paint(p,x,y)->[r,g,b]: vertex colour, multiplied in the game (bruises). shell:{mask(x,y),th,to,split,lump}: a copy of these triangles pushed
// out by th where the mask is 1 and sunk under the skin where it is 0, wearing the piece `to` of the texture (box, or a function of x,y): moustaches, beards, thick hair that fit any face
const op=[],on=[],ou=[],os=[],ow=[],oc=[],PARTS={},src={};const get=f=>src[f]??=source(f);let shX=0;const inB=(L,x,y)=>L.some(b=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]);
const half=(a,b)=>{const w=new Map();for(const c of[a,b])for(const[k,v]of c.L)if(v)w.set(+k,(w.get(+k)||0)+v/c.S/2);const L=[...w].sort((x,y)=>y[1]-x[1]).slice(0,4),S=L.reduce((x,y)=>x+y[1],0);while(L.length<4)L.push([0,0]);return{p:a.p.clone().lerp(b.p,.5),n:a.n.clone().lerp(b.n,.5).normalize(),L,S,x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
const smooth=T=>{const k=p=>[p.x,p.y,p.z].map(v=>Math.round(v*2e4)).join(),m=new Map(),e1=V(0,0,0),e2=V(0,0,0);for(const t of T){e1.subVectors(t[1].p,t[0].p);e2.subVectors(t[2].p,t[0].p);const n=e1.clone().cross(e2);for(const c of t){const q=k(c.p),o=m.get(q);o?o.add(n):m.set(q,n.clone())}}return c=>m.get(k(c.p)).clone().normalize()};
// mix:[file,k(x,y)]: the same head layout on another man: each vertex goes part of the way to the place that has its texture point there
const mixer=(S,[file,k])=>{const D=get(file),N=64,cells=new Map(),T=[];for(const gr of D.groups){if(!gr.mat.includes('head'))continue;for(let i=gr.start;i<gr.start+gr.count;i+=3){const t=[0,1,2].map(j=>{const[u,v]=D.uv(i+j);return{u:fr(u),v:fr(v),p:D.corner(i+j,[]).p}}),q=T.push(t)-1,u=t.map(c=>c.u*N|0),v=t.map(c=>c.v*N|0);if(Math.max(...u)-Math.min(...u)>12)continue;for(let a=Math.min(...u);a<=Math.max(...u);a++)for(let b=Math.min(...v);b<=Math.max(...v);b++){const c=a+b*99;(cells.get(c)||cells.set(c,[]).get(c)).push(q)}}}
 return(i,x,y)=>{const w=k(x,y);if(!(w>0))return null;const u=x,v=1-y,p0=S.corner(i,[]).p;let best=null,bd=.03;for(const q of cells.get((u*N|0)+(v*N|0)*99)||[]){const[a,b,c]=T[q],d=(b.v-c.v)*(a.u-c.u)+(c.u-b.u)*(a.v-c.v);if(Math.abs(d)<1e-9)continue;const s=((b.v-c.v)*(u-c.u)+(c.u-b.u)*(v-c.v))/d,t=((c.v-a.v)*(u-c.u)+(a.u-c.u)*(v-c.v))/d,r=1-s-t;if(Math.min(s,t,r)<-.02)continue;const e=V(0,0,0).addScaledVector(a.p,s).addScaledVector(b.p,t).addScaledVector(c.p,r),l=e.distanceTo(p0);if(l<bd){bd=l;best=e}}return best&&best.sub(p0).multiplyScalar(w)}};
const gather=(S,part,mo,shape,mix)=>{const T=[],mid=V(0,0,0);for(const gr of S.groups){if(!gr.mat.includes(part.mat))continue;
  for(let i=gr.start;i<gr.start+gr.count;i+=3){const U=[0,1,2].map(k=>S.uv(i+k)),x=fr((U[0][0]+U[1][0]+U[2][0])/3),y=1-fr((U[0][1]+U[1][1]+U[2][1])/3);if(part.uv&&!inB(part.uv,x,y)||part.not&&inB(part.not,x,y))continue;const t=[0,1,2].map(k=>S.corner(i+k,mo,part.skirt));
   if(part.pick){mid.copy(t[0].p).add(t[1].p).add(t[2].p).divideScalar(3);if(!part.pick(x,y,mid))continue}
   T.push(t.map((c,k)=>{if(mix){const d=mix(i+k,fr(U[k][0]),1-fr(U[k][1]));if(d)c.p.add(d)}if(shape)shape(c.p,c.n);let[u,v]=U[k];if(u<-.001||u>1.001)u=fr(u);if(v<-.001||v>1.001)v=fr(v);c.x=u;c.y=1-v;return c}))}}return T};
for(const part of CFG.parts){const S=get(part.src||CFG.src),mo=S.morphs(part.morph),[ax,ay,aw,ah]=part.at,k0=op.length/3;if(!part.src)shX=S.shX;const mx=part.mix&&mixer(S,part.mix);let T=gather(S,part,mo,part.shape,mx);if(!T.length)throw Error('empty part '+part.name);
 // a changed shape turns its normals by as much as the surface turned
 if(part.shape||mx){const at=smooth(T),T0=gather(S,part,mo),a0=smooth(T0);for(let j=0;j<T.length;j++)for(let k=0;k<3;k++)T[j][k].n.add(at(T[j][k])).sub(a0(T0[j][k])).normalize()}
 if(part.mat==='opacity')for(const t of T)for(const c of t)c.n.set(c.p.x,c.p.y-1.66,c.p.z-.02).normalize(); // hair cards are lit like the head they lie on
 if(part.to)for(const t of T)for(const c of t)[c.x,c.y]=part.to(c.p);
 const sh=part.shell;if(sh){T=T.filter(t=>t.some(c=>sh.mask(c.x,c.y)>.01));for(let q=0;q<(sh.split||0);q++)T=T.flatMap(([a,b,c])=>{const d=half(a,b),e=half(b,c),f=half(c,a);return[[a,d,f],[d,b,e],[f,e,c],[d,e,f]]});T=T.filter(t=>t.some(c=>sh.mask(c.x,c.y)>.01));
  const done=new Set();for(const t of T)for(const c of t){if(done.has(c))continue;done.add(c);const m=sh.mask(c.x,c.y);c.p.addScaledVector(c.n,-.0025+m*((typeof sh.th==='function'?sh.th(c.x,c.y,c.p):sh.th)+.0025))}
  const at=smooth(T);for(const c of done)c.n=at(c);const b=sh.box,o=sh.to;for(const c of done){if(typeof o==='function'){[c.x,c.y]=o(c.x,c.y);continue}c.x=o[0]+(c.x-b[0])/(b[2]-b[0])*(o[2]-o[0]);c.y=o[1]+(c.y-b[1])/(b[3]-b[1])*(o[3]-o[1])}}
 for(const t of T)for(const c of t){op.push(c.p.x,c.p.y,c.p.z);on.push(c.n.x,c.n.y,c.n.z);ou.push(ax+c.x*aw,ay+(1-c.y)*ah);os.push(...c.L.map(x=>+x[0]));ow.push(...c.L.map(x=>x[1]/c.S));oc.push(...(part.paint?.(c.p,c.x,c.y)||[1,1,1]))}
 PARTS[part.name]=[k0,op.length/3-k0]}
const F=(a,n)=>new THREE.Float32BufferAttribute(a,n),A5=['position','normal','uv','skinIndex','skinWeight'],COL=!!CFG.lods;
if(COL)A5.push('color');
const geo=(a,b)=>{const m=new THREE.BufferGeometry();[[op,3],[on,3],[ou,2],[os,4],[ow,4],[oc,3]].forEach(([A,n],i)=>A5[i]&&m.setAttribute(A5[i],F(A.slice(a*n,b*n),n)));return mergeVertices(m,1e-4)},tri=q=>q.index.count/3,lods=[];
if(!CFG.lods){const m=geo(0,op.length/3);lods.push(m);
 // the soldier: far level = collapsed copy, skinning from the nearest full-detail vertex
 const s=new THREE.BufferGeometry();for(const a of A5.slice(0,3))s.setAttribute(a,m.attributes[a].clone());s.setIndex(m.index.clone());let r=new SimplifyModifier().modify(s,Math.floor(m.attributes.position.count*.72));if(!r.index)r=mergeVertices(r);const a=m.attributes.position.array,p=r.attributes.position,I=[],Q=[];for(let i=0;i<p.count;i++){let b=0,bd=9;for(let k=0;k<a.length;k+=3){const d=(a[k]-p.getX(i))**2+(a[k+1]-p.getY(i))**2+(a[k+2]-p.getZ(i))**2;if(d<bd){bd=d;b=k/3}}for(let k=0;k<4;k++){I.push(m.attributes.skinIndex.getComponent(b,k));Q.push(m.attributes.skinWeight.getComponent(b,k))}}r.setAttribute('skinIndex',F(I,4));r.setAttribute('skinWeight',F(Q,4));lods.push(r)}
else{const{MeshoptSimplifier:MS}=await import('meshoptimizer');await MS.ready;const full=Object.entries(PARTS).map(([n,[a,c]])=>[n,geo(a,a+c)]);
 // every part by itself with its open edges locked, so any selection of parts closes at every distance
 for(const keep of CFG.lods){const L={p:[],n:[],u:[],i:[],w:[],x:[],c:[],parts:{}};for(const[n,q]of full){const at=q.attributes,vc=at.position.count,ix=new Uint32Array(q.index.array),k=(CFG.parts.find(p=>p.name===n).keep||1)*keep;let use=ix;
   if(keep<1){const at2=new Float32Array(vc*5);for(let i=0;i<vc;i++)at2.set([at.normal.getX(i),at.normal.getY(i),at.normal.getZ(i),at.uv.getX(i)*2,at.uv.getY(i)*2],i*5);[use]=MS.simplifyWithAttributes(ix,new Float32Array(at.position.array),3,at2,5,[.25,.25,.25,.6,.6],null,Math.floor(ix.length*Math.min(1,k)/3)*3,keep<.3?.05:.02,['LockBorder'])}
   const re=new Map(),i0=L.i.length;for(const v of use){let r=re.get(v);if(r===undefined){r=L.p.length/3;re.set(v,r);const G=(a,o,m)=>{for(let c=0;c<m;c++)o.push(at[a].getComponent(v,c))};G('position',L.p,3);G('normal',L.n,3);G('uv',L.u,2);G('skinIndex',L.x,4);G('skinWeight',L.w,4);G('color',L.c,3)}L.i.push(r)}L.parts[n]=[i0,use.length]}
  const m=new THREE.BufferGeometry();[[L.p,3],[L.n,3],[L.u,2],[L.x,4],[L.w,4],[L.c,3]].forEach(([A,n],i)=>m.setAttribute(A5[i],F(A,n)));m.setIndex(L.i);m.userData.parts=L.parts;lods.push(m)}}
for(const q of lods)if(q.attributes.position.count>65535)throw Error('more than 65535 vertices: split the body');
const H=JSON.stringify({lods:lods.map(q=>({verts:q.attributes.position.count,tris:tri(q),parts:q.userData.parts})),shX:CFG.lods?+shX.toFixed(4):undefined,color:COL||undefined}),hb=Buffer.from(H.padEnd(Math.ceil(H.length/4)*4)),L4=Buffer.alloc(4);L4.writeUInt32LE(hb.length);const parts=[L4,hb],raw=a=>{const q=Buffer.from(a.buffer,a.byteOffset,a.byteLength);parts.push(q);if(q.length%4)parts.push(Buffer.alloc(4-q.length%4))};
for(const q of lods){const a=q.attributes,n=a.position.count,N8=new Int8Array(n*4),W8=new Uint8Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<3;k++)N8[i*4+k]=Math.round(a.normal.getComponent(i,k)*127);let s=0;for(let k=1;k<4;k++)s+=W8[i*4+k]=Math.round(a.skinWeight.getComponent(i,k)*255);W8[i*4]=255-s}raw(new Float32Array(a.position.array));raw(N8);raw(new Float32Array(a.uv.array));raw(new Uint8Array(a.skinIndex.array));raw(W8);if(COL){const C8=new Uint8Array(n*4);for(let i=0;i<n;i++)for(let k=0;k<3;k++)C8[i*4+k]=Math.round(Math.min(1,a.color.getComponent(i,k))*255);raw(C8)}raw(new Uint16Array(q.index.array))}
const out=root+'/assets/people/'+name+'.bin';fs.writeFileSync(out,Buffer.concat(parts));console.log(H,(fs.statSync(out).size/1024|0)+' KB');
