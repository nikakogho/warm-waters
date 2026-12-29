// The survey shares the chapter's east/south metre frame. Keep the service
// approaches graded in one axis at a time, so physics, spawns and art agree.
import {Group,Vector3} from 'three';
import {Batch} from '../world/batch.js';
import {install,wheel} from '../world/mast.js';
import {markFlight} from '../world/mast-jump.js';
import {plants} from '../world/nature.js';
import {rng} from '../world/geo.js';
import {L} from '../world/textures.js';
import map from '../world/maps/mast.js';

const [X,Y,Z]=map.elsewhere.map(n=>-n);
const ramp=t=>Math.min(1,Math.max(0,t));
function grade(x,z){
 if(x<-60)return -3*ramp((-60-x)/64)+ramp((-x-244)/36);
 return 4*ramp((x-32)/32)
}
function within(x,z){
 return x>=-356&&x<=80&&(x< -60?z>=-20&&z<=60:z>=-40&&z<=(x>68?89:96))
}
export function mastSite(){
 const inside=(x,z)=>within(x-X,z-Z);
 const ground=(x,z)=>inside(x,z)?Y+grade(x-X,z-Z):undefined;
 const at=(x,z,h=0)=>new Vector3(X+x,Y+grade(x,z)+h,Z+z);
 return {inside,ground,at}
}

function terrace(B,C,site,skirt){
 const point=(x,z,h=0)=>site.at(x,z,h).toArray();
 // Lower the west walk to a flat glider landing strip, then rise to the fair.
 const pads=[
  [[-356,-316,-280,-244,-204,-164,-124,-92,-60],[-20,12,36,60]],
  [[-60,-28,0,32,64,68,80],[-40,-10,12,36,62,89]],
  [[-60,-28,0,32,64,68],[89,96]]
 ];
 for(const [xs,zs] of pads)for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j];
  const q=[point(a,d),point(b,d),point(b,c),point(a,c)];
  const paved=a>=-28&&b<=32&&d<=36&&c>=-10||a>=-356&&b<=-280&&d<=36&&c>=12;
  B.quad(...q,paved?L.concrete:L.grass,paved?0xbbbbb3:0xb4bd9b);
  C.quad(paved?'stone':'dirt',...q)
 }
 // Match all slope breaks on edges. Leave a four metre opening for the
 // stairs from the funicular. The retaining skirts hide the distant relief.
 const edge=[[72,89],[68,89],[68,96],[64,96],[32,96],[-60,96],[-60,60],
  [-124,60],[-244,60],[-280,60],[-356,60],[-356,-20],[-280,-20],[-244,-20],
  [-124,-20],[-60,-20],[-60,-40],[32,-40],[64,-40],[80,-40],[80,36],[80,62],[80,89],[76,89]];
 site.outline=edge.map(([x,z])=>site.at(x,z));
 for(let i=1;i<edge.length;i++){
  const [x,z]=edge[i-1],[u,v]=edge[i],n=Math.ceil(Math.hypot(u-x,v-z)/4);
  const a=point(x,z),b=point(u,v);
  C.quad('stone',a,b,point(u,v,3),point(x,z,3));
  B.quad(point(u,v,-skirt),point(x,z,-skirt),a,b,L.rock,0x777067);
  B.beam(point(x,z,.52),point(u,v,.52),.25,1.06,L.ashlar,0xb59780);
  B.beam(point(x,z,1.08),point(u,v,1.08),.34,.09,L.concrete,0xe4d0ab);
  for(let j=0;j<n;j++){
   const t=j/n;
   B.box(...point(x+t*(u-x),z+t*(v-z)),.35,1.25,.35,L.ashlar,0xc7b299)
  }
 }
 // Ribbons overlap only at junctions. Split every few metres to follow grade.
 function lane(points,width,layer,y){
  for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[u,v]=points[i],dx=u-a,dz=v-b,l=Math.hypot(dx,dz),n=Math.ceil(l/2);
   const p=(t,s)=>point(a+dx*t+dz/l*s,b+dz*t-dx/l*s,y);
   for(let j=0;j<n;j++)B.quad(p(j/n,width),p(j/n,-width),p((j+1)/n,-width),p((j+1)/n,width),layer,0xcccac2)
  }
 }
 lane([[74,89],[30,60],[18,37],[3,17],[3,9]],3.8,L.asphalt,.055);
 lane([[-315,26],[-270,26],[-225,18],[-195,12],[-28,12]],2.55,L.gravel,.036);
 const R=rng(793);
 const {cypress}=plants({ground:site.ground},B,C,R);
 for(let i=0;i<46;i++){
  const x=-350+i*9,z=(i%2?-15:55)+R()*3;
  cypress(X+x,Z+z,8+R()*7)
 }
}

export function buildMastSite(G,_B,C,mats,scene,u){
 const site=u.mast=mastSite(),B=site.batch=new Batch({name:'mast:'}),group=site.group=new Group();
 group.name='survey-mast';scene.add(group);
 // seatPlateau sets the ridge three metres below the decks. The
 // foreground pass has no terrain depth to clip oversized skirts at
 // the upper landing. Retain the deep fallback for the coarse control.
 terrace(B,C,site,u.ridge?5:50);
 const local={heightAt:grade,climbs:[]};
 const moved=f=>(s,x,y,z,...args)=>C[f](s,X+x,Y+y,Z+z,...args);
 B.at(X,Y,Z,0,()=>{
  install(local,B,{box:moved('box'),cyl:moved('cyl')});
  markFlight(local,B)
 });
 const origin=site.at(0,0);
 for(const run of local.climbs){
  for(const p of [run.bottom,run.top,run.hold,run.rungs.first])p.add(origin);
  run.rungs.end+=Y;G.climbs.push(run)
 }
 for(const {from,to} of map.ziplines)G.ziplines.push({from:site.at(...from),to:site.at(...to)});
 const spin=wheel({heightAt:site.ground,ground:site.ground},B,C,group,X-316.6,Z+26.3);
 site.spin=dt=>{if(group.visible)spin(dt)};
 site.finish=()=>{B.build(group,mats);delete site.batch};
 return site
}
