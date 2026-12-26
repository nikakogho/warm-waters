// Tiny full-screen pass helper shared by the post effects.
import * as THREE from 'three';
const G=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),C=new THREE.Camera();
export const target=(o={})=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false,...o});
export function pass(fs,uniforms={},defines={}){const m=new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;\n'+fs,defines,depthTest:false,depthWrite:false,toneMapped:false});m.uniforms=uniforms;
 const q=new THREE.Mesh(G,m);q.frustumCulled=false;return{u:uniforms,m,render(R,rt){const a=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(rt);R.render(q,C);R.shadowMap.autoUpdate=a},dispose(){m.dispose()}}}
// scene depth -> metres. The view model lives in window depth < .04.
export const LIN=`uniform vec2 nf;float lin(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}`;
