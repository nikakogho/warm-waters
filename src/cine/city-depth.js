// The city skyline and playable streets overlap in world space. Keep the
// far camera's precision for its own hills, then compare both in metres.
// Borrow the composition target before COMP writes it; no persistent copy.
import * as THREE from 'three';
import {pass,LIN,target} from './fsq.js';

export function cityDepth(scratch){
 // High keeps reflections in the last composition texture (no TAA).
 // Preserve it with a single half-float channel only on that preset.
 const spare=target({format:THREE.RedFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
 const nf={value:new THREE.Vector2()};
 const read=pass('uniform sampler2D src;'+LIN+
  'void main(){gl_FragColor=vec4(lin(texture2D(src,vUv).x));}',{src:{value:null},nf});
 const write=pass(`uniform sampler2D src;uniform vec2 nf;
 void main(){
  float z=texture2D(src,vUv).r;
  // Let live street geometry win where proxy foundations meet the
  // playable terrain. Never drag a skyline surface into arm's reach.
  z=max(80.,z+max(2.,z*.004));
  gl_FragDepth=clamp((1.-nf.x/z)/(1.-nf.x/nf.y),0.,1.);
  gl_FragColor=vec4(0.);
 }`,{src:{value:scratch.texture},nf});
 Object.assign(write.m,{depthTest:true,depthWrite:true,depthFunc:THREE.AlwaysDepth,colorWrite:false});
 const draw=(R,target,far,cam,high)=>{
  const copy=high?spare:scratch;
  if(high)spare.setSize(target.width,target.height);
  write.u.src.value=copy.texture;
  read.u.src.value=target.depthTexture;
  nf.value.set(far.near,far.far);read.render(R,copy);
  nf.value.set(cam.near,cam.far);write.render(R,target)
 }
 draw.release=()=>spare.dispose();
 return draw
}
