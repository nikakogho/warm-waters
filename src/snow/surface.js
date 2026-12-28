// Snow materials. Loaded only by a world with snow. Built on MeshStandardMaterial, so the game's cascaded shadows, fog and sky light apply.
//   const S=createSurface(ctx,{map,rect,tracks}); S.ground (terrain: groomed cords, wind ripples, tracks, ice), S.soft (roofs, cushions), S.cap(material) (snow lying on top of any object)
// map: half-float RGBA over rect [x0,z0,w,d]: R groomed 0..1, G metres across the piste, B slope of the piste line dx/dz (or, with angle:true, the direction across it in radians from +x to +z), A ice 0..1.
import * as THREE from 'three';
const TAU=6.2831853;
// one tiling texture: RG slope of soft lumps, BA slope of wind ripples (they run along x; the shader turns them)
function relief(n=512){const h=new Float32Array(n*n),r=new Float32Array(n*n),d=new Uint8Array(n*n*4),rnd=(x,y,s)=>{const q=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return q-Math.floor(q)};
 const ns=(u,v,p,s)=>{const x=u*p,y=v*p,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,k=a*a*a*(a*(a*6-15)+10),l=b*b*b*(b*(b*6-15)+10),m=q=>((q%p)+p)%p,A=rnd(m(i),m(j),s),B=rnd(m(i+1),m(j),s),C=rnd(m(i),m(j+1),s),D=rnd(m(i+1),m(j+1),s);return(A+(B-A)*k)*(1-l)+(C+(D-C)*k)*l};
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/n,v=j/n;h[j*n+i]=ns(u,v,5,1)+.5*ns(u,v,11,2)+.26*ns(u,v,23,3)+.13*ns(u,v,51,4)+.07*ns(u,v,110,5);
  const w=v*14+1.5*ns(u,v,4,7)+.55*ns(u,v,9,8),f=w-Math.floor(w),a=f<.72?f/.72:(1-f)/.28;r[j*n+i]=(a*a*(3-2*a))*(.25+.95*ns(u,v,6,9))*Math.min(1,Math.max(0,ns(u,v,5,10)*2.6-.5))} // long windward side, short lee side, broken into patches
 const g=(a,i,j,s)=>[(a[j*n+(i+1)%n]-a[j*n+(i-1+n)%n])*s,(a[((j+1)%n)*n+i]-a[((j-1+n)%n)*n+i])*s],e=v=>Math.max(0,Math.min(255,Math.round((v*.5+.5)*255)));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=g(h,i,j,9),b=g(r,i,j,4.2),k=(j*n+i)*4;d[k]=e(a[0]);d[k+1]=e(a[1]);d[k+2]=e(b[0]);d[k+3]=e(b[1])}
 const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
