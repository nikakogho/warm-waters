// Fragment shaders of the post chain.
const YC=`float L(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 fix(vec3 c){if(any(isnan(c))||any(isinf(c)))return vec3(0.);return clamp(c,0.,60.);}`;
// ambient occlusion + volumetric light, and depth into alpha
import {LOOK} from './look.js';
export const COMP=`uniform sampler2D tC,tD,tAO,tV;uniform vec2 px;uniform float aoK,vK;${YC}
void main(){vec3 c=fix(texture2D(tC,vUv).rgb);float d=texture2D(tD,vUv).x,z=d<.042?0.:d>=.99999?-1.:lin(d);
 if(aoK>0.&&z==0.)c*=1.+min(0.,texture2D(tAO,vUv).y);
 if(aoK>0.&&z>0.){float ao=texture2D(tAO,vUv).x;ao=mix(ao,1.,.45*smoothstep(.5,1.8,L(c)));vec3 alb=clamp(c/(L(c)+.25),0.,.8);c*=mix(vec3(1.),max(vec3(ao),((2.04*alb-.33)*ao+(-4.8*alb+.64))*ao*ao+(2.76*alb+.69)*ao),aoK);}
 if(vK>0.){vec4 v=vec4(0.);float w=0.;float zz=z<0.?900.:z;for(int i=0;i<4;i++){vec2 o=(vec2(i&1,i>>1)*2.-1.)*px*1.4;float dd=texture2D(tD,vUv+o).x,qz=dd<.042?0.:dd>=.99999?900.:lin(dd);float k=1./(.05+abs(qz-zz)/(zz+.5));v+=texture2D(tV,vUv+o)*k;w+=k;}v/=w;if(z!=0.)c=c*v.a+v.rgb;}
 gl_FragColor=vec4(c,z);}`;
export const TAA=`uniform highp sampler2D tC,tH;uniform mat4 ivp,pvp;uniform vec3 eye;uniform vec2 px;uniform float reset;${YC}
vec3 to(vec3 c){c/=1.+L(c);return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 un(vec3 c){vec3 r=vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);r=max(r,0.);return r/max(1.-L(r),.02);}
vec3 hist(vec2 u){vec2 p=u/px-.5,f=fract(p),b=floor(p)+.5,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;
 vec2 t0=(b-1.)*px,t3=(b+2.)*px,t12=(b+w2/w12)*px;vec3 s=texture2D(tH,vec2(t12.x,t0.y)).rgb*w12.x*w0.y+texture2D(tH,vec2(t0.x,t12.y)).rgb*w0.x*w12.y+texture2D(tH,t12).rgb*w12.x*w12.y+texture2D(tH,vec2(t3.x,t12.y)).rgb*w3.x*w12.y+texture2D(tH,vec2(t12.x,t3.y)).rgb*w12.x*w3.y;
 return max(s/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y),0.);}
void main(){vec4 c=texture2D(tC,vUv);if(reset>.5){gl_FragColor=c;return;}
 vec3 m1=vec3(0.),m2=vec3(0.),lo=vec3(9.),hi=vec3(-9.);float zn=1e9;bool gun=false;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 s=texture2D(tC,vUv+vec2(x,y)*px);vec3 q=to(s.rgb);m1+=q;m2+=q*q;lo=min(lo,q);hi=max(hi,q);float z=s.a<0.?1e8:s.a;if(z==0.)gun=true;zn=min(zn,z);}
 m1/=9.;vec3 sd=sqrt(max(m2/9.-m1*m1,0.));vec2 u=vUv;
 if(c.a!=0.){vec4 f=ivp*vec4(vUv*2.-1.,1.,1.);vec3 dir=normalize(f.xyz/f.w-eye);vec4 f0=ivp*vec4(0.,0.,1.,1.);float ca=max(dot(dir,normalize(f0.xyz/f0.w-eye)),.1);
  float z=gun?c.a:zn;if(z<0.||z>1e7)z=2e4;vec4 p=pvp*vec4(eye+dir*z/ca,1.);u=p.xy/p.w*.5+.5;}
 if(u.x<0.||u.y<0.||u.x>1.||u.y>1.){gl_FragColor=c;return;}
 vec3 cur=to(c.rgb),h=to(hist(u));float mv=length((u-vUv)/px);float g=mix(1.35,.9,clamp(mv*.1,0.,1.));
 vec3 a=max(m1-sd*g,lo),b=min(m1+sd*g,hi),ce=.5*(a+b),ex=.5*(b-a)+1e-4,r=h-ce,k=abs(r/ex);float mk=max(k.x,max(k.y,k.z));if(mk>1.)h=ce+r/mk;
 float w=c.a==0.?.16:mix(.07,.14,clamp(mv*.04,0.,1.));gl_FragColor=vec4(un(mix(h,cur,w)),c.a);}`;
