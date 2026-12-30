// The mini outposts, built at load from outpost-plan.js. Each lot keeps batches of its own (what stands for good, fine things for
// near, the telephone in its three states), so that war-outposts.js only switches meshes; nothing goes into the street's batches.
// Everything follows the slope: posts, bags and sheets take the ground under themselves, floors get a plinth.
import {picketRounds} from './occupation-variants.js';
import {Vector3} from 'three';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {aidSign} from './outpost-aid.js';
import {SITES,LAYOUT} from './outpost-plan.js';

const GREEN=0x59604a,IRON=0x3a423c,STEEL=0x7f867c,CREAM=0xe9e1ca,RED=0xb23426,SAND=0xb9ab8c,OLIVE=0x6d6f4b,WOOD=0x8d7350,POST=0x6a5238,LIGHT=0xffd58a;
const both=[-1,1],hash=(a,b)=>Math.abs(Math.sin(a*12.9898+b*78.233)*43758.5453)%1;
export const POLE=6.4;                       // height of the flagpole
const FLOOR=.05;

export function outpostSites(G,C,u){
 G.climbs??=[];
 const list=(u.war||[]).filter(q=>q.kind==='outpost'&&SITES[q.id]).map(q=>build(q,G,C,u)),before=u.navWhere;
 // soldiers find their way in the lot, round it and out to the pavement
 u.navWhere=(x,z)=>before(x,z)||list.some(s=>{
  if(Math.abs(x-s.x)>16||Math.abs(z-s.z)>16)return false;
  const [m,n]=s.local(x,z);return Math.abs(m)<7.3&&n>-5.8&&n<13
 });
 for(const s of list)if(s.top)u.shelter?.areas?.push(s.top.clone());
 return list
}

