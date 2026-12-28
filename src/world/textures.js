import {bake,hashParts,readBake,output,measure} from '../core/baked.js';
// Procedural texture ARRAY: every surface in the world is one layer, so everything can merge into a few draw calls.
import * as THREE from 'three';
import {foliageArray} from './foliage-tex.js';
import {rng,clamp,lerp,smooth,hash} from './geo.js';
import {bunkerArt} from './bunker-tex.js';
export const S=512;
// name:[metres per tile]
const L_={};export const LAYERS=['plaster','plasterWorn','brick','rubble','ashlar','cobble','pavers','asphalt','dirt','grass','rock','planks','woodTrim','tin','terracotta','tileBlue','tileBand','concrete','metal','burlap','window','shutter','door','lattice','fret','leaves','cypress','grassBlade','vine','wire','signs','gravel','facadeA','facadeB','shingle','cloth','galleryWin','glass','brickDome','fortress','beam','metalWorn','bark','camo','carpet','paint','leafLitter','signsRu','corrugated','grating','signsBunker'];
// foliage cards live in their own larger array: layer = FOL + index
export const FOL=64;export const FOLIAGE=['plane','fig','cypressSpray','grape','ivy','blades','weeds','shrubLeaf','flowers','dry'];FOLIAGE.forEach((n,i)=>L_[n]=FOL+i);

LAYERS.forEach((n,i)=>L_[n]=i);export const L=L_;
export const SIZE={brickDome:1.5,fortress:3.4,beam:1.4,metalWorn:2,bark:1,camo:1.6,carpet:1,paint:2,leafLitter:2,plaster:4,plasterWorn:5,brick:1.5,rubble:2.1,ashlar:3,cobble:1.7,pavers:3,asphalt:6,dirt:5,grass:4,rock:5,planks:1.6,woodTrim:1,tin:2.4,terracotta:2,tileBlue:1.6,tileBand:1,concrete:4,metal:2,burlap:1,gravel:3,shingle:2,cloth:2,corrugated:1,grating:.5};
export const sizeOf=l=>SIZE[LAYERS[l]]||1;

let F=null;
function fields(){if(F)return F;const mk=(seed,base,oct,ridge)=>{const o=new Float32Array(S*S);let amp=1,tot=0;for(let k=0;k<oct;k++){const n=base<<k;if(n>S/2)break;const r=rng(seed*31+k),g=new Float32Array(n*n);for(let i=0;i<n*n;i++)g[i]=r();const st=n/S;
   for(let y=0;y<S;y++){const v=y*st,j=v|0,b=v-j,bb=b*b*(3-2*b),j0=j*n,j1=((j+1)%n)*n;for(let x=0;x<S;x++){const u=x*st,i=u|0,a=u-i,aa=a*a*(3-2*a),i1=(i+1)%n;const q=lerp(lerp(g[j0+i],g[j0+i1],aa),lerp(g[j1+i],g[j1+i1],aa),bb);o[y*S+x]+=amp*(ridge?1-Math.abs(q*2-1):q)}}tot+=amp;amp*=.55}
  let lo=9,hi=-9;for(const v of o){if(v<lo)lo=v;if(v>hi)hi=v}for(let i=0;i<o.length;i++)o[i]=(o[i]-lo)/(hi-lo);return o};
 F=[mk(1,4,6),mk(2,8,5),mk(3,32,4),mk(4,4,6,true),mk(5,3,3),mk(6,128,2)];return F}
