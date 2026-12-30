// Street posts, never mission enemies. Two high watches cover the main gate
// and rear wall. Time the west patrol for a gap along the service entrance.
import {prisonRounds} from './occupation-variants.js';
import {prisonWithdrawal} from './prison-withdrawal.js';
import {Vector3} from 'three';
import {siteGuards} from './site-guards.js';
import {wrap,yawTo} from '../ai/types.js';

export function prisonDetail(s,presence=1){
 const men=[];
 function add(role,x,z,toX,toZ,type='rifleman',walk=true){
  const tower=type==='sniper',pos=s.at(x,z,tower?5:0),look=s.at(toX,toZ);
  men.push({id:'prison-'+s.id+'-'+role,type,pos,yaw:yawTo(pos,look),patrol:walk?[pos,look]:[]})
 }
 add('front',26,25,4,20,'sniper',false);
 add('rear',-26,-25,12,-24,'sniper',false);
 add('gate',3,27,2,35,'rifleman',false);
 add('service',-22,-17,-22,19);
 add('yard',18,6,-11,6);
 add('north',20,-24,-20,-24);
 add('hall',10,-12,-13,-12);
 if(presence>1.25)add('heavy',21,0,21,20,'heavy');
 return prisonRounds(s,men)
}

export function prisonGuards(g,sites,over,raise,muted=()=>false){
 const chest=new Vector3();
 // A running prisoner can prompt a call, never a sighting of the player.
 // Limit to two sight rays per guard per scan, only while runners are out.
 function watchEscape(s,placed,able,call){
  if(!s.people)return;
  const rows=s.people.prisoners;
  if(!rows.some(q=>q.state==='running'&&q.wait<=0))return;
  for(const m of s.men){
   const e=placed.get(m.id);
   if(!able(e)||e.aid)continue;
   let rays=0;
   for(const q of rows){
    if(q.state!=='running'||q.wait>0)continue;
    chest.copy(q.pos);chest.y+=1.2;
    const d=e.eye.distanceToSquared(chest);
    if(d>23**2||Math.abs(wrap(yawTo(e.eye,chest)-e.yaw))>1.15)continue;
    const lit=g.world.lightAt?.(q.pos)??-1;
    if(lit>=0&&d>(9+32*lit)**2||g.city.steam?.blocks?.(e.eye,chest))continue;
    if(g.physics.lineOfSight(e.eye,chest)){call(s,e,q.pos.clone());return}
    if(++rays===2)break
   }
  }
 }
 return siteGuards(g,sites,over,raise,muted,{
  detail:prisonDetail,
  assign(m,e){
   e.prisonGuard=m.site.id;
   if(e.type==='officer')e.radioed=true
  },
  withdraw:prisonWithdrawal(g),
  watch:watchEscape,
  message:runner=>runner?'Guard reporting a breakout':'Prison guard calling for help'
 })
}
