// "Linden tree" by Georgeous (CC BY 4.0) -> assets/nature/linden.glb: one street tree, nodes near, mid, far.
//   node --no-warnings tools/vehicles/build-linden.mjs [linden_tree.glb]
// lib.mjs saves one opaque atlas, so what a tree needs is done here: a tiling bark, an alpha-tested leaf sheet, vertex shade.
// Every leaf card of the source becomes a small polygon cut close round its twig. Fewer cards are kept than the source has, each larger.
// The spare quarter of the leaf sheet (a bare twig in the source) holds four pictures of leaf clumps taken from the near tree;
// `far` is a stump of trunk with those clumps standing round the crown. (Crossed pictures of the whole tree were tried: they show as a paper star.)
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {Document,NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,KHRMeshQuantization} from '@gltf-transform/extensions';import {quantize} from '@gltf-transform/functions';
import {MeshoptSimplifier as MS} from 'meshoptimizer';import {chromium} from 'playwright';import {load,place,count} from './lib.mjs';
const ROOT=fileURLToPath(new URL('../../',import.meta.url)),SRC=process.argv[2]??path.join(os.homedir(),'Downloads/linden_tree.glb'),OUT=ROOT+'assets/nature/linden.glb';
const GROUND=.02,SCALE=.67,SLIM=.86,SKIRT=.12,CLEAR=2.25,S=1024; // road level in the source (above the root claws), metres of root below it, lowest leaf; the crown is drawn in a little for a narrow pavement
const len=Math.hypot,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),unit=v=>{const l=len(...v)||1;return v.map(x=>x/l)};

const model=await load(SRC),pic=k=>Object.entries(model.images).find(([n])=>n.includes(k))[1];
place(model.pieces,([x,y,z])=>[x*SLIM,y,z*SLIM],SCALE,[0,-GROUND*SCALE,0]);
const wood=model.pieces.filter(p=>p.mat.includes('Bark')),cards=model.pieces.filter(p=>p.mat.includes('Branch'));
{ // stand the trunk on the origin
 let x=0,z=0,n=0;for(const p of wood)for(const q of p.v)if(q.p[1]>.2&&q.p[1]<1.6){x+=q.p[0];z+=q.p[2];n++}
 place(model.pieces,p=>p,1,[-x/n,0,-z/n])}

// ---- bark
function wooden(list,target,error){const P=[],N=[],U=[];
 const cut=(a,b)=>{const t=(-SKIRT-a.p[1])/(b.p[1]-a.p[1]),m=(x,y)=>x.map((v,k)=>v+(y[k]-v)*t);return {p:m(a.p,b.p),n:unit(m(a.n,b.n)),t:m(a.t,b.t)}};
 const map=new Map(),I=[],put=q=>{const k=[...q.p,...q.n,...q.t].map(x=>Math.round(x*1e4)).join();if(!map.has(k)){map.set(k,P.length/3);P.push(...q.p);N.push(...q.n);U.push(...q.t)}return map.get(k)};
 for(const p of list)for(let i=0;i<p.index.length;i+=3){const t=[0,1,2].map(k=>p.v[p.index[i+k]]),poly=[];
  t.forEach((a,k)=>{const b=t[(k+1)%3],x=a.p[1]>=-SKIRT,y=b.p[1]>=-SKIRT;if(x)poly.push(a);if(x!==y)poly.push(cut(a,b))});
  for(let k=2;k<poly.length;k++)I.push(put(poly[0]),put(poly[k-1]),put(poly[k]))}
 const n=P.length/3,a=new Float32Array(n*5);for(let i=0;i<n;i++)a.set([N[i*3],N[i*3+1],N[i*3+2],U[i*2],U[i*2+1]],i*5);
 let index=new Uint32Array(I),e=error;for(;index.length/3>target&&e<.6;e*=1.25)[index]=MS.simplifyWithAttributes(new Uint32Array(I),new Float32Array(P),3,a,5,[.03,.03,.03,.02,.02],null,target*3,e,['ErrorAbsolute','Prune']);
 const o={position:[],normal:[],uv:[],color:[],index:[]},id=new Map();
 for(const i of index){if(!id.has(i)){id.set(i,id.size);o.position.push(...P.slice(i*3,i*3+3));o.normal.push(...N.slice(i*3,i*3+3));o.uv.push(...U.slice(i*2,i*2+2));const y=P[i*3+1],s=clamp(.7+y*.5,.7,1)*(1-.3*clamp((y-2.5)/3,0,1));o.color.push(s,s,s)}o.index.push(id.get(i))}
 return o}

