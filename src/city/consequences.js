import {watchConduct} from './conduct.js';
import {districtAt} from './occupation.js';

// News moves through existing conversations. Nobody interrupts the firefight,
// calls Tako on a dead radio or gets a subtitle from across the city.
const news={
 release:{
  baths:'He left his boots by the towels. Went home in a pair of bath slippers.',
  stairs:'He asked me where the steps came out. He’d only ever come up in a truck.',
  liberty:'The driver let him ride under the blankets. Charged him for one seat.',
  rustaveli:'He came through the stage door in his socks. Wardrobe found him a coat.',
  vera:'He took the black pieces. His hands shook so much we had to throw the dice for him.',
  mast:'He bought a ticket down. The girl at the window gave him the children’s fare.'
 },
 driver:'He walked home with the keys in his pocket. Said you never even asked him to get out.',
 parked:'She went out for bread. By the time she came back the car was gone.',
 parcel:'We heard the evening news on the kitchen radio. Those little batteries made it all the way through.',
 seized:'They opened the parcel at the barrier. We had to save the last battery for the night watch.',
 question:'They keep changing the watch. What he told you was true when he told you.',
 confidence:'You let him go after he talked. Keep his name off the list by the door.',
 injury:'The patrol saw you shoot a man with his hands up. Now they won’t lay down their guns.',
 execution:'One of them saw what happened after he gave up. What do I tell the next one?',
 wound:'They had to find their own dressings. Next time, look before you fire.',
 aid:'Someone came by asking how to wash blood out of a dressing. I gave them a clean one.'
};
export function installConsequences(g){
 const book=g.city.progression;
 const area=pos=>districtAt(pos,!!g.world?.uptown?.survey);
 let notes=[],wounds=new Map();
 function remember(key,district,kind){
  notes=notes.filter(n=>n.key!==key);
  if(kind!=='unseen'){
   // Keep one copy of each piece of neighbourhood news, even after a large fight.
   notes=notes.filter(n=>n.kind!==kind||n.district!==district);
   notes.push({key,district,kind});
   if(notes.length>24)notes.shift()
  }
  g.city.requestSave?.()
 }
 g.bus.on('vehicle:stolen',({district,driver,cost})=>{
  if(driver||cost>0)remember('car:'+district,district,driver?'driver':'parked')
 });
 for(const [event,kind] of [['parcelRescued','parcel'],['parcelSeized','seized']]){
  g.bus.on('city:'+event,({district})=>remember('batteries:'+district,district,kind))
 }
 function apply({kind,id,post},mission,district){
  if(!Object.hasOwn(news,kind)&&kind!=='unseen'||['confidence','driver','parked','parcel','seized'].includes(kind)||
     typeof id!=='string'||!id.length||id.length>96)return;
  const key=(post?'street':mission)+':'+id;
  const claimed=k=>book.claimed('conduct:'+k+':'+key);
  // The same prisoner can be wounded and then killed. A second report can
  // increase a penalty, but never charge the full cost of both incidents.
  const injured=claimed('injury');
  if(claimed('execution')||injured&&kind!=='execution'||
     claimed('unseen')&&kind!=='execution'&&kind!=='injury')return;
  const before=book.rep;
  let delta=0;
  switch(kind){
   case 'release': delta=1;break;
   case 'execution': delta=injured?-2:-6;break;
   case 'injury': delta=-4;break;
   case 'wound': delta=-2;break;
   case 'aid':
    if(!wounds.has(key))return;
    delta=wounds.get(key);break
  }
  if(!book.award('conduct:'+kind+':'+key,{
   rep:Math.max(0,delta),repCost:Math.max(0,-delta),district,
   influence:kind==='release'?2:0
  }))return;
  if(kind==='wound')wounds.set(key,before-book.rep);
  if(kind==='aid')wounds.delete(key);
  remember(key,district,kind==='release'&&claimed('question')?'confidence':kind)
 }
 const feedback=(before,label)=>{
  const delta=book.rep-before;
  if(delta)g.ui?.toast?.(label+' · Reputation '+(delta>0?'+':'')+delta,delta>0?'good':'warn')
 };
 watchConduct(g.bus,(entry,pos)=>{
  if(g.state!=='playing')return;
  const before=book.rep;
  apply(entry,g.mission.id,area(pos||g.player.pos));
  feedback(before,({aid:'First aid',wound:'Friendly wounded',release:'Prisoner spared'})[entry.kind]||'Prisoner shot')
 });
 g.bus.on('city:fieldReport',({id,district,conduct})=>{
  const before=book.rep;
  for(const entry of conduct)if(entry)apply(entry,id,district);
  feedback(before,'Word reached the city')
 });
 return {
  recall(pos){
   const district=area(pos),i=notes.findIndex(n=>n.district===district);
   if(i<0)return;
   const [{kind}]=notes.splice(i,1);
   g.city.requestSave?.();
   return kind==='release'?news.release[district]:news[kind]
  },
  snapshot:()=>({notes:notes.slice(),wounds:[...wounds]}),
  restore(s){
   notes=Array.isArray(s?.notes)?s.notes.filter(n=>n&&typeof n.key==='string'&&
    Object.hasOwn(news,n.kind)&&Object.hasOwn(news.release,n.district)).slice(-24):[];
   wounds=new Map(Array.isArray(s?.wounds)?s.wounds.filter(e=>Array.isArray(e)&&
    typeof e[0]==='string'&&Number.isInteger(e[1])&&e[1]>=0&&e[1]<=2):[])
  }
 }
}
