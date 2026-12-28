// Shared look: sun direction, sky/haze colours, and the height-fog shader chunk every fogged material picks up.
import * as THREE from 'three';
import {MAP} from '../world/maps/index.js';
// The time of day is the map's (maps/*.js, look): it is inlined into the shaders, so it is fixed while a page lives. SUN is whatever casts the shadows, glow where the horizon is brightest.
// expo: how far the eye opens (2.7 by day). fill: share of the open sky's light added everywhere, so that night alleys keep their shapes. haze: far horizon away from the glow, near it, the glow, its halo (colour, wide, narrow). zen, mid: sky colours away from and towards the glow. cloud: lit x2, shade x2. refl: sky in far windows and water.
const LOOKS={
 dawn:{sun:[118,19],col:[1,.72,.46],K:7.6,haze:[[.36,.46,.63],[.56,.54,.60],[1.00,.60,.31],[1.45,.74,.28],.26,.75],glowK:[-.1,.98,.92],zen:[[.085,.17,.36],[.13,.22,.40]],mid:[[.27,.41,.62],[.76,.47,.32]],halo:[[1.40,.74,.30],.24,.42],cloud:[[1.50,.88,.55],[1.9,1.10,.55],[.33,.38,.52],[.52,.42,.42]],
  disc:[[1,.88,.72],26,.0105,.0080,.8],env:[.30,.25,.21],shaft:[7.6,5.0,2.7],vap:1,refl:[.22,.36,.60],glint:[2.6,1.5,.7],sat:1},
 // Sololaki before dawn. Keep the moon direction of the baked lighting and leave a thin glow in the east.
 bluehour:{sun:[236,37],glow:[103,3],col:[.60,.77,1],K:.72,haze:[[.016,.027,.059],[.032,.048,.095],[.070,.059,.082],[.048,.024,.014],.22,.22],glowK:[.05,1,.85],zen:[[.004,.010,.029],[.009,.017,.043]],mid:[[.011,.025,.062],[.027,.039,.083]],halo:[[.025,.014,.011],.24,.2],cloud:[[.020,.032,.068],[.046,.044,.065],[.009,.015,.034],[.014,.021,.044]],
  disc:[[.80,.90,1],5,.0082,.0072,.05],env:[.012,.021,.041],shaft:[.32,.45,.68],vap:.10,refl:[.019,.032,.069],glint:[.18,.24,.36],stars:1,sat:.87,fill:.42,expo:'3.1'},
 // close to midnight: the moon high in the south-west, a little lamplight of the city along the horizon
 night:{sun:[222,44],glow:[150,2],col:[.60,.76,1],K:.80,haze:[[.026,.036,.066],[.046,.050,.076],[.10,.075,.060],[.05,.030,.016],.2,.2],glowK:[-.3,1,.8],zen:[[.007,.013,.034],[.010,.017,.040]],mid:[[.016,.027,.058],[.034,.036,.060]],halo:[[.035,.022,.012],.24,.2],cloud:[[.030,.032,.048],[.05,.038,.036],[.010,.014,.027],[.016,.017,.028]],
  disc:[[.80,.90,1],5,.0082,.0072,.05],env:[.020,.024,.036],shaft:[.4,.55,.8],vap:.12,refl:[.022,.034,.068],glint:[.25,.30,.4],stars:1,sat:.9,fill:.45,expo:'3.7'},
 // an April evening in the snow: low sun in the west, pink haze, blue shade
 dusk:{sun:[257,15],col:[1,.70,.46],K:7.4,haze:[[.40,.46,.64],[.60,.52,.60],[1.02,.62,.40],[1.35,.66,.32],.24,.6],glowK:[-.1,.98,.92],zen:[[.075,.15,.34],[.13,.20,.40]],mid:[[.30,.40,.62],[.78,.46,.38]],halo:[[1.35,.70,.34],.22,.36],cloud:[[1.55,.86,.62],[1.9,1.05,.62],[.34,.38,.54],[.54,.42,.46]],
  disc:[[1,.86,.70],26,.0105,.0080,.7],env:[.27,.26,.27],shaft:[6.4,4.2,2.6],vap:1,refl:[.24,.36,.60],glint:[2.4,1.4,.8],sat:1,air:[-480,120,.00004,.00020,.000045]}}; // clear mountain air, haze down in the valley
 // a hot June afternoon: high sun in the south-west, pale sky, dust in the distance