// ---- leaf sheet: which quarter a card uses, and a tight outline of every twig
let browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage();page.setDefaultTimeout(300000);page.on('pageerror',e=>console.log(e.message));
await page.route('**/*',r=>{const n=new URL(r.request().url()).pathname;if(n==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}</script>'});return n.startsWith('/lib/')?r.fulfill({contentType:'application/javascript',path:ROOT+n.slice(1)}):r.abort()});
await page.goto('https://build.invalid/');
const url=p=>`data:${p.mime};base64,${p.data.toString('base64')}`;
const pixels=async(p,w,h)=>Buffer.from(await page.evaluate(async([u,w,h])=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(i,0,0,w,h);const d=g.getImageData(0,0,w,h).data;let s='';for(let k=0;k<d.length;k+=32768)s+=String.fromCharCode(...d.subarray(k,k+32768));return btoa(s)},[url(p),w,h]),'base64');
const sheet=await pixels(pic('Branch').color,S,S);
const quarter=p=>{let u=0,v=0;for(const q of p.v){u+=q.t[0];v+=q.t[1]}return (u/p.v.length>.5?1:0)+(v/p.v.length>.5?2:0)}; // 1 is the bare twig
function outline(q,want){const x0=(q&1)*S/2,y0=(q>>1)*S/2,pts=[];
 for(let y=0;y<S/2;y++){let a=-1,b=-1;for(let x=0;x<S/2;x++)if(sheet[((y0+y)*S+x0+x)*4+3]>70){if(a<0)a=x;b=x}if(a>=0)pts.push([a-1,y-1],[a-1,y+2],[b+2,y-1],[b+2,y+2])}
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const X=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=l=>{const h=[];for(const p of l){while(h.length>1&&X(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p)}h.pop();return h};
 let h=[...half(pts),...half([...pts].reverse())];
 while(h.length>want){let best=null;for(let i=0;i<h.length;i++){const n=h.length,a=h[(i+n-1)%n],b=h[i],c=h[(i+1)%n],d=h[(i+2)%n],r=[b[0]-a[0],b[1]-a[1]],s=[c[0]-d[0],c[1]-d[1]],D=r[0]*s[1]-r[1]*s[0];if(Math.abs(D)<1e-6)continue;const t=((d[0]-a[0])*s[1]-(d[1]-a[1])*s[0])/D,p=[a[0]+r[0]*t,a[1]+r[1]*t];if(t<1||p.some(v=>v<0||v>S/2-1))continue;const area=Math.abs(X(b,c,p));if(!best||area<best.area)best={area,i,p}}
  if(!best)break;const i=best.i,n=h.length;h[i]=best.p;h.splice((i+1)%n,1)}
 return h.map(p=>[(x0+p[0])/S,(y0+p[1])/S])}
const hull=n=>[0,1,2,3].map(q=>outline(q,n));

// card position as a function of its own uv: a bent sheet, least squares over its vertices
function sheetFit(p){const c=[0,1].map(k=>p.v.reduce((s,q)=>s+q.t[k],0)/p.v.length),f=(u,v)=>{u=(u-c[0])*2;v=(v-c[1])*2;return [1,u,v,u*u,u*v,v*v]},n=6,A=Array.from({length:n},()=>Array(n+3).fill(0));
 for(const q of p.v){const b=f(...q.t);for(let i=0;i<n;i++){for(let j=0;j<n;j++)A[i][j]+=b[i]*b[j];for(let k=0;k<3;k++)A[i][n+k]+=b[i]*q.p[k]}}
 for(let i=0;i<n;i++)A[i][i]+=i>2?2e-3:1e-7;
 for(let i=0;i<n;i++){let m=i;for(let j=i;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[m][i]))m=j;[A[i],A[m]]=[A[m],A[i]];const d=A[i][i];A[i]=A[i].map(x=>x/d);for(let j=0;j<n;j++)if(j!==i){const e=A[j][i];if(e)A[j]=A[j].map((x,k)=>x-e*A[i][k])}}
 return (u,v)=>{const b=f(u,v);return [0,1,2].map(k=>b.reduce((s,x,i)=>s+x*A[i][n+k],0))}}
const leaves=cards.filter(p=>quarter(p)!==1);
const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of leaves)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p.lo[k]);hi[k]=Math.max(hi[k],p.hi[k])}
const mid=lo.map((x,k)=>(x+hi[k])/2),half=lo.map((x,k)=>(hi[k]-x)/2);
const depth=p=>len(...p.map((x,k)=>(x-mid[k])/half[k])); // 0 the heart of the crown, 1 its skin
function foliage(want,corners,grow){
 // thin out where cards crowd each other, the inside first, so that gaps do not open in the outline
 let list=leaves.map(p=>({p,d:depth(p.mid)}));
 const near=(a,b)=>len(...a.p.mid.map((x,k)=>x-b.p.mid[k]))*(.55+.45*Math.min(a.d,b.d));
 for(const a of list){a.b=1e9;for(const b of list)if(a!==b){const r=near(a,b);if(r<a.b){a.b=r;a.w=b}}}
 while(list.length>want){let i=0;for(let k=1;k<list.length;k++)if(list[k].b<list[i].b)i=k;const x=list.splice(i,1)[0];for(const a of list)if(a.w===x){a.b=1e9;for(const b of list)if(a!==b){const r=near(a,b);if(r<a.b){a.b=r;a.w=b}}}}
 const H=hull(corners),o={position:[],normal:[],uv:[],color:[],index:[],area:0,cards:0};
 for(const {p} of list){const at=sheetFit(p),h=H[quarter(p)],stem=at((quarter(p)&1)*.5+.25,(quarter(p)>>1)*.5),pos=h.map(t=>at(...t).map((x,k)=>stem[k]+(x-stem[k])*grow));
  const low=Math.min(...pos.map(q=>q[1]));if(low<CLEAR)for(const q of pos)q[1]+=CLEAR-low;
  const f=o.position.length/3;pos.forEach((q,i)=>{const r=q.map((x,k)=>(x-mid[k])/half[k]),d=len(...r),s=clamp(.34+.62*d,.4,1)*(.8+.2*clamp(r[1]*.5+.5,0,1));
   o.position.push(...q);o.normal.push(...unit([r[0]/half[0]*2,r[1]/half[1]*2+.35,r[2]/half[2]*2]));o.uv.push(...h[i]);o.color.push(s,s,s)});
  for(let k=2;k<h.length;k++){o.index.push(f,f+k-1,f+k);const a=pos[0],e=pos[k-1].map((x,j)=>x-a[j]),g=pos[k].map((x,j)=>x-a[j]);o.area+=len(e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0])/2}o.cards++}
 return o}

