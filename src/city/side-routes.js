// Three ways on foot beside the avenue between the baths and Freedom Square: a yard and a covered passage behind the
// first houses, and two runs of roofs with real stairs at both ends. Every stair is a plain slope for the body and the
// navigation, so soldiers can use the routes as well. Rails are solid from .55 to .86 m only: one sees and shoots past them.
// The houses are the generated footprints (world/frontage-data.js); roof heights are read from them, never typed in.
import {L} from '../world/textures.js';
import {inside} from '../world/geo.js';

const WOOD=0x9a6b45,DARK=0x4c3a30,CREAM=0xf0dfc0,BRICK=0xc99a7c,IRON=0x4a4f50;
const TREAD=.29,RAIL=[.55,.86];

// ---- the passage through house 362: frontage.js leaves these pieces of its ground floor open.
// first: x of the first corner (ids repeat in the survey); edges: wall number -> [from, to] along it
const OPEN=[{seed:362,first:-502.9,edges:{0:[0,1],7:[8/11,9/11]}}];
export const wallOpenings=(seed,poly)=>OPEN.find(o=>o.seed===seed&&o.first===poly[0][0])?.edges;
// the lintel sits on a storey line, at least 2.6 m above the ground
export const lintel=(top,ground)=>top-3.2*Math.floor((top-ground-2.6)/3.2);

// ---- where one walks, both ways. x, z only: the height is whatever carries him there.
export const PATHS={
 yard:[[-487.3,-226],[-488,-232],[-490.5,-238.2],[-495.6,-238.7],[-503.2,-237.05],[-515.9,-236.4],[-517.5,-240.1],[-518.6,-241.2],[-525,-239.2],[-533,-237.3],[-537.2,-237.6],[-539,-241],[-542,-248],[-545.6,-254.4],[-551,-258.9],[-556.5,-259.6],[-565.4,-259.8]],
 stairs:[[-622.5,-287.2],[-626,-285.9],[-637.6,-281.55],[-639.2,-283.6],[-636.4,-289.5],[-634.3,-296.4],[-635.1,-302.4],[-636.6,-308],[-637.1,-314.4],[-644.3,-313.4],[-645.4,-317.5],[-644.6,-322],[-646.2,-323.9],[-651.6,-322.9],[-656,-324.5],[-664.3,-324.4],[-670.6,-324],[-670.9,-317.2],[-684,-317],[-692.8,-315.4]],
 roofs:[[-634,-376],[-640,-375.8],[-646,-375],[-656,-368.9]]
};

// a line on the ground with its own axes: u along it, v to its right hand when looking down on x east, z south
export function frame(ax,az,bx,bz){
 const l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l,ry=Math.atan2(-dz,dx);
 return {l,ry,at:(u,v=0)=>[ax+dx*u-dz*v,az+dz*u+dx*v],ax,az}
}

export function kit(B,C){
 // everything below takes u, v in a frame and y in the world
 const local=(F,fn)=>B.at(F.ax,0,F.az,F.ry,fn);
 const at3=(F,u,y,v)=>{const [x,z]=F.at(u,v);return [x,y,z]};
 const K={
  box(F,u,v,y,su,h,sv,layer,color,o){local(F,()=>B.box(u,y,v,su,h,sv,layer,color,o))},
  solid(F,u,v,y,su,h,sv,layer,color,surface='wood',o){K.box(F,u,v,y,su,h,sv,layer,color,o);const [x,z]=F.at(u,v);C.box(surface,x,y,z,su,h,sv,F.ry)},
  beam(F,a,b,w,h,layer,color){local(F,()=>B.beam(a,b,w,h,layer,color))},
  // a rail between two points at floor height
  rail(F,[u,y,v],[U,Y,V],color){
   const l=Math.hypot(U-u,V-v),n=Math.max(1,Math.round(l/1.25)),mid=(RAIL[0]+RAIL[1])/2;
   C.quad('wood',at3(F,u,y+RAIL[0],v),at3(F,U,Y+RAIL[0],V),at3(F,U,Y+RAIL[1],V),at3(F,u,y+RAIL[1],v));
   K.beam(F,[u,y+mid,v],[U,Y+mid,V],.045,RAIL[1]-RAIL[0],L.planks,color);
   B.with(1,()=>{
    K.beam(F,[u,y+1,v],[U,Y+1,V],.075,.06,L.woodTrim,color);
    for(let i=0;i<=n;i++){const t=i/n;K.box(F,u+(U-u)*t,v+(V-v)*t,y+(Y-y)*t-.12,.075,1.12,.075,L.woodTrim,color)}
   })
  },
  // level or slightly sloping boards from u0 to u1; rails: any of 'u0','u1','v0','v1'
  deck(F,u0,u1,v0,v1,y0,y1=y0,{rails=[],color=WOOD,rail=color}={}){
   C.quad('wood',at3(F,u0,y0,v1),at3(F,u1,y1,v1),at3(F,u1,y1,v0),at3(F,u0,y0,v0));
   local(F,()=>{
    B.quad([u0,y0,v1],[u1,y1,v1],[u1,y1,v0],[u0,y0,v0],L.planks,color);
    B.quad([u0,y0-.1,v0],[u1,y1-.1,v0],[u1,y1-.1,v1],[u0,y0-.1,v1],L.planks,DARK);
    for(const v of [v0,v1])B.beam([u0,y0-.07,v],[u1,y1-.07,v],.08,.16,L.woodTrim,DARK);
    for(const [u,y] of [[u0,y0],[u1,y1]])B.beam([u,y-.07,v0],[u,y-.07,v1],.08,.16,L.woodTrim,DARK)
   });
   for(const r of rails)K.rail(F,...({u0:[[u0,y0,v0],[u0,y0,v1]],u1:[[u1,y1,v0],[u1,y1,v1]],v0:[[u0,y0,v0],[u1,y1,v0]],v1:[[u0,y0,v1],[u1,y1,v1]]})[r],rail)
  },
  // stairs from u0,y0 to u1,y1, centred on v
  flight(F,u0,y0,u1,y1,v,w,{rails=[-1,1],color=WOOD,rail=color,stone=false}={}){
   const rise=y1-y0,run=u1-u0,n=Math.max(2,Math.round(Math.abs(rise)/.185)),h=w/2;
   C.quad(stone?'stone':'wood',at3(F,u0,y0,v+h),at3(F,u1,y1,v+h),at3(F,u1,y1,v-h),at3(F,u0,y0,v-h));
   local(F,()=>{
    const low=.17;
    B.quad([u0,y0-low,v+h],[u1,y1-low,v+h],[u1,y1-low,v-h],[u0,y0-low,v-h],L.planks,DARK);
    B.quad([u0,y0-low,v-h],[u1,y1-low,v-h],[u1,y1-low,v+h],[u0,y0-low,v+h],L.planks,DARK);
    for(const s of [-1,1])B.beam([u0,y0-.1,v+s*h],[u1,y1-.1,v+s*h],.07,.3,stone?L.ashlar:L.woodTrim,stone?0xcdbb9d:DARK);
    B.with(1,()=>{for(let i=0;i<n;i++)B.box(u0+run*(i+.5)/n,y0+rise*(i+.5)/n-.16,v,Math.abs(run)/n+.03,.16,w,stone?L.ashlar:L.planks,stone?0xe0d0b4:color)})
   });
   for(const s of rails)K.rail(F,[u0,y0,v+s*h],[u1,y1,v+s*h],rail)
  },
  post(F,u,v,y0,y1,color=DARK){K.solid(F,u,v,y0,.14,y1-y0,.14,L.woodTrim,color)},
  // a staircase tower: n flights up and back. It starts at u=0 on the ground and climbs towards +u first, in the lane
  // on side s. out: the side of the top landing that is open.
  tower(F,{y0,y1,n,run,w=1.5,land=1.4,s=1,out,color,rail}){
   const lane=k=>(k%2?-s:s)*(w/2+.05),side=w+.1,h=(y1-y0)/n;
   for(let k=0;k<n;k++){
    const a=k%2?run:0,b=run-a,y=y0+h*k,up=k%2?-1:1,top=k===n-1,v=lane(k);
    K.flight(F,a,y,b,y+h,v,w,{color,rail});
    const u0=Math.min(b,b+up*land),u1=Math.max(b,b+up*land),end=up>0?'u1':'u0';
    K.deck(F,u0,u1,-side,side,y+h,y+h,{color,rail,rails:[end,'v0','v1'].filter(q=>!(top&&q===out))});
    // the other lane of the top landing leads nowhere
    if(top)K.rail(F,[b,y+h,-v-w/2],[b,y+h,-v+w/2],rail);
    for(const q of [-1,1])K.post(F,b+up*(land-.07),q*(side-.07),y0-.5,y+h)
   }
   B.with(1,()=>{for(const v of [-side+.07,side-.07])K.beam(F,[0,y0+.2,v],[run,y0+h-.3,v],.09,.09,L.woodTrim,DARK)})
  }
 };
 return K
}

