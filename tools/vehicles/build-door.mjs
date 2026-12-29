// "Random Tbilisi Doors" by Nik (nikska) (CC BY 4.0) -> assets/doors/tbilisi-doors.glb: nodes door_a (with the meter box) and door_b.
//   node --no-warnings tools/vehicles/build-door.mjs [random_tbilisi_doors.glb] [picture.png of the painted sheet, to check it]
// The scan is photographed square on, colour and relief, and that picture is laid over a new flat mesh: straight openings, real depth, no torn edge.
// All sizes below are pixels of a 1900 x 1240 picture of the scan (x right, y down). One pixel is K metres; the doors come out 2.25 m high.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {save} from './lib.mjs';
const ROOT=fileURLToPath(new URL('../../',import.meta.url)),SRC=process.argv[2]??path.join(os.homedir(),'Downloads/random_tbilisi_doors.glb'),OUT=ROOT+'assets/doors/tbilisi-doors.glb';
const K=.00223,FRAME=[110,70,1760,1155],SEAM=1063,FACE=.17; // cut of the wall; where it parts in two (door_b starts a hair earlier, so no light shows between them); how far the wall face stands out from z 0
const SHEET=[2048,1408],Q=2048/(FRAME[2]-FRAME[0]),PIC=Math.round((FRAME[3]-FRAME[1])*Q); // pixels of the sheet per picture pixel; below PIC lie strips for edges
// openings: corners top left, top right, bottom right, bottom left; lines of the leaves, across and down
const DOORS=[{at:[[156,149],[752,151],[756,1155],[160,1155]],x:[156,183,204,210,428,434,456,468,487,493,707,713,733,754],y:[150,160,178,184,388,394,416,422,645,651,672,678,895,901,920,926,1122,1128,1155]},
 {at:[[1112,139],[1707,135],[1712,1155],[1109,1155]],x:[1110,1128,1150,1156,1374,1380,1401,1410,1428,1434,1654,1660,1682,1710],y:[137,150,172,178,384,390,410,416,638,644,665,671,892,898,915,921,1132,1138,1155]}];
const BOX=[843,413,1028,688],PIPES=[[[878,690],[874,780],[880,900],[881,980],[893,1060],[897,1155]],[[995,690],[993,790],[1001,900],[1003,960],[997,1060],[994,1155]]],LOCKS=[[441,612,485,648],[1391,612,1434,655]];

// ---- repairs, in order. clone: [x,y,w,h, from x, from y, soft edge], with 'both' the relief too; key: the same, only where the paint is bright (yellow, red, green);
// pale: the same, only where it is lighter than its surroundings by the last number; smear: [x,y,w,h, reach], lettering that is too small to read becomes wear
const FIX=[
 // pavement, weeds and litter in front of the wall and the doors
 ['clone',160,1080,300,80,455,1080,0,'mirror'],['clone',106,975,54,185,106,790,5],['clone',106,225,50,90,106,395,5],
 ['clone',757,1085,120,72,757,1010,10],['clone',905,1085,86,72,905,1010,8],['clone',1012,1085,98,72,1012,1010,10],['clone',858,1098,58,58,851,983,5],['clone',976,1098,52,58,981,983,5],
 ['clone',1714,1100,48,58,1714,1030,8],
 // the wall: tags, covered row by row from the clean band over the doors
 ...[[135,200],[178,1290],[221,1160],[264,420],[307,1230],[334,300]].map(([y,x])=>['clone',757,y,350,56,x,73,12]),['clone',862,362,162,54,1300,74,2,'both'],
 ['clone',106,590,50,220,106,330,8],['clone',106,780,50,90,106,470,8],['clone',1034,380,74,250,1030,690,8],['clone',1092,375,19,270,1088,690,4],
 // door_b
 ['key',1435,235,210,85,0,62],['key',1435,235,210,85,-14,-60],['key',1180,240,115,100,60,0],['key',1180,240,115,100,0,62],
 ['key',1435,440,80,120,70,20],['key',1465,672,185,150,-30,70],['key',1465,672,185,150,-10,95],['clone',1488,676,160,66,1450,828,8],['clone',1500,742,125,78,1470,815,10],
 ['clone',1470,645,180,20,1440,896,3],
 ['pale',1111,380,42,520,1670,380,3,14],['pale',1152,674,60,222,1310,674,3,16],['pale',1111,880,110,50,1240,880,3,14],
 // door_a, panels over the slats: only the paint goes, the rust stays; what is under it comes from door_b, cleaned above
 ['clone',318,398,108,24,214,398,3],['clone',498,396,112,20,600,396,3],['clone',510,424,172,20,510,450,4],['clone',216,678,190,18,216,700,3],
 ...[[212,1440],[494,1440]].flatMap(([x,u])=>[['key',x,674,212,220,u-x,0],['pale',x,674,212,220,u,674,3,20],['key',x,674,212,220,u-x,0]]),
 ['pale',206,826,215,72,1436,826,3,10],['clone',366,832,56,54,1594,832,5],
 // door_a, upper panels
 ['clone',282,296,146,92,1226,296,10],['clone',508,222,196,164,1452,222,12],['key',494,184,212,204,40,0],
 ['smear',545,545,150,90,5],['smear',222,250,206,136,3],
 ['clone',158,1118,599,38,1111,1118,3],
 // the meter box
 ['clone',862,448,30,58,1000,560,6],['clone',878,432,122,26,880,512,5],['clone',946,486,66,46,935,600,8],['smear',864,434,148,238,5]];

