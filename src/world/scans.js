// Scanned objects in the level. put() records an instance, finish() loads the scans, update() repacks instances by distance.
// One InstancedMesh per piece, material and detail level. Each shadow cascade tests its own volume, independent of the viewing camera.
import * as THREE from 'three';
import {packScanBounds} from './scan-bounds.js';
const K={low:.45,medium:.7,high:1,ultra:1.35};
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3(),C=new THREE.Color();
// ids that borrow another scan's shape: the cement bag is a sandbag once it wears burlap
const ALIAS={sandbag:'cement_bag'};
export class Scans{
 constructor(ctx){this.ctx=ctx;this.groups=new Map();this.sets=[];this.dirty=true;this.last=new THREE.Vector3(1e9,0,0);this.k=0;this.count=0;this.warm=3}
 // o: piece (part of the scan's node name), sy, rx, rz, tint, range (metres, overrides the size rule), shadow
 put(id,x,y,z,ry=0,s=1,o={}){const key=id+'|'+(o.piece||'');let g=this.groups.get(key);if(!g)this.groups.set(key,g={id,piece:o.piece||'',items:[],range:o.range,shadow:o.shadow});if(o.range)g.range=Math.max(g.range||0,o.range);
  M.compose(P.set(x,y,z),Q.setFromEuler(E.set(o.rx||0,ry,o.rz||0,'YXZ')),S.set(s,s*(o.sy||1),s));const self=this,it={x,y,z,s,m:M.toArray(),c:o.tint===undefined?null:C.set(o.tint).toArray(),on:true};// Keep all tufts near the player. Stagger the scan cutoff per plant, leaving
  // the painted base in the world so vegetation used as cover never disappears.
  if(id==='grass_medium_02')it.density=.45+.55*((Math.abs(Math.sin(x*37+z*13))*43758.54)%1);
  // Leaf sway in core/props.js displaces at most 0.165 local metres.
  g.padding=Math.max(g.padding||1,.18*Math.abs(s));
  g.items.push(it);this.count++;
  const y0=y;return{lift(h){it.y=y0+h;it.m[13]=y0+h;self.dirty=true},get visible(){return it.on},set visible(v){if(it.on!==!!v){it.on=!!v;self.dirty=true}}}}
 async finish(scene){
  // put() already registered every instance, switch and lift. The meshes
  // below are display-only and never contribute to the collision graph.
  if(this.ctx.simOnly)return;
  const ids=[...new Set([...this.groups.values()].map(g=>ALIAS[g.id]||g.id))],lib={};(await this.ctx.props.loadAll(ids)).forEach((p,i)=>lib[ids[i]]=p);
  for(const g of this.groups.values()){const p=lib[ALIAS[g.id]||g.id];if(!p){console.warn('scan missing',g.id);continue}const parts=p.parts.filter(q=>new RegExp(g.piece).test(q.name));if(!parts.length){console.warn('scan piece missing',g.id,g.piece);continue}
   const bb=new THREE.Box3();for(const q of parts)bb.union(q.lods[0].boundingBox||(q.lods[0].computeBoundingBox(),q.lods[0].boundingBox));const cx=g.piece?(bb.min.x+bb.max.x)/2:0,cz=g.piece?(bb.min.z+bb.max.z)/2:0,r=bb.getSize(P).length()/2,n=g.items.length;
   const meshes=[0,1,2].map(l=>parts.map(q=>{const geo=g.piece?q.lods[l].clone().translate(-cx,0,-cz):q.lods[l],m=new THREE.InstancedMesh(geo,g.id==='sandbag'?this.burlap(q.material):q.material,n);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(g.items.some(i=>i.c))m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);m.frustumCulled=false;m.matrixAutoUpdate=false;m.castShadow=g.shadow??(l<2?r>.22:r>.8||g.range>150);m.receiveShadow=true;m.visible=false;m.count=0;m.name='s:'+g.id+g.piece+l;scene.add(m);return m}));
   this.sets.push({g,r,meshes,range:g.range||Math.min(170,Math.max(26,r*110))})}
  this.dirty=true}
 burlap(src){if(this.bur)return this.bur;const m=this.bur=src.clone(),b=this.ctx.mats?.get('burlap');if(b){const t=b.albedo.clone();t.repeat.set(3.2,3.2);t.needsUpdate=true;m.map=t;m.roughnessMap=null;m.metalnessMap=null;m.metalness=0;m.roughness=.95}m.normalScale.setScalar(1.3);return m}
 update(){const c=this.ctx.camera,e=c.matrixWorld.elements,x=e[12],y=e[13],z=e[14],k=(K[this.ctx.settings.quality]||1)*Math.min(4,.767/Math.tan(c.fov*Math.PI/360));
  // first frames (still on the loading screen or menu): touch every mesh once, so nothing is uploaded mid-game
  if(this.warm>0){this.warm--;this.dirty=true;for(const s of this.sets)for(const l of s.meshes)for(const m of l){m.instanceMatrix.array.set(s.g.items[0].m,0);m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.needsUpdate=true;m.count=1;m.visible=true}return}
  if(!this.dirty&&Math.abs(k-this.k)<.04&&this.last.distanceToSquared(P.set(x,y,z))<1)return;this.dirty=false;this.k=k;this.last.set(x,y,z);
  for(const s of this.sets){const n=[0,0,0],a=s.meshes;for(const i of s.g.items){if(!i.on)continue;const d=Math.hypot(i.x-x,i.y-y,i.z-z)-s.r*i.s;if(d>s.range*(i.density??1)*Math.min(1.4,k))continue;
   // Scanned crowns have a large bounding sphere. Use the lower triangle
   // counts earlier than for solid props, still respecting binocular zoom.
   const q=d/(s.r*i.s*k)*(s.g.id==='jacaranda_tree'?1.65:s.g.id==='linden'?2.3:1),l=q<4?0:q<13?1:2,w=n[l]++;for(const m of a[l]){m.instanceMatrix.array.set(i.m,w*16);if(m.instanceColor)i.c?m.instanceColor.array.set(i.c,w*3):m.instanceColor.array.fill(1,w*3,w*3+3)}}
   for(let l=0;l<3;l++)for(const m of a[l]){m.count=n[l];m.visible=n[l]>0;if(n[l]){
    // The compacted instance range changes with every LOD swap, visibility
    // toggle and lift. Keep warm-up uncullable until the first true pack.
    packScanBounds(m,s.g.padding);
    m.frustumCulled=true;
    m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n[l]*16);m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}}}
 stats(){const o={instances:this.count,sets:this.sets.length,drawn:0,tris:0,calls:0};for(const s of this.sets)for(const l of s.meshes)for(const m of l)if(m.visible){o.calls++;o.drawn+=m.count;o.tris+=m.count*(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3}o.tris|=0;return o}}
