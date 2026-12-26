// Post: backdrop + world in linear HDR -> bloom -> one final pass (exposure, filmic curve, grade, vignette, grain, damage) -> sRGB.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {Pass} from 'three/addons/postprocessing/Pass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {createAO} from './ao.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
const FINAL={uniforms:{tDiffuse:{value:null},exposure:{value:.80},time:{value:0},hurt:{value:0},low:{value:0},sat:{value:1.04},vig:{value:.30},grain:{value:.022},fade:{value:0},asp:{value:1.6},px:{value:new THREE.Vector2()},aa:{value:0},tAO:{value:null},aoK:{value:0}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse,tAO;uniform float aoK,exposure,time,hurt,low,sat,vig,grain,asp,aa;uniform vec2 px;varying vec2 vUv;
 vec3 aces(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  c=I*(c/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(O*c,0.,1.);}
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 vec3 tap(vec2 u){vec3 c=texture2D(tDiffuse,u).rgb;if(any(isnan(c)))c=vec3(.2);return clamp(c,0.,40.);}
 void main(){vec2 c=vUv-.5;float r2=dot(c*vec2(mix(1.,asp,.35),1.),c*vec2(mix(1.,asp,.35),1.));
  vec3 h=tap(vUv);
  if(aa>.5){vec3 n=tap(vUv+vec2(0,px.y)),s=tap(vUv-vec2(0,px.y)),e=tap(vUv+vec2(px.x,0)),w=tap(vUv-vec2(px.x,0));float a=L(h),b=L(n),d=L(s),f=L(e),g=L(w);
   float ct=(max(max(max(b,d),max(f,g)),a)-min(min(min(b,d),min(f,g)),a))/(a+.1);vec2 dir=normalize(vec2(d-b,f-g)+1e-5)*px*.75;h=mix(h,.5*(tap(vUv+dir)+tap(vUv-dir)),smoothstep(.15,.6,ct)*.75);}
  if(hurt>.01){vec2 o=c*hurt*.016;h.r=tap(vUv+o).r;h.b=tap(vUv-o).b;}
  if(aoK>0.){float ao=texture2D(tAO,vUv).x;h*=mix(vec3(1.),mix(vec3(.10,.12,.17),vec3(1.),ao),aoK);}
  h*=exposure*(1.-vig*smoothstep(.10,.62,r2));
  h=aces(h);float l=L(h);
  h=mix(h,h*vec3(.93,.99,1.10)+vec3(.0,.003,.011),(1.-smoothstep(0.,.38,l))*.75);   // cool shadows
  h=mix(h,h*vec3(1.045,1.0,.93),smoothstep(.35,.95,l)*.8);                          // amber highlights
  h=mix(vec3(l),h,sat*(1.-.72*low)*(1.-.35*hurt));h=mix(h,h*h*(3.-2.*h),.18);
  float edge=smoothstep(.10,.55,r2);h=mix(h,h*vec3(.55,.10,.07)+vec3(.10,.004,.0)*l,edge*clamp(hurt*.5+low*(.28+.10*sin(time*5.2)),0.,1.));
  h=clamp(h,0.,1.);vec3 s=mix(1.055*pow(h,vec3(1./2.4))-.055,h*12.92,step(h,vec3(.0031308)));
  s+=(hash(gl_FragCoord.xy+fract(time*7.13)*517.)-.5)*(grain*(1.-.55*l)+low*.03)+(hash(gl_FragCoord.yx+3.7)-.5)/255.;gl_FragColor=vec4(s,1.);}`};

class ScenePass extends Pass{constructor(bg,scene,cam,far){super();Object.assign(this,{bg,scene,cam,far});this.needsSwap=false}
 render(R,w,read){const a=R.autoClear,f=this.far,c=this.cam;R.autoClear=false;R.setRenderTarget(this.renderToScreen?null:read);R.setClearColor(0x000000,1);R.clear(true,true,true);
  c.updateMatrixWorld();c.matrixWorld.decompose(f.position,f.quaternion,f.scale);f.fov=c.fov;f.aspect=c.aspect;f.zoom=c.zoom;f.updateProjectionMatrix();
  R.info.autoReset=false;R.info.reset();R.render(this.bg,f);R.clearDepth();R.render(this.scene,c);if(this.ao)this.ao.render(R,read.depthTexture,c);R.info.autoReset=true;this.calls=R.info.render.calls;this.tris=R.info.render.triangles;R.autoClear=a}}
export const QUALITY={low:{pr:.8,samples:0,bloom:false,shadow:1024,ext:42,aa:1},medium:{pr:1,samples:2,bloom:true,shadow:2048,ext:55,aa:0,ao:7},high:{pr:1.5,samples:4,bloom:true,shadow:3072,ext:66,aa:0,ao:12}};
export function createPost(ctx,bg){
 const R=ctx.renderer,far=new THREE.PerspectiveCamera(75,1,4,14000);far.rotation.order='YXZ';R.toneMapping=THREE.NoToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
 const P={quality:null,far,u:null,composer:null,
  apply(q){if(!QUALITY[q])q='high';P.quality=q;const o=QUALITY[q];R.setPixelRatio(Math.min(devicePixelRatio||1,o.pr)*(q==='low'&&devicePixelRatio<=1?.8:1));R.setSize(innerWidth,innerHeight,false);
   P.composer?.passes.forEach(p=>p.dispose?.());P.composer?.dispose();const s=R.getDrawingBufferSize(new THREE.Vector2());
   const rt=new THREE.WebGLRenderTarget(s.x,s.y,{type:THREE.HalfFloatType,samples:o.samples});if(o.ao)rt.depthTexture=new THREE.DepthTexture(s.x,s.y,THREE.UnsignedIntType);const C=P.composer=new EffectComposer(R,rt);C.setPixelRatio(1);C.setSize(s.x,s.y);
   P.scenePass=new ScenePass(bg,ctx.scene,ctx.camera,far);C.addPass(P.scenePass);P.ao?.dispose();P.ao=P.scenePass.ao=o.ao?createAO(o.ao):null;P.ao?.size(s.x,s.y);
   if(o.bloom)C.addPass(P.bloom=new UnrealBloomPass(s.clone().multiplyScalar(.5),.16,.55,1.35));
   if(o.bloom){const m=P.bloom.materialHighPassFilter;m.fragmentShader=m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );','vec4 texel=texture2D(tDiffuse,vUv);if(any(isnan(texel))||any(isinf(texel)))texel=vec4(0.);texel=min(texel,vec4(24.));');m.needsUpdate=true}const old=P.u;P.final=new ShaderPass(FINAL);P.u=P.final.uniforms;if(old)for(const k of['hurt','low','exposure'])P.u[k].value=old[k].value;P.final.needsSwap=false;P.u.aa.value=o.aa;P.u.tAO.value=P.ao?.texture||null;P.u.aoK.value=P.ao?1:0;P.u.px.value.set(1/s.x,1/s.y);P.u.asp.value=s.x/s.y;C.addPass(P.final);return o},
  resize(){if(!P.composer)return;const s=R.getDrawingBufferSize(new THREE.Vector2());P.composer.setSize(s.x,s.y);P.ao?.size(s.x,s.y);P.u.px.value.set(1/s.x,1/s.y);P.u.asp.value=s.x/s.y},
  render(dt){P.composer.render(dt)}};
 return P}