await MS.ready;
const near={wood:wooden(wood,3000,.004),leaf:foliage(1160,7,1.17)},middle={wood:wooden(wood.filter(p=>Math.max(...p.size)>1.1),520,.02),leaf:foliage(480,6,1.62)};

// ---- pictures: thicker leaves (they are smaller now), and the pictures of the near tree in the spare quarter
const bark=await pixels(pic('Bark').color,512,512),barkN=await pixels(pic('Bark').normal,512,512);
for(let i=0;i<bark.length;i+=4)for(const [k,m] of [[0,1.32],[1,1.25],[2,1.14]])bark[i+k]=Math.min(255,bark[i+k]*m); // the source is nearly black in the sun
for(let i=0;i<sheet.length;i+=4){const g=sheet[i+1];if(g>sheet[i]*.9){sheet[i]*=.93;sheet[i+1]=Math.min(255,g*1.07);sheet[i+2]*=.9}} // a little greener, twigs left alone
const CLUMP=1.2,views=[[.3,.1],[1.9,.45],[3.5,-.15],[5,.25]]; // half width in metres; where on the crown each picture is taken: turn, height
const shot=Buffer.from(await page.evaluate(async({m,sheet,S,R,views,mid,half})=>{const T=await import('./lib/three.module.js'),t=new T.DataTexture(Uint8Array.from(atob(sheet),c=>c.charCodeAt(0)),S,S);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  const r=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true,premultipliedAlpha:false});r.setClearColor(0,0);r.setSize(1024,1024);
  const out=document.createElement('canvas');out.width=out.height=512;const g=out.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';
  views.forEach(([a,h],i)=>{const n=[Math.sin(a)*Math.sqrt(1-h*h),h,Math.cos(a)*Math.sqrt(1-h*h)],c=new T.Vector3(...n.map((x,k)=>mid[k]+x*half[k]*.72)),pos=[],uv=[],col=[],ix=[];
   for(let k=0;k<m.position.length;k+=m.corners*3){let q=new T.Vector3();for(let j=0;j<m.corners;j++)q.add(new T.Vector3(...m.position.slice(k+j*3,k+j*3+3)));q.divideScalar(m.corners);if(q.distanceTo(c)>R*.86)continue;const f=pos.length/3;pos.push(...m.position.slice(k,k+m.corners*3));uv.push(...m.uv.slice(k/3*2,(k/3+m.corners)*2));col.push(...m.color.slice(k,k+m.corners*3));for(let j=2;j<m.corners;j++)ix.push(f,f+j-1,f+j)}
   const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.setAttribute('color',new T.Float32BufferAttribute(col,3));b.setIndex(ix);const s=new T.Scene();s.add(new T.Mesh(b,new T.MeshBasicMaterial({map:t,vertexColors:true,side:2,alphaTest:.35})));
   const cam=new T.OrthographicCamera(-R*1.12,R*1.12,R*1.12,-R*1.12,0,20);cam.position.copy(c).addScaledVector(new T.Vector3(...n),8);cam.lookAt(c);r.render(s,cam);g.drawImage(r.domElement,i%2*256,(i>>1)*256,256,256)});
  const d=g.getImageData(0,0,512,512).data;let q='';for(let k=0;k<d.length;k+=32768)q+=String.fromCharCode(...d.subarray(k,k+32768));return btoa(q)},{m:{...near.leaf,corners:7},sheet:sheet.toString('base64'),S,R:CLUMP,views,mid,half}),'base64');