// ---- things that make a yard a yard
export function decor(B,C,G,u){
 const scan=G.scan||{put(){}},H=u.ground;   // headless probes have no scans
 const lamp=(x,y,z)=>(G.lampsLit??=[]).push([x,y+.3,z]);   // shares the four street lights that follow the player
 const U=[0,1,0],up=[U,U,U,U];
 const cut=fn=>{const k=B.kind;B.kind='cutout';fn();B.kind=k};
 const D={lamp,
  // washing from a to b, both [x,y,z]
  laundry(a,b,n,seed=0){
   const cloths=[0xeee6d6,0x7d95ad,0xc4654a,0xf4ecd8,0x8ba27c,0xd0a89a,0x596c86],l=Math.hypot(b[0]-a[0],b[2]-a[2]),sag=l*.035;
   const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t];
   B.with(1,()=>{
    for(let i=0;i<8;i++)B.beam(p(i/8),p((i+1)/8),.02,.02,L.metal,IRON);
    for(let i=0;i<n;i++){
     const k=(i*7+seed)%7,t=(i+.65)/(n+.3),w=(.5+(k%3)*.16)/l,A=p(t-w/2),E=p(t+w/2),h=.62+(k%4)*.2;
     const d=q=>[q[0]+.05,q[1]-h,q[2]+.07];
     B.quad(d(A),d(E),E,A,L.cloth,cloths[k]);B.quad(d(E),d(A),A,E,L.cloth,cloths[k])
    }
   })
  },
  // climbing plants on a wall from [x,z] to [x,z]
  ivy([x,z],[X,Z],y,h,color=0xb9c58e){
   const l=Math.hypot(X-x,Z-z),n=Math.max(2,Math.round(l/.8)),nx=-(Z-z)/l,nz=(X-x)/l;
   B.with(1,()=>cut(()=>{for(let i=0;i<n;i++)for(let j=0;j<2;j++){
    const c=(i+.5+(j-.5)*.3)/n,w=.72/l,t=h*(j?.5:.62+.38*Math.sin(i*2.4+x)**2),o=.05+j*.07+(i%2)*.03,lean=Math.sin(i*1.7+j)*.35/l;
    const p=(k,q)=>[x+(X-x)*k+nx*o,q,z+(Z-z)*k+nz*o],q=[p(c-w,y),p(c+w,y),p(c+w*.6+lean,y+t),p(c-w*.6+lean,y+t)];
    B.card(...q,L.ivy,color,{ao:[.75,.75,1.1,1.1]})
   }}))
  },
  // trodden ground or slabs instead of lawn, in a frame; whatever reaches under a house is out of sight
  floor(F,u0,u1,v0,v1,layer,color){
   const n=Math.ceil((u1-u0)/2),m=Math.ceil((v1-v0)/2),p=(i,j)=>{const [x,z]=F.at(u0+(u1-u0)*i/n,v0+(v1-v0)*j/m);return [x,H(x,z)+.016,z]};
   for(let i=0;i<n;i++)for(let j=0;j<m;j++)B.quad(p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j),layer,color)
  },
  // boards laid over the tiles where people walk
  boards(y,...path){
   for(let i=1;i<path.length;i++){const F=frame(...path[i-1],...path[i]);B.at(F.ax,y,F.az,F.ry,()=>{
    B.quad([0,.035,.5],[F.l,.035,.5],[F.l,.035,-.5],[0,.035,-.5],L.planks,0x9c7c58);
    B.with(1,()=>{for(const v of [-.5,.5])B.box(F.l/2,0,v,F.l,.045,.05,L.woodTrim,DARK);for(let u=.6;u<F.l;u+=1.8)B.box(u,.03,0,.09,.03,1.1,L.woodTrim,DARK)})})}
  },
  // a low wall along the street edges of a roof: a man on his knees is out of sight
  parapet({poly,top}){
   for(let i=0;i<poly.length;i++){
    const F=frame(...poly[i],...poly[(i+1)%poly.length]),mid=F.at(F.l/2);
    if(F.l<3||u.distance(...mid)>16.6)continue;
    // clockwise footprints: the roof is on the v- side of every wall
    const s=inside(poly,...F.at(F.l/2,.4))?1:-1,[x,z]=F.at(F.l/2,s*.16);
    B.at(F.ax,top,F.az,F.ry,()=>{B.box(F.l/2,-.04,s*.16,F.l,.74,.26,L.plasterWorn,0xd9c5a2);B.box(F.l/2,.7,s*.16,F.l+.04,.08,.36,L.ashlar,0xd8c8aa,{skip:''})});C.box('plaster',x,top,z,F.l,.78,.26,F.ry)
   }
  },
  plants(list){B.with(1,()=>cut(()=>{for(const [x,z,s=1] of list)for(let k=0;k<3;k++){const a=k*1.05+x,dx=Math.cos(a)*.5*s,dz=Math.sin(a)*.5*s,y=H(x,z)-.05;B.card([x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+.62*s,z+dz],[x-dx,y+.62*s,z-dz],k%2?L.weeds:L.flowers,0xc6cf9c,{nrm:up,wind:[0,0,.35,.35]})}}))},
  put(id,x,z,ry=0,s=1,y=H(x,z)){scan.put(id,x,y,z,ry,s,{range:75})},
  // crates two high: something to crouch behind
  cover(x,z,ry=0,y=H(x,z)){
   const c=Math.cos(ry),q=Math.sin(ry);
   for(const [d,h,t] of [[-.6,0,.04],[.6,0,-.03],[-.52,.455,-.05],[.66,.455,.07]])scan.put('wooden_crate_02',x+c*d,y+h,z-q*d,ry+Math.PI/2+t,1,{range:75});
   scan.put('wooden_crate_01',x+c*1.75,y,z-q*1.75,ry+.4,1.1,{range:75});C.box('wood',x,y-.1,z,2.4,1,.62,ry)
  },
  chimney(x,z,y,h=1.7,ry=.1){
   B.box(x,y-.05,z,.95,h,.62,L.brick,BRICK,{ry});B.box(x,y+h-.05,z,1.12,.12,.8,L.ashlar,0xd3c3a5,{ry,skip:''});C.box('brick',x,y,z,.95,h,.62,ry);
   B.with(1,()=>{for(const s of [-1,1])B.cyl(x+Math.cos(ry)*.24*s,y+h+.06,z-Math.sin(ry)*.24*s,.12,.36,8,L.terracotta,0xb8694a)})
  },
  tank(x,z,y){
   B.cyl(x,y+.28,z,.72,1.35,12,L.metalWorn,0x9fb0ae);B.box(x,y-.02,z,1.3,.3,1.3,L.beam,DARK);C.cyl('metal',x,y,z,.72,1.63,8);
   B.with(1,()=>{for(const h of [.6,1.2])B.cyl(x,y+h,z,.745,.05,12,L.metal,IRON);B.beam([x+.7,y+.4,z],[x+1.5,y+.05,z],.05,.05,L.metal,IRON)})
  },
  // the way out of the attic: a shed with a door that has not opened for years
  hatch(x,z,y,ry=0,color=0x7a8f86){
   B.box(x,y-.03,z,2.1,1.95,1.7,L.plasterWorn,0xe0cba6,{ry});C.box('plaster',x,y,z,2.1,1.95,1.7,ry);
   B.at(x,y,z,ry,()=>{B.quad([-1.25,1.86,1.1],[1.25,1.86,1.1],[1.25,2.32,-1.1],[-1.25,2.32,-1.1],L.tin,0x9c6a55);B.quad([-1.25,1.84,-1.1],[1.25,1.84,-1.1],[1.25,1.84,1.1],[-1.25,1.84,1.1],L.planks,DARK);
    B.tri([-1.05,1.9,.85],[-1.05,1.9,-.85],[-1.05,2.27,-.85],L.planks,WOOD);B.tri([1.05,1.9,-.85],[1.05,1.9,.85],[1.05,2.27,-.85],L.planks,WOOD);B.quad([1.05,1.9,-.85],[-1.05,1.9,-.85],[-1.05,2.27,-.85],[1.05,2.27,-.85],L.planks,WOOD);
    B.box(0,0,.86,.95,1.78,.07,L.planks,color);B.with(1,()=>{for(const s of [-1,1])B.box(s*.52,0,.88,.1,1.86,.1,L.woodTrim,CREAM);B.box(0,1.78,.88,1.14,.1,.1,L.woodTrim,CREAM);B.box(.32,.85,.92,.05,.16,.05,L.metal,IRON)})})
  },
  aerial(x,z,y,h=2.6,ry=.4){B.with(1,()=>B.at(x,y,z,ry,()=>{B.beam([0,0,0],[0,h,0],.045,.045,L.metal,IRON);B.beam([-.6,h-.2,0],[.6,h-.2,0],.03,.03,L.metal,0xb9bdb8);for(let i=-3;i<=3;i++)B.beam([i*.18,h-.2,-.34+Math.abs(i)*.03],[i*.18,h-.2,.34-Math.abs(i)*.03],.02,.02,L.metal,0xb9bdb8)}))},
  // a wooden gallery on the wall from a to b ([x,z]), outside on the right hand
  gallery(a,b,y,color,depth=1.15){
   const F=frame(...a,...b),n=Math.max(2,Math.round(F.l/2.3));
   B.at(F.ax,0,F.az,F.ry,()=>{
    B.box(F.l/2,y-.16,depth/2,F.l,.16,depth,L.planks,DARK,{skip:''});B.box(F.l/2,y+2.5,depth/2+.1,F.l+.2,.1,depth+.35,L.tin,0x96604c,{skip:''});
    B.with(1,()=>{
     for(let i=0;i<=n;i++){const u=.06+(F.l-.12)*i/n;B.box(u,y,depth-.06,.11,2.5,.11,L.woodTrim,color);B.beam([u,y-.75,.03],[u,y-.12,depth-.1],.09,.09,L.woodTrim,DARK);
      if(i<n){const w=(F.l-.12)/n,m=u+w/2;B.beam([u,y+2,depth-.06],[u+.45,y+2.45,depth-.06],.07,.07,L.woodTrim,color);B.beam([u+w,y+2,depth-.06],[u+w-.45,y+2.45,depth-.06],.07,.07,L.woodTrim,color);
       cut(()=>{for(const f of [0,1]){const q=[[m-w/2,y+.1,depth-.05],[m+w/2,y+.1,depth-.05],[m+w/2,y+.92,depth-.05],[m-w/2,y+.92,depth-.05]];B.card(...(f?[q[1],q[0],q[3],q[2]]:q),L.lattice,color)}})}}
     B.box(F.l/2,y+.93,depth-.05,F.l,.08,.12,L.woodTrim,CREAM);
     for(let i=0;i<n;i++)if(i%2===0)B.box(.06+(F.l-.12)*(i+.5)/n,y,.05,.9,2.1,.09,L.shutter,color)
    })
   })
  },
  // a wall between a and b with an arched way through. side: +1 when the street is on the v+ side of a>b
  gate(a,b,{open=2.3,mid=.5,h=3.5,t=.42,color=0x2c7771,side=1,stripes=1,brick=BRICK}={}){
   const F=frame(...a,...b),m=F.l*mid,g=[0,.25,.5,.75,1].map(k=>H(...F.at(F.l*k))),y=Math.min(...g)-.4,Y=H(...F.at(m)),top=Y+h,clear=Y+2.75,s=side;
   const wall=(u0,u1,lo,hi)=>{if(u1-u0<.05)return;const [x,z]=F.at((u0+u1)/2);B.at(F.ax,0,F.az,F.ry,()=>B.box((u0+u1)/2,lo,0,u1-u0,hi-lo,t,L.brick,brick,{skip:lo>Y?'':'b'}));C.box('brick',x,lo,z,u1-u0,hi-lo,t,F.ry)};
   {const [x,z]=F.at(m-open/2-.45,s*(t/2+.6));lamp(x,clear-.45,z)}
   wall(0,m-open/2,y,top);wall(m+open/2,F.l,y,top);wall(m-open/2,m+open/2,clear,top);
   B.at(F.ax,0,F.az,F.ry,()=>{
    B.box(F.l/2,top,0,F.l+.04,.12,t+.22,L.ashlar,0xdccbad,{skip:''});
    for(const q of [-1,1])B.quad([0,top+.1,q*(t/2+.24)],[F.l,top+.1,q*(t/2+.24)],[F.l,top+.42,0],[0,top+.42,0],L.terracotta,0xc0714d),B.quad([F.l,top+.1,q*(t/2+.24)],[0,top+.1,q*(t/2+.24)],[0,top+.42,0],[F.l,top+.42,0],L.terracotta,0xc0714d);
    B.with(1,()=>{
     // the arch: stones on both faces, and the corners under the lintel filled in
     for(const q of [-1,1]){
      const z=q*(t/2+.03),r=open/2,arc=k=>{const e=Math.PI*k/10;return [m-Math.cos(e)*r,clear-.55+Math.sin(e)*.55]};
      for(let k=0;k<10;k++){const [x0,y0]=arc(k),[x1,y1]=arc(k+1);B.beam([x0,y0,z],[x1,y1,z],.1,.2,L.ashlar,k%2?0xe9dabd:0xd8c4a0);
       const P=[[x0,y0,z*.9],[x1,y1,z*.9],[x1,clear+.02,z*.9],[x0,clear+.02,z*.9]];B.quad(...P,L.brick,brick);B.quad(P[1],P[0],P[3],P[2],L.brick,brick)}
      for(const e of [-1,1])B.box(m+e*(r+.09),Y-.3,z,.2,2.5,.1,L.ashlar,0xe2d2b4)
     }
     // leaves folded back against the wall inside, a lamp and the striped rug that marks all these ways
     for(const e of [-1,1])B.box(m+e*(open/2+.5),Y+.06,-s*(t/2+.07),.98,2.1,.06,L.planks,color);
     const z=s*(t/2+.05);
     B.box(m,clear+.12,z,1.25,.62,.03,L.cloth,0x9c3a2c);for(let i=0;i<=stripes;i++)B.box(m,clear+.18+i*.5/(stripes+1),z+s*.02,1.25,.07,.02,L.cloth,CREAM);
     B.beam([m-open/2-.45,clear-.2,s*t/2],[m-open/2-.45,clear-.2,s*(t/2+.42)],.04,.04,L.metal,IRON);
     B.box(m-open/2-.45,clear-.62,s*(t/2+.4),.2,.34,.2,L.glass,0xffd58a,{em:.95,skip:''});B.box(m-open/2-.45,clear-.28,s*(t/2+.4),.27,.06,.27,L.metal,IRON,{skip:''})
    })
   })
  },
  // paving that follows the ground along a path
  paving(path,w,layer=L.cobble,color=0xd8c6a6){
   for(let i=1;i<path.length;i++){
    const F=frame(...path[i-1],...path[i]),n=Math.max(1,Math.round(F.l/1.8)),e=i<path.length-1?w*.35:0,p=(u,v)=>{const [x,z]=F.at(u,v);return [x,H(x,z)+.03+i*.0015,z]};
    for(let k=0;k<n;k++){const a=k/n*(F.l+e),b=(k+1)/n*(F.l+e);for(const [l,r] of [[-w/2,0],[0,w/2]])B.quad(p(a,r),p(b,r),p(b,l),p(a,l),layer,color)}
   }
  }
 };
 return D
}