const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});const page=await browser.newPage();page.setDefaultTimeout(300000);page.on('pageerror',e=>console.log(e.message));
await page.route('**/*',r=>{const n=new URL(r.request().url()).pathname;if(n==='/')return r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./lib/three.module.js","three/addons/":"./lib/addons/"}}</script>'});if(n==='/m')return r.fulfill({body:fs.readFileSync(SRC)});return n.startsWith('/lib/')?r.fulfill({contentType:'application/javascript',path:ROOT+n.slice(1)}):r.abort()});
await page.goto('https://build.invalid/');
const got=await page.evaluate(async({FRAME,SHEET,Q,PIC,FIX,BOX})=>{const T=await import('./lib/three.module.js'),{GLTFLoader}=await import('./lib/addons/loaders/GLTFLoader.js');
 const r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true}),g=(await new GLTFLoader().loadAsync('/m')).scene,s=new T.Scene();s.add(g);const u=19.3/1900,X=x=>-13.5+x*u,Y=y=>1.6-y*u,cam=new T.OrthographicCamera(X(FRAME[0]),X(FRAME[2]),Y(FRAME[1]),Y(FRAME[3]),0,40);cam.position.z=20;
 let src;g.traverse(m=>{if(m.isMesh){src=m.material;m.geometry.computeBoundingBox()}});for(const t of [src.map,src.normalMap])t.anisotropy=8;
 const shot=(mat,w,h,scale=2)=>{r.setSize(w*scale,h*scale);g.traverse(m=>{if(m.isMesh)m.material=mat});r.render(s,cam);const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(r.domElement,0,0,w,h);return c};
 const colour=shot(new T.MeshBasicMaterial({map:src.map,side:2}),2048,PIC),relief=shot(new T.MeshNormalMaterial({normalMap:src.normalMap,normalScale:src.normalScale,side:2}),2048,PIC);
 // depth, 16 bits, one sample per picture pixel
 const W=FRAME[2]-FRAME[0],H=FRAME[3]-FRAME[1];r.setSize(W,H);g.traverse(m=>{if(m.isMesh)m.material=new T.ShaderMaterial({side:2,vertexShader:'varying float z;void main(){z=(modelMatrix*vec4(position,1.)).z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float z;void main(){float d=clamp((z+4.)/8.,0.,1.)*255.;gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.);}'})});r.render(s,cam);
 const px=new Uint8Array(W*H*4),gl=r.getContext();gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);const depth=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=((H-1-y)*W+x)*4;depth.push(+((px[i]+px[i+1]/255)/255*8-4).toFixed(4))}
 const main=c=>{const o=document.createElement('canvas');[o.width,o.height]=SHEET;const q=o.getContext('2d',{willReadFrequently:true});q.fillStyle=c===relief?'#8080ff':'#776';q.fillRect(0,0,...SHEET);q.drawImage(c,0,0);return q};
 const C=main(colour),N=main(relief),box=(x,y,w,h)=>[(x-FRAME[0])*Q,(y-FRAME[1])*Q,w*Q,h*Q].map(Math.round);
 const noise=(x,y,k)=>{const f=(a,b)=>{const v=Math.sin(a*127.1+b*311.7+k*74.7)*43758.5453;return v-Math.floor(v)},i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,m=(p,q,t)=>p+(q-p)*t*t*(3-2*t);return m(m(f(i,j),f(i+1,j),a),m(f(i,j+1),f(i+1,j+1),a),b)*2-1};
 const lum=(d,i)=>d[i]*.3+d[i+1]*.59+d[i+2]*.11;
 for(const [kind,x,y,w,h,...o] of FIX){let [a,b,c,d]=box(x,y,w,h);if(a<0){c+=a;a=0}if(b<0){d+=b;b=0}c=Math.min(c,2048-a);d=Math.min(d,PIC-b);
  const relieve=kind==='clone'&&(y+h>1100||o[3]==='both');
  for(const G of relieve?[C,N]:[C]){const D=G.getImageData(a,b,c,d),p=D.data;let from,sx,sy;const rel=kind==='key';
   if(kind==='smear'){const old=p.slice(),R=o[0]*Q;for(let j=0;j<d;j++)for(let i=0;i<c;i++){const e=Math.min(i,j,c-1-i,d-1-j)/12,t=Math.min(1,e),U=Math.max(0,Math.min(c-1,Math.round(i+(noise(i/7,j/7,1)+.6*noise(i/3,j/3,5))*R*t))),V=Math.max(0,Math.min(d-1,Math.round(j+(noise(i/7,j/7,2)+.6*noise(i/3,j/3,6))*R*t)));for(let k=0;k<3;k++)p[(j*c+i)*4+k]=old[(V*c+U)*4+k]}G.putImageData(D,a,b);continue}
   [sx,sy]=rel?[a+o[0]*Q|0,b+o[1]*Q|0]:box(o[0],o[1],1,1);sx=Math.max(0,Math.min(2048-c,sx));sy=Math.max(0,Math.min(PIC-d,sy));from=G.getImageData(sx,sy,c,d).data;
   const soft=Math.max(1,(rel?4:o[2])*Q),mirror=o[3]==='mirror',dark=o[3]==='dark',mask=new Float32Array(c*d);
   const hue=(q,i)=>{const M=Math.max(q[i],q[i+1],q[i+2]),m=Math.min(q[i],q[i+1],q[i+2]);const sat=(M-m)/(M+1);return (q[i]>q[i+2]*1.75&&q[i+1]>q[i+2]*1.6&&M>95&&sat>.5)||(q[i]>q[i+1]*1.75&&M>85&&sat>.45)||(q[i+1]>q[i]*1.5&&M>75&&sat>.42)};
   let mean=0;if(kind==='pale'){for(let i=0;i<c*d;i++)mean+=lum(from,i*4);mean/=c*d}
   for(let j=0;j<d;j++)for(let i=0;i<c;i++){const n=j*c+i,k=n*4;let v=1;if(rel)v=hue(p,k)?1:0;if(kind==='pale')v=lum(p,k)>mean+o[3]?1:0;mask[n]=v}
   if(rel||kind==='pale'){const m=mask.slice(),R=3;for(let j=0;j<d;j++)for(let i=0;i<c;i++){let v=0;for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const U=i+x,V=j+y;if(U>=0&&V>=0&&U<c&&V<d&&m[V*c+U])v=Math.max(v,1-Math.max(0,Math.hypot(x,y)-1.5)/2.5)}mask[j*c+i]=v}}
   for(let j=0;j<d;j++)for(let i=0;i<c;i++){const n=j*c+i,k=n*4,open=[[i,a>4],[c-1-i,a+c<2044],[j,b>4],[d-1-j,b+d<PIC-4]].reduce((m,[v,on])=>on?Math.min(m,v):m,1e9);let t=Math.min(1,open/soft)*mask[n];if(mirror)t=(b+j)/Q+FRAME[1]>1088+(a+i)/Q*.11?1:0;const f=(j*c+(mirror?c-1-i:i))*4;if(rel&&hue(from,f))continue;
    for(let q=0;q<3;q++){let v=from[f+q];if(mirror&&G===N&&q===0)v=255-v;if(dark)v*=.94;p[k+q]=p[k+q]*(1-t)+v*t}}
   G.putImageData(D,a,b)}}
 // strips for edges: wall (left) in shadow, rusty tin of the box (right)
 const y0=PIC+4,h=SHEET[1]-y0,wall=box(1180,72,400,50);C.save();C.filter='brightness(.62)';for(let i=0;i<4;i++){C.save();if(i%2){C.translate((i*2+1)*425,0);C.scale(-1,1)}C.drawImage(colour,...wall,i*425,y0,425,h);C.restore()}C.restore();
 C.save();C.filter='brightness(.8)';C.drawImage(colour,...box(BOX[0]+6,BOX[1]+4,BOX[2]-BOX[0]-14,14),1704,y0,344,h);C.restore();N.fillStyle='#8080ff';N.fillRect(0,PIC,2048,SHEET[1]-PIC);
 const small=document.createElement('canvas');small.width=SHEET[0]/2;small.height=SHEET[1]/2;const q=small.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(N.canvas,0,0,small.width,small.height);
 return {depth,color:C.canvas.toDataURL('image/jpeg',.8),look:C.canvas.toDataURL('image/png'),normal:small.toDataURL('image/jpeg',.82)}},{FRAME,SHEET,Q,PIC,FIX,BOX});
