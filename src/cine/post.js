// Post: scene (backdrop + world, linear HDR) -> [weapon passes] -> CinePass: GTAO + volumetric light, TAA, depth of field, bloom,
// auto exposure, AgX grade. A target's alpha carries view depth in metres (0 = view model, -1 = backdrop).
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {Pass} from 'three/addons/postprocessing/Pass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {createAO} from './ao.js';
import {createShafts} from './shafts.js';
import {uniforms as GI} from './gi.js';
import {cityDepth} from './city-depth.js';
import {pass,target,LIN} from './fsq.js';
import {COMP,TAA,DOF,LUM,EXPO,FINAL} from './grade.js';
const V2=THREE.Vector2,v2=()=>({value:new V2()}),M4=()=>new THREE.Matrix4();
// pr pixel ratio cap; casc/shadow cascades and tile size; taps blocker,filter; ao [slices,steps]; vol steps; ssr [steps,distance]
export const QUALITY={
 low:{pr:.8,samples:0,bloom:false,casc:2,shadow:1024,dist:70,taps:[3,4],ssr:[0,0],aa:1},
 medium:{pr:1,samples:2,bloom:true,casc:3,shadow:1024,dist:120,taps:[4,7],ao:[1,5],ssr:[0,0],aa:0},
 high:{pr:1.5,samples:4,bloom:true,casc:3,shadow:2048,dist:170,taps:[6,12],ao:[2,6],vol:14,ssr:[16,40],aa:0,dof:true,mirror:.4},
 ultra:{pr:1.5,samples:0,taa:true,bloom:true,casc:4,shadow:2048,dist:260,taps:[8,14],ao:[2,8],vol:22,ssr:[28,70],aa:0,dof:true,mirror:.6}};
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r},JIT=[...Array(16)].map((_,i)=>[halton(i+1,2)-.5,halton(i+1,3)-.5]);

class ScenePass extends Pass{constructor(bg,scene,cam,far,P){super();Object.assign(this,{bg,scene,cam,far,P});this.needsSwap=false}
 render(R,w,read){const a=R.autoClear,f=this.far,c=this.cam,P=this.P,e=c.projectionMatrix.elements;R.autoClear=false;
  c.updateMatrixWorld();c.matrixWorld.decompose(f.position,f.quaternion,f.scale);f.fov=c.fov;f.aspect=c.aspect;f.zoom=c.zoom;f.updateProjectionMatrix();f.updateMatrixWorld();
  P.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);P.ivp.copy(P.vp).invert();this.e8=e[8];this.e9=e[9];
  R.info.autoReset=false;R.info.reset();if(P.mirror)P.mirror(R,f);
  if(P.o.taa){const j=JIT[P.frame&15],x=2*j[0]/read.width,y=2*j[1]/read.height;e[8]+=x;e[9]+=y;f.projectionMatrix.elements[8]+=x;f.projectionMatrix.elements[9]+=y}
  R.setRenderTarget(read);R.setClearColor(0x000000,1);R.clear(true,true,true);
  if(P.cityDepth&&P.city()){
   R.render(this.bg,f);P.cityDepth(R,read,f,c,P.quality==='high')
  }else{
   // The near scene replaces the entire depth buffer. Skip resolving sky
   // depth from MSAA to a texture nobody reads before clearDepth().
   const resolve=read.resolveDepthBuffer;
   read.resolveDepthBuffer=false;
   try{R.render(this.bg,f)}finally{read.resolveDepthBuffer=resolve}
   R.clearDepth()
  }
  R.render(this.scene,c);P.cascades?.bind();
  R.info.autoReset=true;this.calls=R.info.render.calls;this.tris=R.info.render.triangles;R.autoClear=a;P.depth=read.depthTexture}}

