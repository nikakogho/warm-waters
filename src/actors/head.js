// Stylised but human head: sculpted loft, real eyes with lids, brows, ears, hair and facial hair shells.
import {M,S,col,mix,shade} from './kit.js';import {B,EYE,RX} from './bones.js';
const HY=RX[B.head*3+1],g=(x,s)=>Math.exp(-x*x/(2*s*s)),sst=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// y above the head bone, half width, front, back, superellipse
const P=[[-.012,.018,.066,-.03,2],[-.006,.034,.083,-.004,2],[.004,.045,.0905,.022,2.05],[.013,.0515,.0915,.04,2.1],[.022,.0555,.0895,.05,2.15],[.030,.058,.089,.058,2.15],[.0365,.0595,.0895,.063,2.15],[.0425,.061,.0895,.067,2.15],[.0485,.0625,.0895,.070,2.15],[.055,.064,.089,.073,2.15],[.0625,.066,.0885,.077,2.15],[.070,.068,.088,.080,2.15],[.079,.070,.0875,.083,2.15],[.088,.0715,.0865,.086,2.15],[.096,.0725,.086,.089,2.15],[.104,.073,.0865,.091,2.15],[.112,.0735,.089,.093,2.15],[.120,.074,.0915,.095,2.15],[.130,.0745,.092,.0965,2.15],[.143,.075,.0905,.0975,2.15],[.158,.0745,.0865,.097,2.1],[.174,.072,.079,.093,2.1],[.190,.066,.067,.085,2.05],[.204,.055,.052,.070,2],[.215,.039,.034,.049,2],[.2215,.02,.016,.025,2]];
const prof=y=>{let i=0;while(i<P.length-2&&P[i+1][0]<y)i++;const a=P[i],b=P[i+1],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));return a.map((v,j)=>v+(b[j]-v)*t)};
const jawW=y=>1-sst(.0,.055,y);
export function sculpt(o){const{nose=1,jaw=1,cheek=0,brow=1,lips=1,fem=0,old=0}=o;return q=>{let[x,y,z]=q;y-=HY;const ax=Math.abs(x),front=sst(.02,-.03,z);
  x*=1+(jaw-1)*jawW(y);if(fem){x*=1-.07*jawW(y)}
  if(front>0){let d=0;
   // nose: bridge, tip, wings
   const by=sst(.128,.075,y)*sst(.056,.066,y);d+=nose*(.0245*by*Math.pow(g(x,.0062+.0045*by),1)+.0035*g(y-.067,.006)*g(ax-.0115,.0055));d+=nose*.004*g(y-.095,.016)*g(x,.008);
   d-=.0095*g(ax-.031,.0135)*g(y-.103,.0098);                                    // eye socket
   d+=.0045*brow*g(ax-.027,.02)*g(y-.121,.0055);                                 // brow ridge
   d+=(.0035+cheek*.004)*g(ax-.043,.013)*g(y-.082,.012);d-=.003*g(ax-.045,.012)*g(y-.047,.014)*(1+old); // cheekbone, hollow
   d+=.0052*lips*g(y-.0435,.0036)*g(x,.0135)+.006*lips*g(y-.0335,.0040)*g(x,.0125)-.0045*g(y-.0385,.0017)*g(x,.0155); // lips
   d-=.0025*g(y-.052,.005)*g(x,.0035);d-=.003*g(y-.0235,.004)*g(x,.016);d+=.0065*g(y-.007,.010)*g(x,.015*(fem?.75:1)); // philtrum, chin
   d+=.002*g(ax-.022,.005)*g(y-.054,.012)*(1+2*old);
   z-=d*front}
  return[x,y+HY,z]}}