// ---- 1. The yard behind 92 m: gate, galleries, a covered passage under house 362, the lane along the old wall, the garden.
function yard(K,D,B,C,u,house){
 const H=u.ground,green=0x2f7a68;
 D.paving(PATHS.yard.slice(0,4),2.6);D.paving(PATHS.yard.slice(6,10),1.9,L.cobble,0xc8b89c);D.paving(PATHS.yard.slice(9),1.7,L.gravel,0xd9c8a4);
 D.gate([-492.35,-228.9],[-482.2,-230.9],{open:2.8,h:3.6,color:green,side:1,stripes:1});
 D.floor(frame(-487,-229.3,-489,-247),0,17.6,-4.8,4.8,L.dirt,0xb9a284);D.floor(frame(-488,-237.6,-503,-236.4),3,15,-4,4.4,L.dirt,0xb9a284);
 D.floor(frame(-505,-245.6,-532,-236.4),0,28,-2.6,3,L.dirt,0xb09a7e);
 // under the house: two straight pieces with a corner, so that one cannot look through
 const a=[-503.2,-237.05],c=[-516.12,-236.45],b=[-517.38,-239.83],F=frame(...a,...c),N=frame(...c,...b),top=house.top;
 const roof=Math.min(lintel(top,H(...a)),lintel(top,H(...b)))-.12,low=Math.min(H(...a),H(...b),H(...c))-.4,h=roof-low+.1,plaster=0xd9c3a0;
 const wall=(Q,u0,u1,v)=>K.solid(Q,(u0+u1)/2,v,low,u1-u0,h,.24,L.plasterWorn,plaster,'plaster');
 wall(F,-.05,F.l+1.3,-1.17);wall(F,-.05,F.l-1.16,1.17);
 wall(N,-1.3,N.l+.02,-1.32);wall(N,.9,N.l+.02,1.3);
 // piers fill what is left of the open bay
 for(const s of [-1,1])K.solid(N,N.l-.12,s*1.42,low,.3,h+.1,.36,L.ashlar,0xe2d2b4,'stone');
 K.box(F,F.l/2,0,roof,F.l+2.7,.12,2.7,L.planks,0x8b6a4c,{skip:''});K.box(N,N.l/2,0,roof+.01,N.l+.1,.12,2.7,L.planks,0x8b6a4c,{skip:''});
 D.floor(F,0,F.l+1.3,-1.1,1.1,L.pavers,0xb5a68a);D.floor(N,0,N.l+.2,-1.3,1.3,L.pavers,0xb5a68a);D.paving([a,c],2.1,L.pavers,0xc2b295);D.paving([c,b],2.3,L.pavers,0xc2b295);
 B.with(1,()=>{
  for(let k=0;k<5;k++){const q=.5+k*2.7;K.box(F,q,0,roof-.2,.2,.2,2.3,L.beam,DARK,{skip:''});for(const s of [-1,1])K.beam(F,[q,roof-.75,s*1.02],[q,roof-.18,s*.5],.12,.12,L.beam,DARK)}
  for(const q of [3.2,9.6])K.box(F,q,0,roof-.42,.24,.22,.24,L.glass,0xffd58a,{em:1,skip:''});
  K.box(N,1.9,0,roof-.42,.24,.22,.24,L.glass,0xffd58a,{em:1,skip:''});
  // letter boxes, a meter and a bicycle that never moves
  for(let i=0;i<4;i++)K.box(F,5.2+i*.36,-1.02,H(...a)+1.15,.31,.42,.1,L.metalWorn,[0x5d7f86,0x8a5a48,0x6f7d5a,0x5d7f86][i]);
  K.box(F,7.4,1.02,H(...a)+1.3,.5,.6,.12,L.metalWorn,0x8f928a)
 });
 for(const [Q,q] of [[F,3.2],[F,9.6],[N,1.9]]){const [x,z]=Q.at(q,0);D.lamp(x,roof-.55,z)}
 // the yard itself: galleries on two houses, washing between them, a table under the vine
 D.gallery([-492.55,-229.3],[-494.7,-236.9],H(-492,-233)+3.45,green);
 D.gallery([-482.85,-234.1],[-482.3,-231.4],H(-483,-232)+3.3,0x7b3f35,.95);
 const y=H(-487,-234);
 D.laundry([-491.8,y+5.2,-234.6],[-482.6,y+5.1,-233.4],7,1);D.laundry([-492,y+4.6,-240.2],[-484.6,y+4.7,-240.6],5,4);
 const T=[-486.7,-243.6];
 for(const [x,z] of [[-488.6,-241.4],[-484.9,-241],[-488.9,-245.2]]){const q=H(x,z);B.box(x,q-.1,z,.12,2.6,.12,L.woodTrim,DARK);C.box('wood',x,q,z,.12,2.5,.12)}
 B.with(1,()=>{for(let i=0;i<5;i++)B.beam([-489.2,y+2.45,-241.1-i],[-484.5,y+2.5,-240.8-i],.07,.07,L.woodTrim,DARK);
  const k=B.kind;B.kind='cutout';for(let i=0;i<9;i++){const x=-488.5+(i%3)*1.7,z=-241.6-Math.floor(i/3)*1.5,p=y+2.56+(i%2)*.1;B.card([x-1,p,z+.9],[x+1,p,z+.9],[x+1,p+.12,z-.9],[x-1,p+.12,z-.9],L.grape,0xc3cf92);B.card([x+1,p,z+.9],[x-1,p,z+.9],[x-1,p+.12,z-.9],[x+1,p+.12,z-.9],L.grape,0xa9b87c)}B.kind=k});
 D.put('painted_wooden_table',T[0],T[1],.3);C.box('wood',T[0],H(...T),T[1],1.2,.75,.8,.3);D.put('painted_wooden_chair_01',T[0]-1.1,T[1]+.5,1.4);D.put('painted_wooden_chair_01',T[0]+1,T[1]-.4,-1.8);
 D.cover(-484.6,-236.8,.1);D.put('wine_barrel_01',-490.8,-231.8);C.cyl('wood',-490.8,H(-490.8,-231.8),-231.8,.42,1,7);
 D.put('potted_plant_01',-494,-237.9,.4);D.put('potted_plant_02',-484,-232,1);D.put('planter_pot_clay',-491.2,-230.4);D.put('watering_can_metal_01',-490.4,-230.6,2);
 // behind the houses
 D.ivy([-519.4,-239.1],[-524,-237.4],H(-521,-239)-.1,3.4);D.ivy([-505.6,-244.4],[-515,-240.9],H(-512,-242)-.1,2.6,0xa7b57f);
 D.put('trashbag',-527.4,-238.1,1);D.put('metal_trash_can',-526.3,-237.4);D.put('old_tyre',-513.6,-242.1,.3);
 D.cover(-534.3,-234.6,.35);D.laundry([-524.6,H(-525,-238)+3.4,-237],[-528.8,H(-528,-240)+2.9,-240.6],4,2);
 D.plants([[-520,-242.6],[-523,-241.7],[-528.4,-240.7,1.2],[-531,-240.4],[-534.6,-240.6,1.1],[-512,-242.9,.8],[-486,-246.5],[-490,-244,1.2]])
}

