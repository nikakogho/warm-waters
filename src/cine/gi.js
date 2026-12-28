// Shared lighting path. Patches three's ShaderChunks once, before any material compiles, so every Standard / Physical / Lambert
// material gets: baked irradiance volume, cascaded soft sun shadows, specular occlusion and screen-space reflections.
// Custom ShaderMaterials: prepend `glsl`, Object.assign(uniforms, `uniforms`), call cineIndirect() / cineSunShadow().
import * as THREE from 'three';
import {SUN,LOOK} from './look.js';
const blank=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);blank.needsUpdate=true;
const blankH=new THREE.DataTexture(new Float32Array([0,0,0,-1]),1,1,THREE.RGBAFormat,THREE.FloatType);blankH.needsUpdate=true;
const blank3=new THREE.Data3DTexture(new Uint8Array(4),1,1,1);blank3.needsUpdate=true;
export const uniforms={
 cineSunDir:{value:SUN},cineWet:{value:0},
 cineAtlas:{value:blank},cineCSM:{value:[0,1,2,3].map(()=>new THREE.Matrix4())},cineCS:{value:[0,1,2,3].map(()=>new THREE.Vector4(1,1,0,0))}, // texel m, depth range m, extent m, -
 cineCN:{value:0},cineTaps:{value:new THREE.Vector2(8,16)},cineFrame:{value:0},
 cineVol:{value:blank3},cineVolMin:{value:new THREE.Vector3()},cineVolInv:{value:new THREE.Vector3(1,1,1)},cineVolDim:{value:new THREE.Vector3(1,1,1)},cineVolOn:{value:0},cineAmb:{value:1},
 cineSkyR:{value:new THREE.Vector4(.46,.05,.20,.04)},cineSkyG:{value:new THREE.Vector4(.46,.0,.27,.01)},cineSkyB:{value:new THREE.Vector4(.52,-.06,.36,-.02)}, // open-sky SH (mean radiance, first moment)
 cineHist:{value:blankH},cinePrevVP:{value:new THREE.Matrix4()},cineSSR:{value:new THREE.Vector4(0,0,0,0)}, // steps, max distance, -, -
 cinePlane:{value:blank},cinePl:{value:new THREE.Vector4(0,-1e4,1,1)}}; // river mirror: on, height, 1/drawing buffer size
