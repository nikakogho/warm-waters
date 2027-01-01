// Convert only the street wall of this two-storey survey shell. Keep the
// original roof and five return walls, including the scenic rear wing.
import {L} from '../world/textures.js';
import {Batch} from '../world/batch.js';
import {gateBarrier} from './gate-nav.js';
import {showroomSite} from './showroom-site.js';

export const isShowroom=(seed,poly)=>seed===19223&&poly[0][0]===-1426.8&&poly[0][1]===-1490.2;
const doors=[{m:-6,key:'sold'},{m:0,key:'service'}];
const part=d=>'metal#door-showroom-'+d.key;
const W=4.5,H=3.75;
const ivory=0xede4d3,ink=0x213437,brass=0xb8884a,oak=0x936347,slate=0x576665,glow=0xffe4ad;

export function buildShowroom(B,C,u){
 const site=u.showroom=showroomSite();
 const {at,x,y,z,yaw}=site;
 const old=u.navWhere,c=Math.cos(yaw),s=Math.sin(yaw);
 u.navWhere=(a,b)=>{
  if(Math.abs(a-x)<40&&Math.abs(b-z)<40){
   const m=c*(a-x)-s*(b-z),o=s*(a-x)+c*(b-z);
   if(m>-14&&m<10&&o>=-33&&o<=-16)return true
  }
  return old(a,b)
 };
 u.prepShowroom=physics=>{for(const d of doors)physics.setPart(part(d),false)};
 const point=(m,h,o)=>at(m,o,h).toArray();
 const box=(m,h,o,w,r,d,t,layer=L.paint,em=0)=>B.box(m,h,o,w,r,d,layer,t,{skip:'',em,ao:.78});
 function solid(m,h,o,w,r,d,t,layer,surface='stone'){
  const p=at(m,o,h);
  C.box(surface,p.x,p.y,p.z,w,r,d,yaw);
  if(t!==null)box(m,h,o,w,r,d,t,layer)
 }
 B.at(x,y,z,yaw,()=>{
  solid(-2,-.35,-25,24.35,.35,16,0xd8d3c7,L.pavers);
  // A graded apron meets the original ground without shifting the kerb.
  for(let m=-14;m<10;m++){
   const edge=k=>{const p=at(k,-15.5);return [k,u.ground(p.x,p.z)-y-.004,-15.5]};
   const corners=[edge(m),edge(m+1),[m+1,0,-17],[m,0,-17]];
   C.quad('stone',...corners.map(v=>point(...v)));
   B.quad(...corners,L.concrete,0xc1c5bc)
  }
  // Pale interior reveals, oak skirting and bronze vertical joints.
  for(const m of [-14.04,10.04])solid(m,-.15,-25.05,.18,6.55,16.2,ivory,L.plaster);
  solid(-2,-.15,-33.04,24,.18+6.4,.16,ivory,L.plaster);
  box(-2,6.35,-25,24,.09,16,0xd5d3ca);
  for(const side of [-1,1]){
   box(-2+11.9*side,0,-25,.1,.18,15.95,oak,L.woodTrim);
   for(let o=-18;o>=-32;o-=2)box(-2+11.91*side,0,o,.062,6.34,.055,brass,L.metal)
  }
  for(let m=-12;m<=8;m+=4){
   box(m,6.12,-25,.24,.23,16,ink,L.metal);
   for(const o of [-20,-25,-30])box(m,6.07,o,.15,.055,3.65,glow,L.metal,.95)
  }
  // Entrance from the footway, two wide rolling doors and a picture window.
  solid(-2,3.75,-16.87,25.8,2.93,.36,ink,L.metal);
  for(const [m,w] of [[-13.47,2.4],[-9,.5],[-3,1.48],[2.59,.68],[10.29,1.06]]){
   solid(m,-.2,-16.93,w,3.95,.34,ink,L.metal);
   box(m,0,-16.74,.065,3.73,.06,brass,L.metal)
  }
  solid(-9.48,-.15,-16.96,.58,3.9,.3,ink,L.metal);
  solid(6.33,-.15,-16.9,6.86,.52,.32,slate,L.concrete);
  solid(6.33,.37,-16.92,6.86,3.38,.04,null,null,'glass#showroom-window');
  for(let m=3;m<=9.76;m+=1.68){
   box(m,.36,-16.92,.09,3.39,.18,ink,L.metal);
   box(m+.07,.4,-16.81,.027,3.26,.03,0x87abb0,L.metal,.26)
  }
  box(6.34,3.03,-16.92,6.82,.075,.16,ink,L.metal);
  box(-1.92,4.14,-16.55,25.58,1.95,.3,0x163634,L.metal);
  for(const h of [4.11,6.09])box(-1.92,h,-16.36,25.58,.08,.1,brass,L.metal);
  for(let m=-14.6;m<=10.7;m+=.3)box(m,6.2,-16.6,.1,.43,.2,slate,L.metal);
  box(-2,3.86,-16.03,25.65,.24,1.97,ink,L.metal);
  box(-2,3.81,-15.2,25,.055,.08,glow,L.metal,.9);
  for(const d of doors){
   solid(d.m,-.08,-17,W,H+.08,.16,null,null,part(d));
   for(const a of [-1,1]){
    box(d.m+a*2.24,0,-16.8,.09,H,.21,brass,L.metal);
    box(d.m+a*1.62,.006,-24,.073,.007,13.5,d.m?brass:0x206b79)
   }
   box(d.m,3.71,-17.3,W+.19,.43,.57,slate,L.metal);
   box(d.m,.006,-18,3.23,.008,.08,d.m?brass:0x206b79)
  }
  // A returns desk screens the guard from the two departure lanes.
  solid(-8.4,0,-27.2,.17,2.86,5.6,oak,L.planks,'wood');
  box(-8.4,2.86,-27.2,.22,.055,5.63,brass,L.metal);
  for(let o=-24.5;o>=-29.98;o-=.18)box(-8.29,0,o,.07,2.85,.06,oak,L.woodTrim);
  solid(-10,0,-22,2,1,.8,null,null,'wood');
  solid(7,0,-30,2,1.48,4.6,null,null,'metal');
  for(const [m,o] of [[5,-22],[6,-26]])solid(m,0,o,.65,1.1,.65,null,null,'metal');
  gallery()
 });
 function gallery(){
  const top=3.15;
  solid(1.95,top-.22,-31.45,15.92,.22,3.1,ivory,L.concrete);
  solid(8.97,top-.22,-28.85,1.94,.22,2.14,ivory,L.concrete);
  const rail=(a,b)=>{
   const v=(p,h)=>[p[0],p[1]+h,p[2]];
   const p=[v(a,.42),v(b,.42),v(b,1.02),v(a,1.02)];
   C.quad('metal',...p.map(v=>point(...v)));
   for(const h of [.47,1.04])B.beam(v(a,h),v(b,h),.065,.055,L.metal,h===1.04?brass:ink);
   const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.84);
   for(let i=0;i<=n;i++)box(...a.map((v,j)=>v+(b[j]-v)*i/n),.045,1.04,.045,ink,L.metal)
  };
  const end=-27.8,start=-19.2;
  C.quad('wood',point(8,0,start),point(9.92,0,start),point(9.92,top,end),point(8,top,end));
  for(let i=0;i<21;i++){
   const t=i/21;
   box(8.96,top*t-.075,start+(end-start)*(t+.5/21),1.92,.225,.416,oak,L.planks)
  }
  rail([8,0,start],[8,top,end]);
  rail([8,top,end],[8,top,-29.9]);
  rail([-6,top,-29.9],[8,top,-29.9]);
  rail([-6,top,-32.9],[-6,top,-29.9])
 }
}

