// node tools/people/mesh.mjs <facial.fbx> <out.bin> <atlas json>  Fits a Rocketbox character to our skeleton (src/actors/bones.js) in our rest pose.
// Source vertices are re-skinned: every source bone gets a map from its bind pose to our rest pose, then the weights are renamed to our bones.
// Output: uint32 header length, JSON header {lods:[{verts,tris}]}, then per level position f32x3, normal i8x4, uv f32x2, skinIndex u8x4, skinWeight u8x4, index u16.
import fs from 'fs';import * as THREE from 'three';
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}})};globalThis.window=globalThis.self=globalThis;
const {FBXLoader}=await import('three/examples/jsm/loaders/FBXLoader.js'),{SimplifyModifier}=await import('three/examples/jsm/modifiers/SimplifyModifier.js'),{mergeVertices}=await import('three/examples/jsm/utils/BufferGeometryUtils.js');
const {B,RX}=await import('../../src/actors/bones.js');const[src,out,atlasArg]=process.argv.slice(2),ATLAS=JSON.parse(atlasArg);
const V=(x,y,z)=>new THREE.Vector3(x,y,z),b=fs.readFileSync(src),o=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
let mesh;o.traverse(m=>{if(m.isSkinnedMesh)mesh=m});const bones=mesh.skeleton.bones,P={};
// bind-pose joints from the inverse bind matrices, in the mesh's own space, then to world
const FLIP=new THREE.Matrix4().makeRotationY(Math.PI),W=FLIP.clone().multiply(mesh.bindMatrix),bindW=FLIP; // it faces +z, we face -z
bones.forEach((q,i)=>{P[q.name.replace('Bip01_','')]??=new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert()).applyMatrix4(bindW)});
const J=n=>V(RX[B[n]*3],RX[B[n]*3+1],RX[B[n]*3+2]);let g=mesh.geometry,pos=g.attributes.position;const box=new THREE.Box3();for(let i=0,p=V(0,0,0);i<pos.count;i++)box.expandByPoint(p.fromBufferAttribute(pos,i).applyMatrix4(W));
const eye=P.LEye.y-box.min.y,G=1.668/eye;for(const k in P){P[k].y-=box.min.y;P[k].multiplyScalar(G)}
console.log('eye',eye.toFixed(3),'scale',G.toFixed(5));for(const k of['Pelvis','Spine','Spine1','Spine2','Neck','Head','LEye','R_Clavicle','R_UpperArm','R_Forearm','R_Hand','R_Finger2','R_Thigh','R_Calf','R_Foot','R_Toe0'])console.log(k,P[k].toArray().map(v=>v.toFixed(3)).join(' '));
// torso: source is upright already; heights go through anchors, depth shifts so the neck and hips sit on our joints
const lerpT=(T,y)=>{let i=0;while(i<T.length-2&&y>T[i+1][0])i++;const[a,A]=T[i],[c,C]=T[i+1];return A+(C-A)*(y-a)/(c-a)};
const hipY=P.R_Thigh.y,HY=[[0,0],[hipY,.93],[P.Neck.y,1.475],[P.LEye.y,1.668],[P.LEye.y+1,2.668]],HZ=[[0,0-P.Pelvis.z],[P.Pelvis.y,-P.Pelvis.z],[P.Neck.y,.018-P.Neck.z],[P.LEye.y,-.067-P.LEye.z],[3,-.067-P.LEye.z]];
const torso=p=>V(p.x,lerpT(HY,p.y),p.z+lerpT(HZ,p.y));
const qd=(a,c)=>new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(),c.clone().normalize());
const seg=(a,c,A,C)=>{const d=c.clone().sub(a),D=C.clone().sub(A),k=D.length()/d.length(),n=d.clone().normalize(),q=qd(d,D);const f=p=>{const r=p.clone().sub(a),u=r.dot(n);r.addScaledVector(n,u*(k-1));return r.applyQuaternion(q).add(A)};f.q=q;f.k=k;return f};
const id=new THREE.Quaternion(),maps={},ren={};torso.q=id;const put=(n,f,w)=>{maps[n]=f;ren[n]=w};
for(const n of Object.keys(P))put(n,torso,[[B.head,1]]);put('Bip01',torso,[[B.hips,1]]);put('Pelvis',torso,[[B.hips,1]]);put('Spine',torso,[[B.spine,.7],[B.hips,.3]]);put('Spine1',torso,[[B.spine,.4],[B.chest,.6]]);put('Spine2',torso,[[B.chest,1]]);put('Neck',torso,[[B.neck,1]]);
for(const n of['MJaw','MBottomLip','MTongue','LMouthBottom','RMouthBottom'])put(n,torso,[[B.jaw,1]]);
for(const s of['R','L']){const q=n=>P[s+'_'+n],j=n=>J(n+s);put(s+'_Clavicle',torso,[[B['clav'+s],1]]);
 const up=seg(q('UpperArm'),q('Forearm'),j('arm'),j('fore')),fo=seg(q('Forearm'),q('Hand'),j('fore'),j('hand')),hd=q('Finger2').clone().sub(q('Hand')),hq=qd(hd,V(0,-1,0)),ha=p=>p.clone().sub(q('Hand')).applyQuaternion(hq).add(j('hand'));ha.q=hq;
 put(s+'_UpperArm',up,[[B['arm'+s],1]]);put(s+'_Forearm',fo,[[B['fore'+s],1]]);put(s+'_Hand',ha,[[B['hand'+s],1]]);for(let f=0;f<5;f++)for(const e of['','1','2'])put(s+'_Finger'+f+e,ha,[[B[(f?(e?'fb':'fa'):'th')+s],1]]);
 const th=seg(q('Thigh'),q('Calf'),j('thigh'),j('shin')),ca=seg(q('Calf'),q('Foot'),j('shin'),j('foot')),ky=.09/q('Foot').y,ft=p=>V(j('foot').x+p.x-q('Foot').x,p.y*ky,j('foot').z+p.z-q('Foot').z);ft.q=id;put(s+'_Thigh',th,[[B['thigh'+s],1]]);put(s+'_Calf',ca,[[B['shin'+s],1]]);put(s+'_Foot',ft,[[B['foot'+s],1]]);put(s+'_Toe0',ft,[[B['toe'+s],1]]);
 console.log(s,'upper',up.k.toFixed(2),'fore',fo.k.toFixed(2),'thigh',th.k.toFixed(2),'shin',ca.k.toFixed(2),'ankle',ky.toFixed(2),'shoulder gap',torso(q('UpperArm')).distanceTo(j('arm')).toFixed(3))}