const PARS=`
uniform sampler2D sRel,sMap,sTrk,sTrk2;uniform vec4 sRect,sWin,sWin2;uniform float sT;varying vec3 vSW;
float snLit=0.;
float sh13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 sh33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// single ice crystals: a grid whose cell follows the size of a pixel, each cell one tiny mirror
float snGlint(vec3 p,vec3 n,vec3 h,float px){float L=log2(max(px*1.6,.0035)/.0035),b=floor(L),o=0.;for(int i=0;i<2;i++){float c=.0035*exp2(b+float(i)),w=i==0?1.-(L-b):L-b;vec3 q=p/c,id=floor(q);vec3 r=sh33(id+b+float(i)),f=fract(q)-.5-(r-.5)*.5;vec3 m=normalize(n+(sh33(id*1.7+9.)-.5)*1.15);float g=pow(max(dot(m,h),0.),620.)*smoothstep(.45,.1,length(f));o+=w*g*step(.35,r.x);}return o;}
void RE_Direct_Snow(const in IncidentLight dl,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 cc,const in PhysicalMaterial mt,inout ReflectedLight r){RE_Direct_Physical(dl,gp,gn,gv,cc,mt,r);
 float nl=dot(gn,dl.direction),w=max(0.,(nl+.42)/1.42),through=pow(clamp(dot(-gv,dl.direction),0.,1.),5.);w=w*w-max(nl,0.)*max(nl,0.);
 r.directDiffuse+=dl.color*mt.diffuseColor*(vec3(.62,.80,1.)*max(w,0.)*.115+vec3(1.,.86,.66)*through*.055);snLit=max(snLit,dl.color.g);}
`;
const DIRECT='\n#undef RE_Direct\n#define RE_Direct RE_Direct_Snow\n';
const GROUND=`
#include <normal_fragment_maps>
vec3 gN=normalize((vec4(normal,0.)*viewMatrix).xyz);float px=length(fwidth(vSW)),dist=length(vViewPosition);
vec4 M=texture2D(sMap,(vSW.xz-sRect.xy)/sRect.zw);float groom=smoothstep(.25,.75,M.r+(texture2D(sRel,vSW.xz*.11).r-.5)*.5),ice=smoothstep(.3,.75,M.a+(texture2D(sRel,vSW.xz*.043).g-.5)*1.5)*groom,snCav=0.,snTone=0.;vec2 G=vec2(0.);
{ // untouched snow: lumps, wind ripples across the wind (blowing down and to the right), fine grain near the eye
 vec2 p=vSW.xz;mat2 R=mat2(.80,.60,-.60,.80);vec2 q=R*p;vec4 a=texture2D(sRel,q*.045),b=texture2D(sRel,p*.31),c=texture2D(sRel,q*vec2(.15,.26)+.37);
 vec2 lump=(a.rg-.5)*R*.62+(b.rg-.5)*.24,rip=((a.ba-.5)*1.15+(c.ba-.5)*.75)*R;float steep=smoothstep(.70,.86,gN.y);float pat=smoothstep(.40,.66,texture2D(sRel,p*.017+.13).r);rip*=mix(.16,.85,pat);G+=(lump*1.15+rip*steep)*(1.-groom);snCav+=(1.-groom)*dot(abs(rip),vec2(.12));
 vec4 f=texture2D(sRel,p*2.3);G+=(f.rg-.5)*(.34-.14*groom)*(1.-.8*ice)*smoothstep(26.,3.,dist);
 vec4 f2=texture2D(sRel,p*9.);G+=(f2.rg-.5)*.36*(1.-.7*ice)*smoothstep(6.,1.,dist);
 // skiers have been here: wide shallow scrapes on the piste
 vec4 s=texture2D(sRel,p*vec2(.12,.05)+.2);G+=(s.rg-.5)*.17*groom;snTone+=(s.r-.5)*groom*.10;}
{ // corduroy: ridges down the piste, in lanes as wide as the groomer
 float P=.085,u=M.g/P,fw=fwidth(M.g)/P,k=groom*(1.-smoothstep(.22,.62,fw))*(1.-.75*ice);vec2 du=vec2(1.,-M.b)/sqrt(1.+M.b*M.b);float lane=M.g/4.6,li=floor(lane),lf=fract(lane),seam=smoothstep(.035,.0,min(lf,1.-lf));
 float worn=smoothstep(.30,.62,texture2D(sRel,vSW.xz*.021+.6).g+.12);k*=mix(1.,.30,worn);G+=du*sin(u*${TAU})*.40*k;snCav+=k*(.5-.5*cos(u*${TAU}))*.10;G+=du*(lf<.5?1.:-1.)*seam*.32*groom*smoothstep(90.,30.,dist);snTone+=(mod(li,2.)<.5?1.:-1.)*.026*groom;}
{ // tracks: near texture first, the wide one beyond it
 vec2 d=abs(vSW.xz-sWin.xy)/sWin.z;float wn=1.-smoothstep(.44,.475,max(d.x,d.y));vec2 uv=vSW.xz*sWin.w;const float e=1./2048.;
 if(wn>0.){vec4 t=texture2D(sTrk,uv),x0=texture2D(sTrk,uv-vec2(e,0.)),x1=texture2D(sTrk,uv+vec2(e,0.)),z0=texture2D(sTrk,uv-vec2(0.,e)),z1=texture2D(sTrk,uv+vec2(0.,e));float dep=mix(.135,.032,groom);vec4 K=vec4(-dep,dep*.75,0.,0.);
  vec2 g=vec2(dot(x1-x0,K),dot(z1-z0,K))/(2.*sWin.z*e);g*=1./(1.+px*10.);G+=clamp(g,-1.6,1.6)*wn;snCav+=(t.r*.50-t.g*.10)*wn*mix(1.,.45,groom);ice=max(ice,t.b*wn*3.*groom);G*=1.-.35*t.r*wn*(1.-groom);}
 vec2 d2=abs(vSW.xz-sWin2.xy)/sWin2.z;float wf=(1.-smoothstep(.44,.475,max(d2.x,d2.y)))*(1.-wn);if(wf>0.){vec4 t=texture2D(sTrk2,vSW.xz*sWin2.w);snCav+=(t.r*.30-t.g*.06)*wf*mix(1.,.5,groom);}}
vec3 sN=normalize(vec3(gN.x/max(gN.y,.2)-G.x,1.,gN.z/max(gN.y,.2)-G.y));normal=normalize((viewMatrix*vec4(sN,0.)).xyz);
diffuseColor.rgb=mix(vec3(.90,.925,.955),vec3(.56,.70,.88),clamp(snCav,0.,.75))*(1.+snTone);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.74,.84),ice*.55);roughnessFactor=mix(mix(.86,.62,groom),.24,ice);
{ // spindrift: thin veils sliding over the surface with the wind
 vec2 w=vec2(.80,.60),n=vec2(-.60,.80);float a=dot(vSW.xz,w),c=dot(vSW.xz,n);float v=texture2D(sRel,vec2(a*.012-sT*.16,c*.085)).r*texture2D(sRel,vec2(a*.031-sT*.33,c*.19+.4)).g*4.;v=smoothstep(.98,1.75,v)*(.35+.65*smoothstep(.55,.95,1.-groom));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,1.,1.),v*.6);roughnessFactor=mix(roughnessFactor,.95,v);normal=normalize(mix(normal,normalize((viewMatrix*vec4(gN,0.)).xyz),v*.65));}
`;
const SOFT=`
#include <normal_fragment_maps>
vec3 gN=normalize((vec4(normal,0.)*viewMatrix).xyz);float px=length(fwidth(vSW)),dist=length(vViewPosition),ice=0.;
{vec4 a=texture2D(sRel,vSW.xz*.23+vSW.y*.1),b=texture2D(sRel,vSW.xz*1.7+vSW.y*.7);vec2 G=(a.rg-.5)*.5+(b.rg-.5)*.4*smoothstep(20.,3.,dist);gN=normalize(gN+vec3(-G.x,0.,-G.y)*max(gN.y,.25));normal=normalize((viewMatrix*vec4(gN,0.)).xyz);}
vec3 sN=gN;diffuseColor.rgb=vec3(.90,.925,.955);roughnessFactor=.85;`;
const END=`
#include <lights_fragment_end>
{vec3 V=normalize((vec4(vViewPosition,0.)*viewMatrix).xyz),H=normalize(V+snowSunDir);float lit=smoothstep(.02,.6,snLit),g=snGlint(vSW,sN,H,px)*smoothstep(75.,12.,dist);reflectedLight.directSpecular+=vec3(1.,.90,.76)*g*lit*26.;
 // skylight glitter in the shade: fewer, blue
 reflectedLight.indirectSpecular+=vec3(.55,.75,1.)*snGlint(vSW+3.7,sN,normalize(V+vec3(.1,1.,-.2)),px)*smoothstep(18.,2.,dist)*.5;
 // light that went into the snow comes out blue
 reflectedLight.indirectDiffuse*=vec3(.93,.99,1.07);}`;
