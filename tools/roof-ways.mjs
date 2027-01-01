// node tools/roof-ways.mjs [metres between tries, .8]      about 2 to 4 minutes, CPU only
// Starts on every roof with stairs or a ladder, sends the real movement code across every gap and off every edge,
// and lists each roof a player can land on alive but not leave unhurt. Survey houses only.
import {readFileSync} from 'node:fs';
import * as T from 'three';
globalThis.location={search:'?mission=stairs&city=1&survey=1'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildGeo,inside,polyDist}=await import('../src/world/geo.js');
const {openArmyAlley}=await import('../src/world/index.js');
const {Physics}=await import('../src/core/physics.js');
const {buildSurvey}=await import('../src/city/survey.js');
const {roadHeight}=await import('../src/city/ribbon.js');
const {createMovement,STAND}=await import('../src/player/movement.js');
const FINE=+process.argv[2]||.8,V=(...a)=>new T.Vector3(...a),DOWN=V(0,-1,0);
const data=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));openArmyAlley(data);
const G={heightAt:buildGeo(data).heightAt},C=new Colliders(),m=new T.MeshBasicMaterial(),fetch=globalThis.fetch;
globalThis.fetch=async f=>new Response(readFileSync(f));
const u=await buildSurvey(G,new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene());
globalThis.fetch=fetch;
const physics=new Physics();physics.build([...u.colliders,...C.build()]);

const lots=u.footprintsSurvey.map(([id,n,,poly])=>({id,n,poly,top:Math.max(...poly.map(([x,z])=>u.ground(x,z)??roadHeight(x,z)))+3.2*n}));
// a roof counts when there is something to stand on
const solid=l=>{for(let i=0;i<l.poly.length;i++){const [a,b]=l.poly[i],[c,d]=l.poly[(i+1)%l.poly.length],w=Math.hypot(c-a,d-b);for(const s of [1,-1]){const x=(a+c)/2-s*(d-b)/w*.5,z=(b+d)/2+s*(c-a)/w*.5;if(!inside(l.poly,x,z))continue;const h=physics.raycast(V(x,l.top+.4,z),DOWN,.8);if(h&&Math.abs(h.point.y-l.top)<.1)return true}}return false};
const roofs=lots.filter(solid),at=p=>roofs.find(l=>inside(l.poly,p.x,p.z)&&Math.abs(l.top-p.y)<.4);
const near=(P,x,z)=>{let b=1e9,o;for(let i=0;i<P.length;i++){const [a,c]=P[i],[d,e]=P[(i+1)%P.length],t=Math.max(0,Math.min(1,((x-a)*(d-a)+(z-c)*(e-c))/((d-a)**2+(e-c)**2||1))),X=a+t*(d-a),Z=c+t*(e-c),q=Math.hypot(X-x,Z-z);if(q<b){b=q;o=[X,Z]}}return [b,o]};
const gap=(P,Q)=>Math.min(...P.map(p=>polyDist(Q,...p)),...Q.map(p=>polyDist(P,...p)));

const P={pos:V(),vel:V(),yaw:0,setHands(){},makeNoise(){},damage(d){this.hurt+=d},hurt:0,height:STAND,carrying:false,loadK:1,speed:0,healing:0,alive:true};
let ax={x:0,y:0},press=false,held=false,sprint=false;
const M=createMovement({THREE:T,world:{uptown:{survey:true},bounds:new T.Box3(V(-2700,-200,-2700),V(400,500,400)),markers:{playerSpawn:{pos:V()},climbs:[],ziplines:[]}},
 story:{roaming:true},city:{chapters:{running:false}},physics,bus:{emit(){}},
 input:{axis:()=>ax,pressed:k=>k==='jump'&&press,down:k=>k==='sprint'?sprint:k==='jump'&&held,released:()=>false}},P);
