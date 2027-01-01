// "Old Car - VAZ 2107" by Arkady Gribachev (prephonat), CC BY 4.0 -> assets/vehicles/lada.glb, one atlas for every colour of the car.
// node tools/vehicles/build-lada.mjs [old_car_-_vaz_2107.glb] [out.glb]     the download stays out of the repo
// Nodes, metres, +Z forward, road at 0: body (open windows, no wheels), inside (seats), glass, wheel (on its axle, outer face +X), far and wheel-far (the same for the distance).
// orm: red is the paint mask (1 = takes the car's colour), green roughness, blue metal. Changes: badges, plate text and rust are taken off.
import path from 'node:path';import os from 'node:os';import {chromium} from 'playwright';
import {load,place,count,geometry,atlas,save,close} from './lib.mjs';
const [src=path.join(os.homedir(),'Downloads/old_car_-_vaz_2107.glb'),out='assets/vehicles/lada.glb']=process.argv.slice(2);
const m=await load(src);place(m.pieces,p=>p,.01);const P=m.pieces,near=(a,b,e)=>Math.abs(a-b)<e;

// ---- pieces
const AXLE={x:.72,y:.31,z:1.206},wheelOf=p=>p.mat==='Bottom'&&p.lo[1]>=-.02&&Math.abs(p.mid[0])>.55&&p.hi[1]<.68&&near(Math.abs(p.mid[2]),AXLE.z,.12)&&p.size[2]<.70;
const badge=p=>p.mat==='Details'&&p.tris<40&&(p.mid[2]<-2.2&&p.mid[1]>.78&&p.mid[1]<.86||Math.abs(p.mid[0])<.02&&p.mid[2]>1.75&&p.lo[1]>.6&&p.size[0]<.08&&p.size[0]>.04);
const lensFront=p=>p.mat==='Details_Transparent'&&p.mid[2]>0;
const wheels=P.filter(wheelOf),one=wheels.filter(p=>p.mid[0]>0&&p.mid[2]>0),glass=P.filter(p=>p.mat==='Windows'),inside=P.filter(p=>p.mat==='Interior');
const shell=P.filter(p=>!wheels.includes(p)&&!glass.includes(p)&&!inside.includes(p)&&!badge(p)&&!lensFront(p)&&!(p.mat==='Bottom'&&Math.max(...p.size)<.09));
console.log('source',count(P),'badges',P.filter(badge).length,'wheel',count(one),'shell',count(shell));
// the wheel's own axle, measured on the tyre
const tyre=one.reduce((a,b)=>b.size[1]>a.size[1]?b:a),axle=[tyre.mid[0],tyre.mid[1],tyre.mid[2]],radius=tyre.size[1]/2,back=P.filter(p=>wheelOf(p)&&p.mid[0]>0&&p.mid[2]<0).reduce((a,b)=>b.size[1]>a.size[1]?b:a).mid;

