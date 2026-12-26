// Planar reflection of the backdrop (sky, hills, skyline) for the Mtkvari. Sampled by far-water and by any flat, smooth surface at river height.
import * as THREE from 'three';
import {uniforms} from './gi.js';
import {target} from './fsq.js';
export function createMirror(bg,Y=-12.6){const cam=new THREE.PerspectiveCamera(),rt=target({depthBuffer:true}),M=new THREE.Matrix4().set(1,0,0,0,0,-1,0,2*Y,0,0,1,0,0,0,0,1),P=new THREE.Plane(),q=new THREE.Vector4(),cp=new THREE.Vector4(),s=new THREE.Vector2();let water;
 uniforms.cinePlane.value=rt.texture;uniforms.cinePl.value.y=Y;
 return(R,far,k)=>{const U=uniforms.cinePl.value;water??=bg.getObjectByName('far-water');
  if(!k||far.position.y<Y+.3){U.x=0;return}R.getDrawingBufferSize(s);const w=Math.max(1,s.x*k|0),h=Math.max(1,s.y*k|0);if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
  cam.matrixAutoUpdate=false;cam.matrixWorldAutoUpdate=false;cam.matrixWorld.multiplyMatrices(M,far.matrixWorld);
  // mirrored view flips handedness; undo it by flipping clip-space x so face culling stays correct, then read the texture mirrored in x
  cam.matrixWorldInverse.copy(cam.matrixWorld).invert();cam.projectionMatrix.copy(far.projectionMatrix);const e=cam.projectionMatrix.elements;
  P.set(new THREE.Vector3(0,1,0),-Y+.4).applyMatrix4(cam.matrixWorldInverse);cp.set(P.normal.x,P.normal.y,P.normal.z,P.constant);q.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;
  e[0]=-e[0];e[8]=-e[8];cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  U.x=0;if(water)water.visible=false;R.setRenderTarget(rt);R.setClearColor(0,1);R.clear(true,true,true);R.render(bg,cam);if(water)water.visible=true;U.x=1}}