export function head(k,o={}){const{skin=0xc98f6b,lip,stub=0,stubC=0x3a322c,eye=0x3b2a1c,browC=0x2c211a,browT=1,fem=0,old=0,mask=null,maskS=S.knit,ears=true,neck=true,neckR=fem?.88:1,open=0,yb=HY}=o,sk=col(skin),f=sculpt(o),lipC=lip?col(lip):mix(sk,fem?0xa03c38:0x93443a,fem?.62:.42),st=col(stubC);
 const cf=(q,i,j,C)=>{const x=q[0],y=q[1]-HY,z=q[2],ax=Math.abs(x);if(mask){const ey=g(ax-.026,.03)*g(y-.106,.012);if(ey<.62||z>-.03)return col(mask)}
  let c=sk;const fr=sst(0,-.05,z);c=mix(c,0xb4523a,.17*fr*(g(ax-.044,.016)*g(y-.075,.015)+.7*g(x,.012)*g(y-.069,.01)));c=mix(c,shade(sk,.55),fr*.55*g(ax-.031,.016)*g(y-.106,.009));
  if(stub)c=mix(c,st,stub*sst(.062,.045,y+ax*.12-(ax>.045?.03*sst(.045,.065,ax):0))*(1-.0*fr)*(1-g(y-.0385,.007)*g(x,.017)));
  const L=Math.max(g(y-.0418-.0022*g(ax-.007,.005)+ax*.09,.0030)*sst(.026,.02,ax),g(y-.0345-ax*.10,.0036)*sst(.022,.014,ax))*fr;if(L>.35)c=mix(c,lipC,sst(.35,.62,L));const ml=g(y-.0385,.0014)*sst(.024,.019,ax)*fr;if(ml>.4)c=mix(c,[.12,.035,.03],ml*.75);
  c=shade(c,1-.28*sst(.012,-.01,y));if(old)c=shade(c,1-.10*Math.sin(y*900)**2*g(y-.148,.012)*fr);return c};
 const w=[[B.head,1]],jw=q=>q;
 k.loft(P.map((p,i)=>({y:HY+p[0],rx:p[1],rf:p[2],rb:Math.max(p[3],-.02),n:p[4],o:i%2===1&&i>14})),{seg:40,c:skin,s:mask?maskS:S.skin,f,cf,warp:.52,cap0:true,cap1:true,round1:.0025,wf:(x,y,z)=>{const h=y-HY,j=sst(.038,.034,h+Math.max(0,z+.045)*.9)*sst(.03,-.02,z);return j>.01?[[B.head,1-j],[B.jaw,j]]:w}});
 if(neck)k.loft([{y:1.42,rx:.062,rf:.056,rb:.064,z:.016},{y:1.475,rx:.0535*neckR,rf:.05,rb:.056,z:.018,ao:.85},{y:1.52,rx:.051*neckR,rf:.0475,rb:.054,z:.014,ao:.72},{y:1.565,rx:.052*neckR,rf:.0465,rb:.056,z:.012,ao:.62},{y:1.60,rx:.052*neckR,rf:.043,rb:.058,z:.014,ao:.6}],{seg:16,c:mask||skin,s:mask?maskS:S.skin,cap0:false,cap1:false,wf:(x,y)=>{const t=sst(1.48,1.58,y);return y<1.46?[[B.chest,.5],[B.neck,.5]]:[[B.neck,1-t],[B.head,t]]}});
 k.bone(B.head,()=>{const[ex,ey,ez]=EYE;
  if(ears&&!mask)k.both(()=>k.at(M(.0735,HY+.086,.006,.12,.38,.10),()=>k.ball(.0075,.0285,.0165,{c:mix(sk,0xb4523a,.14),s:S.skin,seg:10,rings:6,f:q=>{const r=Math.hypot(q[1]/.0285,q[2]/.0165);if(q[0]>0&&r<.62)q[0]-=.009*(1-r);return q}})));
  k.both(()=>k.at(M(ex,ey,ez),()=>{k.ball(.0122,.0122,.0122,{c:0xe4ddd2,s:S.eye,seg:12,rings:8});k.mid(()=>k.at(M(0,0,0,Math.PI/2),()=>{const q=(a,b)=>[-.0122*Math.cos(a)*b,.0122*Math.sin(a)*b];k.loft([{y:-Math.cos(.46)*.01245,rx:Math.sin(.46)*.01245},{y:-Math.cos(.24)*.0127,rx:Math.sin(.24)*.0127}],{seg:12,c:eye,s:S.eye,cap0:false,cap1:false});k.loft([{y:-.01235,rx:.0031}, {y:-.01265,rx:.0029}],{seg:8,c:0x070504,s:S.eye})}))
   // lower lid + tear line (static); upper lid on its own bone
   k.at(M(0,0,0,-.42),()=>k.ball(.0133,.0133,.0133,{c:shade(mix(sk,0x8a4a3a,.12),.93),s:S.skin,seg:12,rings:7,y0:-1,y1:-.06,cap:false}));
   k.bone(B.lid,()=>k.at(M(0,0,0,.09+(fem?.05:0)-old*.1,0,-.06),()=>{k.ball(.0136,.0136,.0136,{c:shade(sk,.86),s:S.skin,seg:14,rings:7,y0:.26,y1:1,cap:false});k.loft([{y:.0032,rx:.0136,rf:.0140+(fem?.0012:0)},{y:.0045,rx:.0137,rf:.0140}],{seg:14,c:0x1c1310,s:S.hair,cap0:false,cap1:false})}))}));
  if(browT)k.both(()=>k.tube([[.0125,HY+.1215,-.0925,.0022*browT],[.024,HY+.1262-(fem?-.0015:.0005),-.0925,.0032*browT*(fem?.75:1)],[.036,HY+.1262,-.0865,.0028*browT*(fem?.75:1)],[.0465,HY+.1185,-.0755,.0014]],{c:browC,s:S.hair,seg:6,flat:.6,up:[0,1,0]}));
 });return k}