const f=(k,x,y)=>F[k][((y|0)&511)*S+((x|0)&511)];
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
// Jittered tileable voronoi: returns [d1,d2,id]
const vor=(x,y,n,j=.8,seed=0)=>{const c=S/n,u=x/c,v=y/c,i=Math.floor(u),k=Math.floor(v);let a=9,b=9,id=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=(i+di+n)%n,kk=(k+dj+n)%n,px=i+di+.5+(hash(ii,kk,seed)-.5)*j,py=k+dj+.5+(hash(ii,kk,seed+7)-.5)*j,d=Math.hypot(u-px,v-py);if(d<a){b=a;a=d;id=ii*131+kk}else if(d<b)b=d}return[a,b,id]};
// Running-bond masonry: [edge distance px, id]
const bond=(x,y,rows,cols,varh=0)=>{const h=S/rows,w=S/cols,r=Math.floor(y/h),o=(r%2)*.5+varh*hash(r,3),u=((x/w+o)%cols+cols)%cols,c=Math.floor(u),fx=(u-c)*w,fy=y-r*h;return[Math.min(fx,w-fx,fy,h-fy),r*97+c,fx/w,fy/h]};
const brickCol=id=>{const r=hash(id,1),q=hash(id,2);let c=mix([176,120,92],[150,98,76],r);if(q>.86)c=[190,146,114];if(q<.08)c=[118,84,70];return c};
// painter per layer: (x,y)->[r,g,b,height 0..1,roughness 0..1,alpha?]
const P={
 plaster(x,y){const a=f(0,x,y),b=f(1,x,y),d=f(5,x,y),st=smooth(.62,.95,f(4,x*4,y));let c=232-a*26-st*34+d*8;const crack=smooth(.985,1,f(3,x,y));c-=crack*70;return[c,c*.985,c*.955,.6+b*.12-crack*.4+d*.05,.9]},
 plasterWorn(x,y){const m=f(0,x,y)+.22*(f(1,x,y)-.5)+.1*(f(5,x,y)-.5),t=smooth(.765,.785,m);const p=P.plaster(x,y),b=P.brick(x*3%512,y*3%512);const e=smooth(.72,.765,m)*(1-t);p[0]-=e*30;p[1]-=e*32;p[2]-=e*34;return t>.5?[b[0]*.92,b[1]*.98,b[2]*1.02,b[3]*.4,.95]:[...p.slice(0,3),.72+p[3]*.15,.9]},
 brick(x,y){const[e,id]=bond(x+f(2,x,y)*3,y+f(2,y,x)*3,22,7),n=f(5,x,y),a=f(1,x,y);if(e<1.9){const m=150-a*40+n*16;return[m*1.03,m*.95,m*.82,.15+n*.1,.97]}const c=mul(brickCol(id),.82+a*.3+n*.12);return[...c,.55+.3*smooth(1.8,5,e)+n*.14+hash(id,5)*.15,.88]},
 rubble(x,y){const xx=x+(f(1,x,y)-.5)*30,yy=y+(f(1,y,x)-.5)*22,[a,b,id]=vor(xx,yy,12,.75,3),e=b-a,n=f(2,x,y),g=f(0,x,y);const t=hash(id,1),c0=mix([208,190,160],[178,158,130],t),c1=hash(id,2)>.8?[180,170,156]:c0;if(e<.09){const m=.8+n*.22;return[176*m,160*m,134*m,.12+n*.15,.97]}const k=.74+n*.34+g*.12;return[c1[0]*k,c1[1]*k,c1[2]*k,.35+smooth(.05,.4,e)*.5+n*.12,.92]},
 ashlar(x,y){const[e,id]=bond(x,y,6,3.0000,.4),n=f(2,x,y),a=f(1,x,y);const k=.8+n*.2+a*.12;if(e<2)return[128,112,90,.2,.95];const c=mix([214,190,148],[190,160,118],hash(id,4));return[c[0]*k,c[1]*k,c[2]*k,.6+smooth(1,5,e)*.2+n*.12,.88]},
 cobble(x,y){const[a,b,id]=vor(x+(f(1,x,y)-.5)*8,y,12,.55,9),e=b-a,n=f(5,x,y),g=f(0,x,y);if(e<.1){const m=84+n*22+g*20;return[m*1.1,m,m*.84,.1+n*.08,.96]}const h=hash(id,1),c=mix([124,116,108],[158,142,122],h),c2=hash(id,6)>.88?[150,108,84]:c,k=.72+smooth(.1,.5,e)*.3+n*.12;return[c2[0]*k,c2[1]*k,c2[2]*k,.3+smooth(.05,.6,e)*.65,.62+n*.2]},
 pavers(x,y){const[e,id]=bond(x,y,10,6),n=f(5,x,y),g=f(0,x,y);if(e<2)return[84,76,66,.15,.95];const c=mix([150,140,128],[176,160,136],hash(id,1)),k=.8+n*.14+g*.16;return[c[0]*k,c[1]*k,c[2]*k,.6+hash(id,4)*.18+smooth(1,5,e)*.12,.7]},
 asphalt(x,y){const n=f(5,x,y),g=f(0,x,y),c=smooth(.975,1,f(3,x,y)),p=smooth(.68,.7,f(4,x,y));const m=84+n*34+g*16-c*46-p*16;return[m,m*.98,m*.95,.5+n*.3-c*.4+p*.1,.9]},
 dirt(x,y){const n=f(2,x,y),g=f(0,x,y),[a,b,id]=vor(x,y,40,.9,2),peb=hash(id,3)>.8&&a<.3;let c=mix([146,118,84],[116,92,64],g);c=mul(c,.82+n*.3);if(peb)c=mul([150,130,104],.8+n*.3);return[...c,.4+n*.25+(peb?.3:0),.96]},
 grass(x,y){const n=f(5,x,y),g=f(0,x,y),m=f(1,x,y);let c=mix([92,112,48],[134,132,62],g);c=mix(c,[150,130,78],smooth(.6,.9,m)*.7);return[...mul(c,.66+n*.6),.4+n*.5,.95]},
 rock(x,y){const w=(f(1,x,y)-.5)*50,ly=y+w,s=f(3,x,ly*2),n=f(2,x,y),band=.5+.5*Math.sin(ly*Math.PI*2/64*1),cr=smooth(.93,1,f(3,x*2,y));let c=mix([172,140,100],[132,106,80],s);c=mix(c,[186,160,122],band*.35);const k=.72+n*.4-cr*.35;return[c[0]*k,c[1]*k,c[2]*k,.25+s*.4+band*.2+n*.15-cr*.3,.93]},
 planks(x,y){const w=S/8,i=Math.floor(x/w),e=Math.min(x%w,w-x%w),g=f(2,x*8,y+i*97),h=f(0,x,y+i*61);if(e<1.6)return[52,38,28,.05,.95];const k=.78+g*.34+hash(i,2)*.2-h*.1;return[164*k,122*k,82*k,.6+g*.25,.82]},
 woodTrim(x,y){const g=f(2,x*8,y),k=.84+g*.28;return[210*k,200*k,188*k,.6+g*.2,.75]},
 tin(x,y){const w=S/4,p=x%w,s=p<8?Math.sin(p/8*Math.PI):0,g=f(0,x,y),n=f(5,x,y),r=smooth(.5,.95,f(1,x*2,y)+.25*(g-.5));let c=mix([214,206,196],[168,112,82],r*.62);c=mul(c,.82+n*.12+g*.14);const jt=y%256<4?.7:1;return[c[0]*jt,c[1]*jt,c[2]*jt,.35+s*.6+n*.05,.5+r*.4]},
 terracotta(x,y){const w=S/10,h=S/8,r=Math.floor(y/h),i=Math.floor(x/w),u=(x%w)/w,v=(y%h)/h,c0=Math.sin(u*Math.PI),n=f(5,x,y),k=(.62+c0*.42)*(v<.1?.66:1)*(.86+n*.2),t=hash(i,r,4),c=t>.85?[150,84,60]:mix([204,116,76],[180,92,58],t);return[c[0]*k,c[1]*k,c[2]*k,c0*.75+(1-v)*.2,.85]},
 // Persian haft-rang style: turquoise field, eight-point stars, cobalt lozenges, cream lines and small ochre flowers
 tileBlue(x,y){const q=128,u=(x%q)/q-.5,v=(y%q)/q-.5,a=Math.abs(u),b=Math.abs(v),st=Math.min(Math.max(a,b),(a+b)*.7072),d2=Math.hypot(.5-a,.5-b),an=Math.atan2(v,u),fl=.1+.035*Math.cos(an*8),r=Math.hypot(u,v),n=f(5,x,y),g=f(1,x,y);
  let c=[44,150,170];if(d2<.27)c=[24,62,132];if(d2<.17)c=[226,220,196];if(d2<.11)c=[206,150,54];if(Math.abs(st-.3)<.018)c=[234,230,212];else if(st<.3)c=[28,92,160];if(st<.2)c=[70,186,190];if(r<fl)c=[236,228,204];if(r<.045)c=[200,126,48];
  const m=16*4,gx=Math.min(x%m,m-x%m),gy=Math.min(y%m,m-y%m),j=Math.min(gx,gy)<1.4,chip=smooth(.86,.9,g);const k=.86+n*.12+hash(x/m|0,y/m|0,2)*.12;c=mix(mul(c,k),[178,164,140],chip);if(j)c=mul(c,.72);return[...c,j?.4:.6-chip*.3,.22+chip*.6+n*.08]},
 tileBand(x,y){const u=(x%128)/128-.5,v=y/S-.5,n=f(5,x,y);let c=[20,56,124];const w=.2*Math.sin(u*Math.PI*2);if(Math.abs(v-w*.8)<.035)c=[232,224,200];if(Math.abs(v+w*.8)<.03)c=[72,186,190];const r=Math.hypot(u*1,v*2.2);if(r<.2)c=[214,158,62];if(r<.12)c=[236,230,212];if(Math.abs(v)>.42)c=[60,176,182];if(Math.abs(Math.abs(v)-.41)<.014)c=[238,232,214];return[...mul(c,.88+n*.14),.6,.24]},
 concrete(x,y){const n=f(5,x,y),g=f(0,x,y),b=(y%256<3||x%512<3)?.75:1,st=smooth(.6,.95,f(4,x*4,y));const m=(176-g*30+n*14-st*26)*b;return[m,m*.98,m*.94,.5+n*.12-(b<1?.3:0),.92]},
 metal(x,y){const n=f(5,x,y),g=f(1,x,y),r=smooth(.74,.86,g);const c=mix([206,206,204],[132,82,54],r*.7);return[...mul(c,.9+n*.12),.5+r*.1+n*.04,.55+r*.35]},
 burlap(x,y){const a=Math.sin(x*Math.PI/4),b=Math.sin(y*Math.PI/4),n=f(1,x,y),k=.78+(a*b)*.04+n*.24;return[190*k,174*k,142*k,.5+a*b*.2,.98]},
 // dark glass in a two-leaf timber casement with fanlight; uv 0..1 over the opening
 window(x,y){const u=x/S,v=y/S,ed=Math.min(u,1-u,v,1-v),n=f(5,x,y);const fr=ed<.055||Math.abs(u-.5)<.035||Math.abs(v-.7)<.022||(v<.7&&(Math.abs(u-.27)<.012||Math.abs(u-.73)<.012));if(fr){const k=.86+n*.14;return[232*k,226*k,214*k,.8,.7]}const g=f(0,x*.7+v*160,y*.7),cu=smooth(.45,.7,f(1,x,y*.3))*(u<.3||u>.7?1:.2);const c=mix([34,44,52],[96,112,116],g*.55);return[...mix(c,[176,168,150],cu*.35),.3,.12]},
 galleryWin(x,y){const u=(x/S*4)%1,v=y/S,e=Math.min(u,1-u),vv=(v*5)%1,ev=Math.min(vv,1-vv),n=f(5,x,y);if(e<.075||ev<.05||v<.24){const p=v<.24&&e>.14&&v>.05&&v<.2?.82:1;const k=(.86+n*.14)*p;return[226*k,220*k,208*k,.85,.72]}const id=hash(x/S*4|0,v*5|0,3);let c=mix([42,56,64],[112,128,128],f(0,x,y)*.6);if(v>.8)c=id>.66?[196,112,46]:id>.33?[60,130,130]:[150,52,48];return[...c,.3,.12]},
 shutter(x,y){const u=x/S,v=y/S,ed=Math.min(u,1-u,v,1-v),n=f(2,x*3,y*.1);if(ed<.05||Math.abs(u-.5)<.03||Math.abs(v-.5)<.03)return[...mul([220,220,214],.84+n*.2),.85,.75];const s=(y%16)/16;return[...mul([210,210,204],.55+s*.4+n*.1),.4+s*.3,.8]},
 door(x,y){const u=x/S,v=y/S,h=Math.abs(u-.5),n=f(2,x*3,y*.12);const k=.8+n*.26;if(h<.012)return[40,30,24,.1,.9];if(h>.46||v>.97)return[...mul([150,112,76],k),.9,.75];const pu=Math.abs(h-.24),pv=v<.36?Math.abs(v-.19)/.13:v<.62?Math.abs(v-.5)/.08:Math.abs(v-.8)/.12,ins=pu<.15&&pv<1,ed=pu>.13||pv>.88;if(ins&&!ed&&v>.68)return[40,46,50,.3,.2];if(Math.hypot(u-.44,(v-.47)*2)<.02)return[200,170,90,.95,.4];return[...mul([176,130,88],k*(ins?(ed?.62:.9):1)),ins?.55:.8,.7]},
 // turned balusters / carved lattice, tileable in x, alpha cut
 corrugated(x,y){const u=(x%64)/64,k=.5+.5*Math.cos(u*Math.PI*2),n=f(1,x,y),b=f(5,x,y),ru=smooth(.62,.8,f(0,x,y)+.2*(n-.5));const c=150+k*70-n*24+b*8;return[c-ru*30,c*.99-ru*66,c*.95-ru*92,k*.8+b*.04,.55+ru*.35]},
 grating(x,y){const a=x%32,b=y%64,on=a<7||b<7,n=f(5,x,y);const c=120+n*40;return[c,c*.95,c*.88,.6,.6,on?1:0]},
 lattice(x,y){const v=y/S,u=(x%64)/64-.5,n=f(2,x,y*.2),k=.84+n*.22;let r=.12+.13*Math.pow(Math.abs(Math.sin(v*Math.PI*3)),2);if(Math.abs(v-.5)<.05)r=.34;const dia=Math.abs(((x/64+v*2)%1)-.5)<.07||Math.abs(((x/64-v*2+8)%1)-.5)<.07;const on=v<.06||v>.94||Math.abs(u)<r||(v>.78&&dia)||Math.abs(v-.78)<.02||Math.abs(v-.2)<.02;return[...mul([216,206,194],k*(Math.abs(u)<r?.8+.3*(u+.5):.95)),.7,.8,on?1:0]},
 // carved arch fringe that hangs between balcony posts: one arch per tile
 fret(x,y){const u=x/S*2-1,v=y/S,n=f(2,x,y*.3),au=Math.abs(u);const arch=.10+.62*Math.sqrt(Math.max(0,1-Math.pow(au/.93,2))),sc=.035*Math.abs(Math.sin(u*Math.PI*6));let on=v>arch+.0-sc;if(v<.93&&on){const q=Math.hypot(((au*4.2)%1)-.5,((v*4.2)%1)-.5);if(q<.26&&v>arch+.1&&v<.88)on=false;if(Math.hypot(au-.8,v-.68)<.13&&Math.hypot(au-.8,v-.68)>.06)on=false}return[...mul([216,206,194],.84+n*.2),.7,.8,on?1:0]},
 wire(x,y){const u=x/S*4,v=y/S-.5;const a=.34*Math.sin(u*Math.PI*2),b=.34*Math.sin(u*Math.PI*2+2.1),t=.03;let on=Math.abs(v-a)<t||Math.abs(v-b)<t;const s=((u*6)%1);if(s<.09&&(Math.abs(v-a)<.085||Math.abs(v-b)<.085))on=true;return[136,132,126,.6,.45,on?1:0]},
 gravel(x,y){const[a,b,id]=vor(x,y,34,.9,5),n=f(5,x,y),g=f(0,x,y),c=mix([172,154,128],[142,126,106],hash(id,1)),k=.8+smooth(0,.4,b-a)*.18+n*.1-g*.12;return[c[0]*k,c[1]*k,c[2]*k,.35+smooth(0,.5,b-a)*.25+n*.1,.95]},
 shingle(x,y){const[e,id]=bond(x,y,12,9),n=f(5,x,y);const c=mix([128,134,132],[98,108,110],hash(id,1));return[...mul(c,(e<2?.6:.9)+n*.14),e<2?.2:.6,.8]},
 cloth(x,y){const n=f(1,x,y*.4),k=.82+n*.24;return[232*k,230*k,224*k,.5+n*.3,.95]},
 facade(x,y,s){const cx=S/3,i=Math.floor(x/cx),j=Math.floor(y/cx),u=(x%cx)/cx,v=(y%cx)/cx,p=P.plaster(x,y);if(u>.3&&u<.7&&v>.24&&v<.82){const w=P.window(((u-.3)/.4*511)|0,((v-.24)/.58*511)|0);if(hash(i,j,s)>.72)return[...mul([176,168,150],.7+.3*w[3]),.4,.8];w[3]*=.4;return w}if(u>.26&&u<.74&&v>.19&&v<.88)return[214,206,190,.85,.8];if(v<.03)return[...mul(p,.8).slice(0,3),.9,.9];return p},
 facadeA(x,y){return P.facade(x,y,1)},
 // wooden balcony bay repeated: posts, rail, dark gallery behind
 facadeB(x,y){const cx=S/3,u=(x%(cx/1.5))/(cx/1.5),v=(y%cx)/cx,n=f(2,x,y*.3);const wd=k=>[...mul([172,136,98],k*(.84+n*.2)),.8,.8];if(v<.09||v>.93)return wd(.95);if(u<.09||u>.91)return wd(1.05);if(v<.36)return((x%16)<8)?wd(.85):[64,52,44,.2,.9];const ar=v-.72-.18*Math.sqrt(Math.max(0,1-(u*2-1)**2));if(ar>0)return wd(.92);return[...mix([70,62,56],[112,98,84],u*.5+f(0,x,y)*.4),.1,.9]}};