const place=(x,y,z,dx,dz)=>{P.pos.set(x,y+.02,z);P.vel.set(0,0,0);P.hurt=0;P.yaw=Math.atan2(-dx,-dz);ax={x:0,y:0};sprint=held=press=false;M.reset()};
const rest=()=>{ax={x:0,y:0};sprint=held=press=false;for(let j=0;j<20;j++)M.update(1/60)};
// One try from roof A to roof B: step off, climb the wall, grab it with a jump, or sprint and jump `off` metres before the edge
function attempt(A,B,s,d,mode,off){
 place(s[0],A.top,s[1],d[0],d[1]);
 const lost=M.rescues.length;let jumped=false;
 for(let k=0;k<240;k++){
  const on=inside(A.poly,P.pos.x,P.pos.z);
  ax={x:0,y:mode==='step'&&!on&&inside(B.poly,P.pos.x,P.pos.z)?0:1};sprint=mode==='run';press=false;
  if(mode==='grab'){if(!jumped&&P.grounded&&k>5&&near(B.poly,P.pos.x,P.pos.z)[0]<1.15)press=held=jumped=true}
  else if(mode==='mantle')press=k>8&&!!M.ledge&&P.mode==='walk';
  else if(mode==='run'&&!jumped&&k>5&&P.grounded&&(!on||near(A.poly,P.pos.x,P.pos.z)[0]<off))press=held=jumped=true;
  M.update(1/60);if(M.rescues.length>lost)return null;
  if(P.grounded&&P.mode==='walk'&&inside(B.poly,P.pos.x,P.pos.z)&&Math.abs(P.pos.y-B.top)<.25){rest();return Math.abs(P.pos.y-B.top)<.25?Math.round(P.hurt):null}
  if(P.pos.y<Math.min(A.top,B.top)-1.2)return null
 }
 return null
}
function cross(A,B){
 let best=null;const dh=B.top-A.top;
 for(let i=0;i<A.poly.length;i++){
  const a=A.poly[i],b=A.poly[(i+1)%A.poly.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(w/FINE));
  for(let k=0;k<=n;k++){
   const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],[g,q]=near(B.poly,...p);if(g>7)continue;
   for(const turn of [0,.25,-.25,.5,-.5]){
    let dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);
    if(l<.4){dx=(b[1]-a[1])/w;dz=-(b[0]-a[0])/w;if(inside(A.poly,p[0]+dx*.3,p[1]+dz*.3)){dx=-dx;dz=-dz}l=1}
    const c=Math.cos(turn),s=Math.sin(turn),d=[(dx*c-dz*s)/l,(dx*s+dz*c)/l],tries=[];
    if(g<1)tries.push(...dh>.4?[[1.1,'mantle'],[2.2,'grab']]:[[1.5,'step']]);
    for(const off of [.1,.3,.5])tries.push([5,'run',off],[3.5,'run',off]);
    for(const [back,mode,off] of tries){
     const st=[p[0]-d[0]*back,p[1]-d[1]*back];if(!inside(A.poly,...st)||near(A.poly,...st)[0]<.35)continue;
     const hurt=attempt(A,B,st,d,mode,off);
     if(hurt!==null&&(!best||hurt<best.hurt))best={hurt,how:mode+' '+g.toFixed(1)+' m across, '+dh.toFixed(1)+' m up'};
     if(best?.hurt===0)return best
    }
   }
  }
 }
 return best
}
// Least damage straight down to the ground
function drop(A){
 let best=null;
 for(let i=0;i<A.poly.length;i++){
  const a=A.poly[i],b=A.poly[(i+1)%A.poly.length],w=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let k=.4;k<w;k+=FINE)for(const s of [1,-1]){
   const nx=-s*(b[1]-a[1])/w,nz=s*(b[0]-a[0])/w,x=a[0]+(b[0]-a[0])*k/w,z=a[1]+(b[1]-a[1])*k/w;
   if(inside(A.poly,x+nx*.6,z+nz*.6)||!inside(A.poly,x-nx*1.2,z-nz*1.2))continue;
   const h=physics.raycast(V(x+nx*.6,A.top+.5,z+nz*.6),DOWN,60);if(!h||best&&h.point.y<=best.y+.05)continue;
   place(x-nx*1.2,A.top,z-nz*1.2,nx,nz);
   for(let n=0;n<240&&!(P.grounded&&P.pos.y<A.top-.5);n++){ax={x:0,y:inside(A.poly,P.pos.x,P.pos.z)?1:0};M.update(1/60)}
   rest();if(P.grounded&&P.pos.y<A.top-.5&&Math.abs(P.pos.y-(u.ground(P.pos.x,P.pos.z)??NaN))<.4)best={y:P.pos.y,hurt:Math.round(P.hurt)}
  }
 }
 return best
}
const ways=new Map(),way=(a,b,hurt,how)=>{if(!ways.has(a))ways.set(a,[]);ways.get(a).push({b,hurt,how})};
for(const w of u.walkups){const c=w.at(0,-2),l=roofs.find(l=>l.id===w.id&&inside(l.poly,c.x,c.z));if(l)way(l,'street',0,'stairs')}
for(const q of u.roofPosts||[]){const l=roofs.find(l=>inside(l.poly,q.pos.x,q.pos.z));if(l)way(l,'street',0,'roof post')}
for(const c of G.climbs.filter(c=>c.roofSite)){const t=at(c.top),b=at(c.bottom);if(!t)throw Error(c.roofSite+' ends on no roof');way(t,b||'street',0,'ladder');if(b)way(b,t,0,'ladder')}
const open=[...ways.keys()],from=new Map(open.map(l=>[l,null])),queue=[...open];
while(queue.length){
 const A=queue.shift(),d=drop(A);if(d&&d.hurt<100)way(A,'street',d.hurt,'drop');
 for(const B of roofs){
  const dh=B.top-A.top;if(B===A||dh>3.1||dh<-11.5||gap(A.poly,B.poly)>7)continue;
  const r=cross(A,B);if(!r||r.hurt>=100)continue;
  way(A,B,r.hurt,r.how);if(!from.has(B)){from.set(B,A);queue.push(B)}
 }
}
const out=new Set(['street']);
for(let more=true;more;){more=false;for(const [a,E] of ways)if(!out.has(a)&&E.some(e=>!e.hurt&&out.has(e.b))){out.add(a);more=true}}
const kept=[...from.keys()].filter(l=>!out.has(l)),say=e=>(e.b.id??e.b)+' '+e.how+(e.hurt?', '+e.hurt+' damage':'');
console.log(roofs.length+' roofs, '+open.length+' with stairs or a ladder, '+from.size+' can be reached, '+kept.length+' cannot be left unhurt');
for(const l of kept)console.log(l.id,l.poly[0].join(','),'from',from.get(l)?.id,(ways.get(from.get(l))??[]).filter(e=>e.b===l).map(say).join(),'| ways on:',(ways.get(l)||[]).map(say).join('; ')||'none');
process.exitCode=kept.length?1:0