// ---- 2. The stair street at 288 m and the roofs round the bend, down into the yard at 418 m.
function stairs(K,D,B,C,u,tops){
 const H=u.ground,blue=0x3a6c94,{h59236,h59237,h9550,h1326,h1325,h38097,h59219}=tops,out=[];
 // up between the houses 59236 and 59237
 const F=frame(-626,-285.9,-639.45,-280.85),y0=H(...F.at(.9)),y1=h59236+.08,half=(y1-y0)/2,run=half/.69;
 D.gate(F.at(.25,1.5),F.at(.25,-1.5),{open:2.35,h:3.4,color:blue,side:-1,stripes:2});
 K.flight(F,.9,y0,.9+run,y0+half,0,2.4,{rails:[],stone:true});
 K.deck(F,.9+run,2.1+run,-1.35,1.35,y0+half,y0+half);
 K.flight(F,2.1+run,y0+half,2.1+2*run,y1,0,2.4,{rails:[],color:blue});
 const e=2.1+2*run;
 K.deck(F,e,e+1.9,-1.75,1.95,y1,y1,{rails:['u1'],color:WOOD,rail:blue});
 for(const v of [-1.1,1.1]){K.post(F,1.5+run,v,y0-.5,y0+half-.1);K.post(F,e+1.75,v,H(...F.at(e+1.75,v))-.3,y1-.1)}
 out.push(F.at(e+.9));
 const [lx,lz]=F.at(5,-1.45),[mx,mz]=F.at(7.6,1.45);D.laundry([lx,y1-.4,lz],[mx,y1-.6,mz],4,3);
 for(const q of [2.5,6])D.ivy(F.at(q+2.4,1.44),F.at(q,1.44),y0+q*.55,2.8);
 // over the lane to house 1326 on planks
 const Q=frame(-634.2,-297.5,-635.15,-302.3);K.deck(Q,0,Q.l,-.85,.85,h59237+.04,h1326+.04,{rails:['v0','v1'],color:WOOD,rail:blue});
 K.flight(Q,-.5,h59237,0,h59237+.04,0,1.7,{rails:[]});
 // up the wall of 1325, across it and down to 38097
 const W=frame(-636.3,-316.1,-651.1,-313.3);   // v<0 is the side of 1326
 K.flight(W,1.9,h1326,7,h1325+.03,-1,1.5,{color:WOOD,rail:blue,rails:[-1]});K.deck(W,7,8.8,-1.75,.35,h1325+.03,h1325+.03,{rails:['u1','v0'],rail:blue});
 for(const q of [7.1,8.7])K.post(W,q,-1.65,h1326,h1325);
 const E=frame(-639,-324.1,-652.5,-321.3);     // v>0 is the side of 38097
 K.deck(E,5,6.8,-.35,1.75,h1325+.03,h1325+.03,{rails:['u0','v1'],rail:blue});K.flight(E,6.8,h1325+.03,11.1,h38097,1,1.5,{color:WOOD,rail:blue,rails:[1]});
 for(const q of [5.1,6.7])K.post(E,q,1.65,h38097,h1325);
 // the crack between 38097 and 59219
 const M=frame(-663.2,-324.4,-665.4,-324.4);K.deck(M,0,M.l,-1,1,h38097+.03,h59219+.03);
 // down into the yard, out to the avenue between 17938 and 59219
 const Y=H(-697,-315),T=frame(-696.35,-314.65,-704,-314.65),rise=(h59219+.03-Y)/2,len=rise/.7;
 K.tower(T,{y0:Y,y1:h59219+.03,n:2,run:len,s:-1,out:'u0',color:WOOD,rail:blue});
 K.deck(T,-2.2,-1.4,-1.6,1.6,h59219+.03);
 D.gate([-703.55,-329.6],[-700.35,-329.9],{open:2.3,h:3.3,color:blue,side:-1,stripes:2});
 D.floor(frame(-707.4,-316,-694.6,-316),0,12.8,-4.8,4.4,L.dirt,0xb9a284);D.floor(frame(-701.6,-320,-702.2,-330.6),0,10.4,-1.9,1.9,L.dirt,0xb9a284);
 D.paving([[-702.1,-332],[-701.2,-322],[-700.4,-318]],2.2);
 D.gallery([-706.9,-313.4],[-707.3,-319.2],H(-705,-316)+3.2,blue,1);
 D.cover(-705.2,-313.4,.05);D.put('potted_plant_04',-703.6,-318.9);D.put('planter_pot_clay',-698.4,-319.4);for(const z of [-317.9,-316.9]){D.put('wine_barrel_01',-705.6,z,z);C.cyl('wood',-705.6,H(-705.6,z),z,.42,1,7)}
 D.laundry([-706.4,Y+4.5,-318.6],[-700,Y+4.7,-319.6],5,2);
 D.ivy([-700.3,-328.8],[-699.85,-323],Y-.1,3.8);D.plants([[-696,-319.2],[-703.4,-312.9],[-704.6,-320.2,.8]]);
 // roofs: boards to walk on, things to hide behind
 D.boards(h9550,[-638.9,-282.7],[-637.3,-287.4]);D.boards(h59237,[-637,-288],[-634.4,-297]);D.boards(h1326,[-635.2,-302.8],[-636.6,-309],[-637,-314]);D.boards(h1325,[-644.4,-315],[-645.6,-321.6]);
 D.boards(h38097,[-651.4,-323.2],[-656,-324.6],[-663,-324.4]);D.boards(h59219,[-665.6,-324.4],[-670.4,-323.8],[-671,-317.3],[-684,-317],[-692.8,-315.4]);
 D.hatch(-629.5,-279.6,h59236,2.0);D.chimney(-633,-274.6,h59236);D.chimney(-629.9,-291.4,h59237,1.7,.35);D.aerial(-632.6,-287.6,h59237);D.hatch(-641.8,-287.6,h9550,2.75);
 D.tank(-633.4,-306.4,h1326);D.chimney(-644.6,-311.2,h1326,1.5,.2);D.cover(-640.2,-318.2,.2,h1325);D.chimney(-648.6,-317.6,h1325,1.9);D.aerial(-641,-321.4,h1325);
 D.hatch(-659.6,-328.4,h38097,3.14);D.chimney(-657.6,-322.2,h38097,1.5);
 D.hatch(-673.6,-320.9,h59219,0);D.chimney(-679.4,-314.6,h59219);D.tank(-687.4,-321.4,h59219);D.cover(-690.6,-318.6,1.2,h59219);D.aerial(-684.2,-319.8,h59219);D.chimney(-693.8,-324.4,h59219,1.8);
 D.laundry([-676,h59219+2.1,-314],[-682.5,h59219+2.1,-323],6,5);
 for(const [x,z] of [[-676,-314],[-682.5,-323]])D.aerial(x,z,h59219,2.2);
 return {Y,len}
}