// Hair/beard: an inflated copy of the skull that dives under the skin outside its mask, giving a clean hairline.
const shell=(k,mask,th,c,{s=S.hair,seg=30,y0=-.006,noise=.0009,f0,crown=.006}={})=>{const base=sculpt(f0||{}),rows=P.filter(p=>p[0]>=y0);k.bone(B.head,()=>k.loft([...rows.map((p,i)=>({y:HY+p[0],rx:p[1],rf:p[2],rb:Math.max(p[3],-.02),n:p[4],o:i%2===1})),{y:HY+.2255,rx:.004,rz:.004}],{seg,c,s,cap0:false,round1:.001,warp:.25,f:(q,t)=>{const b=base(q)||q,y=b[1]-HY,m=mask(b[0],y,b[2],t),d=m*th-(1-m)*.007,l=Math.hypot(b[0],b[2]*.9,(y-.1)*.8)||1,n=noise*m*Math.sin(b[0]*420+b[1]*160)*Math.sin(b[2]*380)+m*crown*sst(.13,.2,y);return[b[0]+b[0]/l*(d+n),b[1]+(y-.1)*.8/l*(d+n)*(y>.1?1:.4),b[2]+b[2]/l*(d+n)]}}))};
export function hair(k,{c=0x2a1d16,th=.012,front=.158,side=.105,back=.045,temple=.02,style='short',grey=0,cap=false}={}){if(grey)c=mix(c,0xb9b4ad,grey);
 const m=(x,y,z)=>{const a=Math.atan2(Math.abs(x),-z),fr=sst(1.0,.62,a),bk=sst(1.6,2.1,a),line=front*fr+(side-(a<1.35?-temple:0))*(1-fr)*(1-bk)+back*bk;return sst(line-.011,line+.012,y)};shell(k,m,cap?.003:th,c,{crown:cap||style==='curly'?0:.006});
 k.bone(B.head,()=>{const h=(x,y,z)=>[x,HY+y,z];
  if(style==='bun'||style==='tail'){k.both(sd=>{k.tube([[.004,HY+.196,-.060,.012],[.030,HY+.186,-.076,.016],[.058,HY+.155,-.066,.015],[.0735,HY+.115,-.040,.012],[.0765,HY+.080,-.022,.007],[.074,HY+.045+(sd>0?0:.012),-.026,.002]],{c:shade(c,sd>0?1.12:1.0),s:S.hair,seg:8,flat:.62,up:[0,0,1]});k.fine(()=>k.tube([[.052,HY+.166,-.070,.006],[.072,HY+.120,-.062,.005],[.0745,HY+.070,-.056,.0038],[.069,HY+.030,-.060,.0012]],{c:shade(c,1.2),s:S.hair,seg:5}))})}
  if(style==='bun'){k.at(M(0,HY+.12,.118),()=>k.ball(.036,.034,.03,{c:shade(c,.95),s:S.hair,seg:14,rings:8,f:q=>{q[0]+=.002*Math.sin(q[1]*260+q[2]*200);return q}}));k.at(M(0,HY+.12,.098,Math.PI/2),()=>k.loft([[0,.02,.02],[.008,.02,.02]],{c:0xa8452c,s:S.cloth,seg:12}))}
  if(style==='tail'){k.at(M(0,HY+.115,.10,.9),()=>k.loft([[0,.016,.014],[.012,.016,.014]],{c:0xa8452c,s:S.cloth,seg:10}));k.bone([[B.head,.7],[B.neck,.3]],()=>k.tube([[0,HY+.12,.1,.017],[0,HY+.105,.128,.024],[0,HY+.055,.142,.026],[.005,HY-.01,.136,.021],[.008,HY-.06,.125,.007]],{c,s:S.hair,seg:10,up:[1,0,0]}))}
  if(style==='curly')k.fine(()=>{for(let i=0;i<60;i++){const a=i*2.4,y=.115+.112*(i/60),p=prof(y),s=Math.sin(a),cc=-Math.cos(a);if(cc<-.35&&y<.165)continue;k.at(M(s*(p[1]+.011),HY+y+(y>.2?.010:0),cc*((cc<0?p[2]:p[3])+.010)),()=>k.ball(.017,.015,.017,{c:shade(c,.85+.3*((i*7%10)/10)),s:S.hair,seg:7,rings:5}))}});
  if(style==='long')k.loft([{y:HY+.1,rx:.078,rf:-.02,rb:.105},{y:HY+.02,rx:.076,rf:-.025,rb:.1},{y:HY-.05,rx:.074,rf:-.02,rb:.09},{y:HY-.085,rx:.055,rf:-.03,rb:.075}],{seg:18,c,s:S.hair});
  if(style==='fringe')k.fine(()=>{for(let i=0;i<7;i++){const x=(i-3)*.017;k.tube([[x*.8,HY+.185,-.068,.011],[x+.004,HY+.163,-.092,.010],[x+.010,HY+.138,-.0965,.003]],{c:shade(c,.9+.05*(i%3)),s:S.hair,seg:6,flat:.6})}})})}
export function beard(k,{c=0x2a1d16,th=.009,stache=true,full=true,grey=0,big=1,f0}={}){if(grey)c=mix(c,0xcfcac2,grey);if(full)shell(k,(x,y,z)=>{const ax=Math.abs(x);const top=.052+(ax>.03?(ax-.03)*1.5:0),mo=1-g(y-.037,.0065)*sst(.021,.015,ax);return sst(top+.006,top-.004,y)*sst(.03,.012,z)*mo},th,c,{y0:-.02,noise:.0012,f0,crown:0});
 if(stache)k.bone(B.head,()=>k.both(()=>k.tube([[0,HY+.0535,-.0985,.0045*big],[.011,HY+.0525,-.0985,.0058*big],[.022,HY+.0475,-.0925,.0048*big],[.030,HY+.041,-.0855,.0018*big]],{c,s:S.hair,seg:8,flat:.8})))}
export const headY=HY;