export const pars=`
uniform vec3 cineSunDir;uniform float cineWet;
uniform sampler2D cineAtlas;uniform mat4 cineCSM[4];uniform vec4 cineCS[4];uniform int cineCN;uniform vec2 cineTaps;uniform float cineFrame;
uniform highp sampler3D cineVol;uniform vec3 cineVolMin,cineVolInv,cineVolDim;uniform float cineVolOn,cineAmb;uniform vec4 cineSkyR,cineSkyG,cineSkyB;
uniform highp sampler2D cineHist;uniform mat4 cinePrevVP;uniform vec4 cineSSR,cinePl;uniform sampler2D cinePlane;
float cineIGN(vec2 p){return fract(52.9829189*fract(dot(p+5.588238*max(mod(cineFrame,64.),0.),vec2(.06711056,.00583715))));}
float cineUnpack(vec4 v){return dot(v,vec4(255./256.,(255./256.)/256.,(255./256.)/65536.,1./16777216.));}
vec2 cineTile(int c){return vec2(float(c&1),float(c>>1))*.5;}
int cineCascade(vec3 wp,float j,out vec3 s){for(int c=0;c<cineCN;c++){s=(cineCSM[c]*vec4(wp,1.)).xyz;float m=.5-(.012+.05*j);vec2 a=abs(s.xy-.5);if(a.x<m&&a.y<m&&s.z<1.)return c;}return -1;}
// one hard tap: cheap, for volumetrics and particles
float cineSunVis(vec3 wp){vec3 s;int c=cineCascade(wp,0.,s);if(c<0)return 1.;return step(s.z-.0006,cineUnpack(textureLod(cineAtlas,cineTile(c)+s.xy*.5,0.)));}
// contact-hardening shadow: blocker search, then a penumbra that widens with distance to the occluder
float cineSunShadow(vec3 wp,vec3 wn){
 float j=cineIGN(gl_FragCoord.xy),ndl=clamp(dot(wn,cineSunDir),0.,1.);vec3 s;int c=cineCascade(wp,j,s);if(c<0)return 1.;
 vec4 C=cineCS[c];float off=C.x*(1.1+2.4*sqrt(1.-ndl*ndl));s=(cineCSM[c]*vec4(wp+wn*off,1.)).xyz;
 float bias=(C.x*1.6+.012)/C.y,z=s.z-bias,ang=j*6.2831853,ext=C.z;vec2 T=cineTile(c),lo=T+.0015,hi=T+.4985;
 float R=max(.42/ext,2.*C.x/ext),nb=0.,sb=0.;int NB=int(cineTaps.x),NP=int(cineTaps.y);
 for(int i=0;i<NB;i++){float r=sqrt((float(i)+.5)/cineTaps.x),a=ang+float(i)*2.3999632;vec2 u=clamp(T+(s.xy+vec2(cos(a),sin(a))*r*R)*.5,lo,hi);float d=cineUnpack(textureLod(cineAtlas,u,0.));if(d<z){nb+=1.;sb+=d;}}
 if(nb<.5)return 1.;
 float dist=(z-sb/nb)*C.y,pen=clamp(dist*.017,C.x*.95,.55)/ext,sh=0.;
 for(int i=0;i<NP;i++){float r=sqrt((float(i)+.5)/cineTaps.y),a=ang+float(i)*2.3999632;vec2 u=clamp(T+(s.xy+vec2(cos(a),sin(a))*r*pen)*.5,lo,hi);sh+=step(z,cineUnpack(textureLod(cineAtlas,u,0.)));}
 sh/=cineTaps.y;if(c==cineCN-1){vec2 a=abs(s.xy-.5);sh=mix(sh,1.,smoothstep(.42,.49,max(a.x,a.y)));}return sh;}
// irradiance from mean radiance + first moment (never negative, exact for a single direction)
float cineE(vec4 c,vec3 n){float R0=max(c.x,1e-5),l=length(c.yzw),k=min(l/R0,.98),q=.5+.5*dot(c.yzw/max(l,1e-6),n),p=1.+2.*k,a=(1.-k)/(1.+k);return 3.14159265*R0*(a+(1.-a)*(p+1.)*pow(max(q,1e-4),p));}
vec3 cineSky(vec3 n){return vec3(cineE(cineSkyR,n),cineE(cineSkyG,n),cineE(cineSkyB,n))*cineAmb;}
float cineVolSample(vec3 p,out vec4 r,out vec4 g,out vec4 b){r=cineSkyR;g=cineSkyG;b=cineSkyB;if(cineVolOn<.5)return 0.;
 vec3 u=(p-cineVolMin)*cineVolInv;vec3 e=min(u,1.-u);float w=smoothstep(0.,.03,min(e.x,e.z))*smoothstep(0.,.05,1.-u.y);if(w<=0.)return 0.;
 float h=.5/cineVolDim.y,y=clamp(u.y,h,1.-h)/3.;r=mix(r,textureLod(cineVol,vec3(u.x,y,u.z),0.),w);g=mix(g,textureLod(cineVol,vec3(u.x,y+1./3.,u.z),0.),w);b=mix(b,textureLod(cineVol,vec3(u.x,y+2./3.,u.z),0.),w);${LOOK.fill?`r+=cineSkyR*${LOOK.fill.toFixed(3)};g+=cineSkyG*${LOOK.fill.toFixed(3)};b+=cineSkyB*${LOOK.fill.toFixed(3)};`:''}return w;}
vec3 cineIndirect(vec3 wp,vec3 wn){vec4 r,g,b;cineVolSample(wp+wn*.75,r,g,b);return vec3(cineE(r,wn),cineE(g,wn),cineE(b,wn))*cineAmb;}
`;
export const glsl=pars;
// screen-space reflection against last frame (rgb = colour, a = view depth). Returns colour, weight.
const SSR=`
vec4 cineReflect(vec3 wp,vec3 wn,vec3 rd,float rough){
 if(cineSSR.x<1.||rough>.36)return vec4(0.);float n=cineSSR.x,j=cineFrame<0.?.5:cineIGN(gl_FragCoord.xy+17.),maxD=cineSSR.y,pt=0.;vec3 o=wp+wn*.04;
 for(float i=0.;i<n;i++){float k=(i+.35+.65*j)/n,t=maxD*k*k*(.35+.65*k);vec4 c=cinePrevVP*vec4(o+rd*t,1.);if(c.w<.12)break;vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)break;
  float d=textureLod(cineHist,u,0.).a;if(d>0.&&c.w>d*1.004+.02&&c.w-d<.35+(t-pt)*1.6){float a=pt,b=t;for(int q=0;q<5;q++){float m=.5*(a+b);vec4 cc=cinePrevVP*vec4(o+rd*m,1.);vec2 uu=cc.xy/cc.w*.5+.5;float dd=textureLod(cineHist,uu,0.).a;if(dd>0.&&cc.w>dd)b=m;else a=m;u=uu;}
   vec2 e=min(u,1.-u);float w=smoothstep(0.,.12,min(e.x,e.y*1.4))*(1.-smoothstep(.22,.36,rough))*(1.-smoothstep(.7,1.,t/maxD));vec3 col=textureLod(cineHist,u,0.).rgb;if(any(isnan(col)))return vec4(0.);return vec4(min(col,vec3(12.)),w);}
  pt=t;}
 // nothing hit: if the ray leaves towards visible backdrop, the skyline and sky are already on screen
 vec4 f=cinePrevVP*vec4(rd,0.);if(f.w>.05){vec2 u=f.xy/f.w*.5+.5;vec2 e=min(u,1.-u);if(min(e.x,e.y)>0.){vec4 h=textureLod(cineHist,u,0.);if(h.a<0.&&!any(isnan(h.rgb)))return vec4(min(h.rgb,vec3(6.)),smoothstep(0.,.12,min(e.x,e.y))*(1.-smoothstep(.22,.36,rough)));}}
 return vec4(0.);}
`;
let done=false;
export function patchLighting(){if(done)return;done=true;const C=THREE.ShaderChunk,U=THREE.UniformsUtils,clone=U.clone;
 const rep=(k,a,b)=>{if(!C[k].includes(a)){console.warn('cine: chunk changed',k,a.slice(0,40));return}C[k]=C[k].replace(a,b)};
 // every lit built-in material shares these uniform objects by reference
 U.clone=src=>{const d=clone(src);if(src&&src.directionalLights)Object.assign(d,uniforms);return d};
 C.lights_pars_begin+='\n'+pars+SSR;
 // sun: the first shadow-casting directional light uses the cascade atlas
 rep('lights_fragment_begin','directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
  'if(receiveShadow&&dot(geometryNormal,directLight.direction)>-.2)directLight.color*=cineSunShadow(cineWP,cineWN);');
 rep('lights_fragment_begin','IncidentLight directLight;','vec3 cineWP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz,cineWN=normalize((vec4(geometryNormal,0.)*viewMatrix).xyz);\nIncidentLight directLight;');
 // ambient: baked volume replaces hemisphere light and diffuse IBL
 C.lights_fragment_begin=C.lights_fragment_begin.replace(/vec3 irradiance = getAmbientLightIrradiance\( ambientLightColor \);/,'vec4 cR,cG,cB;float cVw=cineVolSample(cineWP+cineWN*.75,cR,cG,cB);vec3 irradiance=ambientLightColor+vec3(cineE(cR,cineWN),cineE(cG,cineWN),cineE(cB,cineWN))*cineAmb;')
  .replace(/#if \( NUM_HEMI_LIGHTS > 0 \)/,'#if 0');
 rep('lights_fragment_maps','iblIrradiance += getIBLIrradiance( geometryNormal );','');
 C.lights_fragment_maps+=`
#if defined( RE_IndirectSpecular ) && defined( STANDARD )
{vec3 rv=normalize((vec4(reflect(-geometryViewDir,geometryNormal),0.)*viewMatrix).xyz);vec3 loc=vec3(cineE(cR,rv),cineE(cG,rv),cineE(cB,rv))*cineAmb/PI,opn=cineSky(rv)/PI;
 float occ=clamp(dot(loc,vec3(.3,.6,.1))/max(dot(opn,vec3(.3,.6,.1)),1e-3),0.,1.);occ=mix(1.,occ*occ*(3.-2.*occ),max(cVw,step(cineVolOn,.5)*0.));
 #ifdef USE_ENVMAP
 radiance=radiance*occ+loc*(1.-occ);
 #else
 radiance+=loc;
 #endif
 if(dot(vViewPosition,vViewPosition)>1.2){vec4 sr=cineReflect(cineWP,cineWN,rv,material.roughness);radiance=mix(radiance,sr.rgb,sr.a);
  if(cinePl.x>.5&&abs(cineWP.y-cinePl.y)<1.6&&cineWN.y>.5&&material.roughness<.3){vec2 pu=gl_FragCoord.xy*cinePl.zw+cineWN.xz*vec2(.35,.22);radiance=mix(radiance,texture2D(cinePlane,clamp(pu,.002,.998)).rgb,.92*(1.-sr.a));}}
}
#endif
#ifdef STANDARD
// soil, grass, plaster and masonry shadow their own micro-relief: without this, rough ground facing a low sun glares white
reflectedLight.directSpecular*=mix(1.,.14,smoothstep(.42,.75,material.roughness)*(1.-metalnessFactor));
#endif`;
}
// ---- volume loading: gzip'd file written by tools/bake-gi.mjs. Header JSON line, then RGBA16F, y-stacked R,G,B.
export async function loadVolume(url){
 try{const r=await fetch(url);if(!r.ok)return false;const buf=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),b=new Uint8Array(buf);let e=0;while(b[e]!==10)e++;
  const h=JSON.parse(new TextDecoder().decode(b.subarray(0,e))),{nx,ny,nz}=h,data=new Uint16Array(buf.slice(e+1,e+1+nx*ny*nz*3*8));
  const t=new THREE.Data3DTexture(data,nx,ny*3,nz);t.format=THREE.RGBAFormat;t.type=THREE.HalfFloatType;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.unpackAlignment=1;t.needsUpdate=true;
  const u=uniforms;u.cineVol.value=t;u.cineVolMin.value.fromArray(h.min).addScalar(-h.step/2);u.cineVolInv.value.set(1/(nx*h.step),1/(ny*h.step),1/(nz*h.step));u.cineVolDim.value.set(nx,ny,nz);u.cineSkyR.value.fromArray(h.sky[0]);u.cineSkyG.value.fromArray(h.sky[1]);u.cineSkyB.value.fromArray(h.sky[2]);u.cineVolOn.value=1;return h}
 catch(e){console.info('no baked GI volume, using open-sky ambient',e.message);return false}}