// ---- 3. From the side street at 350 m over the long row of roofs to the corner before Freedom Square.
function roofs(K,D,B,C,u,t){
 const H=u.ground,red=0x8c4034;
 D.gate([-641.6,-377],[-641.6,-374.5],{open:2.05,h:3.2,color:red,side:-1,stripes:3});
 D.paving([[-637.5,-375.8],[-646,-375.4],[-656,-370.4]],2.1);
 D.floor(frame(-664,-375,-641.8,-375),0,22.2,-7.6,7.2,L.dirt,0xb9a284);
 const y0=H(-661.6,-370.4),run=(t.h57214+.03-y0)/2/.7,T=frame(-661.75,-370.6,-661.75,-380);
 K.tower(T,{y0,y1:t.h57214+.03,n:2,run,s:1,out:'v0',color:WOOD,rail:red});
 K.deck(T,-1.4,0,-2.6,-1.6,t.h57214+.03);
 D.cover(-651.2,-370.6,0);D.put('potted_plant_01',-643.4,-373.2);D.put('wine_barrel_01',-655.8,-380);C.cyl('wood',-655.8,H(-655.8,-380),-380,.42,1,7);D.put('old_tyre',-649.6,-380.6,.5);
 D.gallery([-650.4,-368.15],[-662.8,-368],H(-655,-370)+3.1,red,.95);D.laundry([-658.6,y0+4.9,-374],[-645,y0+4.6,-378.4],8,3);
 D.ivy([-650.8,-384.35],[-641.4,-384.6],H(-646,-384)-.1,3.2);D.plants([[-647,-382.6],[-657.5,-380.8,1.2],[-652.6,-381.4],[-648.2,-369.8]]);
 // 35902 up to 57213
 const A=frame(-698,-387.05,-703.9,-387.05);K.flight(A,0,t.h35902,4.8,t.h57213+.03,0,1.6,{color:WOOD,rail:red,rails:[-1]});K.deck(A,4.8,A.l+.4,-.8,.95,t.h57213+.03,t.h57213+.03,{rails:['v0'],rail:red});
 K.flight(frame(-697.6,-372.7,-695.6,-372.7),0,t.h35902,1,t.h57214,0,2,{rails:[]});
 // 57213 to 59218
 K.flight(frame(-709,-386.8,-709,-390),0,t.h57213,1.3,t.h59218+.02,0,2,{rails:[]});
 // down to 57212 and up to 44874
 const S=frame(-710,-406.6,-710,-412);K.deck(S,0,.5,-.8,.8,t.h59218+.02);K.flight(S,.5,t.h59218+.02,4.8,t.h57212,0,1.6,{color:WOOD,rail:red});
 const R=frame(-705.5,-416.4,-717.6,-415.9);  // v<0 is the side of 57212
 K.flight(R,1.2,t.h57212,7.2,t.h44874+.03,-1,1.5,{color:WOOD,rail:red,rails:[-1]});K.deck(R,7.2,9,-1.75,.35,t.h44874+.03,t.h44874+.03,{rails:['u1','v0'],rail:red});
 for(const q of [7.3,8.9])K.post(R,q,-1.65,t.h57212,t.h44874);
 // down to 26502, up to 35918
 const P=frame(-714,-438.3,-714,-443);K.deck(P,0,.6,-.8,.8,t.h44874+.02);K.flight(P,.6,t.h44874+.02,4.5,t.h26502,0,1.6,{color:WOOD,rail:red});
 const V=frame(-699.7,-454.9,-719.4,-453.3);  // v<0 is the side of 26502
 K.flight(V,4.2,t.h26502,10.6,t.h35918+.03,-1.05,1.5,{color:WOOD,rail:red});K.deck(V,10.6,13.4,-1.8,-.2,t.h35918+.03,t.h35918+.03,{rails:['u1','v0'],rail:red});K.deck(V,11.6,13.4,-.2,.4,t.h35918+.03);K.rail(V,[10.6,t.h35918+.03,-.2],[11.6,t.h35918+.03,-.2],red);
 for(const q of [10.7,13.3])K.post(V,q,-1.7,t.h26502,t.h35918);
 // small steps along the row
 const step=(x,z,X,Z,a,b,w=2)=>K.flight(frame(x,z,X,Z),0,a,Math.max(.7,Math.abs(b-a)/.62),b+.02,0,w,{rails:[]});
 step(-717,-482.3,-717,-486,t.h35918,t.h34631);step(-715.2,-491.2,-715.2,-494,t.h34631,t.h2265);step(-710.4,-503.8,-710.4,-508,t.h2265,t.h16318);
 // down beside 54850 to the side street, 30 m from the avenue
 const g=H(-690,-526.6),n=(t.h54850+.03-g)/3,E=frame(-690.05,-526.1,-690.05,-515);
 K.tower(E,{y0:g,y1:t.h54850+.03,n:3,run:n/.7,s:-1,out:'v1',color:WOOD,rail:red});
 K.deck(E,n/.7,n/.7+1.4,1.6,2.6,t.h54850+.03);
 D.gate([-692.6,-528.2],[-687.4,-529.1],{open:2.6,h:3.3,color:red,side:-1,stripes:3});
 D.paving([[-689.4,-531],[-689.8,-526.6]],2.2);
 D.cover(-685.6,-519.8,1.3);D.put('metal_trash_can',-684.8,-524.4);D.plants([[-687.2,-518.6],[-684,-522.4,1.2],[-686.2,-526.6]]);
 // the roofs
 D.boards(t.h57214,[-664.6,-369.9],[-668.6,-372.7],[-695.4,-372.7]);D.boards(t.h35902,[-697.6,-373.2],[-697,-384.8],[-697.4,-386.6]);D.boards(t.h57213,[-704.4,-387],[-708.4,-385.6]);
 D.boards(t.h59218,[-709,-388.6],[-707.9,-396.5],[-709.9,-406.4]);D.boards(t.h44874,[-713.2,-416.6],[-711.4,-430],[-714,-438]);D.boards(t.h26502,[-714,-443],[-711,-448.6],[-703,-450.8]);
 D.boards(t.h35918,[-712.4,-454.8],[-714.7,-458.4],[-714.7,-466],[-717.4,-473],[-717,-482]);D.boards(t.h34631,[-717,-483.8],[-715.2,-491]);D.boards(t.h2265,[-715.2,-492.8],[-710.4,-503.6]);
 D.boards(t.h16318,[-710.4,-505.2],[-707.2,-517.2]);D.boards(t.h54850,[-706.2,-517.4],[-697,-517.6],[-692.6,-520.6]);
 D.hatch(-676.4,-375.2,t.h57214,3.14);D.chimney(-684,-370,t.h57214);D.tank(-690.6,-375,t.h57214);D.cover(-670.4,-370.2,0,t.h57214);D.laundry([-672.6,t.h57214+2.1,-369.4],[-681.4,t.h57214+2.1,-369.4],6,1);for(const x of [-672.6,-681.4])D.aerial(x,-369.4,t.h57214,2.2);
 D.chimney(-694.4,-380,t.h35902,1.6,1.6);D.cover(-701.8,-373.6,1.4,t.h35902);
 D.hatch(-713.6,-383.4,t.h57213,1.57);D.aerial(-706.2,-383,t.h57213);
 D.chimney(-714.4,-393,t.h59218,1.6,1.6);D.hatch(-705.4,-396,t.h59218,-1.57);D.tank(-714.6,-402,t.h59218);D.cover(-710.6,-396.8,.2,t.h59218);
 D.chimney(-715.6,-410.4,t.h57212,1.4,1.6);
 D.hatch(-708.4,-430,t.h44874,-1.57);D.chimney(-716.2,-421.6,t.h44874,1.7,1.6);D.cover(-713.4,-428.4,.1,t.h44874);D.aerial(-709.6,-423.6,t.h44874);D.laundry([-709.6,t.h44874+2,-423.6],[-716.4,t.h44874+2.1,-427],4,6);D.aerial(-716.4,-427,t.h44874,2.3);
 D.chimney(-717.2,-448.8,t.h26502,1.5,1.6);D.tank(-701.6,-449.4,t.h26502);
 D.hatch(-717.4,-463,t.h35918,1.57);D.chimney(-713,-471,t.h35918,1.7,1.6);D.cover(-714.4,-476.6,.2,t.h35918);D.aerial(-712.6,-461,t.h35918);
 D.hatch(-706.4,-486.2,t.h34631,0);D.chimney(-712.2,-487,t.h34631,1.4);
 D.chimney(-705.2,-499,t.h2265);D.cover(-713,-499.4,1.5,t.h2265);
 D.hatch(-712.4,-514,t.h16318,1.57);D.chimney(-703.4,-509.4,t.h54850,1.7,1.6);D.tank(-698.4,-512.4,t.h54850);D.cover(-701,-522.6,.1,t.h54850);D.aerial(-695,-523.6,t.h54850);
 return {S,n,run}
}

