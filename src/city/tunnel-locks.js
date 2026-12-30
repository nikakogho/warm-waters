// Doors of the underground routes. Three kinds: 'card' takes a clearance stolen in that district's base (or the captured base),
// 'blast' gives way to the player's own explosives, 'oneway' has its bolt on one face only. Once open, a door stays open for good.
//
//   tunnelLocks(g,[{id,pos,normal,district,tier,method,setOpen,width?}])
// pos: middle of the doorway at floor level. normal: across the doorway, level; for 'oneway' it points to the side with the bolt.
// setOpen(true|false) switches the collider and the picture, and is called only on a change, from update().
import {Vector3} from 'three';
import {DISTRICTS} from './war-plan.js';

const NEAR=30,FAR=40,USE=2,THICK=.9,BLAST=3;
const METHODS=['card','blast','oneway'];
const finite=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);

export function tunnelLocks(g,doors=[]){
 const {city:c,bus,player:p}=g;
 if(!doors.length||g.replayId){
  // No tunnels on the Compact map, no way in during a replay. Hand the saved doors back untouched.
  let archive,shut=false;
  return {doors:[],isOpen:()=>false,update(){if(shut)return;shut=true;for(const d of doors)d.setOpen(false)},snapshot:()=>archive,restore(q){archive=q}}
 }
 const open=new Set(),blown=new Set(),a=new Vector3(),b=new Vector3();   // open keeps ids it does not know: a later version may have them again
 const rows=doors.map(d=>{
  const n=new Vector3(d.normal.x,0,d.normal.z);
  if(!METHODS.includes(d.method)||!finite(d.pos)||!(n.length()>.01))throw Error('Bad tunnel door '+d.id);
  return {...d,n:n.normalize(),half:(d.width||2)/2,at:new Vector3().copy(d.pos),shown:undefined,off:null}
 });
 if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Two tunnel doors share an id');

 // depth: metres in front of the door, along: metres from its middle
 const depth=(r,q)=>(q.x-r.pos.x)*r.n.x+(q.z-r.pos.z)*r.n.z;
 const along=(r,q)=>(q.x-r.pos.x)*r.n.z-(q.z-r.pos.z)*r.n.x;
 const live=()=>g.mission?.id==='stairs'&&!!g.story?.roaming&&!c?.chapters?.inside&&!g.metro?.active;
 const free=()=>live()&&p.alive&&p.mode==='walk'&&!p.carrying&&!g.vehicles?.mine;
 function cleared(r){
  const s=c?.bases?.sites?.find(s=>s.id===r.district);
  return !!s&&(s.captured===true||s.state?.captured===true||s.state?.cards?.[r.tier]===true)
 }
 function release(r,how){
  if(open.has(r.id))return;
  open.add(r.id);show(r);
  g.audio?.playAt?.(how==='blast'?'impact_metal':'lock_snap',r.pos,{volume:how==='blast'?2:1});
  g.audio?.playAt?.('cage_open',r.pos);
  g.ui?.toast?.(how==='blast'?'Tunnel door blown open':how==='card'?'Clearance accepted · Tunnel open':'Bolt drawn · Tunnel open both ways','good');
  bus?.emit?.('city:tunnelOpen',{id:r.id,method:how,district:r.district,pos:r.pos.clone?.()||{...r.pos}});
  c?.requestSave?.()
 }

 // ---- the doorway
 const inDoor=(r,q,reach)=>finite(q)&&Math.abs(q.y-r.pos.y)<2.5&&Math.abs(depth(r,q))<reach&&Math.abs(along(r,q))<r.half+.4;
 // After loading an older save somebody may stand where the door belongs. Wait until he has stepped out rather than shut it on him.
 const occupied=r=>inDoor(r,p.pos,p.mode==='drive'?3.5:THICK)||!!g.ai?.enemies?.some(e=>e.alive&&inDoor(r,e.pos,THICK));
 function show(r){
  const want=open.has(r.id);
  if(r.shown===want||!want&&occupied(r))return;
  r.shown=want;r.setOpen(want)
 }

 // ---- [E]
 function attach(r){
  r.off=p.addInteractable({kind:'tunnel',id:'tunnel-'+r.id,pos:r.at,radius:USE,once:false,hold:.8,text:'Open the tunnel door',
   enabled(){
    this.deny=null;
    if(!free()||r.shown!==false||open.has(r.id)||blown.has(r))return false;
    if(r.method==='card'){
     this.text='Scan clearance '+r.tier;this.hold=.7;
     if(!cleared(r))this.deny='Needs clearance '+r.tier+' from the '+(DISTRICTS[r.district]?.name||'Abanotubani')+' base'
    }else if(r.method==='blast')this.deny='Sealed · Set an explosive against it';
    else{
     this.text='Draw the bolt';this.hold=1.1;
     if(depth(r,p.pos)<=0)this.deny='Bolted from the other side'
    }
    return true
   },
   onUse(){
    if(!free()||open.has(r.id)||r.method==='blast'||r.method==='card'&&!cleared(r)||r.method==='oneway'&&depth(r,p.pos)<=0)return;
    release(r,r.method)
   }})
 }
 function detach(r){r.off?.();r.off=null}
 bus?.on?.('reset',()=>{blown.clear();rows.forEach(detach)});

 // ---- explosives. weapons.explode() names who set it off; mines, grenades, rockets and drums he lit all say 'player'.
 // It measures who is hurt AFTER telling us, so the door may only give way on the next update: until then it still shields him.
 bus?.on?.('explosion',e=>{
  if(e?.by!=='player'||!finite(e.pos)||!live())return;
  for(const r of rows)if(r.method==='blast'&&r.shown===false&&!open.has(r.id)&&reaches(r,e))blown.add(r)
 });
 function reaches(r,{pos,radius=6}){
  const d=depth(r,pos),w=along(r,pos),aside=Math.max(0,Math.abs(w)-r.half),dy=pos.y-r.pos.y;
  if(dy<-.6||dy>3||Math.hypot(d,aside)>Math.min(BLAST,radius*.5))return false;
  if(Math.abs(d)<.35&&!aside)return true;                                       // stuck on the door itself
  const side=d<0?-1:1,x=Math.max(-r.half*.7,Math.min(r.half*.7,w));
  a.set(pos.x,pos.y+.3,pos.z);
  return [.9,1.6].some(h=>g.physics.lineOfSight(a,b.set(r.pos.x+r.n.x*side*.35+r.n.z*x,r.pos.y+h,r.pos.z+r.n.z*side*.35-r.n.x*x)))
 }

 function update(){
  for(const r of blown){blown.delete(r);release(r,'blast')}
  for(const r of rows){
   show(r);
   const far=Math.hypot(p.pos.x-r.pos.x,p.pos.y-r.pos.y,p.pos.z-r.pos.z);
   if(r.off&&(far>FAR||open.has(r.id)))detach(r);
   else if(!r.off&&far<NEAR&&!open.has(r.id))attach(r);
   // The prompt looks for a clear line to its own point, so keep that point on his side of the door
   if(r.off){const s=depth(r,p.pos)<0?-.45:.45;r.at.set(r.pos.x+r.n.x*s,r.pos.y,r.pos.z+r.n.z*s)}
  }
 }
 return {doors:rows,isOpen:id=>open.has(id),update,
  snapshot:()=>({v:1,open:[...open]}),
  restore(q){
   blown.clear();open.clear();
   for(const id of Array.isArray(q?.open)?q.open.slice(0,256):[])if(typeof id==='string'&&id)open.add(id)
  }
 }
}