Object.assign(P,{
 glass(){return[128,128,128,.5,.1]},
 brickDome(x,y){return P.brick(x,y)},
 fortress(x,y){const xx=x+(f(1,x,y)-.5)*26,yy=y*1.7+(f(1,y,x)-.5)*20,[a,b,id]=vor(xx,yy%512,13,.8,17),e=b-a,n=f(2,x,y),g=f(0,x,y),c0=mix([196,172,132],[150,130,102],hash(id,1)),c1=hash(id,2)>.86?[176,120,92]:c0;if(e<.1){const m=.72+n*.25;return[158*m,142*m,114*m,.1+n*.2,.97]}const k=.72+n*.36+g*.14;return[c1[0]*k,c1[1]*k,c1[2]*k,.35+smooth(.05,.3,e)*.4+n*.25,.93]},
 beam(x,y){const g=f(2,x*8,y),h=f(4,x*3,y*.5|0),k=.6+g*.4-smooth(.86,1,h)*.4;return[150*k,124*k,98*k,.4+g*.5-smooth(.86,1,h)*.4,.88]},
 metalWorn(x,y){const n=f(5,x,y),g=f(1,x,y),r=smooth(.5,.7,g+.2*(n-.5));const c=mix([150,148,142],[112,70,46],r);return[...mul(c,.8+n*.3),.5-r*.1+n*.1,.42+r*.45]},
 bark(x,y){const g=f(3,x*3,y),n=f(2,x*2,y),k=.45+g*.45+n*.2;return[138*k,122*k,102*k,g*.8+n*.2,.95]},
 camo(x,y){const a=f(0,x,y),b=f(1,y,x),n=f(5,x,y);let c=[104,108,78];if(a>.52)c=[74,80,56];if(b>.62)c=[122,112,82];if(b<.3&&a<.45)c=[52,54,42];const w=((x&3)<2)^((y&3)<2)?.94:1.02;return[...mul(c,w*(.86+n*.2)),.5+n*.1,.95]},
 carpet(x,y){const u=x/S,v=y/S,q=64,a=Math.abs((x%q)/q-.5),b=Math.abs((y%q)/q-.5),e=Math.min(u,1-u,v,1-v),n=f(5,x,y);let c=[132,30,30];if(e<.13)c=[30,34,62];if(e>.045&&e<.075)c=[206,168,96];if(e<.13&&a+b<.22)c=[196,120,60];if(e>=.13){const d=Math.abs(u-.5)*1.5+Math.abs(v-.5);if(d<.42)c=[28,44,72];if(d<.36)c=[150,38,32];if(d<.2)c=[214,182,120];if(d<.14)c=[34,60,74];if(a+b<.2)c=mix(c,[222,190,130],.8);if(Math.abs(d-.42)<.015)c=[220,190,130]}const w=.8+.2*Math.sin(x*1.6)*Math.sin(y*1.6);return[...mul(c,w*(.8+n*.3)),.5+.2*w,.98]},
 paint(x,y){const n=f(5,x,y),g=f(1,x,y);return[214-g*14+n*8,214-g*14+n*8,212-g*14+n*8,.5+n*.04,.38+g*.12]},
 leafLitter(x,y){const d=P.dirt(x,y);for(let k=0;k<2;k++){const[a,b,id]=vor(x+k*131,y+k*57,18,.9,31+k);if(hash(id,k,2)>.5&&a<.34){const h=hash(id,k,5);const c=mix([150,104,50],[120,78,36],h);return[...mul(c,.7+a*1.2),.7+a*.4,.85]}}return d}});

