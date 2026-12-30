// Flowing water: ripples that follow the current, depth colour from the ground texture, foam at edges, drops and stones.
import * as THREE from 'three';
import {FX} from './geo.js';
export function waterMaterial(shared,o={}){const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.06,metalness:0,transparent:!!o.alpha,side:o.side||THREE.FrontSide,depthWrite:!o.alpha});
 // At the long, low quay sightline the fine stream noise turns the
 // reflected skyline into isolated glints. Use just the two long waves
 // here, retaining the faster layer for foam and all smaller waterways.
 const quay=o.quay&&!o.fall;
 const fine=quay?'':'+texture2D(uN,p*vec2(5.1,3.4)-vec2(.1,t*2.6)).a*.15';
 const fade=quay?'1.-smoothstep(35.,125.,length(vViewPosition))':
  `smoothstep(${o.far||'160.,20.'},length(vViewPosition))`;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN:shared.uN,uG:shared.uG,uTime:shared.uTime});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec2 vUw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vUw=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying vec2 vUw;uniform sampler2D uN,uG;uniform float uTime;float gFoam,gDepth;
float wh(vec2 p,float t){return texture2D(uN,p*vec2(1.,.55)-vec2(0.,t)).r*.55+texture2D(uN,p*vec2(2.3,1.3)+vec2(.3,-t*1.7)).g*.3${fine};}`)
   .replace('#include <map_fragment>',`vec2 wp=vUw*${(o.scale||.18).toFixed(3)};float wt=uTime*${(o.flow||.12).toFixed(3)};
${o.fall?`float f1=texture2D(uN,vec2(vUw.x*.9,vUw.y*.11+uTime*.62)).a,f2=texture2D(uN,vec2(vUw.x*.35+.3,vUw.y*.05+uTime*.40)).r;float ed=smoothstep(0.,.18,vUw.x/2.45)*smoothstep(1.,.82,vUw.x/2.45);gFoam=smoothstep(.30,.72,f1*.5+f2*.6);diffuseColor=vec4(mix(vec3(.30,.40,.38),vec3(.93,.96,.96),gFoam),clamp((.20+gFoam*1.05)*ed,0.,.96));gDepth=1.;`
 :`gDepth=${o.depth?`vW.y-texture2D(uG,(vW.xz-vec2(${FX.x0}.,${FX.z0}.)+.5)/vec2(${FX.x1-FX.x0+1}.,${FX.z1-FX.z0+1}.)).r`:'3.'};float w0=wh(wp,wt),fr1=texture2D(uN,wp*vec2(3.1,1.7)-vec2(0.,wt*2.)).a,fr2=texture2D(uN,wp*vec2(1.1,.35)-vec2(0.,wt*1.2)).b;
 float shore=smoothstep(.30,.03,gDepth);gFoam=clamp(smoothstep(.55,.85,fr1*.55+shore*.55)*step(.01,shore)+smoothstep(${(o.foam??.74).toFixed(2)},${((o.foam??.74)+.12).toFixed(2)},fr2*.7+fr1*.32),0.,1.)*${(o.foamK??.75).toFixed(2)};
 vec3 deep=${o.deep||'vec3(.030,.062,.050)'},shal=${o.shallow||'vec3(.115,.125,.082)'};float dk=1.-exp(-max(0.,gDepth)*2.4);diffuseColor=vec4(mix(shal,deep,dk),1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.82,.80),gFoam);
 ${o.alpha?'diffuseColor.a=clamp(smoothstep(.0,.07,gDepth)*mix(.42,.90,dk)+gFoam*.4*smoothstep(.0,.04,gDepth),0.,1.);':''}`}`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(${quay?'.273':'.07'},.7,gFoam);`)
   .replace('#include <normal_fragment_maps>',`{float e=.012,far=${fade};float a=${quay?'w0':'wh(wp,wt)'},bx=wh(wp+vec2(e,0.),wt)-a,by=wh(wp+vec2(0.,e),wt)-a;vec3 g=vec3(bx,0.,by)*${(quay ? .65 : o.amp||2.6).toFixed(2)}*mix(.25,1.,far);normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.z,0.)).xyz*${o.fall?'2.':'1.'});}`)};
 m.customProgramCacheKey=()=>'w2'+JSON.stringify(o);return m}