class CinePass extends Pass{constructor(P,ctx){super();this.P=P;this.ctx=ctx;this.needsSwap=false}
 render(R,w,read,dt){const P=this.P,o=P.o,c=this.ctx.camera,T=P.T,depth=P.depth;
  if(P.ao)P.ao.render(R,depth,c,P.frameU);
  // Match COMP's sampling branch. A cold, dark start has no shaft texture
  // yet. Bind the fallback until the first positive frame fills the target.
  const shafts=P.vol&&T.comp.u.vK.value>0;
  if(shafts)P.vol.render(R,depth,c,P.ivp,P.time);
  T.comp.u.tV.value=shafts?P.vol.texture:null;
  // back to the unjittered projection for everything else
  if(o.taa){c.projectionMatrix.elements[8]=P.scenePass.e8;c.projectionMatrix.elements[9]=P.scenePass.e9}
  let u=T.comp.u;u.tC.value=read.texture;u.tD.value=depth;u.nf.value.set(c.near,c.far);T.comp.render(R,T.a);let src=T.a;
  if(o.taa){const dst=T.h[P.frame&1],old=T.h[1-(P.frame&1)];u=T.taa.u;u.tC.value=T.a.texture;u.tH.value=old.texture;u.ivp.value.copy(P.ivp);u.pvp.value.copy(P.prevVP);u.reset.value=P.cut?1:0;u.eye.value.setFromMatrixPosition(c.matrixWorld);T.taa.render(R,dst);src=dst}
  P.prevVP.copy(P.vp);GI.cineHist.value=src.texture;GI.cinePrevVP.value.copy(P.vp);
  // exposure
  T.lum.u.tC.value=src.texture;T.lum.render(R,T.l);const E=T.e[P.frame&1],E0=T.e[1-(P.frame&1)];T.expo.u.tE.value=E0.texture;T.expo.u.k.value=P.cut||P.first?1:1-Math.exp(-Math.min(dt||.016,.1)*1.5);T.expo.render(R,E);
  // With a closed aperture the old DOF pass copied an entire RGBA16F
  // frame. Share the HDR texture, keeping its alpha intact for reflections.
  if(o.dof&&P.dof.amount>=.0004){
   u=T.dof.u;u.tC.value=src.texture;u.amt.value=P.dof.amount;u.focus.value=P.dof.focus;T.dof.render(R,T.b);src=T.b
  }
  if(P.bloom)P.bloom.render(R,null,src,dt,false);
  u=T.final.u;u.tC.value=src.texture;u.tE.value=E.texture;R.setRenderTarget(null);T.final.render(R,null);P.frame++;P.first=false;P.cut=false}}

