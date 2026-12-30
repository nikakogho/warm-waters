import {Vector3} from 'three';
const wrap=(d,length)=>(d%length+length)%length;
const maxWait=12;
const strength=q=>q.type==='heavy'?3:2;
export const remainingHealth=q=>1-(q.wounds||0)/strength(q);
// Choose a straight stretch with the tailgate next to the assigned position.
// The road is sampled at 1.5 m. Do not index curve samples by world distance.
export function dropArc(road,pos){
 if(!Number.isFinite(pos?.x)||!Number.isFinite(pos?.z))return null;
 let best=65**2,stop=null;
 const {pts,step}=road;
 for(let i=0;i<pts.length;i++){
  const rear=pts[i],cab=(i+3)%pts.length;
  if(rear.v<9||pts[cab].v<9||pts[(cab+2)%pts.length].v<9)continue;
  const score=(rear.x-pos.x)**2+(rear.z-pos.z)**2;
  if(score<best){best=score;stop=cab*step}
 }
 return stop
}

// Reuse the live damageable transport. Its existing traffic save owns
// position, fire and hull health. A separate ticket covers only the load.
export function troopCarrier(truck,road,onLoad=()=>{}){
 let manifest=[],stop=null,wait=0,arrived=false,retry=false;
 // Cache the centre of the rear exits at the planned stop. Use the same
 // heading interpolation as life.position and offset as ai.deployPost.
 let drop=null;
 function plan(s){
  stop=s;
  const u=s/road.step,i=Math.floor(u),v=u-i,{pts}=road,n=pts.length;
  const p=pts[i%n],q=pts[(i+1)%n],r=pts[(i+2)%n];
  const dir=new Vector3().subVectors(q,p).lerp(new Vector3().subVectors(r,q),v).normalize();
  drop=new Vector3().lerpVectors(p,q,v).addScaledVector(dir,-4.65)
 }
 const distance=()=>wrap(stop-truck.s,road.length);
 // Traffic can shove a parked truck between its own update and the
 // garrison update. Never release a seat on a stale arrival flag.
 const docked=()=>!truck.wreck&&!truck.captured&&Math.abs(truck.speed)<.3&&
  Math.min(distance(),road.length-distance())<1;
 function cancel(){
  manifest=[];stop=null;drop=null;arrived=retry=false;wait=0;
  onLoad(manifest)
 }
 function setLoad(list){
  if(!Array.isArray(list)||!list.length||list.length>2||
     !list.every(p=>typeof p?.id==='string'&&typeof p.type==='string')||
     new Set(list.map(p=>p.id)).size!==list.length)return false;
  manifest=list.map(p=>{
   const q={...p};
   if(q.side!==1||list.length>1)delete q.side;
   if(!Number.isInteger(q.wounds)||q.wounds<=0||q.wounds>=strength(q))delete q.wounds;
   return q
  });
  onLoad(manifest);return true
 }
 return {
  truck,get manifest(){return manifest},get stop(){return stop},get drop(){return drop},
  get destroyed(){return truck.wreck},get arrived(){return arrived&&docked()},
  get eta(){return stop==null||truck.wreck?null:arrived&&docked()?0:Math.ceil(distance()/10.5)},
  canReach:pos=>!truck.captured&&dropArc(road,pos)!=null,
  dispatch(pos,list){
   if(truck.captured||truck.wreck||truck.driverOut||manifest.length)return false;
   const arc=dropArc(road,pos);
   if(arc==null||!setLoad(list))return false;
   plan(arc);return true
  },
  // Only an exposed mesh can name a rider. Resolve against the live
  // ticket so a stale impact cannot remove his neighbour or a foot guard.
  hitRider(id,damage){
   if(truck.wreck||truck.captured||!(damage>0))return;
   const i=manifest.findIndex(q=>q.id===id);
   if(i<0)return;
   const q=manifest[i];
   q.wounds=(q.wounds||0)+(damage>=20?2:1);
   if(q.wounds<strength(q))return {killed:false};
   manifest.splice(i,1);
   if(!manifest.length)cancel();
   else{
    if(i===0)manifest[0].side=1;
    onLoad(manifest)
   }
   return {killed:true}
  },
  release(id){
   if(!arrived||!docked())return false;
   const index=manifest.findIndex(q=>q.id===id);
   if(index<0)return false;
   manifest.splice(index,1);
   truck.stop=Math.max(truck.stop,1.6);
   if(!manifest.length)cancel();else onLoad(manifest);
   return true
  },
  cancel,
  update(dt){
   if(stop==null||truck.wreck)return;
   const d=distance();
   // If an exit is obstructed, keep the manifest and try on the next lap.
   if(retry){
    if(d>8&&d<road.length-8)retry=false;
    return
   }
   if(arrived&&!docked()){arrived=false;wait=0}
   if(!arrived){
    const near=d<.45||d>road.length-.45;
    if(near&&Math.abs(truck.speed)<.3)arrived=true;
    else{
     if(d<28||near)truck.limit=Math.min(truck.limit,near?0:Math.sqrt(10*(d-.4)));
     return
    }
   }
   truck.limit=0;
   if((wait+=dt)>=maxWait){wait=0;arrived=false;retry=true}
  },
  snapshot:()=>stop==null?null:{stop,wait,arrived:arrived&&docked(),retry,manifest:manifest.map(p=>({...p}))},
  restore(s){
   cancel();
   if(truck.captured||!Number.isFinite(s?.stop)||s.stop<0||s.stop>=road.length||!setLoad(s.manifest))return;
   plan(s.stop);retry=s.retry===true;
   arrived=!retry&&s.arrived===true&&docked();
   wait=arrived&&Number.isFinite(s.wait)?Math.max(0,Math.min(maxWait,s.wait)):0
  }
 }
}