// Canvas-drawn alpha cards for leaves
function card(kind){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),r=rng(kind.length*77+3);g.clearRect(0,0,S,S);
 const leaf=(x,y,l,w,a,col)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,-l*.5,0,-l);g.quadraticCurveTo(-w,-l*.5,0,0);g.fill();g.strokeStyle='rgba(20,30,10,.25)';g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,-l);g.stroke();g.restore()};
 const col=(h,s,l)=>`hsl(${h+r()*16-8} ${s+r()*14-7}% ${l+r()*18-9}%)`;
 if(kind==='leaves'){g.strokeStyle='#4c3a28';g.lineWidth=4;for(let i=0;i<9;i++){const a=i/9*6.28;g.beginPath();g.moveTo(256,256);g.lineTo(256+Math.cos(a)*200,256+Math.sin(a)*200);g.stroke()}for(let i=0;i<430;i++){const a=r()*6.283,d=Math.pow(r(),.62)*205,x=256+Math.cos(a)*d,y=256+Math.sin(a)*d;leaf(x,y,30+r()*26,12+r()*9,a+1.57+r()*1.6-.8,col(86,38,30+d*.055))}}
 else if(kind==='cypress'){for(let i=0;i<900;i++){const y=500-r()*490,w=205*Math.min(1,(y)/150)*Math.min(1,(530-y)/70+.2),x=256+(r()*2-1)*w;leaf(x,y+20,26+r()*24,7+r()*5,(x-256)/500+r()*.5-.25,col(105,30,20+Math.abs(x-256)*.04))}}
 else if(kind==='grassBlade'){for(let i=0;i<150;i++){const x=20+r()*472,h=200+r()*290;g.fillStyle=col(68,34,40);g.beginPath();g.moveTo(x-5,512);g.quadraticCurveTo(x+r()*20-10,512-h*.6,x+r()*110-55,512-h);g.quadraticCurveTo(x+r()*10,512-h*.5,x+6,512);g.fill()}}
 else if(kind==='vine'){for(let i=0;i<420;i++){const x=r()*512,y=r()*512,w=.5+.5*Math.sin(x*.035+Math.sin(y*.02)*2);if(r()>w*.9+.15)continue;leaf(x,y,30+r()*22,17+r()*9,3.14+r()*1.4-.7,col(94,40,29))}}
 return g.getImageData(0,0,S,S).data}