export function createPost(ctx,bg){
 const R=ctx.renderer,emptyHistory=GI.cineHist.value,far=new THREE.PerspectiveCamera(75,1,4,16000);far.rotation.order='YXZ';R.toneMapping=THREE.NoToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.BasicShadowMap;
 const px=v2(),U={tBloom:{value:null},bloomOn:{value:false},tC:{value:null},tE:{value:null},px,exposure:{value:1},time:{value:0},hurt:{value:0},low:{value:0},sat:{value:1},vig:{value:.26},grain:{value:.016},asp:{value:1.6},aa:{value:0},sharp:{value:0}};
 const T={a:target({minFilter:THREE.LinearFilter}),b:target(),h:[target(),target()],l:target(),e:[target(),target()],
  comp:pass(LIN+COMP,{tC:{value:null},tD:{value:null},tAO:{value:null},tV:{value:null},nf:v2(),px,aoK:{value:0},vK:{value:0}}),
  taa:pass(TAA,{tC:{value:null},tH:{value:null},ivp:{value:M4()},pvp:{value:M4()},eye:{value:new THREE.Vector3()},px,reset:{value:1}}),
  dof:pass(DOF,{tC:{value:null},px,amt:{value:0},focus:{value:10},asp:U.asp}),lum:pass(LUM,{tC:{value:null}}),expo:pass(EXPO,{tL:{value:null},tE:{value:null},k:{value:1}}),final:pass(FINAL,U)};
 T.l.setSize(32,18);T.e.forEach(e=>e.setSize(1,1));T.expo.u.tL.value=T.l.texture;
 const P={cityDepth:cityDepth(T.a),city:()=>!!ctx.world?.uptown?.survey,quality:null,o:QUALITY.high,far,u:U,composer:null,T,frame:0,frameU:0,time:0,vp:M4(),ivp:M4(),prevVP:M4(),cut:true,first:true,dof:{amount:0,focus:10},mirror:null,cascades:null,
  apply(q){if(!QUALITY[q])q='high';P.quality=q;if(q!=='high')P.cityDepth?.release();const o=P.o=QUALITY[q],k=ctx.settings.renderScale||1;P.scale=k;R.setPixelRatio(Math.min(devicePixelRatio||1,o.pr)*k*(q==='low'&&devicePixelRatio<=1?.8:1));R.setSize(innerWidth,innerHeight,false);
   P.composer?.passes.forEach(p=>p.dispose?.());P.composer?.dispose();
   // Bloom is called manually by CinePass and is outside the composer list.
   // r180's cleanup misses the separate threshold shader.
   P.bloom?.materialHighPassFilter.dispose();P.bloom?.dispose();P.bloom=null;
   // History is sampled only by TAA. Release it when leaving Ultra.
   if(!o.taa)for(const h of T.h)h.dispose();
   GI.cineHist.value=emptyHistory;
   const s=R.getDrawingBufferSize(new V2());
   const rt=new THREE.WebGLRenderTarget(s.x,s.y,{type:THREE.HalfFloatType,samples:o.samples});rt.depthTexture=new THREE.DepthTexture(s.x,s.y,THREE.UnsignedIntType);const C=P.composer=new EffectComposer(R,rt);C.setPixelRatio(1);C.setSize(s.x,s.y);
   P.scenePass=new ScenePass(bg,ctx.scene,ctx.camera,far,P);C.addPass(P.scenePass);P.ao?.dispose();P.vol?.dispose();P.ao=o.ao?createAO(o.ao):null;P.vol=o.vol?createShafts(o.vol):null;
   T.comp.u.tAO.value=P.ao?.texture||null;T.comp.u.aoK.value=P.ao?1:0;T.comp.u.tV.value=P.vol?.texture||null;T.comp.u.vK.value=P.vol?1:0;
   U.bloomOn.value=o.bloom;U.tBloom.value=null;
   if(o.bloom){P.bloom=new UnrealBloomPass(s.clone().multiplyScalar(.5),.13,.6,1.6);P.bloom.renderToScreen=false;
    // r180 finishes by blending mip zero additively into the source.
    // Fuse that draw into the grade so the shared history stays pristine.
    P.bloom.blendMaterial.visible=false;
    U.tBloom.value=P.bloom.renderTargetsHorizontal[0].texture;
    // Full-screen blur and threshold passes have no occluders.
    for(const t of [P.bloom.renderTargetBright,...P.bloom.renderTargetsHorizontal,...P.bloom.renderTargetsVertical])t.depthBuffer=false;
    const m=P.bloom.materialHighPassFilter;m.fragmentShader=m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );','vec4 texel=texture2D(tDiffuse,vUv);if(any(isnan(texel))||any(isinf(texel)))texel=vec4(0.);texel=min(texel,vec4(20.));');m.needsUpdate=true}
   P.cinePass=new CinePass(P,ctx);C.addPass(P.cinePass);U.aa.value=o.aa;U.sharp.value=o.taa?.55:0;
   GI.cineTaps.value.set(...o.taps);GI.cineSSR.value.set(o.ssr[0],o.ssr[1],0,0);P.cut=P.first=true;P.sizes(s);return o},
  sizes(s){for(const t of[T.a,T.b,...T.h])t.setSize(s.x,s.y);P.ao?.size(s.x,s.y);P.vol?.size(s.x,s.y);P.bloom?.setSize(s.x/2,s.y/2);px.value.set(1/s.x,1/s.y);U.asp.value=s.x/s.y;GI.cinePl.value.z=1/s.x;GI.cinePl.value.w=1/s.y;P.cut=true},
  resize(){if(!P.composer)return;const s=R.getDrawingBufferSize(new V2());P.composer.setSize(s.x,s.y);P.sizes(s)},
  render(dt){P.time+=dt;P.frameU=P.o.taa?P.frame:0;GI.cineFrame.value=P.o.taa?P.frame%64:-1;P.composer.render(dt)}};
 return P}