function build(q,G,C,u){
 const {layout,flip}=SITES[q.id],plan=LAYOUT[layout],s=flip?-1:1,seed=q.x*.37+q.z*.11,batches={};
 // every place in the plan is given unmirrored; X() is the only door into the lot
 const X=m=>m*s,y=(m,n)=>q.at(X(m),n).y,P=(m,n,up=0)=>{const p=q.at(X(m),n);return new Vector3(p.x,p.y+up,p.z)};
 const under=(m,n,w,d)=>{const a=[[0,0],...both.flatMap(i=>both.map(j=>[i,j]))].map(([i,j])=>y(m+i*w/2,n+j*d/2));return [Math.min(...a),Math.max(...a)]};
 const pen=(key,fn)=>{const b=batches[key]??=new Batch({chunk:0,name:'outpost-'+q.id+'-'+key});b.at(q.x,0,q.z,q.yaw,()=>fn(b))};
 const part=(key,surface)=>surface+(key?'#door-out-'+q.id+'-'+key:'');
 // ---- one box in the picture, one in the way, or both
 const box=(b,m,n,y0,w,h,d,layer,color,{ry=0,...o}={})=>b.box(X(m),y0,n,w,h,d,layer,color,{skip:'b',...o,ry:ry*s});
 const wall=(surface,m,n,y0,w,h,d,ry=0,key='')=>{const p=q.at(X(m),n);C.box(part(key,surface),p.x,y0,p.z,w,h,d,q.yaw+ry*s)};
 const block=(surface,m,n,y0,w,h,d,layer,color,o={})=>{pen('base',b=>box(b,m,n,y0,w,h,d,layer,color,o));wall(surface,m,n,y0,w,h,d,o.ry||0)};
 const post=(surface,m,n,y0,r,h,k=6,key='')=>{const p=q.at(X(m),n);C.cyl(part(key,surface),p.x,y0,p.z,r,h,k)};
 const rod=(b,a,c,r,color=STEEL,layer=L.metal)=>b.beam([X(a[0]),a[1],a[2]],[X(c[0]),c[1],c[2]],r,r,layer,color);
 // cloth and sheet iron, seen from both sides
 const leaf=(b,p,layer,color,back=color,backLayer=layer)=>{const k=p.map(([m,h,n])=>[X(m),h,n]),f=s>0?k:[k[1],k[0],k[3],k[2]];b.quad(f[0],f[1],f[2],f[3],layer,color);b.quad(f[1],f[0],f[3],f[2],backLayer,back)};
 const tri=(b,a,c,d,layer,color,back=color)=>{const k=[a,c,d].map(([m,h,n])=>[X(m),h,n]);b.tri(...k,layer,color);b.tri(k[1],k[0],k[2],layer,back)};
 const drum=(b,m,n,y0,r,h,color,layer=L.metalWorn,o)=>b.cyl(X(m),y0,n,r,h,12,layer,color,o);
 const scan=(id,m,n,up,ry,k,o)=>{const p=P(m,n,up);G.scan?.put(id,p.x,p.y,p.z,q.yaw+ry*s,k,o)};
 const lamp=(m,h,n,on=n)=>{pen('base',b=>{box(b,m,n,h,.16,.24,.16,L.glass,LIGHT,{em:.95,skip:''});box(b,m,n,h+.24,.24,.05,.24,L.metal,IRON,{skip:''})});const p=P(m,on);(G.lampsLit??=[]).push([p.x,h+.1,p.z])};

 // ---- what all of them are made of
 // a wall of sandbags between two points
 function bags(m0,n0,m1,n1,rows=5){
  const l=Math.hypot(m1-m0,n1-n0),ry=Math.atan2(-(n1-n0),m1-m0),at=t=>[m0+(m1-m0)*t,n0+(n1-n0)*t];
  for(let r=0;r<rows;r++){
   const k=Math.max(1,Math.round(l/.7)-(r%2));
   for(let i=0;i<k;i++){const h=hash(i+m0*3.1+r*7,seed+n0),t=(i+.5+(r%2)*.5)/(k+(r%2)),[m,n]=at(t);scan('sandbag',m,n,-.04+r*.15,ry+Math.PI+(h-.5)*.18,1.14,{range:200,rz:(h-.5)*.08,sy:1.06,tint:[0xd8d2c0,0xc6bea8,0xe4decc,0xb8b098][h*4|0]})}
  }
  const k=Math.max(1,Math.round(l/1.6));for(let i=0;i<k;i++){const [m,n]=at((i+.5)/k),[lo]=under(m,n,l/k,.4);wall('dirt',m,n,lo-.1,l/k,y(m,n)-lo+.1+rows*.15+.07,.46,ry)}
 }
 // barbed wire on stakes, crossed strands and a loose coil
 function wire(m0,n0,m1,n1){
  const l=Math.hypot(m1-m0,n1-n0),k=Math.max(1,Math.round(l/1.7)),ry=Math.atan2(-(n1-n0),m1-m0),nm=-(n1-n0)/l,nn=(m1-m0)/l,at=t=>[m0+(m1-m0)*t,n0+(n1-n0)*t];
  pen('base',b=>{for(let i=0;i<=k;i++){const [m,n]=at(i/k),g=y(m,n);rod(b,[m-nm*.3,g-.1,n-nn*.3],[m+nm*.22,g+1.05,n+nn*.22],.055,POST,L.woodTrim);rod(b,[m+nm*.3,g-.1,n+nn*.3],[m-nm*.22,g+1.05,n-nn*.22],.055,POST,L.woodTrim)}});
  pen('wire',b=>{
   b.kind='cutout';
   // The three strips share a pitch across stakes. Offset the turns
   // and stagger the heights so the highlights don't form a white zigzag.
   const coils=[[-.26,.06,.19,.51,0,0x817b70],[.23,.31,-.23,.76,.08,0x686967],[0,.55,0,1.03,.156,0x92928a]];
   for(let i=0;i<k;i++){
    const [a,c]=at(i/k),[d,e]=at((i+1)/k),A=y(a,c),D=y(d,e);
    for(const [x0,h0,x1,h1,offset,tint] of coils){
     const start=i*.85+offset,end=(i+1)*.85+offset;
     b.quad([X(a+nm*x0),A+h0,c+nn*x0],[X(d+nm*x0),D+h0,e+nn*x0],
      [X(d+nm*x1),D+h1,e+nn*x1],[X(a+nm*x1),A+h1,c+nn*x1],L.wire,tint,
      {uv:[start,0,end,0,end,1,start,1]})
    }
   }
   b.kind='opaque'
  });
  for(let i=0;i<k;i++){const [m,n]=at((i+.5)/k),[lo]=under(m,n,l/k,.4);wall('metal',m,n,lo-.1,l/k,.95+y(m,n)-lo,.5,ry)}
 }
 // corrugated sheets on iron posts, stepping down the slope; razor wire on top
 function sheets(m0,n0,m1,n1,h=2.15){
  const l=Math.hypot(m1-m0,n1-n0),k=Math.max(1,Math.round(l/1.8)),along=Math.abs(m1-m0)>Math.abs(n1-n0);
  for(let i=0;i<k;i++){
   const m=m0+(m1-m0)*(i+.5)/k,n=n0+(n1-n0)*(i+.5)/k,w=along?l/k:.08,d=along?.08:l/k,[lo,hi]=under(m,n,w,d),v=hash(i+m0,seed+n1);
   block('metal',m,n,lo-.12,w,hi-lo+h+.12+(v-.5)*.12,d,L.corrugated,[0x7c8478,0x8a7a68,0x6f7a72,0x8f8270][v*4|0]);
   pen('base',b=>{const e=m0+(m1-m0)*i/k,f=n0+(n1-n0)*i/k;box(b,e,f,y(e,f)-.2,.09,h+.5,.09,L.metal,IRON);box(b,m,n,hi+h-.4,along?l/k:.13,.07,along?.13:l/k,L.metal,IRON)})
  }
  pen('base',b=>box(b,m1,n1,y(m1,n1)-.2,.09,h+.5,.09,L.metal,IRON));
  pen('wire',b=>{b.kind='cutout';const a=[X(m0),y(m0,n0)+h-.02,n0],c=[X(m1),y(m1,n1)+h-.02,n1],A=[c[0],c[1]+.4,c[2]],B=[a[0],a[1]+.4,a[2]];b.quad(a,c,A,B,L.wire,0xffffff,{uv:[0,0,l/.8,0,l/.8,1,0,1]});b.quad(c,a,B,A,L.wire,0xffffff,{uv:[0,0,l/.8,0,l/.8,1,0,1]});b.kind='opaque'})
 }
 // concrete with striped teeth
 function concrete(m,n,w=1.9,ry=0){
  const [lo,hi]=under(m,n,w,.5);
  pen('base',b=>b.at(X(m),0,n,ry*s,()=>{b.box(0,lo-.1,0,w,hi-lo+.38,.56,L.concrete,SAND);b.box(0,hi+.26,0,w-.04,.62,.26,L.concrete,0xc8bca0);for(let i=0;i<6;i++)b.box((i-2.5)*w*.155,hi+.6,0,w*.155,.17,.275,L.cloth,i%2?CREAM:RED,{skip:'bts'})}));
  wall('stone',m,n,lo-.1,w,hi-lo+.98,.44,ry)
 }
 function crate(m,n,y0,w,h,d,c,ry=0){block('wood',m,n,y0,w,h,d,L.planks,c,{ry});pen('fine',b=>b.at(X(m),0,n,ry*s,()=>{for(const e of both)b.box(e*w*.36,y0-.004,0,.06,h+.02,d+.03,L.woodTrim,0x4f4a33)}))}
 // no solid: somebody sits on it
 const stool=(m,n)=>pen('base',b=>{const g=y(m,n);box(b,m,n,g+.36,.42,.07,.36,L.planks,0xa58258,{skip:'',ry:hash(m,n)});for(const i of both)for(const j of both)box(b,m+i*.15,n+j*.12,g-.05,.05,.42,.05,L.woodTrim,POST)});
 // a camp bed; e: the side on which a man sits down keeps free of the solid
 function bunk(m,n,g,color,{across=false,e=1}={}){
  const w=across?1.9:.74,d=across?.74:1.9;
  pen('base',b=>{box(b,m,n,g+.36,w,.08,d,L.cloth,0x6d6a4c,{skip:''});for(const i of both)for(const j of both)box(b,m+i*(w/2-.06),n+j*(d/2-.06),g-.04,.05,.42,.05,L.woodTrim,POST);
   if(across){box(b,m-.72,n,g+.44,.3,.1,.5,L.cloth,0xd8d2c0);box(b,m+.3,n,g+.44,1.1,.07,.7,L.cloth,color)}else{box(b,m,n-.72,g+.44,.5,.1,.3,L.cloth,0xd8d2c0);box(b,m,n+.3,g+.44,.7,.07,1.1,L.cloth,color)}});
  pen('fine',b=>{for(const k of [0,.14])across?box(b,m+.72+k,n+e*.5,g,.1,.2,.26,L.paint,0x23211e):box(b,m+e*.52,n+.74+k,g,.26,.2,.1,L.paint,0x23211e)});
  if(across)wall('wood',m,n-e*.13,g-.05,1.9,.5,.48);else wall('wood',m-e*.13,n,g-.05,.48,.5,1.9)
 }
 // an oil drum with a fire in it
 function stove([m,n]){
  const g=y(m,n);
  pen('base',b=>{drum(b,m,n,g-.04,.29,.8,0x6b4a38,L.metalWorn,{cap:false});drum(b,m,n,g+.6,.27,.02,0xff7a2a,L.paint,{em:.85})});
  pen('fine',b=>{for(let i=0;i<5;i++){const a=i*1.26;b.beam([X(m)+Math.cos(a)*.26,g+.58,n+Math.sin(a)*.26],[X(m)-Math.cos(a)*.1,g+.95+.12*(i%2),n-Math.sin(a)*.1],.05,.05,L.woodTrim,i%2?0x3b332c:POST)}for(let i=0;i<4;i++){const a=i*1.6+.4,k=[X(m)+Math.cos(a)*.13,g+.62,n+Math.sin(a)*.13];b.tri([k[0]-.09,k[1],k[2]],[k[0]+.09,k[1],k[2]],[X(m),g+.98+.1*(i%2),n],L.paint,i%2?0xffb347:0xff6a1e,{em:.95});b.tri([k[0]+.09,k[1],k[2]],[k[0]-.09,k[1],k[2]],[X(m),g+.98+.1*(i%2),n],L.paint,i%2?0xffb347:0xff6a1e,{em:.95})}
   // split wood beside it
   for(let i=0;i<5;i++)rod(b,[m+.5+(i%3)*.12,g+.06+(i>2?.11:0),n-.55],[m+.52+(i%3)*.12,g+.06+(i>2?.11:0),n-.1],.1,WOOD,L.woodTrim)});
  post('metal',m,n,g-.04,.3,.8,8);(G.lampsLit??=[]).push([P(m,n).x,g+1.1,P(m,n).z])
 }
 // the field telephone on its post: whole, cut, and shot to pieces
 function telephone([m,n]){
  const g=y(m,n),top=g+2.5;
  pen('base',b=>{box(b,m,n-.13,g-.2,.1,2.75,.1,L.woodTrim,POST);box(b,m,n-.07,g+.98,.46,.05,.3,L.planks,WOOD,{skip:''});box(b,m,n-.05,g+1.96,.62,.05,.5,L.corrugated,0x7c8478,{skip:''})});
  post('metal',m,n-.06,g-.1,.2,2,6);
  const case_=(b,c,face)=>{box(b,m,n,g+1.03,.36,.5,.22,L.metal,c,{skip:''});box(b,m,n+.112,g+1.06,.3,.44,.01,L.metal,face)};
  const line=(b,a,c,sag)=>{let o=null;for(let i=0;i<=8;i++){const t=i/8,k=[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t-sag*Math.sin(t*Math.PI),a[2]+(c[2]-a[2])*t];if(o)rod(b,o,k,.028,0x17191a,L.paint);o=k}};
  const [pm,pn]=plan.pole,E=[pm,y(pm,pn)+3.9,pn];
  pen('phone',b=>{
   case_(b,RED,0x8f2a20);box(b,m,n+.125,g+1.22,.09,.2,.05,L.paint,0x17191a,{skip:''});box(b,m,n+.13,g+1.4,.07,.07,.09,L.paint,0x17191a,{skip:''});box(b,m,n+.13,g+1.17,.07,.07,.09,L.paint,0x17191a,{skip:''});
   box(b,m+.11,n+.12,g+1.4,.05,.05,.03,L.paint,0xff3a1e,{em:.95,skip:''});box(b,m-.1,n+.12,g+1.1,.12,.05,.012,L.paint,CREAM);
   line(b,[m,g+1.5,n-.08],[m,top,n-.13],0);line(b,[m,top,n-.13],E,.5)});
  pen('cut',b=>{case_(b,RED,0x8f2a20);box(b,m,n+.125,g+1.22,.09,.2,.05,L.paint,0x17191a,{skip:''});line(b,[m,top,n-.13],[m+.12,g+1.7,n+.06],-.05);line(b,[m+.04,g+1.5,n+.02],[m+.2,g+1.2,n+.2],.06);line(b,E,[pm-.08,y(pm,pn)+1.1,pn-.1],0)});
  pen('wreck',b=>{case_(b,0x4a2a20,0x15110f);b.at(X(m+.2),0,n+.16,.9,()=>b.box(0,g+1.02,0,.3,.42,.012,L.metal,0x6a2a1e,{skip:''}));line(b,[m-.06,g+1.3,n+.12],[m-.1,g+.7,n+.2],.04);box(b,m-.1,n+.2,g+.55,.05,.18,.05,L.paint,0x17191a,{skip:''});line(b,E,[pm-.08,y(pm,pn)+1.1,pn-.1],0)});
  site.phone=P(m,n,0);site.box=P(m,n,1.28)
 }
 // the flagpole with the lamp of the place
 function pole([m,n]){
  const g=y(m,n);
  pen('base',b=>{b.cyl(X(m),g-.1,n,.05,POLE+.1,7,L.metal,0xc3cbd3);b.cyl(X(m),g+POLE,n,.085,.08,7,L.metal,RED);box(b,m,n,g-.2,.5,.42,.5,L.concrete,SAND);rod(b,[m,g+3.35,n],[m-.55,g+3.35,n],.04,IRON)});
  post('metal',m,n,g-.1,.075,3.6,5);wall('stone',m,n,g-.2,.5,.42,.5);
  lamp(m-.55,g+3.02,n);site.pole=P(m,n);site.flag=P(m,n,POLE-1.35)
 }
 // A small version of the roadside cloth on the crate and the wall
 // hiding it. Faces the street even in mirrored layouts.
 function aidPatch(m,n,h,w){
  pen('aid',b=>{
   const panel=(x,y,dx,dy,c,z)=>b.quad(...[[x,y],[x+dx,y],[x+dx,y+dy],[x,y+dy]].map(([u,v])=>[X(m)+u*w,h+v*w,n+z]),L.paint,c);
   panel(-.5,-.25,1,.5,0x195753,0);
   panel(-.39,-.057,.32,.114,0xffedc5,.004);
   for(const k of [-.16,.057])panel(-.287,k,.114,.103,0xffedc5,.004);
   for(const k of [.07,.19,.31])panel(k,-.16,.075,.32,0xffc557,.004)
  })
 }
 // chest with ammunition and dressings
 function chest([m,n],g=y(m,n)){
  crate(m,n,g-.04,.95,.42,.52,OLIVE);
  aidPatch(m,n+.266,g+.17,.47);
  pen('stock',b=>{for(let i=0;i<4;i++)box(b,m-.32+i*.17,n+.02,g+.38,.14,.09,.34,L.metal,i%2?0x6b6a48:0x9a8a4e);box(b,m+.33,n,g+.38,.2,.11,.26,L.paint,0x195753);box(b,m+.33,n,g+.492,.05,.004,.16,L.paint,CREAM);box(b,m+.33,n,g+.492,.16,.004,.05,L.paint,CREAM)});
  site.crate=P(m,n);site.crate.y=g
 }
 const board=(m,n,w=1.75)=>{const g=y(m,n),h=w*.371;
  pen('aid',b=>b.at(X(m),g+1.09,n,0,()=>aidSign(b,w)));
  pen('base',b=>{box(b,m,n-.03,g+1.05,w+.08,h+.08,.04,L.metal,IRON,{skip:''});for(const e of both)box(b,m+e*w*.38,n-.07,g-.2,.07,1.3+h,.07,L.woodTrim,POST)});for(const e of both)post('wood',m+e*w*.38,n-.07,g-.1,.05,1.2+h,5);site.board={...q.at(X(m),n),y:g+1.09,yaw:q.yaw,w,h}};
 // a cloth roof on poles, sagging
 function net(m0,n0,m1,n1,h,layer,color,back){
  const hi=Math.max(...[[m0,n0],[m1,n0],[m0,n1],[m1,n1]].map(([m,n])=>y(m,n))),M=(m0+m1)/2,N=(n0+n1)/2;
  const top=(i,j)=>{const a=i/6,c=j/4,e=i%6===0||j%4===0;return [m0+(m1-m0)*a,hi+h+(i===3?.16:0)-(e?.06*Math.abs(Math.sin(i*3+j*2)):0)-.3*Math.sin(Math.PI*((a*2)%1))*Math.sin(Math.PI*c)-(j===4?.18:0),n0+(n1-n0)*c]};
  pen('base',b=>{for(let i=0;i<6;i++)for(let j=0;j<4;j++)leaf(b,[top(i,j+1),top(i+1,j+1),top(i+1,j),top(i,j)],layer,(i+j)%3?color:color-0x0a0a08,back);
   for(const i of [0,3,6])for(const j of [0,4]){const k=top(i,j),g=y(k[0],k[2]);b.cyl(X(k[0]),g-.1,k[2],.045,k[1]-g+.1,6,L.woodTrim,POST)}});
  for(const i of [0,3,6])for(const j of [0,4]){const k=top(i,j);post('wood',k[0],k[2],y(k[0],k[2])-.1,.06,2,5)}
 }
 const paper=(b,m,n,h,k=0)=>{box(b,m,n,h,.24,.008,.17,L.paint,CREAM,{ry:.3+k});box(b,m+.24,n+.05,h,.07,.1,.07,L.metal,0xc9c4b4);box(b,m-.26,n-.06,h,.13,.02,.09,L.paint,0x8f2a20,{ry:-.4})};

 const site={...q,layout,flip:s<0,plan,batches,P,X,ypos:y};
 const spot=([m,n])=>P(m,n),yawOf=([a,c],[d,e])=>q.yaw+Math.atan2(X(a)-X(d),c-e);
 pole(plan.pole);telephone(plan.phone);

 if(layout==='camp'){
  bags(-4.75,3.1,-1.35,3.1,6);bags(1.35,3.1,4.75,3.1,6);bags(4.85,2.9,4.85,.3,5);
  wire(-4.85,2.9,-4.85,-3.2);wire(4.85,-2,4.85,-3.3);wire(-4.6,-3.4,4.6,-3.4);
  // the tent: a pole tent open to the street, two beds
  const tm=-2.5,tn=-1.25,w=3.2,l=3.5,[lo,hi]=under(tm,tn,w,l),E=hi+1.35,R=hi+2.75,a=tn-l/2,c=tn+l/2;
  pen('base',b=>{
   for(const e of both){
    const m=tm+e*w/2;leaf(b,[[m,E,a],[m,E,c],[tm,R,c],[tm,R,a]],L.camo,0x97946c,0x5d5c45,L.cloth);leaf(b,[[m,lo-.1,a],[m,lo-.1,c],[m,E,c],[m,E,a]],L.camo,0x8a8863,0x5d5c45,L.cloth);
    leaf(b,[[m,lo-.1,c],[m-e*.6,lo-.1,c+.06],[m-e*.5,E+(R-E)*.2,c+.03],[m,E,c]],L.camo,0x8a8863);
    for(const n of [a+.2,tn,c-.2])rod(b,[m,E,n],[m+e*.42,y(m+e*.42,n)+.02,n],.02,0xd0c29a,L.burlap)
   }
   leaf(b,[[tm+w/2,lo-.1,a],[tm-w/2,lo-.1,a],[tm-w/2,E,a],[tm+w/2,E,a]],L.camo,0x8a8863,0x5d5c45,L.cloth);tri(b,[tm+w/2,E,a],[tm-w/2,E,a],[tm,R,a],L.camo,0x8a8863,0x5d5c45);
   for(const n of [a+.1,c-.05])b.cyl(X(tm),y(tm,n)-.1,n,.05,R-y(tm,n)+.1,6,L.woodTrim,POST);rod(b,[tm,R-.05,a],[tm,R-.05,c],.06,POST,L.woodTrim);
   box(b,tm,tn-.3,R-.5,.09,.15,.09,L.glass,LIGHT,{em:.9,skip:''})
  });
  for(const e of both)wall('wood',tm+e*w/2,tn,lo-.1,.1,E-lo+.1,l);wall('wood',tm,a,lo-.1,w,E-lo+.1,.1);post('wood',tm,c-.05,y(tm,c)-.1,.06,2.6,5);post('wood',tm,a+.1,y(tm,a)-.1,.06,2.6,5);
  // solid cloth overhead keeps nobody from standing in it, but no one walks across the roof
  bunk(-3.57,-1.95,y(-3.57,-1.95),0x6e7c65,{e:1});bunk(-1.43,-1.95,y(-1.43,-1.95),0x7b6a58,{e:-1});
  stove(plan.stove);stool(1.0,-1.1);stool(2.8,-.95);
  crate(-4.25,1.3,y(-4.25,1.3)-.04,.6,.5,1,0x7b7a50);chest(plan.crate);
  pen('fine',b=>{const g=y(1.9,-1.75);box(b,1.9,-1.75,g+.42,.8,.05,.5,L.planks,0xa58258,{skip:''});for(const i of both)box(b,1.9+i*.32,-1.75,g-.05,.05,.48,.4,L.woodTrim,POST);paper(b,1.9,-1.75,g+.47);});
  board(-2.6,3.55)
 }

 if(layout==='kiosk'){
  concrete(-3.95,3.35,1.7,.05);concrete(-1.95,3.4,1.5,-.06);concrete(2.45,3.35,1.7,.04);concrete(4.2,3.4,1.5,-.05);
  bags(-4.5,1.45,-.75,1.45,6);bags(-4.75,1.3,-4.75,-.35,6);
  wire(4.95,3,4.95,-3.3);wire(2.4,-3.45,4.8,-3.45);wire(-4.9,-.7,-4.9,-3.2);
  // a low garden wall at the back, with the last metre and a half fallen down
  for(const [m,w,h] of [[-3.95,1.9,.82],[-2.05,1.9,.78],[-.15,1.8,.86]]){const [lo,hi]=under(m,-3.45,w,.4);block('stone',m,-3.45,lo-.1,w,hi-lo+h,.36,L.ashlar,0xb5aa96)}
  pen('fine',b=>{for(let i=0;i<7;i++){const h=hash(i,seed),m=1+i*.2,n=-3.5+(h-.5)*.8;box(b,m,n,y(m,n)-.05,.2+h*.16,.12+h*.1,.2,L.ashlar,0xa99e8a,{ry:h*3})}});
  // the stall
  const km=-2.65,kn=-1.35,w=2.9,d=2.1,[lo,hi]=under(km,kn,w,d),f=hi+FLOOR,green=[0x6f8f82,0x8a8368,0x7a8f9a][hash(seed,3)*3|0];
  block('stone',km,kn,lo-.2,w+.1,f-lo+.2,d+.1,L.ashlar,0xa89d88);
  block('wood',km,kn-d/2+.04,f,w,2.3,.08,L.planks,green,{skip:''});block('wood',km-w/2+.04,kn,f,.08,2.3,d-.1,L.planks,green,{skip:''});
  block('wood',km,kn+d/2-.04,f,w,.98,.08,L.planks,green,{skip:''});
  block('wood',km+w/2-.04,kn-.72,f,.08,2.3,.6,L.planks,green,{skip:''});block('wood',km+w/2-.04,kn+.79,f,.08,2.3,.42,L.planks,green,{skip:''});
  pen('base',b=>{
   for(const e of [-1,0,1])box(b,km+e*(w/2-.05),kn+d/2-.05,f+.98,.1,1.32,.1,L.woodTrim,CREAM);box(b,km,kn+d/2-.05,f+2.02,w,.28,.09,L.planks,green,{skip:''});
   box(b,km,kn+d/2+.14,f+.98,w-.1,.05,.44,L.planks,0xb37642,{skip:''});
   leaf(b,[[km-w/2-.35,f+2.3,kn+d/2+.75],[km+w/2+.35,f+2.3,kn+d/2+.75],[km+w/2+.35,f+2.55,kn-d/2-.25],[km-w/2-.35,f+2.55,kn-d/2-.25]],L.corrugated,0x7c8478,0x4c5147);
   for(let i=0;i<8;i++){const a=km-w/2-.35+i*.45,k=i%2?CREAM:0x9c3f36;leaf(b,[[a,f+2.1,kn+d/2+.76],[a+.45,f+2.1,kn+d/2+.76],[a+.45,f+2.3,kn+d/2+.75],[a,f+2.3,kn+d/2+.75]],L.cloth,k)}
   box(b,km-.2,kn+.1,f+2.05,.09,.14,.09,L.glass,LIGHT,{em:.9,skip:''})});
  wall('metal',km,kn,f+2.42,w+.3,.08,d+.4);
  for(let i=0;i<4;i++)scan('sandbag',km-1.05+i*.7,kn+.35,f+2.38-y(km-1.05+i*.7,kn+.35),Math.PI+(hash(i,seed)-.5)*.3,1.14,{range:200,tint:0xc6bea8});
  pen('fine',b=>{paper(b,km+.5,kn+d/2+.12,f+1.03,.4);for(let i=0;i<5;i++)box(b,km-1.1+i*.16,kn-d/2+.16,f+1.3,.09,.24,.09,L.glass,[0x4d6b52,0x8a6a3a][i%2]);box(b,km-.75,kn-d/2+.17,f+1.24,1.1,.04,.2,L.planks,WOOD,{skip:''})});
  chest(plan.crate,f);
  aidPatch(km+w/2-.58,kn+d/2+.01,f+.6,.78);
  // a table under a tarpaulin
  const tm=3.2,tn=-1.75,g=under(tm,tn,1,.8)[1];
  net(1.9,-2.75,4.65,-.75,2.35,L.cloth,0x6d7358,0x4d523f);
  pen('base',b=>{box(b,tm,tn,g+.72,1.05,.05,.75,L.planks,0xa58258,{skip:''});for(const i of both)for(const j of both)box(b,tm+i*.45,tn+j*.3,g-.15,.06,.88,.06,L.woodTrim,POST)});wall('wood',tm,tn,g-.1,1.05,.87,.75);
  pen('fine',b=>{paper(b,tm,tn,g+.77);for(let i=0;i<4;i++)box(b,tm-.2+i*.13,tn+.22,g+.77,.09,.004,.13,L.paint,i%2?RED:CREAM,{ry:i*.5})});
  stool(2.2,-1.75);stool(4.2,-1.75);stove(plan.stove);board(-2.95,3.95)
 }

 if(layout==='box'){
  concrete(-3.5,3.3,1.9,.06);concrete(-1.45,3.05,1.7,-.2);concrete(2.9,3.3,1.8,-.04);concrete(4.5,3.05,1.1,.5);
  wire(-4.95,2.8,-4.95,-.6);wire(2.1,-3.35,4.8,-3.35);sheets(4.95,2.7,4.95,-.7,1.95);
  // the container: a door at the end, a window cut towards the street
  const cm=-1.5,cn=-2,w=6.06,d=2.44,h=2.5,[lo,hi]=under(cm,cn,w,d),f=hi+FLOOR,col=[0x7a3f2e,0x3f5a66,0x5d6b45][hash(seed,5)*3|0],a=cm-w/2,c=cm+w/2,front=cn+d/2-.04;
  block('stone',cm,cn,lo-.2,w,f-lo+.2,d,L.planks,0x5a4a38);
  block('metal',cm,cn-d/2+.04,f,w,h,.08,L.corrugated,col,{skip:''});block('metal',a+.04,cn,f,.08,h,d-.1,L.corrugated,col,{skip:''});
  const win=[a+.95,a+2.45];
  block('metal',(a+win[0])/2,front,f,win[0]-a,h,.08,L.corrugated,col,{skip:''});block('metal',(win[1]+c)/2,front,f,c-win[1],h,.08,L.corrugated,col,{skip:''});
  block('metal',(win[0]+win[1])/2,front,f,win[1]-win[0],1.05,.08,L.corrugated,col,{skip:''});block('metal',(win[0]+win[1])/2,front,f+1.8,win[1]-win[0],h-1.8,.08,L.corrugated,col,{skip:''});
  block('metal',cm,cn,f+h,w+.04,.1,d+.04,L.corrugated,col,{skip:''});
  pen('base',b=>{
   for(const m of [a+.06,c-.06])for(const e of both)box(b,m,cn+e*(d/2-.05),f-.02,.15,h+.14,.13,L.metal,IRON);
   for(const k of [f-.02,f+h-.02])box(b,c-.03,cn,k,.1,.12,d,L.metal,IRON,{skip:''});
   leaf(b,[[win[0]-.05,f+1.62,front+.85],[win[1]+.05,f+1.62,front+.85],[win[1]+.05,f+1.86,front+.05],[win[0]-.05,f+1.86,front+.05]],L.corrugated,col,0x4c5147);
   for(const e of both)rod(b,[(win[0]+win[1])/2+e*.7,f+1.05,front+.05],[(win[0]+win[1])/2+e*.7,f+1.64,front+.82],.03,IRON);
   box(b,cm-.4,cn,f+h-.14,.7,.06,.12,L.glass,LIGHT,{em:.9,skip:''});
   // stencilled numbers and a rust stain
   box(b,c-1.5,front+.045,f+1.75,1.1,.3,.01,L.paint,CREAM);box(b,c-1.5,front+.052,f+1.83,.9,.14,.006,L.paint,col)});
  // both door leaves stand open on their hinges: the back one along the wire, the front one swung clear of the way in
  block('metal',c+.56,cn-d/2+.03,f,1.15,h-.1,.07,L.corrugated,col,{skip:''});block('metal',c+.03,cn+d/2+.56,f,.07,h-.1,1.15,L.corrugated,col,{skip:''});
  pen('base',b=>{for(const [m,x] of [[c+.35,.5]])box(b,m,cn,lo-.1,x,f-lo-.02,1.2,L.planks,WOOD)});
  if(f-y(c+.4,cn)>.12)wall('wood',c+.35,cn,lo-.1,.5,f-lo-.02,1.2);
  bunk(-2.6,cn-.83,f,0x6e7c65,{across:true,e:1});bunk(-.5,cn-.83,f,0x7b6a58,{across:true,e:1});
  chest(plan.crate,f);
  aidPatch(c-.6,front+.056,f+1.31,.74);
  // the net over the table in front of it
  net(-4.55,-.5,-.95,2.0,2.5,L.camo,0x9da179,0x5c6048);
  const tm=-2.75,tn=.75,g=under(tm,tn,1,.8)[1];pen('base',b=>{box(b,tm,tn,g+.72,1.0,.05,.72,L.planks,0xa58258,{skip:''});for(const i of both)for(const j of both)box(b,tm+i*.43,tn+j*.29,g-.15,.06,.88,.06,L.woodTrim,POST)});wall('wood',tm,tn,g-.1,1,.87,.72);
  pen('fine',b=>{paper(b,tm,tn,g+.77);box(b,tm+.1,tn-.24,g+.77,.3,.2,.16,L.metal,GREEN,{skip:''});rod(b,[tm+.2,g+.97,tn-.24],[tm+.2,g+1.6,tn-.24],.012,IRON)});
  stool(-3.75,.75);stool(-1.75,.75);stove(plan.stove);
  for(const [m,n,k] of [[4.2,-2.6,0],[4.25,-2.55,.22],[3.4,-2.85,0]])scan('old_tyre',m,n,.09+k,m*3,1.1,{range:120,rx:Math.PI/2});for(const [m,h] of [[4.2,.46],[3.4,.24]])post('dirt',m,m>4?-2.6:-2.85,y(m,-2.6)-.1,.36,h+.1,7);
  board(-2.6,3.95)
 }

 if(layout==='yard'){
  sheets(-4.9,3.25,-1.25,3.25);sheets(1.25,3.25,4.9,3.25);sheets(-4.95,-3.3,-4.95,3.1);sheets(4.95,3.1,4.95,-3.3);sheets(-4.8,-3.4,1.45,-3.4);sheets(3.15,-3.4,4.8,-3.4);
  // where a sheet is missing at the back there is only the old wall
  {const [lo,hi]=under(2.3,-3.4,1.6,.4);block('stone',2.3,-3.4,lo-.1,1.62,hi-lo+.86,.36,L.brick,0xa8806a);pen('fine',b=>{for(let i=0;i<6;i++){const h=hash(i,seed);box(b,1.7+i*.24,-3.4+(h-.5)*.1,hi+.74,.2,.07+h*.07,.3,L.brick,0x9a7560,{ry:(h-.5)*.4})}})}
  pen('base',b=>{for(const e of both){const g=y(e*1.25,3.25);box(b,e*1.25,3.25,g-.2,.16,2.95,.16,L.metal,GREEN);for(let i=0;i<4;i++)box(b,e*1.25,3.25,g+.2+i*.5,.17,.25,.17,L.paint,i%2?CREAM:RED)}});
  // the lookout on four legs, a ladder on the inside, a plank breastwork, a roof
  const [tm,tn]=plan.tower,W=1.05,[lo,hi]=under(tm,tn,2,2),F=hi+plan.floor,ladder=tn+W+.12;
  pen('base',b=>{
   for(const i of both)for(const j of both){const g=y(tm+i*.92,tn+j*.92);box(b,tm+i*.92,tn+j*.92,g-.2,.13,F+2.15-g+.2,.13,L.woodTrim,POST)}
   for(const e of both){rod(b,[tm-.92,lo+.3,tn+e*.92],[tm+.92,F-.3,tn+e*.92],.08,WOOD,L.woodTrim);rod(b,[tm+e*.92,lo+.3,tn+.92],[tm+e*.92,F-.3,tn-.92],.08,WOOD,L.woodTrim)}
   box(b,tm,tn,F-.1,W*2,.1,W*2,L.planks,WOOD,{skip:''});
   leaf(b,[[tm-1.3,F+2.0,tn+1.35],[tm+1.3,F+2.0,tn+1.35],[tm+1.3,F+2.3,tn-1.3],[tm-1.3,F+2.3,tn-1.3]],L.corrugated,0x7c8478,0x4c5147);
   for(const e of both)rod(b,[tm+e*.24,y(tm,ladder)-.05,ladder],[tm+e*.24,F+1,ladder],.055,0xedb14d,L.paint);
   for(let h=y(tm,ladder)+.32;h<F+.1;h+=.32)rod(b,[tm-.24,h,ladder],[tm+.24,h,ladder],.038,0x98988b)
  });
  for(const i of both)for(const j of both)wall('wood',tm+i*.92,tn+j*.92,lo-.1,.13,F-lo+2.1,.13);
  wall('wood',tm,tn,F-.1,W*2,.1,W*2);
  // breastwork: waist high to the street, so that he shoots over it and is seen from below
  for(const e of both)block('wood',tm+e*W,tn,F,.06,.86,W*2,L.planks,GREEN,{skip:''});block('wood',tm,tn-W,F,W*2,.86,.06,L.planks,GREEN,{skip:''});
  for(const e of both)block('wood',tm+e*(W+.38)/2,tn+W,F,W-.38,.86,.06,L.planks,GREEN,{skip:''});
  {const foot=P(tm,ladder+.62),n=new Vector3(Math.sin(q.yaw),0,Math.cos(q.yaw)),head=P(tm,tn+.45),line=P(tm,ladder+.42),rung=P(tm,ladder);head.y=F;rung.y+=.32;
   site.top=P(tm,tn);site.top.y=F;G.climbs.push(site.climb={outpost:q.id,normal:n,bottom:foot,top:head,hold:line,surface:'metal',rungs:{first:rung,step:.32,end:F+1}})}
  lamp(tm,F+1.72,tn-.6);
  // a shed of planks, open to the yard, with one bed
  const hm=3.72,hn=.95,w=2.25,d=2.7,[p,r]=under(hm,hn,w,d),f=r+FLOOR,col=0x7d7a5c;
  block('wood',hm,hn,p-.2,w,f-p+.2,d,L.planks,WOOD);block('wood',hm,hn-d/2+.04,f,w,2,.08,L.planks,col,{skip:''});block('wood',hm+w/2-.04,hn,f,.08,2,d-.1,L.planks,col,{skip:''});block('wood',hm,hn+d/2-.04,f,w,2,.08,L.planks,col,{skip:''});
  pen('base',b=>{leaf(b,[[hm-w/2-.35,f+2.25,hn+d/2+.12],[hm+w/2+.02,f+1.95,hn+d/2+.12],[hm+w/2+.02,f+1.95,hn-d/2-.15],[hm-w/2-.35,f+2.25,hn-d/2-.15]],L.corrugated,0x8a7a68,0x4c5147);
   for(const e of both)box(b,hm-w/2+.06,hn+e*(d/2-.06),f,.1,2.2,.1,L.woodTrim,POST);box(b,hm-.3,hn+.1,f+1.85,.09,.14,.09,L.glass,LIGHT,{em:.9,skip:''})});
  aidPatch(hm-.54,hn+d/2+.01,f+1.28,.78);
  bunk(4.42,1.3,f,0x6e7c65,{e:-1});chest(plan.crate,f);
  stove(plan.stove);stool(-.25,-1.75);stool(-.1,-.25);crate(1.15,-2.75,y(1.15,-2.75)-.04,.7,.5,.5,0x7b7a50,.2);
  board(-2.9,3.85)
 }

 // ---- who stands where.
 site.men=plan.men.map((a,i)=>{
  const from=a.at||a.seat,o={i,type:a.type,pos:spot(from),yaw:yawOf(from,a.look),walk:(a.walk||[]).map(spot),up:!!a.up,clip:a.clip,seat:!!a.seat};
  if(a.up)o.pos.y=site.top.y;
  if(a.bunk){o.bunk=spot(a.bunk);o.bed=yawOf(a.bunk,a.bed)}
  return o
 });
 picketRounds(site);
 site.keep=plan.keep.map((a,i)=>({pos:spot(a),yaw:yawOf(a,plan.keep[1-i])}));site.help=plan.help.map(a=>({pos:spot(a),yaw:yawOf(a,[a[0],14])}));
 site.front=plan.front.map(spot);site.quiet=plan.quiet.map(spot);
 site.inside=(x,z,k=.25)=>{const [m,n]=q.local(x,z);return Math.abs(m)<5+k&&n>-3.55-k&&n<3.5+k};
 return site
}
