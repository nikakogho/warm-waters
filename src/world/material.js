import {SURVEY_PLASTER,SURVEY_PANES} from '../city/frontage-surface.js';
// World materials. Attributes: uv (tiles), color (sqrt tint*AO, a = age), fx = [layer, emissive, wind, streak].
import {MAP} from './maps/index.js';
import * as THREE from 'three';
import {L,FOL} from './textures.js';
import {towerFinish} from './tower-paint.js';
import {FX} from './geo.js';
import {FACADE} from './facade.js';import {SUNG} from '../cine/look.js';
import {scanArrays,groundTexture,noiseTexture} from './surface.js';
export const QL={low:0,medium:1,high:2,ultra:3};
const VH=`attribute vec4 fx;varying vec2 vU;varying vec4 vFx;varying vec3 vW,vNw;flat varying float vL;uniform float uTime;`;
const WP=`vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
wq=modelMatrix*wq;`;
const WIND=`if(fx.z>0.){${WP}vec3 q=wq.xyz;float g=.55+.45*sin(uTime*.55+q.x*.05+q.z*.04),w=fx.z*g;vec3 o=vec3(w*(.17*sin(uTime*1.7+q.x*.35+q.z*.22)+.05*sin(uTime*5.1+q.y*2.+q.x)),w*.02*sin(uTime*3.7+q.x*3.),w*(.12*sin(uTime*1.3+q.z*.4+q.x*.17)+.045*sin(uTime*6.3+q.z*2.3)));
#ifdef USE_INSTANCING
o=o*mat3(instanceMatrix)/max(.001,dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz));
#endif
transformed+=o;}`;
const VM=`{${WP}vW=wq.xyz;}vU=uv;vFx=fx;vL=floor(fx.x*255.+.5);
#ifdef USE_INSTANCING
vNw=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
#else
vNw=mat3(modelMatrix)*normal;
#endif
`;
const VCOL=`#include <color_vertex>
vColor.rgb=color.rgb*color.rgb;
#ifdef USE_INSTANCING_COLOR
vColor.rgb*=instanceColor.rgb;
#endif`;
const SAMP=`precision highp sampler2DArray;uniform sampler2DArray uC,uD,uSC,uSD;uniform sampler2D uG,uN;uniform vec4 uMap[64],uAvg[64];uniform float uTime;
const vec4 GR=vec4(${FX.x0}.,${FX.z0}.,${FX.x1-FX.x0+1}.,${FX.z1-FX.z0+1}.);
vec3 ground(vec2 p){return texture(uG,(p-GR.xy+.5)/GR.zw).rgb;}
// c = albedo,height  d = normal.xy,roughness,occlusion
void raw(int l,vec2 uv,vec2 dx,vec2 dy,out vec4 c,out vec4 d){vec4 m=uMap[l];if(m.x<0.){c=textureGrad(uC,vec3(uv,float(l)),dx,dy);d=textureGrad(uD,vec3(uv,float(l)),dx,dy);float h=d.a;c.a=h;d.a=mix(.62,1.,smoothstep(.05,.45,h));}
 else{uv*=m.y;dx*=m.y;dy*=m.y;c=textureGrad(uSC,vec3(uv,m.x),dx,dy);d=textureGrad(uSD,vec3(uv,m.x),dx,dy);c.rgb=min(c.rgb*uAvg[l].rgb,vec3(.95));}}
void samp(int l,vec2 uv,vec2 dx,vec2 dy,out vec4 c,out vec4 d){
#if QL>1
 if(uAvg[l].w>.5){float k=textureGrad(uN,uv*.17,dx*.17,dy*.17).r*7.,f=fract(k),i=floor(k);vec2 a=sin(vec2(3.,7.)*i)*.43,b=sin(vec2(3.,7.)*(i+1.))*.43;vec4 c1,d1;raw(l,uv+a,dx,dy,c,d);f=smoothstep(.3,.7,f);if(f>.01){raw(l,uv+b,dx,dy,c1,d1);f=smoothstep(-.25,.25,(f-.5)*1.2+(c1.a-c.a)*.5+(f>.99?1.:0.));c=mix(c,c1,f);d=mix(d,d1,f);}return;}
#endif
 raw(l,uv,dx,dy,c,d);}`;