await browser.close();const buf=s=>Buffer.from(s.split(',')[1],'base64');if(process.argv[3])fs.writeFileSync(process.argv[3],buf(got.look));

// ---- depth of the scan, in metres from the wall face (the wall runs a little askew in the scan: take its slope out)
const W=FRAME[2]-FRAME[0],H=FRAME[3]-FRAME[1],raw=(x,y)=>{const l=[];for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)l.push(got.depth[Math.min(H-1,Math.max(0,Math.round(y-FRAME[1])+j))*W+Math.min(W-1,Math.max(0,Math.round(x-FRAME[0])+i))]);return l.sort((a,b)=>a-b)[12]};
const spots=[];for(let y=76;y<130;y+=9)for(let x=120;x<1750;x+=20)spots.push([x,raw(x,y)]);for(let y=200;y<1050;y+=40)for(const x of [125,140,770,790,1085,1098,1725,1745])spots.push([x,raw(x,y)]);
const n=spots.length,mx=spots.reduce((s,p)=>s+p[0],0)/n,mz=spots.reduce((s,p)=>s+p[1],0)/n,slope=spots.reduce((s,p)=>s+(p[0]-mx)*(p[1]-mz),0)/spots.reduce((s,p)=>s+(p[0]-mx)**2,0),UNIT=K/(19.3/1900);
const deep=(x,y)=>(raw(x,y)-mz-slope*(x-mx))*UNIT;

