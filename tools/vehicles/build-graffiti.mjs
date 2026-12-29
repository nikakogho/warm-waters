// Real spray paint lifted off photographs -> assets/doors/graffiti.png, 2048 x 1024: white, paint in alpha. src/city/street-art.js gives it colour and size.
//   node --no-warnings tools/vehicles/build-graffiti.mjs <folder with the photos> [preview.png]     after build-door.mjs, reads its glb
// Photos, 1024 px wide, by their name in the folder. Credits stand in src/ui/screens.js and docs/changes/art-034.md.
//   3, 4, 9: Fons Heijnsbroek (Amsterdam free photos), CC0: flickr.com/photos/104736837@N03/ 11146461694, 11146284956, 11147758544
//   16: "Dear Diary: I love you" by jtbrennan, CC BY 2.0, flickr.com/photos/98526104@N00/5269960061
//   17: "Chat" by zigazou76, CC BY 2.0, flickr.com/photos/38712296@N07/6144837824
//   32: "Blue graffiti tags on a newspaper stand" by Horia Varlan, CC BY 2.0, flickr.com/photos/10361931@N06/4405893862
//   51: "sxvisi gadagebuli" by Gorod - SKY, CC BY 2.0, flickr.com/photos/77837276@N00/2803404495
import fs from 'node:fs';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const ROOT=fileURLToPath(new URL('../../',import.meta.url)),[,,DIR,LOOK]=process.argv,d=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(ROOT+'assets/doors/tbilisi-doors.glb'),t=d.getRoot().listMaterials()[0].getBaseColorTexture();
// from: x y w h in the photo; to: x y w h here; how: white or dark against the wall round it (win: how far round, in px), or one colour; lo hi: where paint starts and is full; cut: polygons that are not paint
const TAGS=[
 {src:'doors',from:[812,82,262,232],to:[4,4,500,443],how:'white',lo:12,hi:48,cut:[[[968,146],[1080,146],[1080,240],[1010,218],[972,190]],[[862,128],[892,128],[892,164],[862,164]],[[1012,70],[1090,70],[1090,152],[1012,152]]]},
 {src:'doors',from:[122,936,204,100],to:[516,4,500,245],how:'white',lo:60,hi:120},
 {src:'doors',from:[148,776,236,180],to:[516,256,330,252],how:'yellow',lo:.42,hi:.62},
 {src:9,from:[197,20,415,285],to:[1540,4,500,343],how:'dark',win:60,lo:14,hi:50,cut:[[[414,235],[429,235],[429,310],[414,310]]]},
 {src:17,from:[325,234,330,234],to:[1032,388,330,234],how:'dark',win:0,lo:60,hi:110},
 {src:16,from:[159,234,700,268],to:[1370,388,670,256],how:'red',lo:22,hi:62},
 {src:4,from:[14,58,1005,300],to:[4,516,780,233],how:'blue',lo:34,hi:72},
 {src:51,from:[92,160,905,240],to:[4,760,900,239],how:'dark',win:60,lo:12,hi:36,speck:.0045},
 {src:3,from:[305,92,285,560],to:[1040,4,186,366],how:'white',win:70,lo:46,hi:100},
 {src:32,from:[36,20,940,470],to:[1032,650,740,370],how:'blue',lo:50,hi:100}];
