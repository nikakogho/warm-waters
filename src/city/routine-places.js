// Where the garrison's working day can happen: a flat piece of wall behind the walkers, and stretches of paving long and clear
// enough for a squad. Nothing is measured at load. A few metres of street round the player are looked at in every frame and
// remembered, so that a scene only has to choose.
import {Vector3} from 'three';
import {districtAt} from './occupation.js';
import {locationsFor} from './shop-sites.js';
import {boardsFor} from './activity-data.js';

export const STEP=6;                          // metres between two looks at the same pavement
export const REACH=270;                       // how far round the player the street is looked at
const down=new Vector3(0,-1,0),o=new Vector3(),d=new Vector3(),q=new Vector3();
const HOLY=/church|cathedral|mosque|synagogue|monastery|chapel|temple/i;

export function routinePlaces(g){
 const u=g.world.uptown,ph=g.physics,H=g.world.groundAt,streets=[];
 // the walkers keep to `line` metres from the middle of the road, the files march behind them
 const add=(id,pts,line,files)=>{let n=0;for(let i=1;i<pts.length;i++)n+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);streets.push({id,pts,line,files,length:n})};
 for(const [i,r] of u.roads.entries())add('road'+i,r,10.9,[12.55,13.5]);
 for(const l of u.lanes||[])add(l.label,l.points,5.87,[7.3,8.25]);
 // what must stay free: doors one goes through, desks, stations, and every place of worship by a good distance
 const keep=[];
 const off=(list,r)=>{for(const p of list)if(Number.isFinite(p?.x))keep.push({x:p.x,z:p.z,r})};
 off(locationsFor(u),7);off(Object.values(u.chapters||{}).map(([x,z])=>({x,z})),7);off((u.relays||[]).map(([x,z])=>({x,z})),5);
 off(boardsFor(u),5);off(u.stops||[],0);off(u.army?.gates||[],17);off(u.forts||[],34);off([u.avenueChurch],48);
 off((g.world.geo?.blds||[]).filter(b=>HOLY.test((b.cls||'')+' '+(b.name||''))).map(b=>({x:b.c?.[0],z:b.c?.[1]})),48);
 const doors=(u.frontage?.shops||[]).map(s=>({...s}));
 const marks=[];
 for(const st of streets)for(const side of [-1,1]){
  let last=null;
  for(let s=9;s<st.length-9;s+=STEP){
   const [x,z]=u.along(st.pts,s,side*st.line);if(z>-205)continue;
   const m={st,side,s,x,z,district:districtAt({x,z},true),prev:last?.s===s-STEP?last:null,wall:undefined,run:undefined};
   if(m.prev)m.prev.next=m;marks.push(m);last=m
  }
 }
 const near=(x,z,more=0)=>keep.some(k=>k.r&&(x-k.x)**2+(z-k.z)**2<(k.r+more)**2);
 // a man fits here and stands on the pavement: its height, or null
 function floor(x,z,y,tol=.32){
  const h=ph.raycast(o.set(x,y+.9,z),down,1.9);
  if(!h||h.normal.y<.86||Math.abs(h.point.y-y)>tol)return null;
  const k=ph.depenetrate(q.set(x,h.point.y+.03,z),.3,1.72);
  return k.wall||k.ceil?null:h.point.y
 }
 function wallAt(m){
  const {st,side,s}=m,[a,b]=u.along(st.pts,s,side*(st.line+1));let nx=m.x-a,nz=m.z-b;const l=Math.hypot(nx,nz);
  if(l<.7||l>1.4||near(m.x,m.z))return null;nx/=l;nz/=l;const tx=-nz,tz=nx,y=H(m.x,m.z);
  const depth=k=>{const at=e=>{const h=ph.raycast(o.set(m.x+tx*k,y+e,m.z+tz*k),d.set(-nx,0,-nz),8);return h?h.distance:99};return Math.max(at(.45),at(1.3))};
  const w=depth(0);if(w<2.6||w>7.6||Math.abs(depth(1.5)-w)>.3||Math.abs(depth(-1.5)-w)>.3)return null;
  const p={x:m.x-nx*w,z:m.z-nz*w,nx,nz,tx,tz,yaw:Math.atan2(-nx,-nz),deep:w,district:m.district,mark:m};
  p.at=(along,out)=>({x:p.x+tx*along+nx*out,z:p.z+tz*along+nz*out});
  let lo=1e9,hi=-1e9;
  for(const e of [-1.5,0,1.5])for(const n of [.42,1.45]){const c=p.at(e,n),h=floor(c.x,c.z,y,.5);if(h===null)return null;lo=Math.min(lo,h);hi=Math.max(hi,h);if(!e&&n<1)p.y=h}
  if(hi-lo>.3||doors.some(k=>(k.x-p.x)**2+(k.z-p.z)**2<2.3**2))return null;
  return p
 }
 // both files of a squad pass from this mark to the next
 function runAt(m){
  if(!m.next||near(m.x,m.z,-1))return false;
  if((u.army?.beats||[]).some(b=>Math.hypot(b.x-m.x,b.z-m.z)<27))return false;
  for(const f of m.st.files)for(let k=0;k<STEP;k+=1.5){
   const c=point(m.st,m.side,m.s+k,f);
   if(u.distance&&u.distance(c.x,c.z)<10.25||floor(c.x,c.z,H(c.x,c.z),.3)===null)return false
  }
  return true
 }
 // the survey turns in corners; a file rounds them
 function point(st,side,s,f){
  let x=0,z=0;for(const k of [-3,0,3]){const [a,b]=u.along(st.pts,Math.max(0,Math.min(st.length,s+k)),side*f);x+=a/3;z+=b/3}
  return {x,z}
 }
 let list=[],lx=1e9,lz=1e9,i=0;
 function scan(ms=.18){
  const p=g.player.pos;
  if(Math.hypot(p.x-lx,p.z-lz)>30){lx=p.x;lz=p.z;i=0;list=marks.filter(m=>(m.d=Math.hypot(m.x-lx,m.z-lz))<REACH).sort((a,b)=>a.d-b.d)}
  const t0=performance.now();
  while(i<list.length){const m=list[i];if(m.wall===undefined)m.wall=wallAt(m);else if(m.run===undefined)m.run=runAt(m);else{i++;continue}if(performance.now()-t0>ms)return}
 }
 // Resolve the war receipt when a route is requested. The geometry cache
 // outlives both liberation and loading an earlier save.
 function reserved(q,pad=0){
  const war=g.city.war,sites=g.city.warDepots?.sites;
  if(!sites||!war?.active)return false;
  for(const s of sites)if(s.kind==='supply'&&(q.x-s.x)**2+(q.z-s.z)**2<(65+pad)**2&&
    !war.done(s.id)&&!war.free(s.district))return true;
  return false
 }
 // Leave room for the last untested step and the outside file of a squad.
 const pass=m=>m?.run&&!reserved(m,STEP+3);
 // the whole clear stretch round a mark
 function stretch(m){
  if(!pass(m))return null;let a=m,b=m;
  while(pass(a.prev)&&a.prev.district===m.district)a=a.prev;while(pass(b.next)&&b.next.district===m.district)b=b.next;
  return {st:m.st,side:m.side,from:a.s,to:b.s+STEP,district:m.district}
 }
 return {marks,streets,doors,reserved,scan,floor,stretch,point,near,get list(){return list},wallAt,runAt}
}
