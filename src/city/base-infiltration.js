// One optional intervention per annex. None issues a pass or claims a
// prototype. Locks use the base save, temporary diversions use live AI.
import {L} from '../world/textures.js';
import {patrolDetail} from './muster.js';
import {yawTo} from '../ai/types.js';

const actions={
 baths:['Shunt calls for 45s · draws a guard',1.4],
 stairs:['Vent steam at the middle gate for 28s',1.25],
 liberty:['Open outer gates · draws a patrol',1.8],
 rustaveli:['Send patrols to the east fence',1.8],
 vera:['Page the lab officer to the west lab door',1.6],
 mast:['Overload vault lock · loud in 12s',2.4]
};

export function baseInfiltration(g,guards,defense,breach){
 const jobs=new Map();
 const say=(text,mood='good')=>g.ui?.toast?.(text,mood);
 const muted=s=>!!jobs.get(s)?.phone;
 function release(row){for(const job of row.details)job.release()}
 function reset(){
  for(const row of jobs.values())release(row);
  jobs.clear()
 }
 function staff(s){
  const rows=s.id==='vera'?[[s.officers[2],-19,-32,-22,-32]]:
   [['base-'+s.id+'-fence',40,6,48,6],['base-'+s.id+'-cross',27,18,30,18]];
  return rows.flatMap(([id,x,z,fx,fz])=>{
   const e=guards.man(id).enemy,goal=s.at(x,z);
   if(!e?.alive||e.held||e.yielded||e.asleep||e.disarmed||e.duty||e.script||e.chat||e.egress||
    e.turnT>0||e.awareness>.15||!['post','patrol'].includes(e.state)||e.pos.distanceToSquared(goal)<9)return [];
   return [{e,goal,yaw:yawTo(goal,s.at(fx,fz))}]
  })
 }
 function spent(s){
  const q=s.state;
  return q.captured||s.id==='liberty'&&q.open[1]||s.id==='mast'&&q.open[3]||s.id==='vera'&&q.cards[3]
 }
 function hint(s){
  if(!s.station||!actions[s.id]||spent(s)||jobs.has(s)||Math.abs(g.player.pos.y-s.y)>2)return;
  if(g.player.pos.distanceToSquared(s.station)<11**2&&s.local(g.player.pos.x,g.player.pos.z)[0]<-43)
   return 'Optional · '+actions[s.id][0]
 }
 function attach(s,offer){
  if(!s.station||!actions[s.id])return;
  const [text,hold]=actions[s.id],q=s.state;
  offer('station',s.station,text,hold,item=>{
   if(spent(s)||!g.player.grounded||g.player.handsBusy)return false;

   const row=jobs.get(s);
   if(row)item.deny=row.fuse?'Vault overload · '+Math.ceil(row.fuse)+'s':row.phone?
    'Calls diverted · '+Math.ceil(row.phone)+'s':'Panel resetting · '+Math.ceil(row.left)+'s';
   else if(s.id==='baths'&&defense.muted(s))item.deny='Calls already disabled';
   else if(s.id==='vera'||s.id==='rustaveli'){
    if(g.ai.alert!=='calm')item.deny='Wait for the search to end';
    else if(!staff(s).length)item.deny='No answer on the line'
   }
   return true
  },()=>{
   const row={left:90,details:[]};
   switch(s.id){
    case 'baths':
     row.phone=45;
     guards.challenge(s,s.at(-40,-31));
     say('Calls diverted for 45s · gun still live','warn');break;
    case 'stairs':
     g.city.steam.annex(s.at(0,27));
     say('Steam at the middle gate for 28s · lock unchanged');break;
    case 'liberty':
     q.open[1]=true;
     guards.challenge(s,s.at(-40,49),2);
     say('Outer gates open · watch the patrol','warn');break;
    case 'rustaveli':
    case 'vera':
     for(const {e,goal,yaw} of staff(s))row.details.push(patrolDetail(e,goal,yaw,26));
     if(!row.details.length)return;
     say(s.id==='vera'?'Officer called to the west lab door':'East fence detail · '+row.details.length+' answering');break;
    case 'mast':
     row.fuse=12;
     say('Vault lock fails in 12s · guards will search','warn');break
   }
   jobs.set(s,row);
   g.audio?.playAt?.('lock_snap',s.station)
  },2.05)
 }
 function update(dt,on){
  for(const [s,row] of jobs){
   if(!on||s.state.captured||!s.near||(row.left-=dt)<=0){
    release(row);jobs.delete(s);continue
   }
   if(row.phone&&(row.phone-=dt)<=0){row.phone=0;if(!defense.muted(s))say('Base calls restored','warn')}
   if(row.fuse&&(row.fuse-=dt)<=0){
    row.fuse=0;
    if(breach(s,3,s.gates[4].pos))say('Vault lock blown · patrols searching','warn')
   }
   for(let i=row.details.length-1;i>=0;i--){
    const job=row.details[i];
    if(g.ai.alert==='combat')job.release();
    if(!job.update(dt))row.details.splice(i,1)
   }
  }
 }
 return {attach,update,muted,reset,hint}
}

// Small static fittings on the same atlas and local transform as the bench.
export function buildStation(B,s){
 const iron=0x41413f,rust=0xab4836,cream=0xe1cd9f,gold=0xc99b4d,green=0x407566;
 const box=(x,y,z,w,h,d,c)=>B.box(x,y,z,w,h,d,L.metalWorn,c);
 const cyl=(x,y,z,r,h,c,n=8)=>B.cyl(x,y,z,r,h,n,L.metal,c);
 B.at(-47,s.y+.93,-36,0,()=>{
  box(0,0,0,1,.07,.64,iron);
  if(s.id==='stairs'){
   cyl(0,.07,0,.13,.18,green);cyl(0,.25,0,.045,.17,iron);
   for(let i=0;i<8;i++){
    const knot=j=>[Math.cos(j*Math.PI/4)*.29,.41,Math.sin(j*Math.PI/4)*.29];
    B.beam(knot(i),knot(i+1),.043,.045,L.metalWorn,rust)
   }
   for(const n of [0,Math.PI/2])B.box(0,.393,0,.55,.032,.035,L.metal,rust,{ry:n})
  }else if(s.id==='vera'){
   cyl(0,.07,0,.24,.05,cream);B.lathe(0,.12,0,[[.22,0],[.21,.09],[.12,.155],[0,.155]],10,L.metal,gold);
   cyl(0,.275,0,.024,.055,iron);cyl(0,.33,0,.055,.023,rust)
  }else if(s.id==='liberty'||s.id==='mast'){
   const mast=s.id==='mast';
   for(const x of [-.22,.22]){
    box(x,.07,0,.31,.15,.44,mast?rust:green);
    B.beam([x,.21,0],[x,.5,-.2],.06,.06,L.metal,iron);
    box(x,.48,-.2,.23,.081,.09,gold)
   }
   if(mast)for(let i=0;i<4;i++)cyl(.08-i*.055,.07,.17,.023,.29,cream,6)
  }else{
   box(0,.07,-.07,.89,.4,.39,s.id==='baths'?green:iron);
   for(const x of [-.19,.19]){
    box(x,.26,.128,.19,.12,.016,cream);
    box(x,.3,.14,.015,.07,.009,iron);
    cyl(x,.07,.218,.055,.074,rust)
   }
   if(s.id==='rustaveli'){
    box(0,.55,-.07,.67,.07,.105,iron);
    for(const x of [-.29,.29])box(x,.47,-.07,.13,.085,.15,iron)
   }else for(let i=0;i<4;i++)box(i*.12-.18,.47,0,.05,.09,.05,gold)
  }
 })
}
