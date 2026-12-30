// Cascaded shadow atlas: one DirectionalLight whose shadow renders 2-4 cascades into a 2x2 atlas (three's multi-viewport path, as point lights do).
import * as THREE from 'three';
import {scanIntersects} from '../world/scan-bounds.js';
import {uniforms} from './gi.js';
import {SUN} from './look.js';
const LightShadow=Object.getPrototypeOf(new THREE.DirectionalLight().shadow.constructor); // three does not export LightShadow
// Long, flat street cells can touch several cascade spheres while their
// actual walls miss the light volume. Only refine the immutable, world-space
// Batch geometry. Match the wind margin used by Batch.geometry.
const box=new THREE.Box3(),identity=new THREE.Matrix4();
class CasterFrustum extends THREE.Frustum{
 intersectsObject(m){
  if(!super.intersectsObject(m))return false;
  if(m.isInstancedMesh)return !m.matrixWorld.equals(identity)||scanIntersects(this,m);
  if(!m.parent?.isStaticMapLayer||!m.geometry.boundingBox||!m.matrixWorld.equals(identity))return true;
  return this.intersectsBox(box.copy(m.geometry.boundingBox).expandByScalar(.4))
 }
}
class CascadeShadow extends LightShadow{
 constructor(){super(new THREE.OrthographicCamera(-1,1,1,-1,.5,600));this._frustum=new CasterFrustum();this.isDirectionalLightShadow=true;this._frameExtents.set(2,2);this._viewports=[0,1,2,3].map(i=>new THREE.Vector4(i&1,i>>1,1,1));this._viewportCount=4;this.c=[0,1,2,3].map(()=>({p:new THREE.Vector3(),e:10}))}
 updateMatrices(light,vp=0){const q=this.c[vp],k=this.camera,M=uniforms.cineCSM.value[vp];k.left=k.bottom=-q.e;k.right=k.top=q.e;k.updateProjectionMatrix();k.position.copy(q.p).addScaledVector(SUN,300);k.up.set(0,1,0);k.lookAt(q.p);k.updateMatrixWorld();
  PV.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse);this._frustum.setFromProjectionMatrix(PV);M.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(PV);this.matrix.copy(M)}}
const PV=new THREE.Matrix4(),F=new THREE.Vector3(),R=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),SUN).normalize(),Up=new THREE.Vector3().crossVectors(SUN,R),P=new THREE.Vector3();
export function createCascades(sun){
 const sh=sun.shadow=new CascadeShadow();let n=4,size=0;
 return{shadow:sh,
  config(count,px){n=count;sh._viewportCount=n;uniforms.cineCN.value=n;if(size!==px){size=px;sh.mapSize.set(px,px);sh.map?.dispose();sh.map=null}},
  // splits by view distance; each cascade is a texel-snapped sphere so edges never crawl
  update(cam,far=240,near=.2){const t=Math.tan(cam.fov*Math.PI/360),k2=t*t*(1+cam.aspect*cam.aspect);cam.getWorldPosition(P);F.set(0,0,-1).transformDirection(cam.matrixWorld);let a=near;
   R.set(0,1,0).cross(SUN).normalize();Up.crossVectors(SUN,R);
   const first=Math.min(far*.5,8.5+near);
   for(let i=0;i<n;i++){const b=i===n-1?far:first*Math.pow(far/first,i/(n-1));
    // smallest sphere around the frustum slice, centred on the view axis
    let c=(a+b)*.5*(1+k2),r;if(c>b){c=b;r=b*Math.sqrt(k2)}else r=Math.sqrt((b-c)**2+b*b*k2);r=Math.ceil(r*4)/4;const q=sh.c[i],px=2*r/size;q.e=r;q.p.copy(P).addScaledVector(F,c);
    const u=Math.round(q.p.dot(R)/px)*px,v=Math.round(q.p.dot(Up)/px)*px,d=Math.round(q.p.dot(SUN)/8)*8;q.p.copy(R).multiplyScalar(u).addScaledVector(Up,v).addScaledVector(SUN,d);
    uniforms.cineCS.value[i].set(px,599.5,2*r,0);a=b*.96}},
  bind(){if(sh.map)uniforms.cineAtlas.value=sh.map.texture}}}
