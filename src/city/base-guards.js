// Clearance posts are on the approach to each controlled layer. A guard
// crossing the next threshold would make his own badge unobtainable.
import {baseRounds} from './occupation-variants.js';
import {Vector3} from 'three';
import {siteGuards} from './site-guards.js';
import {yawTo} from '../ai/types.js';

export function baseDetail(s,presence=1){
 const men=[];
 function add(role,type,x,z,toX,toZ,opt={}){
  const pos=s.at(x,z,type==='sniper'?6:0),look=s.at(toX,toZ);
  const patrol=opt.fixed?[]:[pos,look,...(opt.rest||[]).map(([x,z])=>s.at(x,z))];
  const m={id:'base-'+s.id+'-'+role,type,pos,yaw:yawTo(pos,look),patrol};
  if(opt.tier)m.tier=opt.tier;
  if(opt.mount)m.mount=true;
  if(opt.commander)m.commander=true;
  if(opt.inspector)m.inspector=true;
  men.push(m)
 }
 add('pass','officer',-14,58,8,58,{tier:1});
 add('works','officer',16,40,-18,40,{tier:2});
 add('lab','officer',-11,-27,11,-27,{tier:3,rest:[[11,-46],[-11,-46]]});
 add('command','heavy',4,-38,0,-32,{fixed:true,commander:true});
 add('front','sniper',47,48,8,40,{fixed:true});
 add('rear','sniper',-48,-46,-40,20,{fixed:true});
 add('gun','rifleman',-27,33,0,48,{fixed:true,mount:true});
 add('fence','rifleman',-40,31,-40,-38);
 add('cross','rifleman',-23,19,23,19);
 add('service','rifleman',27,-37,27,11);
 add('hall','rifleman',18,-20,-18,-20);
 // Keep the inspector separate from the three credential holders.
 add('inspector','officer',-27,-32,-27,13,{inspector:true});
 add('relief','rifleman',40,-23,40,27);
 if(presence>1.25)add('rear-watch','heavy',40,-38,40,38);
 return baseRounds(s,men)
}

export function baseGuards(g,sites,over,raise,muted=()=>false){
 const at=e=>{
  if(e.alive||e.yielded)return e.pos;
  const body=g.ai.bodies?.find(b=>b.enemy===e);
  return body?.carried?g.player.pos:body?.pos||e.pos
 };
 return siteGuards(g,sites,over,raise,muted,{
  detail(s,presence){
   const men=baseDetail(s,presence);
   s.officers=men.filter(m=>m.tier).map(m=>m.id);
   s.checkers=[...s.officers,men.find(m=>m.inspector).id];
   s.gunner=men.find(m=>m.mount).id;
   return men
  },
  assign(m,e){
   e.baseGuard=m.site.id;
   // The facility owns the only radio call. Ordinary officers otherwise
   // call campaign reinforcements independently even when power is cut.
   if(m.tier){e.radioed=true;e.clearance=m.tier}
   if(m.inspector){e.radioed=true;e.baseInspector=true}
   if(m.commander)e.baseCommand=true;
   if(m.mount){
    e.baseMount=true;
    e.duty=()=>e.baseMount;
    e.chatCd=1e9
   }
  },
  message:()=>'Base guard calling for help',
  responds:e=>!e.baseMount&&!e.baseCommand&&!e.clearance&&!e.baseInspector,
  permitted:(s,pos)=>g.player.mode!=='drive'&&!g.vehicles?.mine&&!g.player.carrying&&
   g.city.bases?.permitted?.(s,pos),
  // A badge follows a body when dragged or dropped. On reload no corpse
  // is manufactured to hold it; the saved point is the pickup itself.
  fallen(e,row){if(e.clearance)row.at=at(e).toArray()},
  position(e,row){if(e)return at(e);return row?.at?new Vector3().fromArray(row.at):null},
  restore(m,row,q){
   if(!m.tier||row.hp!==0)return;
   const pos=Array.isArray(q.at)&&q.at.length===3&&q.at.every(Number.isFinite)?
    new Vector3().fromArray(q.at):m.pos;
   const paths=g.ai.debug?.paths;
   const snap=pos.distanceToSquared(m.pos)<250**2&&(paths?.snap?paths.snap(pos,new Vector3(),3):pos);
   row.at=(snap&&snap.distanceToSquared(pos)<3**2?snap:m.pos).toArray()
  }
 })
}