for(let y=0;y<S/2;y++)for(let x=0;x<S/2;x++){const a=(y*S+S/2+x)*4,b=(y*512+x)*4;for(let k=0;k<4;k++)sheet[a+k]=Math.min(255,shot[b+k]*(k<3?1.14:1.2));if(x%256<3||x%256>252||y%256<3||y%256>252)sheet[a+3]=0}
{ // half a pixel more leaf all round, then leaf colour under every clear pixel: no dark or light rims, at any mip
 const old=Buffer.from(sheet);for(let y=0;y<S;y++)for(let x=0;x<S;x++){if(x>=S/2&&y<S/2)continue;const i=(y*S+x)*4;let m=0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+a,v=y+b;if(u>=0&&v>=0&&u<S&&v<S)m=Math.max(m,old[(v*S+u)*4+3])}sheet[i+3]=Math.max(old[i+3],m*.72)}
 let L=[{n:S,c:new Float32Array(S*S*3),w:new Float32Array(S*S)}];for(let i=0;i<S*S;i++){const a=old[i*4+3]>110?1:0;L[0].w[i]=a;for(let k=0;k<3;k++)L[0].c[i*3+k]=old[i*4+k]*a}
 while(L.at(-1).n>1){const p=L.at(-1),n=p.n/2,q={n,c:new Float32Array(n*n*3),w:new Float32Array(n*n)};for(let y=0;y<p.n;y++)for(let x=0;x<p.n;x++){const i=y*p.n+x,j=(y>>1)*n+(x>>1);q.w[j]+=p.w[i];for(let k=0;k<3;k++)q.c[j*3+k]+=p.c[i*3+k]}L.push(q)}
 for(let i=0;i<S*S;i++)if(!L[0].w[i]){let x=i%S,y=i/S|0;for(const l of L.slice(1)){x>>=1;y>>=1;const j=y*l.n+x;if(l.w[j]>0){for(let k=0;k<3;k++)sheet[i*4+k]=l.c[j*3+k]/l.w[j];break}}}}
