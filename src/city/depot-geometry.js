// Supply dumps, signal towers, lockups and reserve posts, built at load. Every place has batches of its own, one per thing that
// can change (the stack and its ashes, the shut door and the open one), so that war-depots.js only switches meshes and solids.
// Nothing goes into the street's batches. Places and measures: war-plan.js, depot-plan.js.
import {Vector3} from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {streetPose} from '../world/kit.js';
import {shape} from '../vehicles/army.js';
import {LOT,PLAN} from './depot-plan.js';

const GREEN=0x59604a,IRON=0x3a423c,STEEL=0x7f867c,CREAM=0xe9e1ca,RED=0xb23426,SAND=0xb9ab8c,ASH=0x2a2622,CHAR=0x3b332c,OLIVE=0x6d6f4b;
const both=[-1,1],HALF=[1.46,3.64];
const EDGE=1.2;                              // metres round the lot where soldiers find their way

// The roadside plants (frontage.js) are sown and built before anybody knows of these lots: whatever would grow through a tent
// or a truck is mown once at load
export function mow(scene,sites){
 const leaf=new Set([L.shrubLeaf,L.flowers,L.weeds,L.blades]);let cut=0;
 scene.traverse(o=>{
  if(!o.isMesh||!o.name.startsWith('w:avenue-cutout'))return;
  const {position:p,fx:f}=o.geometry.attributes,b=o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox);
  const near=sites.filter(s=>s.x>b.min.x-10&&s.x<b.max.x+10&&s.z>b.min.z-10&&s.z<b.max.z+10);if(!near.length)return;
  const a=p.array;let hit=false;
  for(let v=0;v<p.count;v+=4){
   if(!leaf.has(f.array[v*4]))continue;const i=v*3,x=(a[i]+a[i+3])/2,z=(a[i+2]+a[i+5])/2;
   if(near.some(s=>{const [m,n]=s.local(x,z),[w,d]=LOT[s.kind];return Math.abs(m)<w+.7&&Math.abs(n)<d+.7})){for(let q=1;q<4;q++)for(let r=0;r<3;r++)a[i+q*3+r]=a[i+r];hit=true;cut++}
  }
  if(hit)p.needsUpdate=true
 });
 return cut
}
export function depotSites(G,C,u){
 const own=(u.war||[]).filter(q=>PLAN[q.kind]);
 G.climbs??=[];
 const list=own.map(q=>build(q,G,C,u));
 const before=u.navWhere;
 u.navWhere=(x,z)=>before(x,z)||list.some(s=>{
  if(Math.abs(x-s.x)>14||Math.abs(z-s.z)>14)return false;
  const [m,n]=s.local(x,z),[w,d]=LOT[s.kind];return Math.abs(m)<w+EDGE&&n>-d-EDGE&&n<d+5
 });
 return list
}