// ---- the mesh
const uv=(x,y)=>[(x-FRAME[0])*Q/SHEET[0],(y-FRAME[1])*Q/SHEET[1]],strip=(PIC+8)/SHEET[1],stripH=(SHEET[1]-PIC-12)/SHEET[1];
function part(x0,x1,pivot){const m={position:[],normal:[],uv:[],index:[]},P=(x,y,z)=>[(x-pivot)*K,(FRAME[3]-y)*K,z];
 const quad=(c,normal,t)=>{const f=m.position.length/3;c.forEach((p,i)=>{m.position.push(...p);m.normal.push(...normal);m.uv.push(...t[i])});m.index.push(f,f+1,f+2,f,f+2,f+3)};
 const front=(c,z)=>quad(c.map((p,i)=>P(...p,Array.isArray(z)?z[i]:z)),[0,0,1],c.map(p=>uv(...p))); // corners anticlockwise from the bottom left
 const edge=(a,b,za,zb,normal,tin=false)=>{const l=Math.min(1,Math.hypot(a[0]-b[0],a[1]-b[1])/1100),u0=tin?1712/2048:.01,u1=tin?2040/2048:.01+.8*l,v0=strip,v1=strip+stripH*(tin?.8:Math.min(1,Math.abs(za-zb)/.17));quad([P(...a,za),P(...b,za),P(...b,zb),P(...a,zb)],normal,[[u0,v0],[u1,v0],[u1,v1],[u0,v1]])};
 return {m,P,quad,front,edge,x0,x1}}