function shutter(g,site,d){
 const batch=new Batch({chunk:0,name:'showroom-'+d.key});
 batch.at(site.x,site.y,site.z,site.yaw,()=>{
  batch.box(d.m,0,-17,W,H,.13,L.corrugated,slate,{skip:''});
  for(const a of [-1,1]){
   for(let i=1;i<15;i++)batch.box(d.m,i*.25,-17+.071*a,W,.027,.03,L.metal,ink);
   for(const h of [.13,2.1])batch.box(d.m,h,-17+.081*a,W,.085,.03,L.metal,d.m?brass:0x267584);
   for(let m=-1.6;m<2;m+=.8){
    batch.box(d.m+m,1.33,-17+.087*a,.65,.39,.04,L.metal,ink);
    batch.box(d.m+m,1.37,-17+.113*a,.56,.3,.035,L.glass,0x94abb2)
   }
  }
 });
 const mesh=batch.build(g.scene,g.world.materials,{shadow:true})[0];
 return mesh
}

export function showroomShell(g,site,s){
 const leaves=doors.map(d=>({d,barrier:gateBarrier(g,part(d),site.at(d.m,-17),site.yaw,W)}));
 function blocked(leaf){
  const near=(p,r)=>{
   if(!p||Math.abs(p.y-site.y)>4)return false;
   const [m,o]=site.local(p);
   return Math.abs(m-leaf.d.m)<W/2+r&&Math.abs(o+17)<r+.2
  };
  return near(g.player.pos,.48)||leaf.barrier.occupied()||
   g.vehicles?.cars?.some(k=>near(k.body?.pos,k.body?.kit?.extents?.[1]??2.75))
 }
 function move(leaf,amount){
  const opened=amount===1;
  if(leaf.open!==opened){leaf.open=opened;leaf.barrier.set(!opened)}
  leaf.amount=amount;
  if(leaf.mesh){
   leaf.mesh.visible=!opened;
   leaf.mesh.scale.y=Math.max(.002,1-amount);
   leaf.mesh.position.y=(site.y+H)*amount;
   leaf.mesh.updateMatrix()
  }
 }
 function restore(){
  for(const leaf of leaves){
   leaf.open=undefined;
   leaf.request=!!(s.alarm||s[leaf.d.key]||blocked(leaf));
   move(leaf,leaf.request?1:0)
  }
 }
 function update(dt){
  for(const leaf of leaves){
   leaf.request||=!!(s.alarm||s[leaf.d.key]);
   const before=leaf.amount;
   if(leaf.request&&before<1)move(leaf,Math.min(1,before+dt*1.16));
   if(!leaf.mesh&&!leaf.open&&g.scene&&g.world.materials&&g.player.pos.distanceToSquared(site.entry)<260**2){
    leaf.mesh=shutter(g,site,leaf.d);move(leaf,leaf.amount)
   }
  }
 }
 function dispose(){
  for(const leaf of leaves){
   leaf.barrier.set(false);
   leaf.mesh?.removeFromParent();leaf.mesh?.geometry.dispose()
  }
 }
 restore();
 return {update,restore,dispose}
}
