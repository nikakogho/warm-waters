import {outfitFor,dressedBody} from './wardrobe.js';
import {apparentScale,infantryDetail} from './detail.js';
// Actors: skinned procedural people. See docs/CONTRACT.md for the interface; extras are listed in README-style comments below.
//  spawn(type,{look,variant,seat}) -> actor. play(): idle aim lower fire reload hit alert point salute sit stand surrender takedown throw talk cheer
//  toast valve flag wave panic bound. play('hit',{dir,part}) reacts by direction. play('aim') raises the gun, aimAt(p) turns head+torso to p.
import * as THREE from 'three';
import {Kit,charMaterial} from './kit.js';import {bindScans} from './cloth.js';import {resolved as resolve,resetSerial,heavyChestPlate,heavyHelmet} from './types.js';import {B,NB,RX} from './bones.js';import {Rig} from './rig.js';import {Ragdoll} from './ragdoll.js';import {rot} from './vmath.js';import {loadPeople,hasBody,bodyMaterials,withBody,shoulders} from './people.js';
import {GUN,gun,combatKnife} from './guns.js';
import {createArmorDrops} from './armor-drop.js';
import {missions} from '../missions/index.js';
const geoCache=new Map();
const geometry=(key,spec,lod)=>{const k=key+'|'+lod;let g=geoCache.get(k);if(!g){const kit=new Kit({lod}),b=hasBody(spec.body);(b?spec.extras:spec.build)(kit);g=kit.build();if(b)g=withBody(g,spec.body,lod);g.userData.spec=spec;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.95,0),1.5);g.boundingBox=new THREE.Box3(new THREE.Vector3(-1.2,-.3,-1.2),new THREE.Vector3(1.2,2.2,1.2));geoCache.set(k,g)}return g};
class Palette extends THREE.Skeleton{constructor(){const b=new Array(NB).fill(null).map(()=>null);super(b,b.map(()=>new THREE.Matrix4()));this.dirty=true;this.computeBoneTexture()}update(){if(this.dirty){this.boneTexture.needsUpdate=true;this.dirty=false}}}
export async function create(ctx){
 // only the bodies that the missions of this map need (`people` in src/missions); the page reloads for another map
 const M=ctx.gym||/[?&](gym|allpeople)/.test(location.search)?[]:missions.filter(m=>ctx.world?.MAP?.city?['baths','stairs'].includes(m.id):m.map===ctx.mission?.map);await loadPeople(M.length&&M.every(m=>m.people)?[...new Set(M.flatMap(m=>m.people))]:undefined);const matFor=(s,key,outfit)=>hasBody(s.body)?[mat,...bodyMaterials(dressedBody(s.body,key,outfit),s.skin||0)]:mat;
 bindScans(ctx.mats);const mat=charMaterial(),actors=new Set(),armorDrops=createArmorDrops(ctx),pieceCache=new Map(),tmp=new THREE.Vector3(),down=new THREE.Vector3(0,-1,0),org=new THREE.Vector3(),camP=new THREE.Vector3(),sphere=new THREE.Sphere(),frustum=new THREE.Frustum(),pm=new THREE.Matrix4(),t4=new Float32Array(4),bq=new THREE.Quaternion(),bm=new THREE.Matrix4(),am=new THREE.Matrix4();let frame=0,warmG=null,warmN=0;
 const cachedPiece=(id,fn,b)=>{let g=pieceCache.get(id);if(!g){const k=new Kit({lod:0});fn(k);g=k.build({ao:false});g.translate(-RX[b*3],-RX[b*3+1],-RX[b*3+2]);pieceCache.set(id,g)}const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;m.raycast=()=>{};return m};
 const ground=(x,y,z)=>{const h=ctx.physics.raycast(org.set(x,y+.55,z),down,1.2);return h&&h.normal.y>.5?h.point.y:y};
 // see-through silhouette: only where something nearer hides the person (GREATER depth), drawn before the actors themselves
 const sils=new Map(),silMat=c=>{const k=new THREE.Color(c).getHex();let m=sils.get(k);if(!m){m=new THREE.MeshBasicMaterial({color:k,depthTest:true,depthWrite:false,depthFunc:THREE.GreaterDepth,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,opacity:.62,fog:false,toneMapped:false});
   m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vNv;varying vec3 vVv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 objectNormal=normal;').replace('#include <skinning_vertex>','#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>').replace('#include <fog_vertex>','#include <fog_vertex>\nvNv=normalize(normalMatrix*objectNormal);vVv=normalize(-mvPosition.xyz);');s.vertexShader=s.vertexShader.replace(/#if defined \( USE_ENVMAP \) \|\| defined \( USE_SKINNING \)[\s\S]*?#endif/,'#include <skinbase_vertex>').replace('#include <skinbase_vertex>\n#include <skinnormal_vertex>','#include <skinnormal_vertex>');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vNv;varying vec3 vVv;').replace('#include <opaque_fragment>','#include <opaque_fragment>\nfloat rim=1.-abs(dot(normalize(vNv),normalize(vVv)));gl_FragColor=vec4(outgoingLight*(.65+rim*1.1),mix(.28,.95,smoothstep(.25,.85,rim)));')};
   sils.set(k,m)}return m};
 class Actor{
  constructor(type,opts){const{key,spec}=resolve(type,opts);this.type=type;this.key=key;this.spec=spec;this.outfit=outfitFor(key,opts);this.scale=spec.scale||1;this.root=new THREE.Group();this.root.name='actor:'+key;this.root.rotation.order='YXZ';this.pal=new Palette();if(hasBody(spec.body))spec.shX=shoulders(spec.body)??spec.shX;spec.officer=key.startsWith('officer')||/^named_(belsky|lyutov|sedov|vetrov|ostrovoy)$/.test(key);
   this.rig=new Rig(spec,this.pal.boneMatrices,key.startsWith('civilian'));this.rig.seat=opts?.seat;this.lod=1;this.geos=[null,null,null];this.mesh=new THREE.SkinnedMesh(this.geo(1),matFor(spec,key,this.outfit));const m=this.mesh;m.bindMode=THREE.DetachedBindMode;m.bind(this.pal,new THREE.Matrix4());m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.95,0),1.45);m.boundingBox=this.geo(1).boundingBox;m.castShadow=true;m.receiveShadow=true;m.renderOrder=1;m.scale.setScalar(this.scale);m.raycast=()=>{};
   this.root.add(m);ctx.scene.add(this.root);this.dead=false;this.skip=0;this.acc=0;this.t=0;const hv=key.startsWith('heavy'),r=hv?1.3:1;
   const Z=(part,r)=>({part,a:new THREE.Vector3(),b:new THREE.Vector3(),r}),s=this.scale;this.zones=[{part:'head',c:new THREE.Vector3(),r:(hv?.145:.128)*s},Z('body',.20*s*r),Z('body',.175*s*r),Z('legs',.095*s*r),Z('legs',.095*s*r),Z('legs',.07*s*r),Z('legs',.07*s*r),Z('arms',.065*s*r),Z('arms',.065*s*r),Z('arms',.055*s*r),Z('arms',.055*s*r)];actors.add(this);this.rig.dt=0;this.rig.snap=true;this.posed=false;
   this.sidearm=null;this.armorPieces=null;
   if(hv){
    const chest=cachedPiece('heavy-chest',heavyChestPlate,B.chest),helmet=cachedPiece('heavy-helmet',heavyHelmet,B.head);
    chest.name='heavy-chest-plate';helmet.name='heavy-altyn-helmet';
    ctx.scene.add(chest,helmet);
    this.armorPieces={chest:{mesh:chest,bone:B.chest,intact:true,radius:.11},helmet:{mesh:helmet,bone:B.head,intact:true,radius:.14}};
    this.syncAttachments()
   }}
  syncAttachments(){
   const vis=this.root.visible;
   if(this.armorPieces){
    for(const k of ['chest','helmet']){
     const p=this.armorPieces[k];
     if(!p||!p.intact)continue;
     this.bone(p.bone,am).decompose(p.mesh.position,p.mesh.quaternion,p.mesh.scale);
     p.mesh.visible=vis
    }
   }
   if(this.sidearm?.mesh){
    this.bone(this.sidearm.bone,am).decompose(this.sidearm.mesh.position,this.sidearm.mesh.quaternion,this.sidearm.mesh.scale);
    this.sidearm.mesh.visible=vis
   }
  }
  detachArmor(part,dir){
   const p=this.armorPieces?.[part];
   if(!p||!p.intact)return false;
   this.pose();
   this.bone(p.bone,am).decompose(p.mesh.position,p.mesh.quaternion,p.mesh.scale);
   p.intact=false;
   const d=dir?.isVector3?dir.clone().setY(0):new THREE.Vector3(Math.sin(this.root.rotation.y),0,Math.cos(this.root.rotation.y));
   if(d.lengthSq()<.01)d.set(0,0,1);else d.normalize();
   const sideX=-d.z,sideZ=d.x,jitter=(Math.random()-.5)*1.4;
   const vel=part==='helmet'
    ?new THREE.Vector3(d.x*2.2+sideX*jitter,2.6+Math.random()*.7,d.z*2.2+sideZ*jitter)
    :new THREE.Vector3(-d.x*1.5+sideX*jitter,1.1+Math.random()*.5,-d.z*1.5+sideZ*jitter);
   const angVel=part==='helmet'
    ?new THREE.Vector3((Math.random()-.5)*14,(Math.random()-.5)*10,(Math.random()-.5)*14)
    :new THREE.Vector3(6+Math.random()*5,(Math.random()-.5)*9,(Math.random()-.5)*8);
   armorDrops.drop(p.mesh,{vel,angVel,radius:p.radius,sound:'impact_metal',pitch:part==='helmet'?1.25:.85});
   return true
  }
  syncArmor(hasChest,hasHelmet){
   if(!this.armorPieces)return;
   for(const [k,want] of [['chest',hasChest],['helmet',hasHelmet]]){
    const p=this.armorPieces[k];
    if(!p)continue;
    if(!want&&p.intact){p.intact=false;p.mesh.visible=false;p.mesh.removeFromParent()}
    else if(want&&!p.intact){p.intact=true;if(p.mesh.parent!==ctx.scene)ctx.scene.add(p.mesh);p.mesh.visible=this.root.visible}
   }
   this.syncAttachments()
  }
  setSidearm(kind){
   if(this.sidearm?.mesh){this.sidearm.mesh.removeFromParent();this.sidearm=null}
   if(kind==='pistol'){
    const mesh=cachedPiece('sidearm-pistol',k=>gun(k,'pistol'),B.weapon);
    mesh.name='sidearm-pistol';ctx.scene.add(mesh);
    this.rig.gun=GUN.pistol;this.rig.armed=true;this.rig.hold='pistol';this.rig.sniper=false;
    this.rig.gunGone=true;this.rig.weaponVis=true;
    this.sidearm={kind:'pistol',mesh,bone:B.weapon};
    this.syncAttachments()
   }else if(kind==='knife'){
    const mesh=cachedPiece('sidearm-knife',combatKnife,B.weapon);
    mesh.name='sidearm-knife';ctx.scene.add(mesh);
    this.rig.gun=null;this.rig.armed=false;this.rig.hold=null;this.rig.sniper=false;
    this.rig.gunGone=true;this.rig.weaponVis=false;
    this.sidearm={kind:'knife',mesh,bone:B.handR};
    this.syncAttachments()
   }else{
    this.rig.gun=this.spec.gun?GUN[this.spec.gun]:null;this.rig.armed=!!this.spec.gun;
    this.rig.hold=this.rig.gun?.hold;this.rig.sniper=this.spec.gun==='long';
    this.rig.gunGone=false;this.rig.weaponVis=true
   }
  }
  dropSidearm(){
   if(!this.sidearm?.mesh)return;
   const s=this.sidearm;this.sidearm=null;
   this.bone(s.bone,am).decompose(s.mesh.position,s.mesh.quaternion,s.mesh.scale);
   armorDrops.drop(s.mesh,{vel:new THREE.Vector3((Math.random()-.5)*1.4,1.2,(Math.random()-.5)*1.4),radius:.05,sound:'impact_metal',pitch:1.4})
  }
  geo(l){return this.geos[l]||(this.geos[l]=geometry(this.key,this.spec,l))}
  pose(){if(!this.posed&&!this.dead){this.rig.dt=0;this.rig.snap=true;this.rig.update(0,this.root,ground,true);this.pal.dirty=true;this.posed=true;this.syncAttachments()}}
  setOutfit(outfit){
   if(this.outfit==null||this.outfit===outfit||!Number.isInteger(outfit)||outfit<0||outfit>9)return;
   this.outfit=outfit;
   this.mesh.material=matFor(this.spec,this.key,outfit)
  }
  setMove(f=0,s=0,c=false){this.rig.vf=f||0;this.rig.vs=s||0;this.rig.crouch=!!c}
  play(name,o){if(this.dead||!name)return;this.rig.play(name,name==='hit'&&o?{...o,yaw:this.root.rotation.y}:o)}
  aimAt(p){this.rig.target=p?(this.aim??=new THREE.Vector3()).copy(p):null}
  // bone-local point -> world
  world(b,x,y,z,out){const r=this.rig,q=r.X;rot(t4,0,r.Q,b*4,x,y,z);out.set(t4[0]+q[b*3],t4[1]+q[b*3+1],t4[2]+q[b*3+2]).multiplyScalar(this.scale);const R=this.root;if(R.rotation.x||R.rotation.z||R.parent!==ctx.scene||R.scale.x!==1){R.updateWorldMatrix(true,false);return out.applyMatrix4(R.matrixWorld)}
   const S=Math.sin(R.rotation.y),C=Math.cos(R.rotation.y),X=out.x,Z=out.z;out.x=X*C+Z*S+R.position.x;out.z=-X*S+Z*C+R.position.z;out.y+=R.position.y;return out}
  // world transform of a bone: put things in a hand or on a head with it. Local space = rest pose around that joint
  bone(b,out=new THREE.Matrix4()){const q=this.rig.Q,r=this.root;this.pose();out.makeRotationFromQuaternion(bq.set(q[b*4],q[b*4+1],q[b*4+2],q[b*4+3]));out.setPosition(this.rig.X[b*3],this.rig.X[b*3+1],this.rig.X[b*3+2]);r.updateWorldMatrix(true,false);return out.premultiply(bm.makeScale(this.scale,this.scale,this.scale)).premultiply(r.matrixWorld)}
  muzzle(out=new THREE.Vector3()){this.pose();const g=this.rig.gun;return g&&this.rig.weaponVis?this.world(B.weapon,g.muzzle[0],g.muzzle[1],g.muzzle[2],out):this.world(B.chest,.1,.1,-.4,out)}
  head(out=new THREE.Vector3()){this.pose();return this.world(B.head,0,.095,-.01,out)}
  hand(left=false,out=new THREE.Vector3()){this.pose();return this.world(left?B.handL:B.handR,0,-.08,0,out)}
  hitZones(){this.pose();const z=this.zones,w=(i,k,b,x=0,y=0,q=0)=>this.world(b,x,y,q,z[i][k]);w(0,'c',B.head,0,.10,-.005);w(1,'a',B.hips,0,-.02,0);w(1,'b',B.chest,0,.03,0);w(2,'a',B.chest,-.07,.10,0);w(2,'b',B.chest,.07,.10,0);
   w(3,'a',B.thighR);w(3,'b',B.shinR);w(4,'a',B.thighL);w(4,'b',B.shinL);w(5,'a',B.shinR);w(5,'b',B.footR,0,-.02,-.03);w(6,'a',B.shinL);w(6,'b',B.footL,0,-.02,-.03);w(7,'a',B.armR);w(7,'b',B.foreR);w(8,'a',B.armL);w(8,'b',B.foreL);w(9,'a',B.foreR);w(9,'b',B.handR,0,-.07,0);w(10,'a',B.foreL);w(10,'b',B.handL,0,-.07,0);return z}
  die(o={}){if(this.dead)return;this.pose();this.dropSidearm();this.dead=true;const d=o?.isVector3?{dir:o}:(o||{});this.rag=new Ragdoll(this,ctx.physics,d);this.mesh.boundingSphere.radius=2.6
   // Taken from behind: he is held upright with his hands at his throat until the knife is in, and only then falls.
   if(d.hold>0){this.grip={t:d.hold,d};this.rig.freeGun=false;this.rig.play('takedown')}}
  highlight(on){if(!on){if(this.sil){this.root.remove(this.sil);this.sil=null}return}const c=on===true?0xff5a2a:on;if(!this.sil){const s=this.sil=new THREE.SkinnedMesh(this.mesh.geometry,silMat(c));s.bindMode=THREE.DetachedBindMode;s.bind(this.pal,new THREE.Matrix4());s.boundingSphere=this.mesh.boundingSphere;s.boundingBox=this.mesh.boundingBox;s.scale.copy(this.mesh.scale);s.renderOrder=.5;s.castShadow=false;s.raycast=()=>{};this.root.add(s)}else this.sil.material=silMat(c)}
  setWeaponVisible(b){this.rig.weaponVis=!!b}
  dispose(){if(this.gone)return;this.gone=true;actors.delete(this);if(this.armorPieces)for(const p of Object.values(this.armorPieces))if(p?.intact)p.mesh.removeFromParent();if(this.sidearm?.mesh)this.sidearm.mesh.removeFromParent();this.sidearm=null;this.root.removeFromParent();this.pal.dispose()}
  update(dt,near){const r=this.root;if(!r.visible&&!this.dead){this.acc=0;this.syncAttachments();return}
   const wp=r.position,d=wp.distanceTo(camP)*near;sphere.center.copy(wp);sphere.center.y+=1;sphere.radius=2.4;const vis=frustum.intersectsSphere(sphere);this.vis=vis;
   const L=this.lod,want=infantryDetail(d,L);if(want!==L||this.fresh!==true){this.fresh=true;this.lod=want;this.mesh.geometry=this.geo(want)}if(this.sil)this.sil.geometry=this.geo(2);this.mesh.castShadow=wp.distanceTo(camP)<75;
   this.acc+=dt;const every=vis?(d<40?1:d<90?2:3):(d<12?2:4);if(this.posed&&(frame+this.skip)%every)return;const h=Math.min(this.acc,.12);this.acc=0;if(this.dead){if(this.grip){if((this.grip.t-=h)>0){this.rig.dt=h;this.rig.update(h,r,ground,d>40);this.afterPose?.(this,d);this.syncAttachments();this.pal.dirty=true;return}const o=this.grip.d;this.grip=null;if(!this.rag.held)this.rag.start(this,ctx.physics,o)}if(this.rag.update(h)){this.syncAttachments();this.pal.dirty=true}return}
   this.rig.dt=h;this.rig.update(h,r,ground,d>40);this.afterPose?.(this,d);this.syncAttachments();this.posed=true;this.pal.dirty=true}}
 let serial=0;
 const api={list:actors,material:mat,
  // Vehicle seats own their local transform and cadence. Reuse the same
  // warmed geometry and clothing as foot patrols, outside the AI actor list.
  seatedBody(type,variant,outfit){
   const {key,spec}=resolve(type,{variant}),pal=new Palette();
   if(hasBody(spec.body))spec.shX=shoulders(spec.body)??spec.shX;
   const geo=lod=>geometry(key,spec,lod),mesh=new THREE.SkinnedMesh(geo(1),matFor(spec,key,outfitFor(key,{variant,outfit})));
   mesh.bindMode=THREE.DetachedBindMode;mesh.bind(pal,new THREE.Matrix4());
   mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.75,0),1.25);
   mesh.boundingBox=mesh.geometry.boundingBox;mesh.castShadow=mesh.receiveShadow=true;mesh.renderOrder=1;
   const rig=new Rig(spec,pal.boneMatrices,key.startsWith('civilian'));
   rig.snap=true;mesh.scale.setScalar(rig.scale);
   return {mesh,rig,pal,key,geo}
  },
  // a loose thing made with the clothing kit, e.g. a cap that is taken off; authored in rest space, origin moved to joint `b`
  piece(fn,b=0){const k=new Kit({lod:0});fn(k);const g=k.build({ao:false});g.translate(-RX[b*3],-RX[b*3+1],-RX[b*3+2]);const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;return m},spawn(type='civilian',opts={}){const a=new Actor(type,opts||{});a.skip=serial++;return a},
  // build geometry ahead of time so the first spawn does not hitch
  init(){for(const[t,v]of[['rifleman',4],['heavy',1],['sniper',1],['officer',1],['captive',3],['hero',1]])for(let i=0;i<v;i++){const r=resolve(t,{variant:i});for(const l of t==='captive'||t==='hero'?[2,1]:[2,1,0]){geometry(r.key,r.spec,l)}}
   // the neighbours, on maps that load their bodies
   for(let i=0;i<6;i++){const r=resolve('civilian',{variant:i});if(hasBody(r.spec.body))for(const l of[2,1])geometry(r.key,r.spec,l)}
   // draw every prebuilt body once behind the loading screen, below ground: the first soldiers then appear without a freeze
   const g=new THREE.Group(),pal=new Palette();g.name='actor-warm';for(const[k,geo]of geoCache){const m=new THREE.SkinnedMesh(geo,geo.groups.length?matFor(geo.userData.spec):mat);m.bindMode=THREE.DetachedBindMode;m.bind(pal,new THREE.Matrix4());m.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1);m.boundingBox=geo.boundingBox;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.position.y=-60;g.add(m)}ctx.scene.add(g);warmG=g;warmN=3},
  reset(){resetSerial();armorDrops.reset()},
  get armorDrops(){return armorDrops},
  update(dt){frame++;if(warmG&&warmN--<=0){ctx.scene.remove(warmG);warmG=null}const c=ctx.camera;c.getWorldPosition(camP);const near=apparentScale(c);frustum.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse));for(const a of actors)a.update(dt,near);armorDrops.update(dt)}};
 return api}