// png by hand (a canvas forgets the colour of clear pixels)
const {deflateSync,crc32}=await import('node:zlib');
function png(rgba,w,h){const row=w*4,raw=Buffer.alloc((row+1)*h);for(let y=0;y<h;y++){let best=null;for(const f of [0,1,2,4]){const o=Buffer.alloc(row+1);o[0]=f;let s=0;for(let x=0;x<row;x++){const i=y*row+x,a=x>3?rgba[i-4]:0,b=y?rgba[i-row]:0,c=x>3&&y?rgba[i-row-4]:0;let p=0;if(f===1)p=a;else if(f===2)p=b;else if(f===4){const e=a+b-c,A=Math.abs(e-a),B=Math.abs(e-b),C=Math.abs(e-c);p=A<=B&&A<=C?a:B<=C?b:c}const v=rgba[i]-p&255;o[x+1]=v;s+=v<128?v:256-v}if(!best||s<best.s)best={s,o}}best.o.copy(raw,y*(row+1))}
 const chunk=(t,d)=>{const b=Buffer.alloc(d.length+12);b.writeUInt32BE(d.length);b.write(t,4,'latin1');d.copy(b,8);b.writeUInt32BE(crc32(b.subarray(4,d.length+8)),d.length+8);return b},head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head.set([8,6,0,0,0],8);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])}
const jpg=async(rgba,q)=>Buffer.from(await page.evaluate(([s,n,q])=>{const c=document.createElement('canvas');c.width=c.height=n;c.getContext('2d').putImageData(new ImageData(Uint8ClampedArray.from(atob(s),x=>x.charCodeAt(0)),n,n),0,0);return c.toDataURL('image/jpeg',q).split(',')[1]},[rgba.toString('base64'),512,q]),'base64');
const pics={leaf:png(sheet,S,S),bark:await jpg(bark,.86),barkN:await jpg(barkN,.86)};await browser.close();

// ---- far: clumps on a spiral round the crown, two cards crossed at each so that none is ever only an edge, and a plain trunk
const far={position:[],normal:[],uv:[],color:[],index:[],area:0,cards:0},FARS=70;
const profile=y=>{const r=leaves.filter(p=>Math.abs(p.mid[1]-y)<.6).map(p=>len((p.mid[0]-mid[0])/half[0],(p.mid[2]-mid[2])/half[2])).sort((a,b)=>a-b);return r[r.length*.92|0]??0}; // the crown is not an egg: how wide it is at a height
for(let card=0;card<FARS;card++){const i=card>>1,inner=i%7===6,v=1-2*(i+.5)/(FARS/2),a=i*2.39996,y=mid[1]+half[1]*.88*v,size=CLUMP*(inner?1.2:.98+.14*Math.sin(i*2.7)),out=k=>Math.max(.12,half[k]*profile(y)-size*(inner?1.5:.42)),n=unit([Math.cos(a),v*.9+.1,Math.sin(a)]),c=[mid[0]+Math.cos(a)*out(0),Math.max(y,CLEAR+1),mid[2]+Math.sin(a)*out(2)];
 const turn=(i*.618%1+card%2/2)*Math.PI,lean=[Math.sin(turn)+n[0]*.25,Math.sin(card*3.1)*.35+Math.max(0,v-.55)*1.2,Math.cos(turn)+n[2]*.25],f=unit(lean),R=unit([f[2],0,-f[0]]),U=[f[1]*R[2]-f[2]*R[1],f[2]*R[0]-f[0]*R[2],f[0]*R[1]-f[1]*R[0]],t=card*3%4,b=far.position.length/3;
 for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=c.map((q,k)=>q+(R[k]*x+U[k]*z)*size);p[1]=Math.max(p[1],CLEAR);const r=p.map((q,k)=>(q-mid[k])/half[k]),s=clamp(.4+.6*len(...r),.45,1)*(.82+.18*clamp(r[1]*.5+.5,0,1));
  far.position.push(...p);far.normal.push(...unit([r[0]/half[0]*2,r[1]/half[1]*2+.35,r[2]/half[2]*2]));far.uv.push(.5+(t%2+(x+1)/2)*.25,((t>>1)+(1-z)/2)*.25);far.color.push(s,s,s)}
 far.index.push(b,b+1,b+2,b,b+2,b+3);far.area+=4*size*size;far.cards++}