const names=bones.map(q=>q.name.replace('Bip01_','')),nor=g.attributes.normal,uv=g.attributes.uv,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,mats=[].concat(mesh.material),NM=new THREE.Matrix3().getNormalMatrix(W),op=[],on=[],ou=[],os=[],ow=[];
const groups=g.groups.length?g.groups:[{start:0,count:pos.count,materialIndex:0}];
for(const gr of groups){const at=Object.entries(ATLAS).find(([k])=>mats[gr.materialIndex].name.includes(k));if(!at)continue;const[ax,ay,aw,ah]=at[1];
 for(let i=gr.start;i<gr.start+gr.count;i++){const p=V(0,0,0).fromBufferAttribute(pos,i).applyMatrix4(W);p.y-=box.min.y;p.multiplyScalar(G);const n=V(0,0,0).fromBufferAttribute(nor,i).applyMatrix3(NM).normalize(),P2=V(0,0,0),N2=V(0,0,0),w={};let T=0;for(let k=0;k<4;k++){const a=sw.getComponent(i,k);if(a>0)T+=a}
  for(let k=0;k<4;k++){const a=sw.getComponent(i,k)/T;if(!(a>0))continue;const nm=names[si.getComponent(i,k)],f=maps[nm];P2.addScaledVector(f(p),a);N2.addScaledVector(n.clone().applyQuaternion(f.q),a);for(const[bn,x]of ren[nm])w[bn]=(w[bn]||0)+a*x}
  const L=Object.entries(w).sort((x,y)=>y[1]-x[1]).slice(0,4),S=L.reduce((x,y)=>x+y[1],0);while(L.length<4)L.push([0,0]);op.push(P2.x,P2.y,P2.z);N2.normalize();on.push(N2.x,N2.y,N2.z);const f=x=>x-Math.floor(x);let u=uv.getX(i),v=uv.getY(i);if(u<-.001||u>1.001)u=f(u);if(v<-.001||v>1.001)v=f(v);ou.push(ax+u*aw,ay+v*ah);os.push(...L.map(x=>+x[0]));ow.push(...L.map(x=>x[1]/S))}}
