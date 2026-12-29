// House fronts drawn in the shader, for buildings outside the play area (far.js) and the city beyond (cine/backdrop.js).
// Every mask is box-filtered over the pixel footprint and melts into its average, so nothing shimmers far away. No lettering.
// style: 0 plaster, 1 arched windows, 2 timber galleries above the ground floor, 3 Soviet block with loggias, 4 blank wall
export const FACADE=`
// Distant backdrop materials do not define the street quality tier.
#ifndef QL
 #define QL 0
#endif
float fbx(float x,float a,float b,float w){return clamp((min(x+w*.5,b)-max(x-w*.5,a))/w,0.,1.);}
float frc(vec2 p,vec2 a,vec2 b,vec2 w){return fbx(p.x,a.x,b.x,w.x)*fbx(p.y,a.y,b.y,w.y);}
vec3 fh3(vec2 i,float s){vec3 q=fract((i.xyx+s*vec3(.37,.71,.13))*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
// q = bay,floor; w = pixel footprint in metres; m = bay size in metres; nf = floors; V = view, S = sun, in face space (z outwards)
// c: wall colour in, front out. gl: share of glass; lit: lamp light; tilt: how each pane hangs
void facade(vec2 q,vec2 w,vec2 m,int st,float nf,float sd,float shop,vec3 V,vec3 S,inout vec3 c,out float gl,out float lit,out vec2 tilt){
 gl=lit=0.;tilt=vec2(0.);float top=(nf-q.y)*m.y;w=max(w,vec2(.002));vec2 sl=clamp(S.xy/max(S.z,.12),-2.5,2.5);float sun=smoothstep(.02,.12,S.z);
 c*=1.-(.30*exp(-max(top,0.)*1.6)+.34*sun*fbx(top,-9.,.55*max(sl.y,0.)+.1,w.y));               // shade under the eaves
 c*=1.-.16*fbx(q.y*m.y,-9.,.65,w.y);if(st==4||q.y<0.)return;
 vec2 id=floor(q),p=(q-id-vec2(.5,0.))*m,vl=V.xy/max(-V.z,.16);vec3 b=fh3(vec2(sd,sd*1.7),3.),h=fh3(id,sd),wall=c,trim=mix(c*1.22+.05,vec3(.70,.65,.55),step(.5,b.y)*.75);
 vec3 paint=b.z<.25?vec3(.23,.12,.06):b.z<.5?vec3(.10,.20,.22):b.z<.75?vec3(.15,.22,.13):vec3(.36,.24,.13);float hb=m.x*.5,k=1.-smoothstep(.35,.9,max(w.x/m.x,w.y/m.y));
 bool sh=shop>.5&&id.y<.5;
 if(st==2&&id.y>.5||st==3&&mod(id.x+floor(b.x*3.),3.)<.5){bool so=st==3,gz=so?h.x<.42:b.y>.62;float D=so?.95:1.2,pr=so?1.05:.95,pw=so?.13:.06,yt=m.y-(so?.18:.32);
  vec3 wd=so?mix(wall*1.02,mix(vec3(.34,.42,.46),vec3(.46,.40,.28),h.y),h.z>.55?.7:0.):paint;
  float cv=(m.x-2.*pw)*(yt-pr)/(m.x*m.y);if(k<=0.){c=mix(wd,wall*.22,cv);gl=gz?cv*.7:0.;return;} // windows smaller than a pixel: only the average
  float in_=fbx(p.x,-hb+pw,hb-pw,w.x)*fbx(p.y,pr,yt,w.y);vec2 bp=p+vl*D;float bx=mod(bp.x+hb,m.x)-hb;
  vec3 back=bp.y>m.y-.1?wd*.22:bp.y<0.?wd*.4:mix(mix(wall*.62,vec3(.42,.38,.31),frc(vec2(bx,bp.y),vec2(-.58,.0),vec2(.58,2.3),w)),mix(vec3(.045,.05,.055),vec3(.26,.23,.19),step(.55,h.y)*.7),frc(vec2(abs(bx),bp.y),vec2(.04,.55),vec2(.48,2.2),w));vec2 sp=bp+sl*D;back*=mix(.42,1.,sun*step(sp.y,yt)*step(pr,sp.y));
  vec3 fr=wd*(.9+.2*h.y);if(!so&&!gz){float s=abs(fract(p.x/.17)-.5),o=mix(.45,smoothstep(.2,.3,s),1.-smoothstep(.3,.9,w.x/.17));fr=mix(fr,wall*.2,o*fbx(p.y,.1,pr-.09,w.y)*.8);}
  fr*=1.-.3*fbx(p.y,m.y-.05,m.y,w.y);
  if(gz){float n=so?3.:4.,u=fract((p.x+hb)/m.x*n),e=.045*n/m.x,fu=w.x*n/m.x,v=fract((p.y-pr)/.62),fv=w.y/.62;float g=fbx(u,e,1.-e,fu)*fbx(v,.06,.94,fv);g=mix(.72,g,1.-smoothstep(.3,.8,max(fu,fv)));
   vec3 cu=h.z>.35&&fract(h.x*7.+floor((p.x+hb)/m.x*n)*.37)>.55?vec3(.30,.27,.22)*(.6+.4*step(bp.y,1.9)):vec3(.035,.04,.045);back=mix(wd,cu,g);gl=in_*g;lit=in_*g*step(.965,h.y);tilt=h.xy-.5;}
  vec3 r=mix(fr,back,in_);c=mix(mix(wd,wall*.22,cv),r,k);gl=mix(gz?cv*.7:0.,gl,k);lit*=k;return;}
 float hw=min(mix(.42,.60,b.x)*(st==3?1.5:1.),hb-.3),y0=mix(.72,.98,b.y),y1=y0+mix(1.4,1.85,b.z),tw=st==3||b.x>.8?0.:.15,ds=.2;if(sh){hw=hb-.32;y0=.12;y1=2.55;tw=.12;}// Occupancy must match CPU trim. A float hash can cross .06 on the GPU
 // and leave a sill on a blank wall. Centre the remainder inside each bin.
 if(hw<.22||(!sh&&mod(id.x*7.+id.y*13.+sd*5.+.5,17.)<1.))return;
 float cv=2.*hw*(y1-y0)/(m.x*m.y);if(k<=0.){c=mix(wall*(1.+.10*step(.01,tw)),vec3(.10,.11,.12),cv);gl=cv*.6;return;}
 float x2=clamp(p.x/hw,-1.,1.),ar=st==1&&!sh?hw*.75*(1.-sqrt(1.-x2*x2)):0.;
 bool wing=!sh&&st!=3&&b.x<.42&&hb>hw*2.;float shut=wing&&h.y>.86||sh&&h.y>.45?1.:0.;
 // floor line, surround, sill and hood, with the shadow the sun would give them
 float fine=k*k;if(st<3&&b.z>.3){c=mix(c,trim,.8*fbx(p.y,0.,.17,w.y));c*=1.-.3*fbx(p.y,m.y-.05-.2*max(sl.y,0.)*sun,m.y,w.y);}
 if(st==3){c*=1.-.22*(1.-fbx(p.x,-hb+.03,hb-.03,w.x)*fbx(p.y,.03,m.y-.03,w.y));}
 vec2 sA=vec2(-hw-.2,y0-.18),sB=vec2(hw+.2,y0-.05),hA=vec2(-hw-.26,y1+tw),hB=vec2(hw+.26,y1+tw+.15);float hood=st<2&&b.y<.7&&!sh?1.:0.;vec2 q2=p+sl*.16;
 c*=1.-(.42*sun+.10)*fine*max(frc(q2,sA,sB,w),hood*frc(q2,hA,hB,w));
 // Two soft runoff tails under the sill ends. Keep the bottom of each
 // tail above the floor boundary so it never creates a rectangular patch.
 float drop=abs(abs(p.x)-hw-.07);
 c*=1.-.22*fine*(1.-smoothstep(.012,.17+w.x,drop))*smoothstep(.04,y0-.16,p.y)*(1.-smoothstep(y0-.23,y0-.12,p.y))*(.38+h.x);
 float O=frc(p,vec2(-hw,y0),vec2(hw,y1-ar),w),T=max(tw>0.?frc(p,vec2(-hw-tw,y0-.05),vec2(hw+tw,y1-ar*.8+tw),w):0.,max(frc(p,sA,sB,w),hood*frc(p,hA,hB,w)));c=mix(c,trim,T);
 // Only the close plaster bays need a profiled stone surround. Distances
 // are in bay metres, including the elliptical head of an arched opening.
 #if QL>0
 float bead=(!sh&&st<2)?1.-smoothstep(.032,.095,max(w.x,w.y)):0.;
 if(bead>0.&&abs(p.x)<hw+.29&&p.y>y0-.28&&p.y<y1+.36){
  float spring=y1-hw*.75;
  vec2 offset=vec2(abs(p.x),max(0.,p.y-spring)/.75);
  float rim=(st==1?length(offset):max(offset.x,p.y-y1+hw))-hw;
  float soft=max(w.x,w.y)*.7;
  // A weathered chamfer, deep contact line and alternating stone courses.
  float edge=fbx(rim,0.,.14,soft)*fbx(p.y,y0-.045,y1+.14,w.y);
  float shadeLine=fbx(rim,.135,.193,soft)*fbx(p.y,y0-.1,y1+.16,w.y);
  float chamfer=fbx(rim,.087,.126,soft);
  float joint=fbx(abs(fract((p.y-y0)*2.6)-.5),-.1,.021,soft*2.6)*step(p.y,spring);
  vec3 casing=mix(trim,vec3(.72,.63,.49),.54);
  casing*=.78+.38*chamfer-.34*joint-.43*fbx(rim,0.,.033,soft);
  c=mix(c,casing,edge*bead)*(1.-.34*shadeLine*bead);
  if(st==1){
   float key=fbx(abs(p.x),-.2,.087+.19*(p.y-y1),w.x)*fbx(p.y,y1-.015,y1+.16,w.y);
   c=mix(c,casing*1.28,bead*key);
  }
  c*=1.-bead*.37*fbx(abs(p.x),-.2,hw+.18,w.x)*fbx(p.y,y0-.24,y0-.18,w.y);
 }
 #endif
 vec3 slat=paint*1.5*(.85+.3*h.x);float sv=mix(.75,.55+.45*fract(p.y/.09),1.-smoothstep(.25,.7,w.y/.09));
 if(wing&&shut<.5){
  float x=abs(p.x)-hw;
  float panel=fbx(x,.03,hw,w.x)*fbx(p.y,y0,y1,w.y);
  vec3 wood=slat*sv;
  #if QL>0
  float nearWing=1.-smoothstep(.018,.071,max(w.x,w.y));
  if(nearWing>0.&&x>-.025&&x<hw+.09&&p.y>y0-.11&&p.y<y1+.05){
   // Stiles, rails around two louvred panels and oxidised iron straps.
   // Distances measured in metres from the hinged edge of the shutter.
   float v=p.y-y0,H=y1-y0,ends=min(v,H-v),edge=min(x-.03,hw-x);
   float rail=min(ends,abs(v-H*.48)+.043);
   float louvres=fbx(edge,.053,1.,w.x)*fbx(rail,.09,2.,w.y);
   float joint=fbx(edge,.042,1.,w.x)*fbx(rail,.075,2.,w.y);
   float strap=fbx(ends,.047,.077,w.y)*fbx(x,.03,.59*hw,w.x);
   float barrel=fbx(x,.03,.067,w.x)*fbx(ends,.013,.114,w.y);
   float facet=fbx(edge,.027,.047,w.x)+fbx(rail,.057,.083,w.y);
   float rivet=fbx(abs(x-.48*hw),-.1,.009,w.x)*fbx(ends,.053,.071,w.y);
   vec3 frame=slat*(.71+.17*facet-.43*joint);
   vec3 relief=mix(frame,slat*(sv*.89-.13),louvres);
   relief=mix(relief,vec3(.041,.033,.023)+rivet*.16,max(strap,barrel));
   wood=mix(wood,relief,nearWing);
   c*=1.-.39*nearWing*fbx(x,.012,hw+.04,w.x)*fbx(p.y,y0-.055,y1,w.y);
  }
  #endif
  c=mix(c,wood,panel);
 }
 vec2 pp=p+vl*ds;float In=frc(pp,vec2(-hw,y0),vec2(hw,y1),w);vec3 rev=pp.y<y0?wall*.95:wall*.5;
 float bar=1.-fbx(abs(pp.x),sh?.02:.035,hw-.07,w.x)*fbx(pp.y,y0+.08,y1-.07,w.y)*(1.-fbx(pp.y,mix(y0,y1,.7)-.03,mix(y0,y1,.7)+.03,w.y));
 vec3 fc=st==3?vec3(.52,.51,.48):mix(vec3(.55,.51,.44),paint*1.3,step(.55,b.x)),I=vec3(.028,.033,.038);float cx=abs(pp.x)/hw,cu=h.y>.3?1.-smoothstep(-.02,.02,1.-.6*h.x-cx):step(mix(y0,y1,1.-h.x*1.6),pp.y);cu=clamp(cu,0.,1.);
 vec3 cc=mix(vec3(.36,.33,.28),vec3(.26,.15,.11),step(.8,h.z));vec2 sp=pp+sl*ds;float dr=sun*step(abs(sp.x),hw)*step(sp.y,y1);I=mix(I,cc*(.4+.6*dr),cu*.85);fc*=.5+.5*dr;
 #if QL>0
 if(bead>0.&&O>0.){
  float side=hw-abs(pp.x),head=y1-pp.y;
  if(st==1)head=hw-length(vec2(pp.x,max(0.,pp.y-y1+hw*.75)/.75));
  float depth=min(side,min(pp.y-y0,head));
  float aa=max(w.x,w.y);
  // The pane sits behind the masonry. Let the visible reveal follow
  // its true curved head, including in glancing views from the garden.
  In=mix(In,smoothstep(-aa*.5,aa*.5,depth),bead);
  bar=max(bar,bead*fbx(depth,-.1,.063,aa));
  rev*=1.-bead*(.23+.4*step(.0,head*-1.));
  // Raised sash moulding with a thin lighter lip and a dark putty line.
  float crossRail=abs(pp.y-mix(y0,y1,.7));
  float moulding=max(.035-abs(pp.x),max(.03-crossRail,.068-depth));
  float lip=fbx(moulding,.009,.018,aa);
  float putty=fbx(moulding,-.005,.009,aa);
  fc*=1.+bead*(.18*lip-.44*putty-.43*(1.-smoothstep(.0,.045,depth)));
  // Folded cloth a handspan behind the glass. Offset with the eye
  // rather than with the frame, so it slides behind the stationary bars.
  if(In>0.&&shut<.5){
   vec2 cloth=pp+vl*.115;
   float sideGap=abs(cloth.x)-hw*(.16+.56*h.x);
   float blind=cloth.y-mix(y0,y1,.19+.6*h.z);
   float curtain=smoothstep(-aa,aa,h.y>.3?sideGap:blind);
   float folds=.62+.26*cos(cloth.x*52.+h.z*15.)+.12*cos(cloth.x*103.+h.z*30.);
   float coverage=1.-smoothstep(.016,.066,w.x);
   vec3 linen=mix(cc,vec3(.24,.29,.27),.69*step(.75,h.x));
   linen*=mix(.63,folds,coverage)*(.46+.54*dr);
   vec3 room=mix(vec3(.011,.016,.021),vec3(.043,.032,.021),h.y);
   I=mix(I,mix(room,linen,curtain),bead);
   cu=mix(cu,curtain,bead);
  }
  I*=1.-bead*.46*(1.-smoothstep(.05,.17,depth));
 }
 #endif
 vec3 g=mix(I,fc,bar);gl=In*(1.-bar)*O;lit=gl*step(.968,h.z)*(1.-.5*cu);if(shut>.5){g=(sh?vec3(.30,.31,.30)*(.7+.5*h.x):slat)*sv*(.6+.4*dr);gl=lit=0.;}
 c=mix(c,mix(rev,g,In),O);tilt=h.xy-.5;
 if(sh){vec3 aw=h.x<.33?vec3(.36,.10,.07):h.x<.66?vec3(.11,.22,.17):vec3(.48,.40,.27);c=mix(c,aw,fbx(p.y,2.62,2.95,w.y)*fbx(p.x,-hb+.12,hb-.12,w.x));}
 c=mix(mix(wall*(1.+.10*step(.01,tw)),vec3(.10,.11,.12),cv),c,k);gl=mix(cv*.6*(1.-shut),gl,k);lit*=k;}`;
// the same dice in JS, so real sills and hoods land on the drawn windows
const fr=v=>v-Math.floor(v);
export const fh3=(x,y,s)=>{let a=fr((x+s*.37)*.1031),b=fr((y+s*.71)*.1030),c=fr((x+s*.13)*.0973);const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=d;b+=d;c+=d;return[fr((a+b)*c),fr((a+c)*b),fr((b+c)*a)]};
const mx=(a,b,t)=>a+(b-a)*t;
export const front=(sd,bw,st)=>{const b=fh3(sd,sd*1.7,3),hb=bw/2,hw=Math.min(mx(.42,.6,b[0])*(st===3?1.5:1),hb-.3),y0=mx(.72,.98,b[1]),y1=y0+mx(1.4,1.85,b[2]);return{b,hb,hw,y0,y1,tw:st===3||b[0]>.8?0:.15,hood:st<2&&b[1]<.7,wing:st!==3&&b[0]<.42&&hb>hw*2,gallery:(i,k)=>st===2&&k>0||st===3&&(i+Math.floor(b[0]*3))%3===0,blank:(i,k)=>hw<.22||(i*7+k*13+sd*5)%17===0}};