const b=await chromium.launch({channel:'msedge',headless:true}),p=await b.newPage();p.setDefaultTimeout(300000);p.on('pageerror',e=>console.log(e.message));
const pics={doors:`data:${t.getMimeType()};base64,${Buffer.from(t.getImage()).toString('base64')}`};for(const {src} of TAGS)pics[src]??='data:image/jpeg;base64,'+fs.readFileSync(`${DIR}/${src}.jpg`).toString('base64');
const out=await p.evaluate(async({pics,TAGS})=>{const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d'),sm=(e,f,k)=>{const t=Math.min(1,Math.max(0,(k-e)/(f-e)));return t*t*(3-2*t)};
 for(const T of TAGS){const i=new Image();i.src=pics[T.src];await i.decode();const [x,y,w,h]=T.from,s=document.createElement('canvas');s.width=w;s.height=h;const q=s.getContext('2d',{willReadFrequently:true});q.drawImage(i,x,y,w,h,0,0,w,h);const D=q.getImageData(0,0,w,h),a=D.data,v=new Float32Array(w*h);
  if(T.how==='yellow')for(let k=0;k<w*h;k++){const r=a[k*4],G=a[k*4+1],B=a[k*4+2],m=Math.max(r,G);v[k]=G>r*.66?sm(T.lo,T.hi,(m-B)/(m+1))*sm(95,140,m):0}
  else if(T.how==='red'||T.how==='blue')for(let k=0;k<w*h;k++){const r=a[k*4],G=a[k*4+1],B=a[k*4+2];v[k]=sm(T.lo,T.hi,T.how==='red'?r-Math.max(G,B):B-r)}
  else{const dark=T.how==='dark',L=new Float32Array(w*h);for(let k=0;k<w*h;k++)L[k]=dark?255-(a[k*4]+a[k*4+1]+a[k*4+2])/3:Math.min(a[k*4],a[k*4+1],a[k*4+2]*1.08);
   // the bare wall round about: a low percentile in a window (win 0: of the whole piece)
   const R=T.win===0?Math.max(w,h):T.win??Math.round(Math.min(w,h)/7),step=T.win===0?Math.max(w,h):4,gw=Math.ceil(w/step),gh=Math.ceil(h/step),low=new Float32Array(gw*gh),hop=T.win===0?6:Math.max(3,Math.round(R/12));for(let j=0;j<gh;j++)for(let n=0;n<gw;n++){const l=[];for(let Y=-R;Y<=R;Y+=hop)for(let X=-R;X<=R;X+=hop){const u=n*step+X,z=j*step+Y;if(u>=0&&z>=0&&u<w&&z<h)l.push(L[z*w+u])}l.sort((e,f)=>e-f);low[j*gw+n]=l[l.length*.38|0]}
   for(let j=0;j<h;j++)for(let n=0;n<w;n++)v[j*w+n]=sm(T.lo,T.hi,L[j*w+n]-low[(j/step|0)*gw+(n/step|0)])}
  const mask=document.createElement('canvas');mask.width=w;mask.height=h;const M=mask.getContext('2d',{willReadFrequently:true});M.fillStyle='#fff';M.fillRect(0,0,w,h);M.fillStyle='#000';M.filter='blur(2px)';for(const poly of T.cut??[]){M.beginPath();poly.forEach(([u,z],k)=>k?M.lineTo(u-x,z-y):M.moveTo(u-x,z-y));M.fill()}const K=M.getImageData(0,0,w,h).data;
  // specks that belong to no stroke go
  const seen=new Uint8Array(w*h);for(let k0=0;k0<w*h;k0++){if(seen[k0]||v[k0]<.12)continue;const list=[k0];seen[k0]=1;for(let n=0;n<list.length;n++){const k=list[n],X=k%w;for(const e of [k-1,k+1,k-w,k+w])if(e>=0&&e<w*h&&!seen[e]&&v[e]>=.12&&Math.abs(e%w-X)<2){seen[e]=1;list.push(e)}}if(list.length<w*h*(T.speck??.0016))for(const k of list)v[k]=0}
  for(let k=0;k<w*h;k++){const X=k%w,Y=k/w|0,e=Math.min(1,Math.min(X,Y,w-1-X,h-1-Y)/5);a[k*4]=a[k*4+1]=a[k*4+2]=255;a[k*4+3]=(v[k]<.12?0:v[k])*K[k*4]/255*e*255}
  q.putImageData(D,0,0);g.imageSmoothingQuality='high';g.drawImage(s,...T.to)}
 const o=document.createElement('canvas');o.width=2048;o.height=1024;const z=o.getContext('2d');z.fillStyle='#7a6a50';z.fillRect(0,0,2048,1024);z.drawImage(c,0,0);return {png:c.toDataURL('image/png'),look:o.toDataURL('image/png')}},{pics,TAGS});await b.close();
const buf=s=>Buffer.from(s.split(',')[1],'base64');fs.writeFileSync(ROOT+'assets/doors/graffiti.png',buf(out.png));if(LOOK)fs.writeFileSync(LOOK,buf(out.look));console.log('graffiti.png',buf(out.png).length)