// Signs atlas 4x4 cells. Correct, short Georgian only.
export const SIGN={baths:0,sulfur:1,royal:2,erekle:3,no5:4,chreli:5,street:6,cafe:7,wine:8,bread:9,curfew:10,stop:11,resist:12,granit:13,danger:14,botanical:15,
 // the occupiers' own (Russian) signs and the answers painted over them; second atlas, layer signsRu
 ruCurfew:16,ruStop:17,ruPost:18,ruZone:19,ruHQ:20,ruFlag:21,ruGranit:22,ruHelp:23,ruClosed:24,ruTiflis:25,ruMines:26,ruTowels:27,geOccupier:28,geHome:29,ruStreet:30,ruKpp:31};
function signs(ru){const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),ff='"Noto Sans Georgian","Sylfaen","BPG Arial",sans-serif',cell=(i,bg,fg,lines,o={})=>{const x=(i%4)*256,y=(i>>2)*256;g.save();g.translate(x,y);g.beginPath();g.rect(0,0,256,256);g.clip();g.fillStyle=bg;g.fillRect(0,0,256,256);g.strokeStyle=o.border||fg;g.lineWidth=10;g.strokeRect(12,12,232,232);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';lines.forEach(([t,s,yy,b])=>{let q=s;do{g.font=`${b||'bold'} ${q}px ${ff}`;q-=2}while(g.measureText(t).width>214&&q>10);g.fillText(t,128,yy)});g.restore()};
 cell(0,'#174a63','#f2e6c8',[['აბანო',70,104],['BATHS',34,176]]);cell(1,'#7a2f22','#f6e3b8',[['გოგირდის',42,86],['აბანო',58,146],['SULFUR BATH',24,206]]);cell(2,'#2c5a4c','#f3dfa6',[['სამეფო',52,92],['აბანო',52,156]]);cell(3,'#5a2a3a','#f3dfa6',[['ერეკლეს',50,92],['აბანო',52,156]]);cell(4,'#243f66','#f4ead2',[['აბანო',52,82],['№5',86,164]]);cell(5,'#1f7f8c','#fff4d8',[['ჭრელი',58,92],['აბანო',58,160]]);cell(6,'#1d3f7a','#ffffff',[['აბანოს',48,84],['ქუჩა',44,136],['Abano St',28,196]]);cell(7,'#caa35a','#3a2418',[['კაფე',76,118],['café',34,186]]);cell(8,'#4d1826','#f0d9a8',[['ღვინო',68,112],['WINE',34,182]]);cell(9,'#e6d3a6','#6a3418',[['პური',78,116],['BREAD',32,184]]);
 cell(10,'#e4ddc8','#a02418',[['CURFEW',44,62],['21:00–06:00',36,118],['კომენდანტის საათი',22,170],['4 BDE',24,212]]);cell(11,'#a62a1e','#ffffff',[['STOP',80,108],['სდექ',62,184]]);cell(12,'#f0e2c0','#8e1d22',[['თბილისი',50,84],['ჩვენია',54,150]]);cell(13,'#3c4234','#d8d2b0',[['4',110,96],['GRANIT',42,184]]);cell(14,'#d9b02a','#1c1a14',[['DANGER',44,96],['საფრთხე',42,160]]);cell(15,'#33592c','#f2ecd0',[['ბოტანიკური',34,100],['ბაღი',50,156]]);
 if(ru){g.clearRect(0,0,1024,1024);const R='#a3231c',W='#f3efe2',O='#3c4234',at=(i,fn)=>{g.save();g.translate((i%4)*256,(i>>2)*256);g.beginPath();g.rect(0,0,256,256);g.clip();fn();g.restore()},scrawl=(t,x,y,s,c,a=-.08)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.font=`bold ${s}px ${ff}`;g.textAlign='center';g.textBaseline='middle';while(g.measureText(t).width>232)g.font=`bold ${s-=2}px ${ff}`;g.fillText(t,0,0);g.restore()};
  cell(0,'#e4ddc8',R,[['КОМЕНДАНТСКИЙ',30,56],['ЧАС',52,102],['21:00–06:00',36,158],['Нарушители задерживаются',18,206]]);cell(1,R,W,[['СТОЙ!',72,84],['ПРЕДЪЯВИ',32,150],['ДОКУМЕНТЫ',32,190]]);cell(2,'#2b4a7a',W,[['БЛОКПОСТ',40,90],['№ 3',72,164]]);cell(3,'#d9b02a','#1c1a14',[['ЗАПРЕТНАЯ',34,72],['ЗОНА',54,122],['ПРОХОД ЗАПРЕЩЁН',24,190]]);
  cell(4,'#5a1f1f','#e8d9a8',[['ВОЕННАЯ',36,90],['КОМЕНДАТУРА',36,136],['г. ТИФЛИС',24,188]]);at(5,()=>{['#f2f2ee','#1f3f94','#c3271f'].forEach((q,k)=>{g.fillStyle=q;g.fillRect(0,k*85.4,256,86)})});
  cell(6,O,'#d8d2b0',[['ГРАНИТ',46,178],['4-я БРИГАДА',24,218]]);at(6,()=>{g.fillStyle='#d8d2b0';g.beginPath();g.moveTo(48,140);g.lineTo(112,44);g.lineTo(140,88);g.lineTo(162,62);g.lineTo(208,140);g.fill();g.fillStyle=O;g.beginPath();g.moveTo(112,44);g.lineTo(98,140);g.lineTo(126,140);g.lineTo(118,92);g.fill()});
  cell(7,'#dfe6ee','#1f3f94',[['МЫ ЗДЕСЬ,',38,70],['ЧТОБЫ ПОМОЧЬ',30,114],['Россия',44,186]]);cell(8,'#e4ddc8','#26241e',[['БАНЯ',58,72],['ЗАКРЫТА',46,126],['до особого',24,180],['распоряжения',24,208]]);
  cell(9,'#2b4a7a',W,[['ТИФЛИС',56,128]]);at(9,()=>{g.strokeStyle='#d02a20';g.lineWidth=13;g.beginPath();g.moveTo(22,150);g.lineTo(234,104);g.stroke();scrawl('თბილისი',128,204,56,'#f4f0e4',-.05)});cell(10,R,W,[['ОСТОРОЖНО',34,92],['МИНЫ',66,156]]);cell(11,'#e4ddc8','#26241e',[['ПОЛОТЕНЦА —',30,72],['СОБСТВЕННОСТЬ',26,116],['БРИГАДЫ',36,158],['Приказ № 114',20,208]]);
  at(12,()=>{g.fillStyle='#cfc4ac';g.fillRect(0,0,256,256);scrawl('რუსეთი',124,88,58,'#a3201a');scrawl('ოკუპანტია',130,158,58,'#a3201a')});at(13,()=>{g.fillStyle='#cfc4ac';g.fillRect(0,0,256,256);scrawl('წადით',118,92,60,'#1d3f7a');scrawl('სახლში',134,162,60,'#1d3f7a')});cell(14,'#1d3f7a',W,[['ул. БАННАЯ',36,128]]);cell(15,'#2b4a7a',W,[['КПП',92,132]])}
 const o=document.createElement('canvas');o.width=o.height=S;const q=o.getContext('2d');q.drawImage(c,0,0,S,S);return q.getImageData(0,0,S,S).data}

