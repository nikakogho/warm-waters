import {L} from './textures.js';
import {shade} from './batch.js';

// Double armoire. All hardware sits inside the original cover volume.
export function wardrobeModel(B,seed=0){
 const W=L.woodTrim,brass=0xe5b968,bronze=0x985728;
 const stain=[0xa1593e,0x805545,0x9b703f,0x55736a][seed&3];
 const k=n=>shade(stain,n),cut=k(.35),edge=k(1.25);
 const board=(x,y,z,w,h,d,color,skip='bt')=>B.box(x,y,z,w,h,d,W,color,{skip,ao:.79});
 board(0,.072,-.026,1.023,1.756,.413,cut);
 board(0,.099,-.028,1.032,1.683,.407,k(.85));
 // Turned feet, stepped base and matching crown.
 for(const x of [-.45,.45])for(const z of [-.183,.155])
  B.lathe(x,0,z,[[.045,0],[.058,.05],[.044,.08]],6,W,k(.6));
 for(const [h,w,d,y,col] of [[.04,1.075,.466,.073,.79],[.022,1.05,.448,.113,1.25],
   [.035,1.047,.447,1.804,.93],[.024,1.066,.466,1.839,.55],[.037,1.1,.49,1.863,1.13]])
  board(0,y,-.004,w,h,d,k(col),'');
 for(const s of [-1,1]){
  const x=s*.241;
  board(s*.495,.135,-.012,.05,1.669,.425,k(.82));
  board(x,.14,.181,.47,1.66,.035,k(.98),'k');
  // Bevels around the routed panels catch the window light.
  for(const [y,h] of [[.40,.178],[1.185,.53]]){
   const corners=(e,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*(.178-e),y+b*(h-e),d]);
   let r=corners(-.011,.198);
   for(const [inset,depth,c] of [[0,.208,edge],[.013,.211,k(1)],[.02,.2,cut],[.038,.21,k(.75)]]){
    const p=corners(inset,depth);
    for(let j=0;j<4;j++){const next=(j+1)%4;B.quad(r[j],r[next],p[next],p[j],W,c)}
    r=p
   }
   B.quad(...r,W,k(1.13))
  }
  const a=s*.045;
  B.box(a,.859,.204,.039,.189,.012,L.metal,bronze);
  for(const b of [-1,1]){
   B.cyl(s*.481,.92+b*.63,.205,.01,.108,5,L.metal,bronze,{cap:false});
   B.beam([a,.953+b*.066,.205],[a,.953+b*.052,.239],.015,.014,L.metal,brass)
  }
  B.cyl(a,.9,.239,.01,.107,8,L.metal,brass);
  B.box(a,.871,.211,.008,.019,.006,L.metal,0x231610);
  B.at(s*.515,0,-.026,s*Math.PI/2,()=>{
   board(0,.216,0,.306,1.517,.012,k(.72));
   for(const j of [-1,1])board(j*.155,.208,.009,.015,1.534,.012,edge)
  })
 }
}
