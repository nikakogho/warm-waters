// Closed candy kiosks, souvenir shutters, bunting and railings.
import * as T from 'three';
import {L} from './textures.js';
const cream=0xffe5ac,ruby=0xe04530,ink=0x1d3945,gold=0xffb330,sea=0x218c8b;
export function fair(G,B,C,mats,scene,layout){
 const H=G.ground;
 function stall(x,z,a,tint,title){
  const y=H(x,z),shut=tint!==ruby;
  C.box('wood',x,y-1,z,4.2,4,2.8,a);
  B.at(x,y,z,a,()=>{
   B.box(0,-1.1,0,4.2,1.99,2.8,L.planks,tint);
   B.box(0,.89,-.2,4.15,1.65,2.4,L.metal,ink);
   B.box(0,.86,1.37,4.52,.13,.6,L.woodTrim,cream,{skip:''});
   for(let j=-2;j<=2;j++)B.box(j,.94,1.35,.08,1.52,.1,L.metal,cream);
   for(let j=-1;j<=1;j++)B.box(0,1.94+j*.4,-1.41,4.1,.15,.06,L.woodTrim,tint);
   if(shut)for(let j=0;j<10;j++)B.box(0,1+j*.138,1.28,4.16,.13,.075,L.metalWorn,j<2?tint:0x899699);
   else for(let j=0;j<12;j++){const u=-1.85+j*.33;B.cyl(u,1,1.36,.1,.25+j%3*.06,8,L.metal,[sea,gold,cream][j%3]);B.cyl(u,1.25+j%3*.06,1.36,.112,.04,8,L.metal,ruby)}
   B.box(0,2.36,0,4.67,.26,3.28,L.metal,cream,{skip:''});
   for(let j=0;j<13;j++){
    const u=-2.16+.36*j,col=j%2?tint:cream;
    B.beam([u,2.65,1.12],[u,2.28,2.29],.36,.08,L.cloth,col);
    B.box(u,2.01,2.29,.36,.28,.07,L.cloth,col)
   }
   B.box(0,2.64,.18,3.8,.76,.22,L.metal,tint,{skip:''});
   for(const s of [-1,1])B.box(s*1.89,2.54,.18,.08,.92,.24,L.metal,gold);
  });
  const c=document.createElement('canvas');c.width=512;c.height=96;const p=c.getContext('2d');
  p.fillStyle='#103542';p.fillRect(0,0,512,96);p.fillStyle='#fff4bd';p.font='bold 49px sans-serif';p.textAlign='center';p.fillText(title,256,65,476);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(3.68,.7),new T.MeshStandardMaterial({map:t,roughness:.64}));
  plate.position.set(x+Math.sin(a)*.298,y+3.02,z+Math.cos(a)*.298);plate.rotation.y=a;plate.castShadow=false;scene.add(plate)
 }
 function festoon(x,z,X,Z){
  const y=H(x,z),Y=H(X,Z),n=Math.ceil(Math.hypot(X-x,Z-z)/1.3);
  for(const [u,h,v] of [[x,y,z],[X,Y,Z]]){
   B.cyl(u,h-.1,v,.085,5.75,7,L.metal,sea);B.cyl(u,h+5.65,v,.16,.19,7,L.metal,gold);C.cyl('metal',u,h-.1,v,.09,5.75)
  }
  const f=t=>[x+t*(X-x),y+t*(Y-y)+5.56-3.8*t*(1-t),z+t*(Z-z)];
  for(let i=0;i<n;i++){
   B.beam(f(i/n),f((i+1)/n),.025,.025,L.metal,ink);
   const l=f((i+.18)/n),r=f((i+.82)/n),b=f((i+.5)/n),tint=[ruby,gold,sea,cream][i%4];
   b[1]-=.74;b[2]+=.15*Math.sin(i*2);
   B.tri(l,r,b,L.cloth,tint);B.tri(r,l,b,L.cloth,tint)
  }
 }
 function rail(x,z,X,Z){
  const n=Math.ceil(Math.hypot(X-x,Z-z)/2.1),v=i=>{const u=x+i*(X-x)/n,w=z+i*(Z-z)/n;return[u,H(u,w),w]};
  for(let i=0;i<=n;i++){
   const [u,h,w]=v(i);
   B.cyl(u,h-.1,w,.08,1.07,7,L.metal,sea);B.cyl(u,h+.97,w,.11,.085,7,L.metal,gold);
   if(!i)continue;
   const [U,H,W]=v(i-1);
   for(const y of [.45,.9])B.beam([u,h+y,w],[U,H+y,W],.065,.065,L.metal,sea);
   C.box('metal',(u+U)/2,Math.min(h,H)-.06,(w+W)/2,Math.hypot(u-U,w-W),1.03,.12,Math.atan2(W-w,u-U))
  }
 }
 if(layout){
  for(const row of layout.stall)stall(...row);
  for(const row of layout.festoon)festoon(...row);
  for(const row of layout.rail)rail(...row);
  return;
 }
 stall(68,71,-.61,sea,'ბილეთები');stall(74,66,-.61,ruby,'ნაყინი');stall(22,7,.07,gold,'სუვენირები');
 stall(-264,41,2.45,gold,'ყავა');stall(-305,32,1.25,sea,'ბილეთები');stall(-312,7,1.35,ruby,'ნაყინი');
 stall(-160,23,.55,sea,'ბილეთები');stall(-149,18,.36,ruby,'ყავა');stall(-140,14,.3,gold,'ნაყინი');
 festoon(43,87,66,69);festoon(36,72,54,55);festoon(30,60,43,44);
 festoon(-270,21,-268,43);festoon(-281,17,-282,39);festoon(-300,9,-296,36);festoon(-157,29,-140,21);
 rail(68,82,81,99);rail(46,97,62,106);rail(12,52,24,66);
 rail(-323,16,-339,28);rail(-304,44,-316,53);rail(-302,46,-314,55);rail(-297,43,-287,44);
}