export async function buildTextures(renderer,onProgress,only=null){ // only: paint just these layers (small worlds), the rest stay grey
 const start=performance.now(),n=LAYERS.length,len=S*S*4*n;
 let key,bytes,A,B,foliage;
 if(globalThis.location?.protocol==='app:'){
  try{
   const sources=await Promise.all(['textures','foliage-tex','bunker-tex','geo'].map(async name=>(await fetch(new URL('./'+name+'.js',import.meta.url))).text()));
   key='tiles-'+await hashParts(...sources.map(s=>s.replaceAll('\r\n','\n')));
   bytes=bake.includes('tiles')?null:await readBake(key);
   if(bytes&&bytes.length!==len*2+1024*1024*4*FOLIAGE.length)throw Error('wrong texture size');
  }catch(e){bytes=null;console.warn('Texture cache ignored',e)}
 }
 if(bytes){
  A=bytes.subarray(0,len);B=bytes.subarray(len,2*len);
  // Winter and the snow sandbox intentionally use grey placeholder layers.
  if(only)for(let l=0;l<n;l++)if(!only.includes(LAYERS[l])){
   const o=l*S*S*4;
   A.fill(170,o,o+S*S*4);B.fill(128,o,o+S*S*4);
  }
  foliage=new THREE.DataArrayTexture(bytes.subarray(2*len),1024,1024,FOLIAGE.length);
  foliage.wrapS=foliage.wrapT=THREE.RepeatWrapping;
  foliage.minFilter=THREE.LinearMipmapLinearFilter;foliage.magFilter=THREE.LinearFilter;
  foliage.generateMipmaps=true;foliage.anisotropy=8;foliage.colorSpace=THREE.SRGBColorSpace;foliage.needsUpdate=true;
 }else{
 fields();A=new Uint8Array(len);B=new Uint8Array(len);const h=new Float32Array(S*S);
 for(let l=0;l<n;l++){const name=LAYERS[l],o=l*S*S*4;if(only&&!only.includes(name)){A.fill(170,o,o+S*S*4);B.fill(128,o,o+S*S*4);continue}const cv=['leaves','cypress','grassBlade','vine'].includes(name)?card(name):name==='signs'?signs():name==='signsRu'?signs(true):name==='signsBunker'?bunkerArt(S):null,fn=P[name];let str=name==='rock'||name==='rubble'?5:name==='cobble'?4:3;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,k=o+i*4;let v;if(cv){const s=((S-1-y)*S+x)*4;v=[cv[s],cv[s+1],cv[s+2],.5,name.startsWith('signs')?.6:.8,cv[s+3]/255]}else v=fn(x,y);
   A[k]=clamp(v[0],0,255);A[k+1]=clamp(v[1],0,255);A[k+2]=clamp(v[2],0,255);A[k+3]=v[5]===undefined?255:v[5]*255;h[i]=v[3];B[k+2]=clamp(v[4])*255;B[k+3]=clamp(v[3])*255}
  if(cv&&!name.startsWith('signs')){let r=0,g=0,b=0,c=0;for(let i=0;i<S*S;i++){const k=o+i*4;if(A[k+3]>128){r+=A[k];g+=A[k+1];b+=A[k+2];c++}}for(let i=0;i<S*S;i++){const k=o+i*4;if(A[k+3]<40){A[k]=r/c;A[k+1]=g/c;A[k+2]=b/c}}}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=o+(y*S+x)*4,dx=(h[y*S+((x+1)&511)]-h[y*S+((x-1)&511)])*str,dy=(h[((y+1)&511)*S+x]-h[((y-1)&511)*S+x])*str,m=1/Math.hypot(dx,dy,1);B[k]=(-dx*m*.5+.5)*255;B[k+1]=(-dy*m*.5+.5)*255}
  if(l%4===3){onProgress?.(l/n);await new Promise(r=>setTimeout(r))}}
 foliage=foliageArray(renderer);
 if(key&&bake.includes('tiles')&&!only)output[key]=[A,B,foliage.image.data];
 }
 measure('tiles',start,key,!!bytes);
 const means=[];for(let l=0;l<n;l++){const m=[0,0,0];for(let i=0;i<S*S;i+=97)for(let k=0;k<3;k++)m[k]+=Math.pow(A[(l*S*S+i)*4+k]/255,2.2);means.push(m.map(v=>v/Math.ceil(S*S/97)))}
 const mk=(d,srgb)=>{const t=new THREE.DataArrayTexture(d,S,S,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 return{color:mk(A,true),detail:mk(B,false),means,foliage}}