// ---- pictures: shade baked into the colour, paint taken off and kept as a mask
const browser=await chromium.launch({channel:'msedge',headless:true}),page=await browser.newPage();
for(const mat of ['CarBody','Details','Bottom']){
 const q=m.images[mat],url=p=>`data:${p.mime};base64,${p.data.toString('base64')}`;
 const r=await page.evaluate(async({mat,color,orm})=>{
  const N=2048,get=async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,N,N);return {c,g,d:g.getImageData(0,0,N,N)}};
  const A=await get(color),B=await get(orm),a=A.d.data,b=B.d.data,cl=(v,x=0,y=1)=>Math.min(y,Math.max(x,v));
  // licence plates, u v from the top left: plain
  const plates=mat==='Details'?[[.0125,.158,.066,.509],[.5605,.011,.6125,.372]]:[];
  for(let i=0;i<N*N;i++){const k=i*4,u=(i%N+.5)/N,v=((i/N|0)+.5)/N;let [R,G,L]=[a[k],a[k+1],a[k+2]];let ao=b[k]/255,red=(R-G)/(R+1);let mask=0;
   if(mat==='CarBody'){
    // rust stains in the shape of the emblem and the name on the boot lid
    if(u>.517&&u<.645&&v>.3665&&v<.3825){R=138;G=50;L=42;red=.63}
    mask=cl((red-.13)/.14)*cl((R-28)/20);const worn=1-cl((red-.36)/.22); // brown edges and stains against clean red
    let t=.97+(R/152-.97)*.34;t-=worn*.05;const c=255*cl(t),e=R*.299+G*.587+L*.114;
    const keep=.35;const g0=[e+(R-e)*keep,e+(G-e)*keep,e+(L-e)*keep];
    [R,G,L]=[c,c*(1-.012*worn),c*(1-.03*worn)].map((x,n)=>x*mask+g0[n]*(1-mask))
   }else{
    const e=R*.299+G*.587+L*.114,lamp=mat==='Details'&&red>.35&&R>115,keep=lamp?1:mat==='Bottom'?.22:.25,lift=lamp?1:mat==='Details'?1+.5*cl(red*2.2)*cl((e-45)/40):1;
    [R,G,L]=[R,G,L].map(x=>(e+(x-e)*keep)*lift)
   }
   // reflectors of the headlamps: bright, not bare metal, so that they read as lamps in any light
   if(mat==='Details'&&u>.285&&u<.455&&v>.415&&v<.535){const e=150+(R*.299+G*.587+L*.114)*.45;[R,G,L]=[e,e,e*.97];b[k+1]=70;b[k+2]=40;b[k]=255}
   for(const [x,y,w,h] of plates)if(u>x&&u<w&&v>y&&v<h){ao=1;[R,G,L]=[205,203,195];b[k+1]=150;b[k+2]=0}
   // the shadow that the emblem and the name left on the boot lid
   if(mat==='CarBody'&&u>.505&&u<.665&&v>.357&&v<.392)ao=Math.max(ao,.93);
   const s=.42+.58*ao;a[k]=cl(R*s,0,255);a[k+1]=cl(G*s,0,255);a[k+2]=cl(L*s,0,255);
   if(mat==='CarBody'&&mask>.3)b[k+1]=b[k+1]*(1-mask)+mask*(95+b[k+1]*.28); // worn paint, still a little gloss
   b[k]=mask*255;a[k+3]=b[k+3]=255
  }
  A.g.putImageData(A.d,0,0);B.g.putImageData(B.d,0,0);return [A.c.toDataURL('image/png'),B.c.toDataURL('image/png')]
 },{mat,color:url(q.color),orm:url(q.orm)});
 const pic=s=>({mime:'image/png',data:Buffer.from(s.slice(s.indexOf(',')+1),'base64')});q.color=pic(r[0]);q.orm=pic(r[1])
}
await browser.close();
// the raised letters of the plate, in the normals
const flat=(r,g,b,a,u,v,mat)=>mat==='Details'&&(u>.0125&&u<.066&&v>.158&&v<.509||u>.5605&&u<.6125&&v>.011&&v<.372)?[128,128,255,255]:[r,g,b,a];
const tiles={CarBody:[0,0,.625,.625],Details:[.625,0,.375,.625],Details_Transparent:[.625,0,.375,.625],Bottom:[0,.625,.375,.375],Interior:[.375,.625,.25,.25]};
// a white patch that is all mask: parts made in code sit on it and keep their vertex colours
const SWATCH=[.90,.90,.08,.08];tiles.Swatch=SWATCH;m.images.Swatch={factor:[1,1,1,1]};
const draw={...tiles};delete draw.Details_Transparent;
const swatchOrm=(r,g,b,a,u,v,mat)=>mat==='Swatch'?[255,190,0,255]:mat==='Interior'?[0,225,0,255]:[r,g,b,a];

// ---- meshes
const at=p=>p.map(x=>+x.toFixed(4)),mesh=async(list,o)=>{const g=await geometry(list,{tiles,...o});return g};
const G={body:await mesh(shell,{target:6400,error:.003}),inside:await mesh(inside,{target:900,error:.004}),wheel:await mesh(one,{target:1000,error:.003,at:axle}),
 far:await mesh(shell.filter(p=>Math.max(...p.size)>(p.mat==='Bottom'?.7:.13)),{target:3600,error:.008}),
 'wheel-far':await mesh(one.filter(p=>p.size[1]>.25),{target:820,error:.003,at:axle}),glass:await geometry(glass)};
const box=(list)=>{const lo=[9,9,9],hi=[-9,-9,-9];for(const p of list)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p.lo[k]);hi[k]=Math.max(hi[k],p.hi[k])}return {lo:at(lo),hi:at(hi)}};
const extras={axle:{x:+axle[0].toFixed(4),y:+axle[1].toFixed(4),front:+axle[2].toFixed(4),rear:+back[2].toFixed(4),r:+radius.toFixed(4)},swatch:[SWATCH[0]+.04,SWATCH[1]+.04],box:box(shell)};
for(const [k,g] of Object.entries(G))console.log(k,g.tris,'triangles, error',g.error);console.log(JSON.stringify(extras));
const bytes=await save(out,[{name:'body',mesh:G.body,extras},{name:'inside',mesh:G.inside},{name:'glass',mesh:G.glass},{name:'wheel',mesh:G.wheel,at:axle},{name:'far',mesh:G.far},{name:'wheel-far',mesh:G['wheel-far'],at:axle}],
 {color:await atlas(m.images,draw,{size:2048,quality:.88}),orm:await atlas(m.images,draw,{kind:'orm',size:1024,quality:.9,edit:swatchOrm}),normal:await atlas(m.images,draw,{kind:'normal',size:1024,quality:.9,edit:flat})},
 {asset:'"Old Car - VAZ 2107" by Arkady Gribachev (prephonat), CC BY 4.0, https://sketchfab.com/3d-models/old-car-vaz-2107-91270dab9d1a47c7ba7ffaaf8c8b0beb, changed',metalness:1});
console.log(out,Math.round(bytes/1024)+' kB');await close();

// A custom preview path must never overwrite the shipped companion.
if(path.resolve(out)===path.resolve('assets/vehicles/lada.glb')){
 const {buildDistant}=await import('./build-lada-distant.mjs');await buildDistant(out);
}
