import * as T from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {face} from '../world/arch.js';
import {WALL} from '../world/interior.js';

// The cupboards and windows in these four rear walls leave a strip beside
// each bed. Offset from the actual skewed edge, not the street centreline.
export const PRINTS=[
 {id:30667,u:1.24,y:1.7,w:1,ka:'თოჯინების თეატრი',title:'THE MOON THIEF',paper:'#ead5a7',ink:'#1e3544',accent:'#a0382a'},
 {id:35914,u:14.13,y:1.77,w:.79,ka:'ფოტოატელიე',title:'FAMILY PORTRAITS',paper:'#d3c6aa',ink:'#263631',accent:'#863829'},
 {id:39731,u:9.92,y:1.66,w:.98,ka:'ჩურჩხელა',title:'WALNUT  /  SAPERAVI',paper:'#f0d7a0',ink:'#5c1c34',accent:'#5a6a39'},
 {id:28699,u:10.7,y:1.75,w:.94,ka:'ფორტეპიანოს გაკვეთილები',title:'PIANO LESSONS',paper:'#e1d7b5',ink:'#242b31',accent:'#276861'}
];

export function mountPrints(B,prints,{plan,P,local,floor}){
 const i=PRINTS.findIndex(p=>p.id===plan.id);
 if(i<0)return;
 const {u,y,w}=PRINTS[i],h=w*1.09,back=face(P[2],P[3]);
 const t=(local(...P[2])[0]-u)/(local(...P[2])[0]-local(...P[3])[0])*back.len;
 const [x,z]=back.at(t,-WALL);
 B.with(1,()=>B.at(x,floor+y,z,back.ry+Math.PI,()=>{
  const rim=i===1?.035:.018,wood=[0x603526,0x352820,0x935235,0x394643][i];
  B.box(0,-h/2-rim,.015,w+2*rim,h+2*rim,.043,L.woodTrim,wood,{skip:'k'});
  const a=((i%2)*256+1)/512,b=1-((i>>1)*256+1)/512,d=254/512;
  prints.quad(...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([j,k])=>B.M(j*w/2,k*h/2,.039)),
   L.paint,0xffffff,{uv:[a,b-d,a+d,b-d,a+d,b,a,b]});
  // Slips tucked under clips, or a small ledge for lesson books.
  if(i===0||i===2){
   for(const s of [-1,1]){
    const x=s*w*.35,bottom=-h/2-.14+(s===1?.04:0);
    B.quad([x-.064,bottom,.068],[x+.064,bottom+.016,.068],
     [x+.052,-h/2+.027,.046],[x-.076,-h/2+.011,.046],L.paint,s===1?0xf4dcaa:0xe9c186);
    B.box(x,-h/2-.006,.048,.019,.07,.031,L.woodTrim,0x74432e,{skip:'k'})
   }
  }else{
   B.box(0,-h/2-.105,.08,w+.035,.029,.169,L.woodTrim,wood,{skip:'k'});
   for(let k=0;k<3;k++){
    const dx=(i===1?1:-1)*(.13+k*.013);
    B.box(dx,-h/2-.076+k*.024,.08,.223,.024,.145,L.cloth,[0x843732,0xd8b073,0x41535a][k],{skip:'bk',ry:k*.059});
    B.box(dx,-h/2-.071+k*.024,.155,.174,.014,.019,L.paint,0xd6c09d,{skip:'bkt'})
   }
  }
 }))
}

function draw(c,p,i){
 const {paper,ink,accent}=p;
 const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const disk=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 const line=(x,y,u,v,w,color)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=color;c.stroke()};
 const text=(s,y,h,color)=>{c.textAlign='center';c.font='bold '+h+'px "Warm Sans", sans-serif';c.fillStyle=color;c.fillText(s,128,y,224)};
 fill(0,0,256,256,paper);fill(7,7,242,242,ink);fill(10,10,236,236,paper);
 if(i===0){
  fill(16,16,224,159,ink);disk(164,82,56,'#f1b951');disk(181,70,50,ink);
  // One string loose, a little thief reaching up for the crescent.
  for(const [x,y] of [[55,97],[91,70],[135,69]])line(x,16,x,y,1,paper);
  line(55,97,95,117,9,paper);line(95,117,135,69,9,paper);
  line(92,147,82,173,12,paper);line(98,148,116,173,12,paper);
  disk(91,82,18,paper);disk(102,81,3,ink);fill(70,101,42,49,accent);
  fill(69,65,44,7,accent);fill(78,45,26,23,accent);
  for(const [x,y] of [[42,52],[144,38],[208,123],[158,151],[30,132]])disk(x,y,3,paper)
 }else if(i===1){
  fill(17,17,222,155,ink);
  for(const x of [24,222])for(let y=26;y<168;y+=19)fill(x,y,9,11,paper);
  fill(40,23,175,144,'#958b76');
  c.save();c.beginPath();c.rect(40,23,175,144);c.clip();
  for(const [x,y,r] of [[83,75,25],[171,68,24],[131,112,20]]){
   disk(x,y+70,r+19,ink);disk(x,y-6,r+3,ink);disk(x,y+3,r-2,paper);
   for(const sign of [-1,1])disk(x+sign*7,y,1.8,ink);
   line(x-4,y+11,x+3,y+10,1.25,'#897257');
   line(x-15,y-8,x+12,y-16,4,ink)
  }
  c.restore()
 }else if(i===2){
  disk(128,97,73,ink);disk(128,97,69,paper);
  for(let k=0;k<4;k++)for(let j=0;j<4-k;j++)disk(88+j*27+13*k,61+24*k,13,ink);
  for(const side of [-1,1]){
   const x=128+side*92;
   line(x,32,x,65,2,ink);
   for(let j=0;j<8;j++)disk(x,63+j*12,12-j*.8,accent)
  }
  line(125,56,142,26,5,accent);line(136,41,171,39,11,accent)
 }else{
  fill(17,17,222,155,accent);disk(124,77,51,paper);
  fill(31,76,194,84,ink);
  for(let j=0;j<14;j++)fill(34+j*13.5,79,12,77,paper);
  for(const j of [1,2,4,5,6,8,9,11,12,13])fill(30+j*13.5,78,8,46,ink)
 }
 text(p.title,207,24,ink);text(p.ka,234,20,accent);
 for(let j=0;j<256;j+=3)fill(0,j,256,1,'#57331f0e')
}

export function printAtlas(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const c=canvas.getContext('2d');
 PRINTS.forEach((p,i)=>{c.save();c.translate(i%2*256,(i>>1)*256);draw(c,p,i);c.restore()});
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}

export function roomPrints(u,scene){
 const prints=new Batch({name:'home-prints-'});prints.lod=1;
 if(scene){
  const shops=u.addShopSigns;
  u.addShopSigns=(stream,lod)=>{
   shops?.(stream,lod);
   const opaque=new T.MeshLambertMaterial({map:printAtlas()});
   const meshes=prints.build(scene,{opaque},{stream,shadow:false});
   if(!stream)lod.add(meshes)
  }
 }
 return prints
}
