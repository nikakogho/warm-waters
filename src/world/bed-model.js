// Single beds in the timber houses. The floor and the head end (-Z) are
// already aligned by the interior kit. The room owns the one solid box.
import {L} from './textures.js';
import {shade} from './batch.js';

const cloth=L.cloth,wood=L.woodTrim;
const quilts=[
 [0x953f35,0xd7a35d,0x5a2825],[0x376465,0xd6b780,0x243e4b],
 [0x41557b,0xe0c891,0x283352],[0xb07543,0xefe0b5,0x733533],
 [0x6e774d,0xdbad5e,0x494938],[0x894958,0xe3c598,0x51283c]
];

// Shade across curved hems, without adding a cloth shader or a second draw.
// Rows move toward the foot of the bed. Columns run left to right.
function drape(B,xs,zs,point,dye){
 const rows=zs.map((z,j)=>xs.map((x,i)=>point(x,z,i,j)));
 const w=xs.length-1,h=zs.length-1;
 const normals=rows.map((row,j)=>row.map((_,i)=>{
  const dx=row[Math.min(w,i+1)],x=row[Math.max(0,i-1)];
  const dz=rows[Math.min(h,j+1)][i],z=rows[Math.max(0,j-1)][i];
  const [a,b,c]=dx.map((v,k)=>v-x[k]),[d,e,f]=dz.map((v,k)=>v-z[k]);
  const n=[e*c-f*b,f*a-d*c,d*b-e*a],len=Math.hypot(...n)||1;
  return n.map(v=>v/len)
 }));
 const cell=(r,i,j)=>[r[j+1][i],r[j+1][i+1],r[j][i+1],r[j][i]];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const p=cell(rows,i,j);
  B.quad(...p,cloth,dye(i,j),{ln:true,nrm:cell(normals,i,j),uv:p.flatMap(([x,y,z])=>[2*x,2*(z+y*.25)])})
 }
}

export function bedModel(B,seed=0){
 const id=Math.imul(seed|0,0x9e3779b1)>>>0,phase=id*.000001;
 const [cover,braid,edge]=quilts[(id>>>8)%quilts.length];
 const oak=[0x805036,0x71412d,0x8f6342][id%3],inset=shade(oak,.64),honey=shade(oak,1.4);
 const linen=id&2?0xefe4c8:0xe3ded2;
 const box=(x,y,z,w,h,d,c)=>B.box(x,y,z,w,h,d,wood,c,{ao:.62});
 box(0,.212,0,.896,.118,1.88,inset);
 for(const side of [-1,1]){
  box(.442*side,.218,0,.054,.114,1.87,oak);
  box(.464*side,.303,0,.017,.019,1.85,honey);
  for(const end of [-1,1]){
   const x=.435*side,z=.96*end,top=end<0?.854:.499;
   box(x,0,z,.076,top,.076,oak);
   B.lathe(x,top,z,[[.037,0],[.037,.015],[.021,.026],[.034,.052],[.029,.073],[0,.086]],6,wood,honey)
  }
 }
 box(0,.209,.96,.8,.246,.046,oak);
 box(0,.433,.96,.81,.038,.063,honey);
 box(0,.222,-.96,.8,.50,.048,inset);
 // A crowned rail over a pair of recessed timber panels.
 for(let i=-4;i<4;i++){
  const section=k=>{
   const x=.10*k,y=.814+.088*Math.cos(3.7*x);
   return [[x,.715,-.985],[x,.715,-.935],[x,y,-.985],[x,y,-.935]]
  };
  const [a,b,c,d]=section(i),[e,f,g,h]=section(i+1);
  B.quad(b,f,h,d,wood,oak);B.quad(e,a,c,g,wood,oak);B.quad(d,h,g,c,wood,oak);
  B.beam([d[0],d[1],-.96],[h[0],h[1],-.96],.067,.028,wood,honey)
 }
 for(const x of [-.197,.197]){
  box(x,.547,-.93,.354,.184,.023,oak);
  box(x,.568,-.918,.308,.143,.013,honey);
  box(x,.581,-.91,.281,.117,.01,oak)
 }
 B.box(0,.33,0,.887,.18,1.823,cloth,shade(linen,.81),{ao:.63});
 const {sin,cos}=Math;
 // A filled pillow with a pinched seam, soft corners and a small head hollow.
 const axis=[-1,-.97,-.89,-.58,-.24,0,.27,.61,.9,.97,1];
 drape(B,axis,axis,(u,v)=>{
  const fill=(1-u**4)*(1-v**4);
  return [.342*u*(1-.077*v**6)+.021*sin(phase)+v*.009,
   .509+.114*Math.sqrt(fill)-.024*(1-u*u)**6*(1-v*v)**4+.006*fill*sin(15*u+4*v),
   -.697+.199*v*(1-.11*u**6)-.014*u*cos(phase)]
 },(i,j)=>i===0||i===9||j===0||j===9?shade(linen,.64):linen);
 // Blanket profile includes the hanging sides, turned sheet at the head,
 // and two contrasting woven stripes running around the foot.
 const widths=[-.471,-.465,-.447,-.396,-.301,-.193,-.091,.019,.132,.228,.331,.407,.447,.465,.471];
 const lengths=[-.415,-.387,-.32,-.254,-.244,-.22,-.09,.052,.18,.336,.49,.56,.587,.633,.66,.795,.888,.919,.927];
 drape(B,widths,lengths,(x,z,i,j)=>{
  const side=Math.abs(x),drop=side>.47?.183:side>.46?.094:side>.44?.039:0;
  const fold=sin(x*28+z*6+phase)+.64*sin(z*18-12*x+phase);
  const rumple=.011*fold+.006*cos(x*17+z*15);
  const y=.55+rumple+([-.043,.009,.029,.016,-.001,-.009][j]??0);
  const dz=j<6?(.03*sin(6*x+phase)+.036*x)*[1,1,1,1,1,.9][j]:j<16?.008*fold:0;
  return [x+(drop>.07?.003*sin(z*31+phase):0),Math.min(y-drop,j===0?.505:y-(j===18?.134:j===17?.052:0)),z+dz]
 },(i,j)=>j<3?linen:j===3||j===11||j===13?braid:j===4||j===12||i===0||i===13||j===17?edge:cover);
}