LOOKS.afternoon={sun:[248,41],col:[1,.90,.74],K:7.4,haze:[[.46,.56,.70],[.60,.65,.72],[.90,.80,.64],[.55,.42,.24],.22,.5],glowK:[-.1,.98,.7],zen:[[.085,.19,.42],[.12,.24,.47]],mid:[[.27,.44,.68],[.46,.54,.66]],halo:[[.80,.62,.38],.22,.35],cloud:[[1.45,1.28,1.05],[1.7,1.42,1.05],[.50,.56,.66],[.62,.62,.64]],
  disc:[[1,.95,.86],30,.0098,.0080,.6],env:[.36,.36,.34],shaft:[4.2,3.7,2.8],vap:0,refl:[.26,.42,.66],glint:[2.2,1.8,1.2],sat:.98};
export const LOOK=LOOKS[MAP.look]||LOOKS.dawn;
const dir=([a,e])=>{const az=a*Math.PI/180,el=e*Math.PI/180;return new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize()};
export const SUN=dir(LOOK.sun);
export const FOG=.0009;                                        // nominal scene.fog.density; the shader works relative to it
const f=n=>Number(n).toFixed(5);export const v3=a=>`vec3(${a.map(f).join(',')})`;
export const SUNG=v3(SUN.toArray()),GLOWG=LOOK.glow?v3(dir(LOOK.glow).toArray()):SUNG;const Z=LOOK.haze,GK=LOOK.glowK.map(f);
// Linear HDR. The haze function is used by both the sky horizon and the fog so distant hills melt into the sky exactly.
export const HAZE=`
vec3 cineHaze(vec3 d){
 vec2 h=normalize(d.xz+vec2(1e-5));float s=dot(h,normalize(${GLOWG}.xz));
 vec3 c=mix(${v3(Z[0])},${v3(Z[1])},smoothstep(-1.,.25,s));
 c=mix(c,${v3(Z[2])},smoothstep(${GK[0]},${GK[1]},s)*${GK[2]});
 float g=max(dot(normalize(d),${GLOWG}),0.);
 return c+${v3(Z[3])}*(${f(Z[4])}*pow(g,6.)+${f(Z[5])}*pow(g,50.));
}`;
// Haze hugging the river: sigma(y)=base+low*exp(-(y-y0)/H), integrated analytically along the view ray, and more of it beyond 1.5 km. LOOK.air: [y0, H, base, low, beyond]
const AIR=LOOK.air||[-9,13,.00012,.0006,.00012],AY=AIR[0]<0?'+'+f(-AIR[0]):'-'+f(AIR[0]),A5=AIR.slice(2).map(v=>v.toFixed(7));
export const FOGFN=`${HAZE}
float cineFog(vec3 rel,float camY,float k){
 float d=length(rel),H=${f(AIR[1])},a0=exp(-clamp((camY${AY})/H,-1.,30.)),dy=rel.y/H;
 float a1=exp(-clamp((camY+rel.y${AY})/H,-1.,30.));
 float m=abs(dy)>.002?(a0-a1)/dy:.5*(a0+a1);
 return 1.-exp(-d*k*(${A5[0]}+${A5[1]}*max(m,0.))-max(d-1500.,0.)*k*${A5[2]});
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
gl_FragColor.rgb=mix(gl_FragColor.rgb,cineHaze(rel)${MAP.city?'*fogColor':''},cineFog(rel,cameraPosition.y,k));}
#endif`}
