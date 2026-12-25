// Shared look: sun direction, sky/haze colours, and the height-fog shader chunk every fogged material picks up.
import * as THREE from 'three';
const az=118*Math.PI/180,el=19*Math.PI/180;
export const SUN=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();
export const FOG=.0009;                                        // nominal scene.fog.density; the shader works relative to it
const f=n=>Number(n).toFixed(5),v3=a=>`vec3(${a.map(f).join(',')})`;
export const SUNG=v3(SUN.toArray());
// Linear HDR. The haze function is used by both the sky horizon and the fog so distant hills melt into the sky exactly.
export const HAZE=`
vec3 cineHaze(vec3 d){
 vec2 h=normalize(d.xz+vec2(1e-5));float s=dot(h,normalize(${SUNG}.xz));
 vec3 c=mix(vec3(.36,.46,.63),vec3(.56,.54,.60),smoothstep(-1.,.25,s));
 c=mix(c,vec3(1.08,.76,.60),smoothstep(-.1,.98,s)*.92);
 float g=max(dot(normalize(d),${SUNG}),0.);
 return c+vec3(1.45,.98,.66)*(.26*pow(g,6.)+.75*pow(g,60.));
}`;
// Haze hugging the river: sigma(y)=base+low*exp(-(y+9)/H), integrated analytically along the view ray.
export const FOGFN=`${HAZE}
float cineFog(vec3 rel,float camY,float k){
 float d=length(rel),H=13.,a0=exp(-clamp((camY+9.)/H,-1.,30.)),dy=rel.y/H;
 float a1=exp(-clamp((camY+rel.y+9.)/H,-1.,30.));
 float m=abs(dy)>.002?(a0-a1)/dy:.5*(a0+a1);
 return 1.-exp(-d*k*(.00021+.0016*max(m,0.))-max(d-1500.,0.)*k*.00012);
}`;
let done=false;
export function patchFog(){if(done)return;done=true;const C=THREE.ShaderChunk;
 C.fog_pars_vertex=`#ifdef USE_FOG
varying float vFogDepth;varying vec3 vCineRel;
#endif`;
 C.fog_vertex=`#ifdef USE_FOG
vFogDepth=-mvPosition.z;vCineRel=mvPosition.xyz;
#endif`;
 C.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying float vFogDepth;varying vec3 vCineRel;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear;uniform float fogFar;
#endif
${FOGFN}
#endif`;
 C.fog_fragment=`#ifdef USE_FOG
{vec3 rel=(vec4(vCineRel,0.)*viewMatrix).xyz;float k=1.;
#ifdef FOG_EXP2
k=fogDensity/${f(FOG)};
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,cineHaze(rel),cineFog(rel,cameraPosition.y,k));}
#endif`}
