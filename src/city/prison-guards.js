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
 const chest=new Vector3(),focus=new Map(),waveCool=new Map();
 const WAVE_INTERVAL=4.5;
 const ableTower=e=>!!e?.alive&&!e.yielded&&!e.held&&!e.disarmed&&!e.asleep&&
  e.state!=='combat'&&e.state!=='alarm'&&!(e.sees>0);
 // A running prisoner can prompt a call, never a sighting of the player.
 // Limit to two sight rays per guard per scan, only while runners are out.
 function watchEscape(s,placed,able,call){
  if(muted(s)||!s.people)return;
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
 const base=siteGuards(g,sites,over,raise,muted,{
  detail:prisonDetail,
  assign(m,e){
   e.prisonGuard=m.site.id;
   if(e.type==='officer')e.radioed=true
  },
  withdraw:prisonWithdrawal(g),
  watch:watchEscape,
  message:runner=>runner?'Guard reporting a breakout':'Prison guard calling for help'
 });
 function focusTowers(s,pos,duration=25){
  if(!s?.men||over(s)||!(duration>0))return 0;
  let count=0;
  for(const m of s.men){
   if(m.type!=='sniper')continue;
   const e=base.placed.get(m.id);
   if(!ableTower(e))continue;
   const yaw=yawTo(e.pos,pos);
   e.turnT=duration;e.turnYaw=yaw;e.faceYaw=yaw;e.lookT=0;
   if(e.stim?.copy)e.stim.copy(pos);
   focus.set(e.id,{site:s,yaw,target:pos.clone(),left:duration});
   count++
  }
  return count
 }
 function tickFocus(dt,on){
  for(const [id,f] of focus){
   const e=base.placed.get(id);
   if(!on||over(f.site)||!ableTower(e)||(f.left-=dt)<=0){
    if(e){
     if(e.turnT>0)e.turnT=0;
     if(ableTower(e)&&e.faceYaw===f.yaw)e.faceYaw=e.postYaw??null
    }
    focus.delete(id);continue
   }
   e.turnT=f.left;e.turnYaw=f.yaw;e.faceYaw=f.yaw;
   if(e.state==='suspicious'&&!(e.rate>0)&&e.stim?.copy)e.stim.copy(f.target)
  }
 }
 function pullRunners(dt,on){
  if(!on){waveCool.clear();return}
  for(const s of sites){
   if(over(s)||!s.people||!s.local){waveCool.delete(s.id);continue}
   const yard=[],main=[];
   for(const q of s.people.prisoners){
    if(!q.index||q.state!=='running'||q.wait>0)continue;
    const [lx,lz]=s.local(q.pos.x,q.pos.z);
    if(lz>-3||lx<-16){
     yard.push(q);
     if(lx>-15&&lz>-3)main.push(q)
    }
   }
   if(!yard.length||(!s.state?.riot&&yard.length<2)){waveCool.delete(s.id);continue}
   const left=(waveCool.get(s.id)??0)-dt;
   if(left>0){waveCool.set(s.id,left);continue}
   const pool=main.length?main:yard;
   let pick=pool[0],best=-1;
   for(const q of pool){
    const d=g.player?.pos?q.pos.distanceToSquared(g.player.pos):0;
    if(d>best){best=d;pick=q}
   }
   base.challenge(s,pick.pos.clone(),2);
   waveCool.set(s.id,WAVE_INTERVAL)
  }
 }
 function update(dt,on=true){
  base.update(dt,on);
  tickFocus(dt,on);
  pullRunners(dt,on)
 }
 function restore(data){
  focus.clear();waveCool.clear();
  base.restore(data)
 }
 return {...base,update,restore,focusTowers,focused:id=>focus.get(id)||null}
}