let m=new THREE.BufferGeometry();const F=(a,n)=>new THREE.Float32BufferAttribute(a,n);m.setAttribute('position',F(op,3));m.setAttribute('normal',F(on,3));m.setAttribute('uv',F(ou,2));m.setAttribute('skinIndex',F(os,4));m.setAttribute('skinWeight',F(ow,4));m=mergeVertices(m,1e-4);
const tri=q=>q.index.count/3,lods=[m];
// far level: collapse a copy, then take the skinning from the nearest full-detail vertex
{const s=new THREE.BufferGeometry();for(const a of['position','normal','uv'])s.setAttribute(a,m.attributes[a].clone());s.setIndex(m.index.clone());let r=new SimplifyModifier().modify(s,Math.floor(m.attributes.position.count*.72));if(!r.index)r=mergeVertices(r);const a=m.attributes.position.array,p=r.attributes.position,I=[],Q=[];for(let i=0;i<p.count;i++){let b=0,bd=9;for(let k=0;k<a.length;k+=3){const d=(a[k]-p.getX(i))**2+(a[k+1]-p.getY(i))**2+(a[k+2]-p.getZ(i))**2;if(d<bd){bd=d;b=k/3}}for(let k=0;k<4;k++){I.push(m.attributes.skinIndex.getComponent(b,k));Q.push(m.attributes.skinWeight.getComponent(b,k))}}r.setAttribute('skinIndex',F(I,4));r.setAttribute('skinWeight',F(Q,4));lods.push(r)}
const H=JSON.stringify({lods:lods.map(q=>({verts:q.attributes.position.count,tris:tri(q)}))}),hb=Buffer.from(H.padEnd(Math.ceil(H.length/4)*4)),L=Buffer.alloc(4);L.writeUInt32LE(hb.length);const parts=[L,hb],raw=a=>{const q=Buffer.from(a.buffer,a.byteOffset,a.byteLength);parts.push(q);if(q.length%4)parts.push(Buffer.alloc(4-q.length%4))};
for(const q of lods){const a=q.attributes,n=a.position.count,N8=new Int8Array(n*4),W8=new Uint8Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<3;k++)N8[i*4+k]=Math.round(a.normal.getComponent(i,k)*127);let s=0;for(let k=1;k<4;k++)s+=W8[i*4+k]=Math.round(a.skinWeight.getComponent(i,k)*255);W8[i*4]=255-s}raw(new Float32Array(a.position.array));raw(N8);raw(new Float32Array(a.uv.array));raw(new Uint8Array(a.skinIndex.array));raw(W8);raw(new Uint16Array(q.index.array))}
fs.writeFileSync(out,Buffer.concat(parts));m.computeBoundingBox();console.log(H,(fs.statSync(out).size/1024|0)+' KB','box',m.boundingBox.min.toArray().map(v=>v.toFixed(2)),m.boundingBox.max.toArray().map(v=>v.toFixed(2)));