function build(q,G,C,u){
 const plan=PLAN[q.kind],H=u.ground,batches={},parts={},prints={},site={...q,plan,batches,parts,prints,trucks:[]};
 const y=(m,n)=>q.at(m,n).y,P=(m,n,up=0)=>{const p=q.at(m,n);return new Vector3(p.x,p.y+up,p.z)};
 // lowest and highest ground under a footprint
 const under=(m,n,w,d)=>{const a=[[0,0],...both.flatMap(i=>both.map(j=>[i,j]))].map(([i,j])=>y(m+i*w/2,n+j*d/2));return [Math.min(...a),Math.max(...a)]};
 const pen=(key,fn,lod)=>{const b=batches[key]??=new Batch({chunk:0,name:'depot-'+q.id+'-'+key});b.at(q.x,0,q.z,q.yaw,()=>fn(b))};
 // a solid that stands exactly as long as the mesh of the same name
 const part=(key,surface)=>{const id=surface+'#door-depot-'+q.id+'-'+key;(parts[key]??=new Set).add(id);return id};
 const wall=(key,surface,m,n,y0,w,h,d)=>{const p=q.at(m,n);C.box(part(key,surface),p.x,y0,p.z,w,h,d,q.yaw)};
 const post=(key,surface,m,n,y0,r,h,k=6)=>{const p=q.at(m,n);C.cyl(part(key,surface),p.x,y0,p.z,r,h,k)};
 const box=(b,m,n,y0,w,h,d,layer,color,o={})=>b.box(m,y0,n,w,h,d,layer,color,{skip:'b',...o});
 const block=(key,surface,m,n,y0,w,h,d,layer,color,o)=>{pen(key,b=>box(b,m,n,y0,w,h,d,layer,color,o));wall(key,surface,m,n,y0,w,h,d)};
 const rod=(b,a,c,r,color=STEEL,layer=L.metal)=>b.beam(a,c,r,r,layer,color);
 const print=(key,cell,m,n,y0,w,h,o={})=>{const p=q.at(m,n);(prints[key]??=[]).push({cell,x:p.x,y:y0,z:p.z,yaw:q.yaw,w,h,...o})};
 // a concrete block with a foot, across the front of the lot
 function barrier(m,n,w=2,ry=0){
  const [lo,hi]=under(m,n,w,.5);
  pen('base',b=>b.at(m,0,n,ry,()=>{box(b,0,0,lo-.1,w,hi-lo+.38,.56,L.concrete,SAND);box(b,0,0,hi+.26,w-.04,.62,.26,L.concrete,0xc8bca0);for(let i=0;i<3;i++)box(b,(i-1)*w*.3,0,hi+.62,w*.13,.14,.275,L.cloth,i%2?CREAM:RED)}));
  const p=q.at(m,n);C.box(part('base','stone'),p.x,lo-.1,p.z,w,hi-lo+.98,.42,q.yaw+ry)
 }
 function sheet(m0,n0,m1,n1,h=2.25){            // corrugated fence between two points, following the slope in steps
  const l=Math.hypot(m1-m0,n1-n0),k=Math.max(1,Math.round(l/2.1)),along=Math.abs(m1-m0)>Math.abs(n1-n0);
  for(let i=0;i<k;i++){
   const m=m0+(m1-m0)*(i+.5)/k,n=n0+(n1-n0)*(i+.5)/k,w=along?l/k:.09,d=along?.09:l/k,[lo,hi]=under(m,n,w,d);
   block('base','metal',m,n,lo-.12,w,hi-lo+h+.12,d,L.corrugated,i%3?0x7c8478:0x8a7a68);
   pen('base',b=>{const e=m0+(m1-m0)*i/k,f=n0+(n1-n0)*i/k;box(b,e,f,y(e,f)-.2,.09,h+.55,.09,L.metal,IRON);box(b,m,n,hi+h-.32,along?l/k:.13,.07,along?.13:l/k,L.metal,IRON)})
  }
  // a run of barbed wire above it
  pen('base',b=>{b.kind='cutout';const a=[m0,y(m0,n0)+h-.02,n0],c=[m1,y(m1,n1)+h-.02,n1],A=[...c],B=[...a];A[1]+=.38;B[1]+=.38;b.card(a,c,A,B,L.wire,0xffffff,{uv:[0,0,l/.8,0,l/.8,1,0,1]});b.card(c,a,B,A,L.wire,0xffffff,{uv:[0,0,l/.8,0,l/.8,1,0,1]});b.kind='opaque'})
 }
 function pole(m,n,h=5.2){
  const g=y(m,n);pen('base',b=>{b.cyl(m,g-.1,n,.045,h+.1,7,L.cloth,0xc3cbd3);b.cyl(m,g+h,n,.075,.07,7,L.metal,RED);box(b,m,n,g-.15,.4,.32,.4,L.concrete,SAND)});post('base','metal',m,n,g-.1,.06,h,5);
  for(const k of ['ru','ge'])print(k,k,m+.05,n,g+h-1.12,1.55,1.03)
 }
 // what the place is called, and the bed sheet that hangs over it when nobody is held there any more
 function board(m,n,y0,w,posts){
  const h=w*.332,back=posts?0:.02;pen('base',b=>{box(b,m,n-.03-back,y0-.04,w+.08,h+.08,.045,L.metal,IRON,{skip:''});if(posts)for(const e of both)box(b,m+e*w*.4,n-.07,y(m+e*w*.4,n)-.2,.08,y0+h-y(m,n)+.2,.08,L.metal,IRON)});
  if(posts)for(const e of both)post('base','metal',m+e*w*.4,n-.07,y(m+e*w*.4,n)-.2,.06,y0+h-y(m,n)+.2,5);
  print('board',q.kind,m,n,y0,w,h);print('home','home',m,n+.03,y0+.02,w*1.02,w*.26)
 }
 // one of the few real lights that follow the player at night goes where a bulb hangs
 const light=(m,n,up)=>{const p=q.at(m,n);const l=[p.x,p.y+up,p.z];(G.lampsLit??=[]).push(l);return l};
 // a scanned truck and its burnt twin on the same spot; only one of them is ever switched on
 function truck([m,n],i){
  const p=q.at(m,n),key='truck'+i,o={m,n,key,pos:P(m,n),state:0};
  const model=shape('truck');
  if(model&&G.scan){
   const {base,along,across}=streetPose(H,p.x,p.z,q.yaw,'truck',p.y+.03,model),rot={rx:-Math.atan(along),rz:Math.atan(across),range:260};
   o.whole=G.scan.put('army_ural',p.x,base,p.z,q.yaw,1,rot);
   o.wreck=G.scan.put('army_ural',p.x,base-.17,p.z,q.yaw+.035,1,{...rot,rz:rot.rz+.045,tint:0x1d1a18});o.wreck.visible=false
  }
  if(model||!G.scan)wall(key,'metal',m,n,p.y-.1,HALF[0]*2,2.9,HALF[1]*2);
  site.trucks.push(o)
 }
 function crate(b,m,n,y0,w,h,d,c){box(b,m,n,y0,w,h,d,L.planks,c);for(const e of both)box(b,m+e*w*.36,n,y0-.004,.06,h+.02,d+.03,L.woodTrim,0x4f4a33)}
 function drum(b,m,n,y0,c=0xb8301c){b.cyl(m,y0,n,.385,1.06,14,L.paint,c);for(const h of [.02,.34,.7,1.02])b.cyl(m,y0+h,n,.4,.045,14,L.metal,0x353230,{cap:h>1})}
 plan.truck?.forEach(truck);
 site.fuel=plan.fuel.map(f=>({...f,pos:P(f.m,f.n,f.up)}));
 site.men=plan.men.map((m,i)=>({...m,id:'depot-'+q.id+'-'+i,pos:P(...m.at),yaw:q.yaw+Math.atan2(m.at[0]-m.look[0],m.at[1]-m.look[1]),route:(m.patrol||[]).map(a=>P(...a))}));

 if(q.kind==='supply'){
  const [sm,sn]=plan.stack,[lo,hi]=under(sm,sn,3.4,1.7);
  site.stack=P(sm,sn,.9);
  // ammunition in crates on two pallets, highest at the back; red drums beside them
  pen('stack',b=>{
   box(b,sm,sn,lo-.05,3.4,hi-lo+.17,1.7,L.planks,0x8d7350);const g=hi+.12;
   for(let k=0;k<3;k++)for(let r=0;r<3-(k>1);r++)for(let i=0;i<4;i++){const s=Math.abs(Math.sin(i*7.3+r*3.1+k*11.7)*43.7)%1;if(k===2&&i===3)continue;crate(b,sm-1.23+i*.82+(s-.5)*.05,sn-.52+r*.52,g+k*.36,.77,.35,.48,s<.3?0x7b7a50:s<.65?OLIVE:0x5e6142)}
   box(b,sm,sn+.8,g+.72,3.1,.05,.06,L.paint,0xffbd2c);
   for(const f of plan.fuel)drum(b,f.m,f.n,y(f.m,f.n)-.02)
  });
  wall('stack','wood',sm,sn,lo-.05,3.35,hi-lo+1.2,1.66);for(const f of plan.fuel)post('stack','metal',f.m,f.n,y(f.m,f.n)-.1,.38,1.18,8);
  // the net: six poles and cloth that hangs between them
  const M=[-2.7,.4,3.4],N=[-3.95,-.35],top=(m,n)=>hi+2.62+.34*Math.cos((m-.35)*1.02)+(n>-1.2?-.26:0)-.16*Math.abs(Math.sin((m+2.7)*2.1));
  pen('stack',b=>{
   for(const m of M)for(const n of N){const g=y(m,n);b.cyl(m,g-.1,n,.045,top(m,n)-g+.1,6,L.woodTrim,0x6a5238);rod(b,[m,top(m,n)-.05,n],[m,y(m,n+(n>-1?1:-.45))+.02,n+(n>-1?1:-.45)],.018,0xc9b98d,L.burlap)}
   const cx=9,cz=5,at=(i,j)=>{const m=-3.1+i*6.9/cx,n=-4.3+j*4.4/cz;return [m,top(m,n)-(j===0||j===cz?.28:0)-(i===0||i===cx?.2:0)+.05*Math.sin(i*2.3+j*1.7),n]};
   for(let i=0;i<cx;i++)for(let j=0;j<cz;j++){const a=at(i,j+1),c=at(i+1,j+1),d=at(i+1,j),e=at(i,j);b.quad(a,c,d,e,L.camo,0x9da179);b.quad(e,d,c,a,L.camo,0x5c6048)}
  });
  for(const m of M)for(const n of N)post('stack','wood',m,n,y(m,n)-.1,.07,2.4,5);
  // what is left of it
  pen('ash',b=>{
   box(b,sm,sn,lo-.05,3.3,hi-lo+.2,1.6,L.dirt,ASH);
   for(let i=0;i<9;i++){const s=Math.abs(Math.sin(i*5.7)*91.3)%1,m=sm-1.4+i*.35,n=sn-.45+s*.9;b.at(m,0,n,s*3,()=>box(b,0,0,hi+.1,.7,.13+s*.2,.3,L.planks,i%2?CHAR:ASH))}
   for(const [i,f] of plan.fuel.entries())b.at(f.m+(i-1)*.12,0,f.n,i,()=>{b.cyl(0,y(f.m,f.n)-.02,0,.37,.34+.13*i,12,L.metalWorn,0x49362c,{cap:false,r1:.41});b.cyl(0,y(f.m,f.n)+.04,0,.36,.02,12,L.dirt,ASH)});
   for(const [m,n,h] of [[-2.7,-3.95,.7],[.4,-3.95,1.3],[3.4,-3.95,1.75],[3.4,-.35,1.1]])b.cyl(m,y(m,n)-.05,n,.05,h,6,L.woodTrim,CHAR,{r1:.025});
   // soot on the ground, a hand's breadth over it
   const ring=(r,k)=>{const a=k*Math.PI/7,R=r*(1+.13*Math.sin(k*2.6)),m=sm-.6+Math.cos(a)*R*1.25,n=Math.min(1.9,Math.max(-4.4,sn+Math.sin(a)*R));return [m,y(m,n)+.018,n]};
   for(let k=0;k<14;k++)b.tri([sm-.6,y(sm-.6,sn)+.02,sn],ring(2.7,k+1),ring(2.7,k),L.dirt,0x2f2a25)
  });
  wall('ash','wood',sm,sn,lo-.05,3.2,hi-lo+.3,1.5);
  // the storekeeper's hut, open towards the street
  const [hm,hn]=plan.hut,[a,c]=under(hm,hn,2.6,2.3),f=c+.05;
  block('base','wood',hm,hn,a-.2,2.6,f-a+.2,2.3,L.planks,0x8d7350);
  block('base','wood',hm,hn-1.1,f,2.6,2.15,.09,L.planks,GREEN,{skip:''});
  for(const e of both)block('base','wood',hm+e*1.255,hn,f,.09,2.15,2.2,L.planks,GREEN,{skip:''});
  pen('base',b=>{
   const r=[[-1.5,2.12,-1.35],[1.5,2.12,-1.35],[1.5,2.42,1.35],[-1.5,2.42,1.35]].map(([i,h,j])=>[hm+i,f+h,hn+j]);b.quad(r[3],r[2],r[1],r[0],L.corrugated,0x7c8478);b.quad(r[0],r[1],r[2],r[3],L.planks,0x5a4a38);
   box(b,hm,hn+1.08,f+2.1,2.6,.28,.07,L.woodTrim,IRON);
   box(b,hm,hn-.72,f+.72,1.7,.06,.6,L.planks,0xa58258,{skip:''});for(const e of both)for(const j of [-.95,-.5])box(b,hm+e*.78,hn+j,f,.06,.72,.06,L.woodTrim,0x6a5238);
   box(b,hm-.62,hn-.82,f+.78,.32,.2,.24,L.metal,IRON);box(b,hm+.55,hn-.75,f+.785,.3,.012,.21,L.paint,CREAM);
   box(b,hm,hn-.2,f+1.98,.07,.12,.07,L.glass,0xffd58a,{em:.9,skip:''});crate(b,hm+.85,hn+.25,f,.6,.4,.5,OLIVE)
  });
  wall('base','wood',hm,hn-.72,f,1.7,.78,.6);
  light(hm,hn+1.5,2.2);
  site.charge=P(...plan.charge);site.charge.y=f;
  const bomb=(b,m,n,h,ry)=>b.at(m,0,n,ry,()=>{box(b,0,0,h,.3,.13,.19,L.cloth,0x8a7f5c,{skip:''});box(b,.02,0,h+.13,.12,.05,.1,L.metal,0x20231f);b.beam([.02,h+.17,.03],[.17,h+.1,.12],.013,.013,L.paint,RED);b.beam([.02,h+.17,-.03],[-.14,h+.12,.12],.013,.013,L.paint,0xffbd2c)});
  pen('charge',b=>bomb(b,plan.charge[0],plan.charge[1]-.12,f+.78,.3));
  pen('set',b=>bomb(b,sm-.7,sn+.62,hi+1.2,.1));
  site.fuse=P(sm-.7,sn+.95);
  {const [m,n]=plan.ammo,g=y(m,n);site.ammo=P(m,n);
   pen('base',b=>{box(b,m,n,g-.05,.98,.42,.56,L.planks,OLIVE);b.at(m,0,n-.3,0,()=>b.quad([-.49,g+.37,0],[.49,g+.37,0],[.49,g+.83,-.2],[-.49,g+.83,-.2],L.planks,0x7b7a50))});wall('base','wood',m,n,g-.05,.98,.42,.56);
   pen('ammo',b=>{for(let i=0;i<5;i++)box(b,m-.36+i*.18,n,g+.36,.15,.09,.4,L.metal,i%2?0x6b6a48:0x9a8a4e)})}
  barrier(.5,4.12);barrier(5.9,4.12,1.9);
  board(hm,hn+1.2,f+2.42,2.3);pole(...plan.pole)
 }

 if(q.kind==='tower'){
  const [tm,tn]=plan.mast,s=plan.half,[lo,hi]=under(tm,tn,2.3,2.2),g=hi+.22,F=g+plan.floor,T=g+plan.tip,W=1.1,ladder=tn+W+.12;
  block('base','stone',tm,tn,lo-.3,2.3,g-lo+.3,2.2,L.concrete,SAND);
  block('base','metal',tm,tn,g,1.2,1.5,1.15,L.metalWorn,GREEN);
  const col=k=>k%2?CREAM:RED;
  pen('base',b=>{
   box(b,tm,tn+.59,g+.2,.95,1.1,.03,L.metal,0x4c5441);for(let i=0;i<4;i++)box(b,tm,tn+.61,g+.35+i*.09,.6,.03,.02,L.metal,IRON);
   const n=5,step=(plan.floor-.1)/n;
   for(let k=0;k<n;k++){const a=g+k*step,c=a+step;
    for(const e of both)for(const f of both)box(b,tm+e*s,tn+f*s,a,.11,step,.11,L.cloth,col(k),{skip:'bt'});
    for(const e of both){rod(b,[tm-s,a,tn+e*s],[tm+s,c,tn+e*s],.05,col(k),L.cloth);rod(b,[tm+s,a,tn+e*s],[tm-s,c,tn+e*s],.05,col(k),L.cloth);rod(b,[tm+e*s,a,tn-s],[tm+e*s,c,tn+s],.05,col(k),L.cloth);rod(b,[tm+e*s,a,tn+s],[tm+e*s,c,tn-s],.05,col(k),L.cloth);
     rod(b,[tm-s,c,tn+e*s],[tm+s,c,tn+e*s],.06,col(k),L.cloth);rod(b,[tm+e*s,c,tn-s],[tm+e*s,c,tn+s],.06,col(k),L.cloth)}}
   // the platform, a rail round it with a gap for the ladder
   box(b,tm,tn,F-.09,W*2,.09,W*2,L.metalWorn,STEEL,{skip:''});
   for(const h of [.5,1]){for(const e of both)rod(b,[tm+e*W,F+h,tn-W],[tm+e*W,F+h,tn+W],.045,0xedb14d,L.paint);rod(b,[tm-W,F+h,tn-W],[tm+W,F+h,tn-W],.045,0xedb14d,L.paint);for(const e of both)rod(b,[tm+e*W,F+h,tn+W],[tm+e*.36,F+h,tn+W],.045,0xedb14d,L.paint)}
   for(const [i,j] of [[-W,-W],[W,-W],[-W,W],[W,W],[-.36,W],[.36,W],[0,-W]])box(b,tm+i,tn+j,F,.05,1.02,.05,L.paint,0xedb14d);
   // the thin upper mast stands at the back, with a dish and three rods
   const r=.17,bn=tn-W+.32;for(const e of both)for(const f of both)box(b,tm+e*r,bn+f*r,F,.05,T-F,.05,L.cloth,CREAM);
   for(let k=0;k<5;k++){const h=F+.5+k*.62;for(const e of both){rod(b,[tm-r,h,bn+e*r],[tm+r,h+.62,bn+e*r],.026,RED);rod(b,[tm+e*r,h,bn-r],[tm+e*r,h+.62,bn+r],.026,RED)}}
   for(const [i,h] of [[-.55,1.9],[.55,1.5],[.0,1.1]]){rod(b,[tm,T-.9+Math.abs(i)*.3,bn],[tm+i,T-.9+Math.abs(i)*.3,bn],.035,IRON);b.cyl(tm+i,T-.9+Math.abs(i)*.3,bn,.016,h,5,L.metal,0xc3cbd3)}
   b.at(tm,F+2.1,bn+.24,.35,()=>{const p=(k,R,z)=>[R*Math.cos(k*Math.PI/6),R*Math.sin(k*Math.PI/6),z];for(let k=0;k<12;k++){b.tri([0,0,0],p(k,.48,.18),p(k+1,.48,.18),L.cloth,0xe6dfc8);b.tri([0,0,0],p(k+1,.48,.18),p(k,.48,.18),L.cloth,0x969984)}rod(b,[0,0,0],[0,0,.42],.03,IRON)});
   box(b,tm,bn,T-.02,.2,.06,.2,L.metal,IRON);
   // the ladder: two rails with a hand-hold above the platform, rungs a foot apart
   const base=y(tm,ladder);for(const e of [-.24,.24]){rod(b,[tm+e,base-.05,ladder],[tm+e,F+1.05,ladder],.05,0xedb14d,L.paint);for(let h=1.2;h<plan.floor;h+=1.64)rod(b,[tm+e,g+h,ladder],[tm+e,g+h,tn+s],.035,IRON)}
   for(let h=base+.32;h<F+.1;h+=.32)rod(b,[tm-.24,h,ladder],[tm+.24,h,ladder],.036,h<base+1.1?0xedb14d:0x98988b)
  });
  for(const e of both)for(const f of both)wall('base','metal',tm+e*s,tn+f*s,g,.12,plan.floor-.1,.12);
  wall('base','metal',tm,tn,F-.09,W*2,.09,W*2);
  for(const h of [.48,.98]){for(const e of both)wall('base','metal',tm+e*W,tn,F+h,.05,.05,W*2);wall('base','metal',tm,tn-W,F+h,W*2,.05,.05);for(const e of both)wall('base','metal',tm+e*(W+.36)/2,tn+W,F+h,W-.36,.05,.05)}
  const foot=P(tm,ladder+.6),n=new Vector3(Math.sin(q.yaw),0,Math.cos(q.yaw)),head=P(tm,tn+.45);head.y=F;const line=P(tm,ladder+.42);line.y=foot.y;
  const rung=P(tm,ladder);rung.y=y(tm,ladder)+.32;
  G.climbs.push(site.climb={depot:q.id,normal:n,bottom:foot,top:head,hold:line,surface:'metal',rungs:{first:rung,step:.32,end:F+1}});
  site.lamp=P(tm,tn-W+.32);site.lamp.y=T+.12;
  site.radio=P(tm,tn-W+.6);site.radio.y=F;
  pen('radio',b=>{const m=tm,k=tn-W+.62;box(b,m,k,F+.62,.62,.62,.26,L.metal,GREEN,{skip:''});box(b,m,k+.14,F+.7,.5,.2,.02,L.metal,IRON);for(let i=0;i<3;i++)box(b,m-.16+i*.16,k+.145,F+1.02,.05,.05,.02,L.paint,[0xff3a1e,0xffbd2c,0x6bd06a][i],{em:i?.7:.95});rod(b,[m,F+.62,k],[m,F+.02,k],.04,IRON)});
  pen('noradio',b=>{const m=tm,k=tn-W+.62;rod(b,[m,F+.62,k],[m,F+.02,k],.04,IRON);box(b,m,k,F+.6,.3,.03,.2,L.metal,IRON);b.beam([m+.1,F+1.3,k-.2],[m+.24,F+.3,k+.05],.02,.02,L.paint,0x1b1d1b)});
  // the generator under its roof
  const [em,en]=plan.generator,[a,c]=under(em,en,1.9,1.7),f=c+.08;
  block('base','stone',em,en,a-.2,1.9,f-a+.2,1.7,L.concrete,SAND);wall('base','metal',em,en,f,1.3,.98,.72);
  pen('base',b=>{for(const e of both)for(const j of both)box(b,em+e*.9,en+j*.78,f,.08,j>0?2.25:2,.08,L.metal,IRON);const r=[[-1.05,2,-.95],[1.05,2,-.95],[1.05,2.25,.95],[-1.05,2.25,.95]].map(([i,h,j])=>[em+i,f+h,en+j]);b.quad(r[3],r[2],r[1],r[0],L.corrugated,0x8a7a68);b.quad(r[0],r[1],r[2],r[3],L.corrugated,0x4c5147);
   box(b,em,en,f,1.3,.1,.72,L.metal,IRON)});
  for(const e of both)for(const j of both)post('base','metal',em+e*.9,en+j*.78,f,.05,2,5);
  pen('gen',b=>{box(b,em-.24,en,f+.1,.72,.6,.56,L.metal,0x4f6b45);box(b,em+.4,en,f+.1,.4,.5,.5,L.metalWorn,STEEL);box(b,em-.05,en,f+.72,1,.26,.46,L.paint,RED);b.cyl(em-.3,f+.96,en,.06,.06,8,L.metal,IRON);
   for(let i=0;i<5;i++)box(b,em+.4,en+.26,f+.18+i*.075,.3,.03,.02,L.metal,IRON);b.cyl(em+.5,f+.6,en-.16,.045,.95,7,L.metalWorn,0x6b4a38);box(b,em-.3,en+.29,f+.36,.24,.16,.02,L.paint,CREAM)});
  pen('genash',b=>{box(b,em-.2,en,f+.1,.7,.42,.5,L.metalWorn,ASH);b.at(em+.4,0,en,.2,()=>box(b,0,0,f+.1,.36,.3,.44,L.metalWorn,CHAR));b.at(em,0,en+.05,.12,()=>box(b,0,0,f+.5,.9,.06,.4,L.metalWorn,0x49362c));box(b,em,en,f+.005,1.75,.02,1.5,L.dirt,ASH)});
  site.light=light(em,en+1.3,2.3);          // goes out with the tower
  // the junction box on the front post, and the cable to the mast
  const [bm,bn]=plan.box,by=y(bm,bn);site.box=P(bm,bn);
  pen('base',b=>{box(b,bm,bn-.1,by-.2,.1,1.72,.1,L.metal,IRON);box(b,bm,bn,by+1,.36,.46,.16,L.metal,0xc9b13a,{skip:''});box(b,bm,bn+.085,by+1.07,.26,.3,.015,L.metal,IRON)});post('base','metal',bm,bn-.05,by-.1,.13,1.6,6);
  const A=[bm-.05,by+1.46,bn],E=[tm+s,g+3.1,tn+s];
  pen('cable',b=>{let o=null;for(let i=0;i<=8;i++){const t=i/8,p=[A[0]+(E[0]-A[0])*t,A[1]+(E[1]-A[1])*t-.42*Math.sin(t*Math.PI),A[2]+(E[2]-A[2])*t];if(o)b.beam(o,p,.034,.034,L.paint,0x17191a);o=p}});
  pen('cut',b=>{b.beam(A,[A[0]-.12,A[1]-.5,A[2]+.1],.034,.034,L.paint,0x17191a);b.beam([A[0]-.12,A[1]-.5,A[2]+.1],[A[0]-.2,y(bm-.2,bn+.2)+.03,A[2]+.24],.034,.034,L.paint,0x17191a);b.beam(E,[E[0]+.05,g+.75,E[2]+.08],.034,.034,L.paint,0x17191a);b.beam([E[0]+.05,g+.72,E[2]+.08],[E[0]+.05,g+.62,E[2]+.08],.02,.02,L.metal,0xd08a4a)});
  pen('base',b=>b.beam(E,[E[0],F-.1,E[2]],.034,.034,L.paint,0x17191a));
  board(em,en+.99,f+1.62,1.75);
  for(const k of ['ru','ge'])print(k,k,tm+W+.02,tn+.2,F+.05,1.35,.9)
 }

 if(q.kind==='lockup'){
  const [cm,cn]=plan.cell,[w,h,d]=plan.size,[lo,hi]=under(cm,cn,w+.2,d+.2),f=hi+.14,front=cn+d/2,[dm]=plan.door,col=0x66705f,D=1.1,door=[dm-D/2,dm+D/2],win=[cm-w/2+.5,door[0]-.3];
  site.floor=f;
  block('base','stone',cm,cn,lo-.3,w+.2,f-lo+.3,d+.2,L.concrete,SAND);
  block('base','metal',cm,cn-d/2+.05,f,w,h,.1,L.corrugated,col,{skip:''});
  for(const e of both)block('base','metal',cm+e*(w/2-.05),cn,f,.1,h,d-.2,L.corrugated,col,{skip:''});
  for(const [a,b] of [[cm-w/2,win[0]],[win[1],door[0]],[door[1],cm+w/2]])block('base','metal',(a+b)/2,front-.05,f,b-a,h,.1,L.corrugated,col,{skip:''});
  block('base','metal',(win[0]+win[1])/2,front-.05,f,win[1]-win[0],.92,.1,L.corrugated,col,{skip:''});
  pen('base',b=>{
   const W=win[1]-win[0],m=(win[0]+win[1])/2;
   box(b,m,front-.05,f+2.1,W,h-2.1,.1,L.corrugated,col,{skip:''});box(b,dm,front-.05,f+2.12,D,h-2.12,.1,L.corrugated,col,{skip:''});
   for(let i=1,n=Math.round(W/.15);i<n;i++)box(b,win[0]+W*i/n,front-.05,f+.92,.032,1.18,.032,L.metal,0x8a8f88,{skip:'bt'});for(const k of [1.3,1.7])box(b,m,front-.05,f+k,W,.045,.05,L.metal,0x8a8f88,{skip:''});
   box(b,cm,cn,f+h,w+.36,.09,d+.5,L.corrugated,0x7a5a48,{skip:''});for(const e of both)box(b,cm+e*(w/2+.02),front-.02,f,.14,h,.14,L.metal,IRON);
   for(let i=0;i<7;i++)box(b,cm-w/2+(i+.5)*w/7,front+.012,f+h-.14,w/14,.12,.02,L.cloth,i%2?CREAM:RED);
   // a plank along the wall, blankets, one weak lamp
   box(b,cm-.3,cn-d/2+.38,f+.38,w-1.1,.06,.46,L.planks,0x9a7a54,{skip:''});for(const i of [-2.3,-.6,1.2])box(b,cm+i,cn-d/2+.38,f,.08,.38,.4,L.woodTrim,0x6a5238);
   for(const [i,k] of [[-2,0x8a5a4a],[.4,0x6e7c65]])box(b,cm+i,cn-d/2+.38,f+.44,.7,.1,.42,L.cloth,k);
   box(b,cm+.3,cn,f+h-.16,.09,.13,.09,L.glass,0xffd58a,{em:.95,skip:''});box(b,cm,cn,f+.004,w-.2,.02,d-.2,L.planks,0x7a6348)
  });
  wall('base','metal',cm,cn,f+h,w+.3,.09,d+.4);wall('base','metal',(win[0]+win[1])/2,front-.05,f+.92,win[1]-win[0],h-.92,.1);
  const grille=(b,o)=>{box(b,0,0,o,D-.03,.85,.05,L.metal,GREEN,{skip:''});for(let i=0;i<8;i++)box(b,-D/2+.08+i*.135,0,o+.85,.03,1.2,.03,L.metal,0x8a8f88,{skip:'bt'});for(const k of [1.4,2.03])box(b,0,0,o+k,D-.03,.06,.055,L.metal,GREEN,{skip:''});box(b,D/2-.12,.04,o+.95,.16,.24,.06,L.metal,0xc9b13a,{skip:''})};
  pen('shut',b=>b.at(dm,0,front-.05,0,()=>{grille(b,f+.03);box(b,D/2-.12,.1,f+.82,.09,.11,.045,L.metal,0xd4a94a,{skip:''})}));wall('shut','metal',dm,front-.05,f,D,2.12,.09);
  pen('open',b=>b.at(door[0]+.02,0,front+D/2,-Math.PI/2,()=>grille(b,f+.03)));wall('open','metal',door[0]+.02,front+D/2,f,.08,2.1,D);
  site.lock=P(dm+D/2-.12,front+.02);site.lock.y=f+1.05;site.door=P(dm,front+.55);
  site.people=plan.people.map(([m,n])=>{const p=P(m,n);p.y=f+.02;return p});
  site.out=[[dm,front-.65],[dm+.15,front+.75],[plan.way[0],1.6],plan.way].map(([m,n],i)=>{const p=P(m,n);if(!i)p.y=f+.02;return p});
  // the step before the door
  {const [a]=under(dm,front+.32,D,.5);if(f-a>.2)block('base','stone',dm,front+.36,a-.2,D+.3,Math.max(.1,(f-a)*.5)+.2,.5,L.concrete,0xc8bca0)}
  sheet(.35,-4.3,5.4,-4.3);sheet(-7.85,-4.3,-6.35,-4.3);for(const e of both)sheet(e*7.85,-4.2,e*7.85,3.1);
  for(const m of [-6.3,-4.1,-1.9])barrier(m,4.15);barrier(6.4,4.15);
  // the clerk's table under a sheet of tin
  light(dm,front+.9,2.3);light(plan.desk[0],plan.desk[1]+.6,2.1);
  const [tm,tn]=plan.desk,g=y(tm,tn);site.desk=P(tm,tn+.1);
  pen('base',b=>{box(b,tm,tn,g+.74,1.7,.05,.75,L.planks,0xa58258,{skip:''});for(const e of both)for(const j of both)box(b,tm+e*.77,tn+j*.3,g-.1,.06,.85,.06,L.woodTrim,0x6a5238);box(b,tm+.55,tn-.12,g+.79,.36,.12,.27,L.metal,GREEN);box(b,tm-.6,tn-.15,g+.79,.1,.3,.1,L.metal,IRON);box(b,tm-.6,tn-.05,g+1.07,.16,.08,.24,L.glass,0xffe0a0,{em:.9,skip:''});
   for(const e of both)for(const j of [-1.3,.8]){const k=y(tm+e*1.3,tn+j);box(b,tm+e*1.3,tn+j,k-.2,.08,g+2.35-k+(j>0?.18:0)+.2,.08,L.metal,IRON)}
   const r=[[-1.5,2.33,-1.5],[1.5,2.33,-1.5],[1.5,2.56,1.05],[-1.5,2.56,1.05]].map(([i,k,j])=>[tm+i,g+k,tn+j]);b.quad(r[3],r[2],r[1],r[0],L.corrugated,0x7c8478);b.quad(r[0],r[1],r[2],r[3],L.corrugated,0x4c5147)});
  wall('base','wood',tm,tn,g-.1,1.7,.9,.75);for(const e of both)for(const j of [-1.3,.8])post('base','metal',tm+e*1.3,tn+j,y(tm+e*1.3,tn+j)-.2,.06,2.4,5);
  print('list','list',tm+.02,tn+.1,g+.798,.24,.33,{flat:true});
  board(cm-.6,front+.16,f+h+.12,2.9);pole(...plan.pole)
 }

 if(q.kind==='reserve'){
  const [tm,tn]=plan.tent,[w,l]=plan.size,[lo,hi]=under(tm,tn,w,l),E=hi+1.3,R=hi+2.75,a=tn-l/2,c=tn+l/2;
  site.tent=P(tm,tn);light(tm,tn+.6,2);
  pen('base',b=>{
   const cloth=(p,o=0x97946c)=>{b.quad(p[0],p[1],p[2],p[3],L.camo,o);b.quad(p[3],p[2],p[1],p[0],L.cloth,0x5d5c45)};
   for(const e of both){const m=tm+e*w/2,k=[[m,E,a],[m,E,c],[tm,R,c],[tm,R,a]];cloth(e<0?k:[k[1],k[0],k[3],k[2]]);
    const s=[[m,lo-.1,a],[m,lo-.1,c],[m,E,c],[m,E,a]];cloth(e<0?s:[s[1],s[0],s[3],s[2]],0x8a8863);
    // the flap folded back beside the way in
    const t=[[m,lo-.1,c],[m-e*.75,lo-.1,c+.05],[m-e*.62,E+(R-E)*.24,c+.02],[m,E,c]];cloth(e<0?t:[t[1],t[0],t[3],t[2]],0x8a8863);
    for(const n of [a+.2,tn,c-.2])b.beam([m,E,n],[m+e*.85,y(m+e*.85,n)+.02,n],.02,.02,L.burlap,0xd0c29a)}
   cloth([[tm+w/2,lo-.1,a],[tm-w/2,lo-.1,a],[tm-w/2,E,a],[tm+w/2,E,a]],0x8a8863);b.tri([tm+w/2,E,a],[tm-w/2,E,a],[tm,R,a],L.camo,0x8a8863);b.tri([tm-w/2,E,a],[tm+w/2,E,a],[tm,R,a],L.cloth,0x5d5c45);
   for(const n of [a+.1,c-.05])b.cyl(tm,y(tm,n)-.1,n,.05,R-y(tm,n)+.1,6,L.woodTrim,0x6a5238);rod(b,[tm,R-.04,a],[tm,R-.04,c],.06,0x6a5238,L.woodTrim);
   box(b,tm,tn-.3,R-.45,.08,.14,.08,L.glass,0xffd58a,{em:.9,skip:''});
   // two bunks on either side, blankets, boots
   for(const e of both)for(const [i,n] of [a+1.15,a+3.3].entries()){const m=tm+e*(w/2-.55),g=y(m,n);box(b,m,n,g+.36,.74,.08,1.9,L.cloth,0x6d6a4c,{skip:''});for(const j of both)for(const k of both)rod(b,[m+j*.33,g-.02,n+k*.8],[m-j*.33,g+.37,n+k*.8],.035,0x6a5238,L.woodTrim);
    box(b,m,n-.72,g+.44,.5,.1,.3,L.cloth,0xd8d2c0);box(b,m+.03*e,n+.3,g+.44,.7,.07,1.1,L.cloth,(i+e>0)?0x6e7c65:0x7b6a58);for(const k of [0,.13])box(b,m-e*.52+k*e*.2,n+.78+k,g,.1,.2,.26,L.paint,0x23211e)}
  });
  for(const e of both)wall('base','wood',tm+e*w/2,tn,lo-.1,.1,E-lo+.1,l);wall('base','wood',tm,a,lo-.1,w,E-lo+.1,.1);
  for(const n of [a+.1,c-.05])post('base','wood',tm,n,y(tm,n)-.1,.06,2.5,5);
  for(const e of both)for(const n of [a+1.15,a+3.3]){const m=tm+e*(w/2-.55);wall('base','wood',m,n,y(m,n)-.05,.72,.49,1.88)}
  // a drum with a fire in it, two crates to sit on
  const [fm,fn]=plan.fire,g=y(fm,fn);site.hearth=P(fm,fn,.8);
  pen('base',b=>{b.cyl(fm,g-.02,fn,.3,.78,12,L.metalWorn,0x6b4a38,{cap:false});b.cyl(fm,g+.62,fn,.28,.02,12,L.paint,0xff7a2a,{em:.8});for(const [i,j] of [[.95,.35],[.2,1.05]])crate(b,fm+i,fn+j,y(fm+i,fn+j)-.02,.5,.42,.42,OLIVE)});post('base','metal',fm,fn,g-.02,.3,.78,8);
  for(const [i,j] of [[.95,.35],[.2,1.05]])wall('base','wood',fm+i,fn+j,y(fm+i,fn+j)-.02,.5,.42,.42);
  site.tyres=plan.tyre.map(a=>P(...a));
  board(1.35,3.95,y(1.35,3.95)+1.15,2.1,true);pole(...plan.pole)
 }
 return site
}
