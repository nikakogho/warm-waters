// A visit belongs to the story, never to an occupied district or a recycled patrol.
const phases=['drive','visit','recalled','yielded','custody','exchange','resolved','dead'];
const validPoint=q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite);
const record=o=>o&&typeof o==='object'&&!Array.isArray(o)?structuredClone(o):{};
export const gap=(a,b)=>validPoint(a)&&validPoint(b)?Math.hypot(a[0]-b[0],a[1]-b[1]):Infinity;
export function keyState(data){
 const d=data||{},outcome=['keys','staff','hearing','published'].includes(d.outcome)?d.outcome:null;
 const foot=validPoint(d.foot)?[...d.foot]:null;
 const dead=d.phase==='dead'||d.dead===true;
 const phase=dead?'dead':outcome?'resolved':foot&&phases.includes(d.phase)&&d.phase!=='resolved'?d.phase:'drive';
 const seconds=t=>Number.isFinite(t)?Math.max(0,t):0;
 return {phase,foot,dead,outcome,notified:[1,2].includes(d.notified)?d.notified:0,read:d.read===true,requested:d.requested===true,visits:Math.max(0,d.visits|0),
  car:['stolen','wrecked'].includes(d.car)?d.car:'ok',escort:d.escort==='lost'?'lost':'ok',
  remaining:Math.min(45,seconds(d.remaining)),after:seconds(d.after),
  cars:record(d.cars),people:record(d.people),review:record(d.review)}
}
export function advanceKey(s,dt){
 if(s.outcome){s.after+=dt;return}
 if(s.phase==='dead'){s.dead=true;return}
 if(s.phase!=='visit')return;
 if(s.requested){s.phase='recalled';return}
 s.remaining=Math.max(0,s.remaining-dt);
 if(!s.remaining&&s.car==='ok'){s.phase='drive';s.foot=null}
}
export function keyOptions(s,site,paired){
 const list=[];
 const offer=(id,at,label)=>list.push({id,at,label});
 if(s.outcome)return list;
 if(!s.read)offer('read',site.desk,'Compare the driver’s copy with the signed order');
 if(['drive','visit','yielded','recalled','dead'].includes(s.phase)&&s.read){
  if(s.phase!=='drive')offer('publish',site.publish,'Publish the exception · Forgo custody');
  if(['drive','visit'].includes(s.phase)&&!s.requested&&paired)offer('recall',site.radio,'Call the officer for a dispatch review');
  if(['recalled','yielded'].includes(s.phase))offer('take',s.foot,'Take Lt Sokolov into custody · Lead him to the contact')
 }
 if(s.phase==='custody'&&gap(s.foot,site.contact)<=4)offer('deliver',site.contact,'Hand over the officer alive · Hear both offers');
 if(s.phase==='exchange'&&gap(s.foot,site.contact)<=4){
  offer('return',site.keys,s.car==='ok'?'Return the keys now':'Send the commander’s staff car now');
  offer('hearing',site.hearing,'Open the claims hearing · Couple walks home')
 }
 return list
}
export function chooseKey(s,site,id,paired,player){
 const action=keyOptions(s,site,paired).find(o=>o.id===id);
 if(!action||gap(action.at,player)>2.25)return false;
 if(id==='read')s.read=true;
 if(id==='recall'){s.requested=true;if(s.phase==='visit')s.phase='recalled'}
 if(id==='take')s.phase='custody';
 if(id==='deliver')s.phase='exchange';
 if(['publish','return','hearing'].includes(id)){
  s.outcome=id==='publish'?'published':id==='return'?(s.car==='ok'?'keys':'staff'):'hearing';
  s.dead=s.phase==='dead';
  if(!s.dead)s.phase='resolved';
  s.after=0
 }
 return true
}
