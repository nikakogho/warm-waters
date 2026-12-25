// Materials that read the texture array. Attributes: uv (tiles), color (tint*AO), fx = [layer, emissive, wind, wet].
import * as THREE from 'three';
import {L} from './textures.js';
const VH=`attribute vec4 fx;varying vec2 vU;varying vec4 vFx;varying vec3 vW;flat varying float vL;uniform float uTime;`;
const WIND=`{float w=fx.z;if(w>0.){vec3 q=(modelMatrix*vec4(position,1.)).xyz;transformed.x+=w*.16*sin(uTime*1.7+q.x*.35+q.z*.22)+w*.05*sin(uTime*5.1+q.y*2.+q.x);transformed.z+=w*.12*sin(uTime*1.3+q.z*.4+q.x*.17);}}`;
const VM=`vU=uv;vFx=fx;vL=floor(fx.x*255.+.5);vW=(modelMatrix*vec4(transformed,1.)).xyz;`;
const FH=`precision highp sampler2DArray;uniform sampler2DArray uC,uD;uniform float uTime;varying vec2 vU;varying vec4 vFx;varying vec3 vW;flat varying float vL;vec4 gD;
float macro(vec2 p){return texture(uD,vec3(p,${L.plaster}.)).a*.0+texture(uC,vec3(p,${L.grass}.)).g;}`;
const BUMP=`{vec2 nn=gD.xy*2.-1.;vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(gUV),s1=dFdy(gUV);vec3 Q1=cross(q1,normal),Q0=cross(normal,q0);vec3 T=Q1*s0.x+Q0*s1.x,Bt=Q1*s0.y+Q0*s1.y;float det=max(dot(T,T),dot(Bt,Bt));float sc=det==0.?0.:inversesqrt(det);normal=normalize(T*(nn.x*sc)+Bt*(nn.y*sc)+normal*sqrt(max(.05,1.-dot(nn,nn))));}`;
export function makeMaterials(tex){const shared={uC:{value:tex.color},uD:{value:tex.detail},uTime:{value:0}};
 const patch=(m,cut)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,shared);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VH).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(cut?WIND:'')+VM);
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FH)
    .replace('#include <map_fragment>',`vec2 gUV=vU;vec4 tc=texture(uC,vec3(vU,vL));gD=texture(uD,vec3(vU,vL));${cut?'tc.a=clamp((tc.a-.42)/max(fwidth(tc.a),.001)+.5,0.,1.);':'tc.a=1.;'}diffuseColor*=tc;diffuseColor.rgb*=.86+.34*smoothstep(.12,.55,macro(vW.xz*.021+vW.y*.013));`)
    .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(gD.b,.18,vFx.w);diffuseColor.rgb*=1.-.35*vFx.w;`)
    .replace('#include <normal_fragment_maps>',cut?'':BUMP)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vFx.y*vec3(1.,.62,.28)*2.2*(.25+dot(tc.rgb,vec3(.4)));')};m.customProgramCacheKey=()=>'tb'+cut;return m};
 const opaque=patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0}),false);
 const cutout=patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide,alphaTest:.5}),true);
 const cutDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaTest:.5,side:THREE.DoubleSide});cutDepth.onBeforeCompile=s=>{Object.assign(s.uniforms,shared);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VH).replace('#include <begin_vertex>','#include <begin_vertex>\n'+WIND+VM);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FH).replace('#include <map_fragment>','diffuseColor.a*=texture(uC,vec3(vU,vL)).a;')};
 // terrain: six blended ground layers from vertex weights; steep faces use side projection
 const terrain=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
 const LY=[[L.cobble,1.7],[L.pavers,3],[L.asphalt,6],[L.dirt,5],[L.grass,4],[L.rock,5],[L.gravel,3]];
 terrain.onBeforeCompile=s=>{Object.assign(s.uniforms,shared);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 wa;attribute vec4 wb;varying vec4 vA,vB;varying vec3 vW,vN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=wa;vB=wb;vW=position;vN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
precision highp sampler2DArray;uniform sampler2DArray uC,uD;varying vec4 vA,vB;varying vec3 vW,vN;vec4 gD;vec2 gUV;
void lay(float w,float l,float m,vec2 p,vec2 dx,vec2 dy,inout vec4 c,inout vec4 d,inout float t){if(w<.02)return;vec4 q=textureGrad(uD,vec3(p/m,l),dx/m,dy/m);float k=w*(.25+q.a);k*=k;c+=k*textureGrad(uC,vec3(p/m,l),dx/m,dy/m);d+=k*q;t+=k;}`)
   .replace('#include <map_fragment>',`{vec3 an=abs(vN);vec2 p=vW.xz;if(an.y<.62)p=an.x>an.z?vW.zy:vW.xy;vec2 dx=dFdx(p),dy=dFdy(p);dx=clamp(dx,-2.,2.);dy=clamp(dy,-2.,2.);gUV=p;vec4 c=vec4(0.),d=vec4(0.);float t=1e-4;
${LY.map(([l,m],i)=>`lay(${['vA.x','vA.y','vA.z','vA.w','vB.x','vB.y','vB.z'][i]},${l}.,${m.toFixed(1)},p,dx,dy,c,d,t);`).join('\n')}
c/=t;gD=d/t;c.a=1.;diffuseColor*=c;float mc=texture(uC,vec3(vW.xz*.019,${L.grass}.)).g;diffuseColor.rgb*=.8+.42*smoothstep(.15,.55,mc);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(gD.b,.2,vB.w);diffuseColor.rgb*=1.-.4*vB.w;').replace('#include <normal_fragment_maps>',BUMP)};
 terrain.customProgramCacheKey=()=>'tbt';
 const water=(o={})=>{const m=new THREE.MeshStandardMaterial({color:o.color||0x5f7f72,roughness:.12,metalness:.0,transparent:!!o.alpha,opacity:o.alpha||1,vertexColors:!!o.vc,side:o.side||THREE.FrontSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,shared);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;varying vec2 vUw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vUw=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;varying vec2 vUw;uniform float uTime;float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float wv(vec2 p){return vn(p)+.5*vn(p*2.3+3.)+.25*vn(p*5.1);}`)
   .replace('#include <normal_fragment_maps>',`{vec2 p=vUw*${(o.scale||1).toFixed(2)}-vec2(0.,uTime*${(o.flow||.6).toFixed(2)});float e=.08,a=wv(p);vec2 g=vec2(wv(p+vec2(e,0.))-a,wv(p+vec2(0.,e))-a)/e*${(o.amp||.25).toFixed(3)};normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);float fo=smoothstep(${(o.foam||1.25).toFixed(2)},${((o.foam||1.25)+.45).toFixed(2)},a);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.88),fo*.8);diffuseColor.a=mix(diffuseColor.a,1.,fo);}`)
   .replace('#include <color_fragment>','#include <color_fragment>\n')};m.customProgramCacheKey=()=>'w'+JSON.stringify(o);return m};
 return{opaque,cutout,cutDepth,terrain,water,shared}}