export function sideRoutes(G,B,C,u){
 const K=kit(B,C),D=decor(B,C,G,u),tops={};
 const house=(seed,x)=>{const b=u.footprintsSurvey.find(q=>q[0]===seed&&(x===undefined||q[3][0][0]===x));return {top:Math.max(...b[3].map(([a,z])=>u.ground(a,z)))+3.2*b[1],poly:b[3]}};
 for(const id of [59236,59237,9550,1326,1325,38097,59219,57214,35902,57213,59218,57212,44874,26502,35918,34631,2265,16318,54850]){const h=house(id);tops['h'+id]=h.top;D.parapet(h)}
 yard(K,D,B,C,u,house(362,-502.9));
 const s=stairs(K,D,B,C,u,tops),r=roofs(K,D,B,C,u,tops);
 // towers: up one lane, down the other
 const a=s.len,b=r.run,c=r.n/.7,paths={yard:PATHS.yard.slice(),
  stairs:[...PATHS.stairs,[-695.6,-315.45],[-696.35-a-.7,-315.45],[-696.35-a-.7,-313.85],[-695.6,-313.85],[-695.7,-318.2],[-700.6,-318.6],[-701.9,-329.7],[-702.2,-333.5]],
  roofs:[...PATHS.roofs,[-660.9,-369.6],[-660.9,-370.6-b-.7],[-662.6,-370.6-b-.7],[-662.6,-369.9],[-665.5,-369.9],[-668.6,-372.7],[-695,-372.7],[-698.2,-373.4],[-696.8,-384.5],[-697.4,-387.05],[-704.4,-387.05],[-708.9,-385.3],[-709,-389.6],[-707.9,-396.5],[-709.9,-404.5],[-710,-412.4],[-704.8,-413.6],[-705.6,-415.4],[-713.5,-414.8],[-713.7,-419],[-712.2,-425],[-711.4,-430],[-714,-436.5],[-714,-443.6],[-711,-448.6],[-703,-450.8],[-702.8,-453.6],[-711.8,-452.8],[-712.3,-455.6],[-714.6,-458],[-714.7,-466],[-717.4,-473],[-717.2,-480.4],[-717,-485.6],[-715.2,-489.6],[-715.2,-493.8],[-710.4,-499.6],[-710.4,-506.4],[-708.4,-510.6],[-707.4,-517.4],[-697,-517.6],
   [-693.3,-526.1+c+.7],[-689.25,-526.1+c+.7],[-689.25,-526.8],[-690.85,-526.8],[-690.85,-526.1+c+.6],[-689.25,-526.1+c+.6],[-689.25,-527.2],[-689.5,-532]]};
 u.sideRoutes={paths,tops};
 // the navigation grows along the routes and nowhere else
 const segs=Object.values(paths).flatMap(p=>p.slice(1).map((q,i)=>[...p[i],...q]));
 const near=(x,z)=>segs.some(([a,b,c,d])=>{if(x<Math.min(a,c)-2.6||x>Math.max(a,c)+2.6||z<Math.min(b,d)-2.6||z>Math.max(b,d)+2.6)return false;const X=c-a,Z=d-b,t=Math.max(0,Math.min(1,((x-a)*X+(z-b)*Z)/(X*X+Z*Z||1)));return Math.hypot(x-a-t*X,z-b-t*Z)<2.6});
 const before=u.navWhere;
 u.navWhere=(x,z)=>before(x,z)||x>-730&&x<-480&&z<-222&&z>-536&&near(x,z);
 return u.sideRoutes
}