// bokeh gather; amt = aperture in screen heights at infinity
export const DOF=`uniform sampler2D tC;uniform vec2 px;uniform float amt,focus,asp;${YC}
float coc(float z){if(z==0.)return 0.;if(z<0.)z=1e4;float k=(1.-focus/max(z,.1));return clamp(k<0.?k*.8:k,-1.,1.)*amt;}
void main(){vec4 c=texture2D(tC,vUv);c.rgb=fix(c.rgb);if(amt<.0004){gl_FragColor=vec4(c.rgb,1.);return;}
 float cc=coc(c.a),R=amt;vec3 s=c.rgb;float w=1.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
 for(int i=0;i<40;i++){float r=sqrt((float(i)+.5)/40.)*R,a=j+float(i)*2.3999632;vec4 q=texture2D(tC,vUv+vec2(cos(a)/asp,sin(a))*r);float qc=coc(q.a);
  // a sample reaches this pixel if its own blur disc does; background never bleeds over sharper foreground
  float e=qc>0.?min(abs(qc),max(abs(cc),0.)+0.):abs(qc);float k=smoothstep(r-.0012,r+.0004,e);if(q.a==0.)k=0.;s+=min(fix(q.rgb),14.)*k;w+=k;}
 gl_FragColor=vec4(c.a==0.?c.rgb:s/w,1.);}`;
export const LUM=`uniform sampler2D tC;${YC}
void main(){float s=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec4 c=texture2D(tC,vUv+(vec2(x,y)-1.5)/vec2(128.,72.));s+=log2(clamp(L(fix(c.rgb)),.02,6.));}gl_FragColor=vec4(s/16.);}`;
export const EXPO=`uniform sampler2D tL,tE;uniform float k;void main(){float s=0.,w=0.;for(int y=0;y<18;y++)for(int x=0;x<32;x++){vec2 u=(vec2(x,y)+.5)/vec2(32.,18.);float m=1.-.75*length(u-vec2(.5,.45));s+=texelFetch(tL,ivec2(x,y),0).x*m;w+=m;}
 float avg=exp2(s/w),e=clamp(pow(.42/avg,.62),.62,${LOOK.expo||'2.7'});float o=texture2D(tE,vec2(.5)).x;if(!(o>0.))o=e;gl_FragColor=vec4(mix(o,e,k));}`;
export const FINAL=`uniform sampler2D tC,tE,tBloom;uniform bool bloomOn;uniform float exposure,time,hurt,low,sat,vig,grain,asp,aa,sharp;uniform vec2 px;${YC}
 const mat3 I=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
 const mat3 O=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
 const mat3 A=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),B=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
 vec3 agx(vec3 c){c=I*(A*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
  c=pow(max(c,0.),vec3(1.42));float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.46;   // contrast + chroma lost by the log curve
  c=O*c;c=pow(max(c,0.),vec3(2.2));return clamp(B*c,0.,1.);}
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec3 tap(vec2 u){
  vec3 base=fix(texture2D(tC,u).rgb);
  if(!bloomOn)return base;
  vec4 b=texture2D(tBloom,u);
  return fix(base+b.rgb*b.a); // AdditiveBlending, non-premultiplied source
 }
 void main(){vec2 c=vUv-.5;float r2=dot(c*vec2(mix(1.,asp,.35),1.),c*vec2(mix(1.,asp,.35),1.));vec3 h=tap(vUv);
  if(aa>.5||sharp>0.){vec3 n=tap(vUv+vec2(0,px.y)),s=tap(vUv-vec2(0,px.y)),e=tap(vUv+vec2(px.x,0)),w=tap(vUv-vec2(px.x,0));float a=L(h),b=L(n),d=L(s),f=L(e),g=L(w);
   if(aa>.5){float ct=(max(max(max(b,d),max(f,g)),a)-min(min(min(b,d),min(f,g)),a))/(a+.1);vec2 dir=normalize(vec2(d-b,f-g)+1e-5)*px*.75;h=mix(h,.5*(tap(vUv+dir)+tap(vUv-dir)),smoothstep(.15,.6,ct)*.75);}
   else{vec3 mn=min(h,min(min(n,s),min(e,w))),mx=max(h,max(max(n,s),max(e,w)));h=clamp(h+(h-.25*(n+s+e+w))*sharp,mn,mx);}}
  if(hurt>.01){vec2 o=c*hurt*.016;h.r=tap(vUv+o).r;h.b=tap(vUv-o).b;}
  h*=exposure*texture2D(tE,vec2(.5)).x*(1.-vig*smoothstep(.10,.62,r2));
  h=agx(h);float l=L(h);
  h=mix(h,h*vec3(.95,.995,1.08)+vec3(0.,.0015,.006),(1.-smoothstep(0.,.32,l))*.7);h=mix(h,h*vec3(1.025,1.,.965),smoothstep(.3,.9,l)*.7);
  h=mix(vec3(l),h,sat*(1.-.72*low)*(1.-.35*hurt));
  float edge=smoothstep(.10,.55,r2);h=mix(h,h*vec3(.55,.10,.07)+vec3(.10,.004,.0)*l,edge*clamp(hurt*.5+low*(.28+.10*sin(time*5.2)),0.,1.));
  h=clamp(h,0.,1.);vec3 s=mix(1.055*pow(h,vec3(1./2.4))-.055,h*12.92,step(h,vec3(.0031308)));
  s+=(hash(gl_FragCoord.xy+fract(time*7.13)*517.)-.5)*(grain*(1.-.55*l)+low*.03)+(hash(gl_FragCoord.yx+3.7)-.5)/255.;gl_FragColor=vec4(s,1.);}`;