const nodes=[];
for(const [i,name] of ['door_a','door_b'].entries()){const D=DOORS[i],[TL,TR,BR,BL]=D.at,x0=i?SEAM-4:FRAME[0],x1=i?FRAME[2]:SEAM,pivot=Math.round((TL[0]+TR[0])/2),g=part(x0,x1,pivot),{front,edge}=g,top=FRAME[1],bot=FRAME[3];
 // wall round the opening
 front([[x0,TL[1]],[TL[0],TL[1]],[TL[0],top],[x0,top]],FACE);front([[TL[0],TL[1]],TR,[TR[0],top],[TL[0],top]],FACE);front([TR,[x1,TR[1]],[x1,top],[TR[0],top]],FACE);
 front([[x0,bot],BL,TL,[x0,TL[1]]],FACE);front([BR,[x1,bot],[x1,TR[1]],TR],FACE);
 // leaves: a net on the lines of their rails and panels, standing as deep as the scan does
 const nx=D.x.length,ny=D.y.length,lerp=(a,b,t)=>a+(b-a)*t,at=(a,b)=>{const t=(D.y[b]-D.y[0])/(D.y.at(-1)-D.y[0]),l=lerp(TL[0],BL[0],t),r=lerp(TR[0],BR[0],t);const x=a===0?l:a===nx-1?r:D.x[a];const s=(x-l)/(r-l);return [x,b===0?lerp(TL[1],TR[1],s):D.y[b]]};
 const z=(a,b)=>{const [x,y]=at(a,b),sx=a===0?x+9:a===nx-1?x-9:x,sy=Math.min(b===0?y+8:y,1085);return Math.max(.012,Math.min(FACE-.03,FACE+deep(sx,sy)))},Z=D.x.map((_,a)=>D.y.map((_,b)=>z(a,b)));
 for(let a=0;a<nx-1;a++)for(let b=0;b<ny-1;b++)front([at(a,b+1),at(a+1,b+1),at(a+1,b),at(a,b)],[Z[a][b+1],Z[a+1][b+1],Z[a+1][b],Z[a][b]]);
 const back=Math.min(...Z.flat());
 edge(TL,BL,FACE,back,[1,0,0]);edge(BR,TR,FACE,back,[-1,0,0]);edge(TR,TL,FACE,back,[0,-1,0]);
 // outer edges, back to the house wall; the two that meet in the middle stop short of the face, or they flicker through it
 edge([x0,bot],[x0,top],i?FACE-.012:FACE,0,[-1,0,0]);edge([x1,top],[x1,bot],i?FACE:FACE-.012,0,[1,0,0]);edge([x0,top],[x1,top],FACE,0,[0,1,0]);
 { // padlock
  const [a,b,c,d]=LOCKS[i],s=Math.min(FACE+.02,Math.max(...Z.flat())+.035),k=s-.045;front([[a,d],[c,d],[c,b],[a,b]],s);edge([a,d],[a,b],s,k,[-1,0,0],true);edge([c,b],[c,d],s,k,[1,0,0],true);edge([a,b],[c,b],s,k,[0,1,0],true);edge([c,d],[a,d],s,k,[0,-1,0],true)}
 if(!i){const [a,b,c,d]=BOX,s=FACE+deep(930,560);front([[a,d],[c,d],[c,b],[a,b]],s);edge([a,d],[a,b],s,FACE,[-1,0,0],true);edge([c,b],[c,d],s,FACE,[1,0,0],true);edge([a,b],[c,b],s,FACE,[0,1,0],true);edge([c,d],[a,d],s,FACE,[0,-1,0],true);
  for(const pipe of PIPES)for(let k=0;k<pipe.length-1;k++){const [p,q]=[pipe[k],pipe[k+1]],w=[-10.5,-5.5,5.5,10.5],o=[-.004,.034,.034,-.004];for(let j=0;j<3;j++){const n=[[-.6,0,.8],[0,0,1],[.6,0,.8]][j];g.quad([g.P(q[0]+w[j],q[1],FACE+o[j]),g.P(q[0]+w[j+1],q[1],FACE+o[j+1]),g.P(p[0]+w[j+1],p[1],FACE+o[j+1]),g.P(p[0]+w[j],p[1],FACE+o[j])],n,[uv(q[0]+w[j]*.8,q[1]),uv(q[0]+w[j+1]*.8,q[1]),uv(p[0]+w[j+1]*.8,p[1]),uv(p[0]+w[j]*.8,p[1])])}}}
 const size=[(x1-x0)*K,(bot-top)*K];nodes.push({name,mesh:g.m,at:[(pivot-(FRAME[0]+FRAME[2])/2)*K,0,0],extras:{opening:[TL[0],TR[0]].map(x=>+((x-pivot)*K).toFixed(3)).concat(+((bot-TL[1])*K).toFixed(3)),edges:[x0,x1].map(x=>+((x-pivot)*K).toFixed(3)),face:FACE}});
 console.log(name,g.m.index.length/3,'triangles',size.map(x=>x.toFixed(2)).join(' x '),'m, leaves',back.toFixed(3),'to',Math.max(...Z.flat()).toFixed(3))}
const color=buf(got.color),normal=buf(got.normal);
console.log('bytes',await save(OUT,nodes,{color:{mime:'image/jpeg',data:color},normal:{mime:'image/jpeg',data:normal}},{asset:'"Random Tbilisi Doors" by Nik (nikska), CC BY 4.0, https://sketchfab.com/3d-models/random-tbilisi-doors-a027c152e5ad4b9c866520ffe08a1d6b; changed',roughness:.82}),'colour',color.length,'normal',normal.length);