const FH=`varying vec2 vU;varying vec4 vFx;varying vec3 vW,vNw;flat varying float vL;vec4 gD;vec2 gUV;float gAO;float gM;vec3 gE;vec2 gB;`;
// tangent-space normal from uv derivatives, plus an optional world bump gB (height differences per pixel)
const BUMP=`{vec2 nn=(gD.xy*2.-1.);vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(gUV),s1=dFdy(gUV);vec3 Q1=cross(q1,normal),Q0=cross(normal,q0);vec3 T=Q1*s0.x+Q0*s1.x,Bt=Q1*s0.y+Q0*s1.y;float det=max(dot(T,T),dot(Bt,Bt));float sc=det==0.?0.:inversesqrt(det);normal=normalize(T*(nn.x*sc)+Bt*(nn.y*sc)+normal*sqrt(max(.05,1.-dot(nn,nn))));
#if QL>0
if(gB.x!=0.||gB.y!=0.){vec3 r1=cross(q1,normal),r2=cross(normal,q0);float dt=dot(q0,r1);normal=normalize(abs(dt)*normal-sign(dt)*(gB.x*r1+gB.y*r2));}
#endif
}`;
// interior seen through a window: a box room behind the pane, furniture-free, with curtains, some lamps lit
const NIGHT=MAP.look?'.22':'1.'; // daylight that reaches into a room
const GLASS=`vec3 room(vec2 u,float id,vec3 V,float lit,out float curtain){vec3 h=fract(sin(vec3(id*12.99,id*78.23,id*37.7))*43758.5);vec3 d=vec3(V.xy/vec2(1.05,1.65),V.z);d.z=min(d.z,-.08);vec3 lo=vec3(-.9-h.x,-.55,-2.6-h.y),hi=vec3(1.7+h.z,1.35,0.);vec3 p=vec3(u,0.);vec3 t=max((lo-p)/d,(hi-p)/d);t=mix(t,vec3(99.),vec3(lessThan(abs(d),vec3(1e-4))));float k=min(t.x,min(t.y,t.z));vec3 q=p+d*k;vec3 wall=mix(vec3(.52,.42,.30),mix(vec3(.30,.38,.36),vec3(.48,.30,.24),h.x),step(.4,h.y));vec3 c=k==t.y?(d.y<0.?vec3(.20,.12,.07):vec3(.55,.52,.46)):wall;
 if(k==t.z){vec2 f=abs(q.xy-vec2(.3+h.z*.5,.62));if(max(f.x*1.2,f.y)<.2)c=mix(vec3(.12,.08,.05),vec3(.45,.40,.28),step(max(f.x*1.2,f.y),.165));if(q.y<.12+h.x*.2&&abs(q.x-h.y)<.5)c=vec3(.10,.06,.04);}
 float fall=1./(1.+dot(q-vec3(.5,1.1,-1.3),q-vec3(.5,1.1,-1.3))*1.1);vec3 e=c*(vec3(1.,.62,.30)*lit*fall*3.2+vec3(.05,.065,.085)*${NIGHT}*(1.+q.z*.25));
 float cx=min(u.x,1.-u.x),wd=.08+.24*h.z+.03*sin(u.y*7.+id);float fold=.5+.5*sin(u.x*70.+h.x*9.+sin(u.y*5.)*.8);curtain=(1.-smoothstep(wd-.01,wd+.01,cx))*step(.25,h.x);float lace=step(.7,h.y)*step(u.y,.62);curtain=max(curtain,lace*.75);vec3 cc=mix(vec3(.62,.58,.50),vec3(.46,.20,.16),step(.75,h.z)*(1.-lace))*(.45+.5*fold);e=mix(e,cc*(vec3(1.,.7,.42)*lit*.55+vec3(.16,.17,.19)*${NIGHT}),curtain);return e;}`;