const post=wooden(wood.filter(p=>p.tris>1000),56,.03);

// ---- file
const d=new Document(),b=d.createBuffer(),scene=d.createScene(),io=new NodeIO().registerExtensions(ALL_EXTENSIONS);d.getRoot().getAsset().copyright='"Linden tree" by Georgeous (intice184), CC BY 4.0, https://sketchfab.com/3d-models/linden-tree-c0c3aa73cc9945d2a36c01a0d8d6d4bb; changed';
const tex=(n,data,m)=>d.createTexture(n).setMimeType(m).setImage(new Uint8Array(data));
const mat={wood:d.createMaterial('bark').setRoughnessFactor(.95).setMetallicFactor(0).setBaseColorTexture(tex('bark',pics.bark,'image/jpeg')).setNormalTexture(tex('bark-normal',pics.barkN,'image/jpeg')),leaf:d.createMaterial('leaves').setRoughnessFactor(.75).setMetallicFactor(0).setAlphaMode('MASK').setAlphaCutoff(.42).setDoubleSided(true).setBaseColorTexture(tex('leaves',pics.leaf,'image/png'))};
const acc=(t,v)=>d.createAccessor().setType(t).setArray(v).setBuffer(b),say={};
for(const [name,parts] of Object.entries({near,mid:middle,far:{wood:post,leaf:far}})){const mesh=d.createMesh(name);say[name]={};
 for(const [k,m] of Object.entries(parts)){const n=m.position.length/3;mesh.addPrimitive(d.createPrimitive().setMaterial(mat[k]).setAttribute('POSITION',acc('VEC3',new Float32Array(m.position))).setAttribute('NORMAL',acc('VEC3',new Float32Array(m.normal))).setAttribute('TEXCOORD_0',acc('VEC2',new Float32Array(m.uv))).setAttribute('COLOR_0',acc('VEC4',Uint8Array.from({length:n*4},(_,i)=>i%4===3?255:Math.round(m.color[(i>>2)*3+i%4]*255))).setNormalized(true)).setIndices(acc('SCALAR',n>65535?new Uint32Array(m.index):new Uint16Array(m.index))));
  say[name][k]={tris:m.index.length/3,verts:n,...(m.area&&{cardArea:Math.round(m.area)}),...(m.cards&&{cards:m.cards})}}
 scene.addChild(d.createNode(name).setMesh(mesh).setExtras({leafArea:Math.round(parts.leaf.area)}))}
d.createExtension(KHRMeshQuantization);await d.transform(quantize({quantizePosition:14,quantizeNormal:8,quantizeTexcoord:12,quantizeColor:8}));
fs.mkdirSync(path.dirname(OUT),{recursive:true});fs.writeFileSync(OUT,await io.writeBinary(d));
console.log('source',count(model.pieces),JSON.stringify(say),{height:+hi[1].toFixed(2),crown:half.map(x=>+(x*2).toFixed(2)),lowestLeaf:Math.min(...near.leaf.position.filter((_,i)=>i%3===1)).toFixed(2)},'bytes',fs.statSync(OUT).size,Object.fromEntries(Object.entries(pics).map(([k,v])=>[k,v.length])));