export function createSurface(ctx,{map,rect,tracks,sun,angle=false}){
 const S=new THREE.Vector3().copy(sun).normalize(),U={sRel:{value:relief()},sMap:{value:map},sRect:{value:new THREE.Vector4(...rect)},sT:{value:0},...tracks.uniforms()};
 const varying=s=>{Object.assign(s.uniforms,U);s.vertexShader='varying vec3 vSW;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
vSW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
#else
vSW=(modelMatrix*vec4(transformed,1.)).xyz;
#endif`);s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\nconst vec3 snowSunDir=vec3('+S.toArray().map(v=>v.toFixed(5)).join(',')+');\n'+PARS+DIRECT)};
 const mk=(body,key)=>{const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:0});m.onBeforeCompile=s=>{varying(s);
   // roughness is chosen before the normal in three's order, so both land in the normal block
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',body).replace('#include <lights_fragment_end>',END)};m.customProgramCacheKey=()=>'snow'+key;return m};
 const caps=new Map();
 return{uniforms:U,ground:mk(angle?GROUND.replace('vec2(1.,-M.b)/sqrt(1.+M.b*M.b)','vec2(cos(M.b),sin(M.b))'):GROUND,'ground'+(angle?'A':'')),soft:mk(SOFT,'soft'),
  // snow on whatever faces the sky, with a ragged edge. Returns a changed copy; the shared original stays as it is
  cap(src,amount=.5){const k=src.uuid+amount;if(caps.has(k))return caps.get(k);const m=src.clone(),ob=src.onBeforeCompile,ck=src.customProgramCacheKey?.bind(src);m.onBeforeCompile=(s,r)=>{ob?.call(m,s,r);varying(s);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
vec3 scN=normalize((vec4(normal,0.)*viewMatrix).xyz),scG=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);float cap=smoothstep(${(1-amount).toFixed(2)}-.10,${(1-amount).toFixed(2)}+.14,scG.y*.75+scN.y*.25+(texture2D(sRel,vSW.xz*.9+vSW.y*.4).r-.5)*.55);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.89,.92,.955),cap);roughnessFactor=mix(roughnessFactor,.85,cap);metalnessFactor*=1.-cap;normal=normalize(mix(normal,normalize(vNormal),cap*.75));`)};m.customProgramCacheKey=()=>'snowcap'+amount+(ck?ck():'');caps.set(k,m);return m},
  update(dt){U.sT.value+=dt}}}