export function makeMaterials(tex,ctx,G){const DEEP=G.deep!==undefined;const q0=ctx.settings.quality,mats=ctx.mats;let scan=scanArrays(ctx.renderer,mats,q0,tex.means),level=QL[q0]??2;
 const shared={uC:{value:tex.color},uD:{value:tex.detail},uF:{value:tex.foliage},uSC:{value:scan.C},uSD:{value:scan.D},uMap:{value:scan.map},uAvg:{value:scan.avg},uG:{value:groundTexture(G)},uN:{value:noiseTexture()},uTime:{value:0},uGrass:{value:60}},all=[];
 const reg=(m,key,fn)=>{m.defines={...m.defines,QL:level};m.onBeforeCompile=s=>{Object.assign(s.uniforms,shared);fn(s)};m.customProgramCacheKey=()=>key+m.defines.QL;all.push(m);return m};
 const vert=(s,pre='',post='')=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VH).replace('#include <color_vertex>',VCOL).replace('#include <begin_vertex>','#include <begin_vertex>\n'+pre+VM+post)};
 const aoMap=`#include <aomap_fragment>
reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=gAO*gAO;`;
 const opaque=reg(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1}),'tbo',s=>{vert(s);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SAMP+FH+GLASS)
   .replace('#include <map_fragment>',`gUV=vU;gB=vec2(0.);gE=vec3(0.);gM=0.;int li=int(vL+.5);vec2 dX=dFdx(vU),dY=dFdy(vU);vec4 c,d;vec3 Nw=normalize(vNw);float age=vColor.a;
if(li==${L.glass}){vec2 u=fract(vU);float id=floor(vU.x+.0001)+floor(vU.y+.0001)*17.;vec3 vd=normalize(vW-cameraPosition),T=normalize(vec3(Nw.z,0.,-Nw.x)+1e-5);vec3 V=vec3(dot(vd,T),vd.y,dot(vd,Nw));
 float ed=min(min(u.x,1.-u.x),min(u.y,1.-u.y)),fw=max(fwidth(vU.x),fwidth(vU.y));int ps=int(vFx.w*8.+.5);float mx=ps==2?.36:.5,my=ps==1?.36:.7,mt=ps==1?.017:.02;
 float fr=max(1.-smoothstep(.052-fw,.052+fw,ed),max(1.-smoothstep(.03-fw,.03+fw,abs(u.x-mx)),ps==2?0.:1.-smoothstep(mt-fw,mt+fw,abs(u.y-my))));if(ps==1)fr=max(fr,1.-smoothstep(mt-fw,mt+fw,abs(u.y-.68)));if(ps==3)fr=max(fr,step(u.y,.7)*(1.-smoothstep(.010-fw,.010+fw,abs(abs(u.x-.5)-.24))));
 float cu;vec3 e=room(u,id,V,vFx.y,cu);float dust=texture(uN,vW.xy*.7+vW.z*.7).r;vec4 pc,pd;raw(${L.woodTrim},vU*vec2(1.,1.6),dX,dY,pc,pd);c=vec4(mix(vec3(.018,.021,.022)+dust*dust*.03,pc.rgb*vColor.rgb*(.75+.4*dust),fr),1.);gE=e*(1.-fr);d=vec4(mix(vec2(.5)+(texture(uN,vW.xz*.31+vW.y*.27).rg-.5)*.012,pd.xy,fr),mix(.05+dust*.14,.6,fr),1.);diffuseColor.rgb=c.rgb;gAO=1.;}
else{
 // Keep the metal scan's roughness and local relief but not its green
 // pigment. Both the live tower and skyline use the same vertex colours.
 bool enamel=li==${towerFinish};
 if(enamel)li=${L.paint};
 samp(li,vU,dX,dY,c,d);
 if(enamel)c.rgb=vec3(.54+.46*dot(c.rgb,vec3(.25,.6,.15)));
#if QL>0
 vec4 n1=texture(uN,vec2(vW.x+vW.z,vW.y)*.23),n2=texture(uN,(vW.xz+vW.yy*vec2(.7,.3))*.045);vec3 gr=ground(vW.xz+Nw.xz*.75);float hg=vW.y-gr.x${G.deep!==undefined?`+(vW.y<gr.x-3.?gr.x-(${G.deep.toFixed(2)}):0.)`:''},wall=1.-smoothstep(.35,.75,abs(Nw.y)),dist=length(vViewPosition);
${DEEP?`bool dp=vW.y<gr.x-3.;
 // under ground: the painted metal and wood scans are pulled to a neutral mean, so a tint means what it says; paint comes off in flakes over damp walls
 if(!enamel&&(li==${L.metal}||li==${L.paint}))c.rgb=min(c.rgb*vec3(3.1,2.1,4.1),vec3(.92));else if(dp&&li==${L.metalWorn})c.rgb=min(mix(vec3(dot(c.rgb,vec3(.33))),c.rgb,.45)*6.,vec3(.85));else if(dp&&li==${L.planks})c.rgb=mix(vec3(dot(c.rgb,vec3(.4,.4,.2))),c.rgb,.55)*1.1;else if(dp&&li==${L.woodTrim})c.rgb=mix(vec3(dot(c.rgb,vec3(.33))),c.rgb*vec3(.82,1.2,1.75),.30);
 if(dp&&li==${L.plaster}){bool fl=abs(Nw.y)<.02;vec2 q=fl?vec2(vW.x+vW.z,vW.y):vec2(vW.x+vW.y*.2,vW.z);vec4 f1=texture(uN,q*.21),f2=texture(uN,q*.83+.37);float blk=1.-smoothstep(.02,.04,dot(vColor.rgb,vec3(.33))),low=smoothstep(1.9,.25,hg);
  float m=mix(f1.g*.42+f2.r*.40+f2.a*.18,f1.r*.62+f2.g*.30+f2.a*.08,blk),th=mix(.725-.10*age-.15*low*(.3+.7*age),.5,blk),t=smoothstep(th,th+.008,m),rim=smoothstep(th-.03,th,m)*(1.-t),dp2=smoothstep(th+.11,th+.125,m)*(1.-blk);
  vec3 pa=vColor.rgb,un=mix(vec3(.62,.585,.50),vec3(.70,.67,.58),blk)*(.7+.6*f2.b);un=mix(un,vec3(.36,.32,.26),dp2);pa*=.80+.40*f1.a;pa=mix(pa,vec3(dot(pa,vec3(.33)))*1.25+.05,.35*smoothstep(.5,.7,f1.b)*age*(1.-blk));
  diffuseColor.rgb=mix(pa,un,t);c.rgb*=1.-rim*.45*(1.-blk*.5);float hb=smoothstep(th-.002,th+.01,m)*-.006;gB=vec2(dFdx(hb),dFdy(hb));d.z=mix(.62,.95,t);
  float ed=.10+.62*f1.b*f1.b+.10*f2.g,wt=smoothstep(ed+.05,ed-.05,hg)*wall,tl=smoothstep(.07,.0,abs(hg-ed-.02))*wall,run=texture(uN,vec2(q.x*.9,q.y*.045)).b;
  c.rgb=mix(c.rgb,c.rgb*vec3(.40,.33,.24),wt*.8*(.4+.6*age));c.rgb*=mix(vec3(1.),vec3(.62,.47,.30),tl*age);d.z=mix(d.z,.38,wt*.5);
  c.rgb=mix(c.rgb,vec3(.10,.10,.09),smoothstep(.50,.62,f2.a*.6+f1.r*.4)*smoothstep(.55,.0,hg)*wall*age*.85);
  c.rgb=mix(c.rgb,vec3(.95,.93,.88)*.9,smoothstep(.62,.74,f2.b)*smoothstep(ed,ed+.1,hg)*smoothstep(ed+.9,ed+.2,hg)*wall*.4*age*(1.-blk));
  c.rgb*=mix(vec3(1.),vec3(.60,.48,.35),smoothstep(.56,.74,run)*(fl?.75:.0)*age);if(!fl)c.rgb*=mix(vec3(1.),vec3(.66,.56,.42),smoothstep(.56,.7,f1.r)*.7*age);}
 else if(dp&&li==${L.corrugated}){vec2 q=vec2(vW.x+vW.z,vW.y);vec4 f1=texture(uN,q*vec2(.5,.16)),f2=texture(uN,q*vec2(1.7,.7));float ru=smoothstep(.50,.66,f1.r*.45+f2.g*.35+smoothstep(.9,.0,hg)*.30);diffuseColor.rgb=mix(vColor.rgb*(.75+.5*f1.b),vec3(.115,.062,.036)*(.7+.8*f2.r),ru);d.z=mix(.6,.95,ru);}
 else `:''}// plaster falls off in sheets and shows the brick: low walls, corners and old houses first
 if(li==${L.plaster}||li==${L.plasterWorn}){float mk=n2.r*.5+n1.g*.34+n1.a*.09+smoothstep(1.5,0.,hg)*.10+age*.26,th=.80-(li==${L.plasterWorn}?.045:0.),t=smoothstep(th,th+.012,mk),rim=smoothstep(th-.055,th,mk)*(1.-t);if(t>.01){vec4 cb,db;vec2 bu=vU*${(4/1.5).toFixed(3)};raw(${L.brick},bu,dX*2.667,dY*2.667,cb,db);cb.rgb*=.72+.3*smoothstep(th,th+.05,mk);c=mix(c,cb,t);d=mix(d,db,t);diffuseColor.rgb=mix(vColor.rgb,vec3(.86,.78,.72)*(.5+.5*dot(vColor.rgb,vec3(.33))),t);}else diffuseColor.rgb=vColor.rgb;c.rgb*=1.-rim*.16;float hb=smoothstep(th-.004,th+.016,mk)*-.018;gB=vec2(dFdx(hb),dFdy(hb));
  c.rgb*=mix(vec3(1.),vec3(.90,.93,.97),smoothstep(.45,.75,n2.b));c.rgb*=.9+.18*n1.r;}
 else if(li==${L.woodTrim}||li==${L.shutter}||li==${L.door}||li==${L.paint}||li==${L.metal}){diffuseColor.rgb=vColor.rgb;float wr=smoothstep(.60,.72,texture(uN,vU*vec2(.9,.23)).b*.55+texture(uN,vU*vec2(3.1,.4)).a*.30+age*.22);vec3 bare=(li==${L.metal}||li==${L.paint})?vec3(.17,.085,.045):vec3(.25,.20,.155);float lm=dot(c.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,bare*1.1/max(.2,lm)*lm,wr*((li==${L.metal}||li==${L.paint})?.55:.85));d.z=mix(d.z,.92,wr);}
 else diffuseColor.rgb=vColor.rgb;
 // rain streaks: under sills (fx.w) and faintly everywhere on walls
 float st=texture(uN,vec2((vW.x+vW.z)*.55,vW.y*.028)).b,sa=clamp(vFx.w*1.1+wall*.10,0.,1.);c.rgb*=1.-wall*sa*smoothstep(.42,.72,st+vFx.w*.16)*vec3(.50,.52,.55);
 // splash dirt and moss where walls meet the ground
 float g1=wall*smoothstep(1.25,-.1,hg+(n1.r-.5)*1.5);c.rgb=mix(c.rgb,c.rgb*vec3(.50,.43,.35)+vec3(.012,.009,.006),g1*.8);d.z=mix(d.z,.95,g1*.7);
 bool stone=li==${L.rubble}||li==${L.fortress}||li==${L.brick}||li==${L.brickDome}||li==${L.ashlar}||li==${L.concrete}||li==${L.terracotta}||li==${L.pavers}||li==${L.rock};if(stone){float up=smoothstep(.25,.9,Nw.y),mo=n2.g*.55+n1.b*.3+gr.y*.28+up*.10+smoothstep(.9,0.,hg)*.13*wall-c.a*.12;mo=smoothstep(.60,.76,mo);${DEEP?`if(dp){mo*=.12;float w1=smoothstep(.44,.60,n1.r*.6+n2.b*.4)*smoothstep(.7,.95,Nw.y);d.z=mix(d.z,.22,w1*.8);c.rgb*=mix(vec3(1.),vec3(.60,.54,.45),w1);}`:''}c.rgb=mix(c.rgb,vec3(.052,.066,.022)*(.6+1.1*n1.a),mo*.72);d.z=mix(d.z,.98,mo);float lich=smoothstep(.70,.80,n1.g*.6+n2.a*.45);c.rgb=mix(c.rgb,vec3(.42,.38,.26),lich*.22*(1.-mo));}
 c.rgb*=mix(vec3(.80,.81,.84),vec3(1.12,1.10,1.06),smoothstep(.25,.75,n2.b));
 // close-up grain, so nothing goes smooth under your nose
 if(dist<9.){float k=smoothstep(9.,2.,dist);vec4 mg=texture(uN,vU*3.7+vW.yy*.13);c.rgb*=1.+(mg.a-.5)*.30*k;d.xy+=(mg.ar-.5)*.10*k;d.z=clamp(d.z+(mg.a-.5)*.16*k,.03,1.);}
#else
 diffuseColor.rgb=vColor.rgb;c.rgb*=.86+.3*texture(uN,vW.xz*.02+vW.yy*.013).r;
#endif
 gM=uMap[li].w;gAO=d.a;gE=vFx.y*vec3(1.,.62,.28)*2.2*(.25+dot(c.rgb,vec3(.4)));diffuseColor.rgb*=c.rgb;}

if(cineWet>0.&&(li==${L.asphalt}||li==${L.pavers})){
 float wet=cineWet*smoothstep(.65,.96,Nw.y);
 d.z=mix(d.z,.18,wet);diffuseColor.rgb*=1.-.32*wet;
}
gD=d;diffuseColor.a=1.;`).replace('#include <color_fragment>','')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gD.z,.04,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
   .replace('#include <normal_fragment_maps>',BUMP).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;').replace('#include <aomap_fragment>',aoMap)});
 // fronts outside the play area: windows, galleries and trim are drawn (facade.js). fx = [style+8*floors, seed, bay width /10 m, flags: 1 shop 2 brick 4 stone]; uv = bays, floors
 const farWall=reg(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0}),'tbw',s=>{vert(s);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SAMP+FH+FACADE)
   .replace('#include <map_fragment>',`gUV=vU;gB=vec2(0.);gM=0.;int sn=int(vL+.5),fl=int(vFx.w*255.+.5);float sd=floor(vFx.y*255.+.5);vec2 m=vec2(vFx.z*10.,3.2),pm=vU*m,dX=dFdx(pm),dY=dFdy(pm);vec3 Nw=normalize(vNw),T=normalize(vec3(Nw.z,0.,-Nw.x)+1e-5),vd=normalize(vW-cameraPosition);
int li=(fl&2)!=0?${L.brick}:(fl&4)!=0?${L.ashlar}:${L.plaster};float ms=(fl&2)!=0?1.5:(fl&4)!=0?3.:4.;vec4 c,d;raw(li,pm/ms+sd*.37,dX/ms,dY/ms,c,d);c.rgb*=vColor.rgb;
#if QL>0
vec4 n1=texture(uN,vec2(vW.x+vW.z,vW.y)*.19),n2=texture(uN,(vW.xz+vW.yy*vec2(.7,.3))*.035);float st=texture(uN,vec2((vW.x+vW.z)*.4,vW.y*.028)).b;
c.rgb*=mix(vec3(.82,.83,.86),vec3(1.12,1.09,1.03),smoothstep(.25,.75,n2.b));c.rgb*=1.-.30*vColor.a*smoothstep(.45,.75,st);
if(li==${L.plaster}){float t=smoothstep(.72,.75,n2.r*.5+n1.g*.36+vColor.a*.24);c.rgb=mix(c.rgb,vec3(.30,.185,.125)*(.7+.6*n1.a),t*.8);c.rgb*=.92+.16*n1.r;}
#endif
${SURVEY_PLASTER}
float gl,lit;vec2 tl,w=abs(dX)+abs(dY);facade(vU,w,m,sn&7,float(sn>>3),sd,float(fl&1),vec3(dot(vd,T),vd.y,dot(vd,Nw)),vec3(dot(${SUNG},T),${SUNG}.y,dot(${SUNG},Nw)),c.rgb,gl,lit,tl);
${SURVEY_PANES}
float ff=smoothstep(.05,.6,max(w.x,w.y));gE=vec3(1.,.60,.27)*lit*.55;gD=vec4(mix(d.xy,vec2(.5)+tl*.035,gl),mix(d.z,mix(.07,.32,ff),gl),1.);gAO=1.;diffuseColor.rgb=c.rgb;diffuseColor.a=1.;`).replace('#include <color_fragment>','')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gD.z,.05,1.);').replace('#include <normal_fragment_maps>',BUMP).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;').replace('#include <aomap_fragment>',aoMap)});
 // leaves and cut-out panels; leaves let the sun through
 const LEAF=`void RE_Direct_Leaf(const in IncidentLight dl,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 cc,const in PhysicalMaterial mt,inout ReflectedLight r){RE_Direct_Physical(dl,gp,gn,gv,cc,mt,r);if(gLeaf>.5){float b=clamp(-dot(gn,dl.direction)*.8+.35,0.,1.),fw=pow(clamp(dot(-gv,dl.direction)*.5+.5,0.,1.),4.);r.directDiffuse+=dl.color*mt.diffuseColor*vec3(1.05,1.25,.35)*(b*.24+fw*.30)*gTh;}}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf`;
 const CUTFRAG=`uniform sampler2DArray uF;float gLeaf,gTh;vec4 cutTex(vec2 u,float l){return l>=${FOL}.?texture(uF,vec3(u,l-${FOL}.)):texture(uC,vec3(u,l));}`;
 const cutout=reg(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide,alphaTest:.5}),'tbc',s=>{vert(s,WIND);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SAMP+FH+CUTFRAG)
   .replace('#include <map_fragment>',`gLeaf=vL>=${FOL}.?1.:0.;vec4 tc=cutTex(vU,vL);float sh=(tc.a-.42)/max(fwidth(tc.a),.0015)+.5;tc.a=clamp(sh,0.,1.);gTh=vColor.a;diffuseColor=vec4(tc.rgb*vColor.rgb,tc.a);diffuseColor.rgb*=.78+.44*texture(uN,vW.xz*.031+vW.yy*.02).g;`).replace('#include <color_fragment>','')
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=gLeaf>.5?.62:texture(uD,vec3(vU,vL)).b;`)
   .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+LEAF)
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vFx.y*tc.rgb;')
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
if(gLeaf>.5){normal=normalize(vNormal);vec2 du=vec2(cutTex(vU+vec2(.004,0.),vL).g-cutTex(vU-vec2(.004,0.),vL).g,cutTex(vU+vec2(0.,.004),vL).g-cutTex(vU-vec2(0.,.004),vL).g);normal=normalize(normal+vec3(-du,0.)*1.1);}`)});
 const cutDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaTest:.5,side:THREE.DoubleSide});cutDepth.onBeforeCompile=s=>{Object.assign(s.uniforms,shared);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 fx;varying vec2 vU;flat varying float vL;uniform float uTime;').replace('#include <begin_vertex>','#include <begin_vertex>\n'+WIND+'vU=uv;vL=floor(fx.x*255.+.5);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uC;varying vec2 vU;flat varying float vL;'+CUTFRAG).replace('#include <map_fragment>','diffuseColor.a*=smoothstep(.2,.55,cutTex(vU,vL).a);')};
 // grass blades: instanced geometry, shrinks away with distance instead of popping
 const grass=reg(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0,side:THREE.DoubleSide}),'tbg',s=>{s.uniforms.uGrass=shared.uGrass;vert(s,`{vec3 bp=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float dd=distance(bp.xz,cameraPosition.xz),kk=1.-smoothstep(uGrass*.55,uGrass,dd+fract(bp.x*7.3+bp.z*3.1)*uGrass*.2);transformed*=vec3(mix(.6,1.,kk),kk,mix(.6,1.,kk));}`+WIND);s.vertexShader=s.vertexShader.replace('uniform float uTime;','uniform float uTime,uGrass;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+SAMP+FH+'float gLeaf,gTh;').replace('#include <map_fragment>','gLeaf=1.;gTh=vU.y*1.2;diffuseColor.rgb=vColor.rgb*(.72+.55*texture(uN,vW.xz*.045).g);').replace('#include <color_fragment>','').replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+LEAF).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')});
 // terrain: seven ground layers blended by height, with wear, puddles and leaf fall
 const LY=[[L.cobble,1.9],[L.pavers,3],[L.asphalt,6],[L.dirt,3.6],[L.grass,3],[L.rock,5],[L.gravel,2.4]];
 const terrain=reg(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0}),'tbt',s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 wa;attribute vec4 wb;varying vec4 vA,vB;varying vec3 vW,vN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=wa;vB=wb;vW=position;vN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
${SAMP}varying vec4 vA,vB;varying vec3 vW,vN;vec4 gD;vec2 gUV,gB;float gAO;
float gw[7];
void lay(int i,int l,float m,vec2 p,vec2 dx,vec2 dy,inout vec4 c,inout vec4 d,inout float mx){float w=gw[i];if(w<.03)return;vec4 a,b;samp(l,p/m,dx/m,dy/m,a,b);float k=w*1.35+a.a*.55,o=clamp((k-mx)/.16+.5,0.,1.);if(mx<0.)o=1.;c=mix(c,a,o);d=mix(d,b,o);mx=max(mx,k);}`)
   .replace('#include <map_fragment>',`vec3 an=abs(vN);vec2 p=vW.xz;
// Smoothed normals lean over terrace rims. A wall UV on the flat top
// collapses a texture axis. Keep the lighting normal and steep slopes.
vec3 plane=abs(cross(dFdx(vW),dFdy(vW)));
if(an.y<.62&&max(plane.x,plane.z)>.15*plane.y)p=an.x>an.z?vW.zy:vW.xy;
vec2 dx=clamp(dFdx(p),-2.,2.),dy=clamp(dFdy(p),-2.,2.);gUV=p;gB=vec2(0.);vec4 n1=texture(uN,vW.xz*.21),n2=texture(uN,vW.xz*.037);
gw[0]=vA.x;gw[1]=vA.y;gw[2]=vA.z;gw[3]=vA.w;gw[4]=vB.x;gw[5]=vB.y;gw[6]=vB.z;
#if QL>0
for(int i=0;i<7;i++)if(gw[i]>.01&&gw[i]<.99)gw[i]=clamp(gw[i]+(n1.r-.5)*.55+(n1.a-.5)*.2,0.,1.);
#endif
vec4 c=vec4(.2),d=vec4(.5,.5,.9,1.);float mx=-1.;
${LY.map(([l,m],i)=>`lay(${i},${l},${m.toFixed(1)},p,dx,dy,c,d,mx);`).join('\n')}
float pud=0.;
#if QL>0
{vec3 gr=ground(vW.xz);float road=clamp(vA.x+vA.y+vA.z,0.,1.),grs=vB.x;
 c.rgb*=mix(vec3(.74,.76,.80),vec3(1.16,1.12,1.05),smoothstep(.25,.75,n2.r*.7+n1.g*.3));
 c.rgb=mix(c.rgb,c.rgb*vec3(1.35,1.12,.72),grs*smoothstep(.45,.8,n2.g)*.8);                     // sun-burnt grass
 float edge=road*smoothstep(-1.1,.2,gr.z+(n1.b-.5)*.9);c.rgb=mix(c.rgb,vec3(.135,.105,.072)*(.6+.9*n1.a),edge*.55*(1.-c.a*.5)); // earth washed onto the kerbs
 float ms=road*smoothstep(.62,.8,n2.b*.6+n1.g*.35+edge*.12)*(1.-smoothstep(.25,.6,c.a));c.rgb=mix(c.rgb,vec3(.05,.075,.022),ms*.75);d.z=mix(d.z,.97,ms); // moss between stones
 float flatk=smoothstep(.985,.998,vN.y+.004);pud=road*flatk*smoothstep(.655,.70,n2.a*.62+n1.b*.24-c.a*.10+(1.-road)*-.2+.10);
 float damp_=max(pud,road*.45*smoothstep(.45,.75,n2.a));damp_=max(damp_,vB.w);c.rgb*=1.-.45*damp_;d.z=mix(d.z,.38,damp_*.8);d.z=mix(d.z,.035,pud);d.xy=mix(d.xy,vec2(.5),pud);
 float dist=length(vViewPosition);if(dist<9.){float k=smoothstep(9.,2.,dist)*(1.-pud);vec4 mg=texture(uN,p*1.9);c.rgb*=1.+(mg.a-.5)*.34*k;d.xy+=(mg.ar-.5)*.10*k;}}
#else
d.z=mix(d.z,.3,vB.w);c.rgb*=(1.-.4*vB.w)*(.8+.4*n2.r);
#endif
d.z=mix(d.z,max(d.z,.88),clamp(vA.w+vB.x+vB.y,0.,1.)*(1.-vB.w)*(1.-pud)); // dry soil, grass and rock never shine
float wet=cineWet*clamp(vA.x+vA.y+vA.z,0.,1.);
d.z=mix(d.z,.18,wet);c.rgb*=1.-.32*wet;
gD=d;gAO=d.a;diffuseColor.rgb*=c.rgb;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gD.z,.03,1.);').replace('#include <normal_fragment_maps>',BUMP).replace('#include <aomap_fragment>',aoMap)});
 return{opaque,farWall,cutout,cutDepth,grass,terrain,shared,noise:shared.uN.value,
  setQuality(q){const n=QL[q]??2;if(n===level)return;if(Math.max(1,n)!==Math.max(1,level)&&scan.C.image?.width>1){scan.dispose();scan=scanArrays(ctx.renderer,mats,q,tex.means);shared.uSC.value=scan.C;shared.uSD.value=scan.D;shared.uMap.value=scan.map;shared.uAvg.value=scan.avg}level=n;for(const m of all){m.defines.QL=n;m.needsUpdate=true}}}}
