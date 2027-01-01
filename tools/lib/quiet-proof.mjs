// The native probes already assert real controls and the played route. This
// second check rejects staged variants and requires independent reload proof.
export const districts=['stairs','baths','liberty','vera','rustaveli','mast'];
export const cases=['base','prison'].flatMap(kind=>districts.map(id=>kind+'-'+id));
export function proof(name,run,load,status){
 const [kind,id]=name.split('-'),base=kind==='base',steps=run?.steps||[],events=run?.events||[];
 const at=k=>steps.find(s=>s.stage===k),end=at(base?'outside':'exit');
 const kills=events.filter(e=>e[1]==='enemy:killed').length;
 const bad=events.find(e=>['ai:sighting','city:trespass','city:fortAlarm','city:prisonAlarm','alarm:triggered','player:damaged'].includes(e[1]));
 const fail=reason=>({name,ok:false,reason,kills,t:steps.at(-1)?.t,first:bad});
 if(!cases.includes(name)||!run||!Array.isArray(run.errors)||run.errors.length)return fail('No clean game trace');
 if(bad)return fail(bad[1]+' @'+bad[0]+' '+(bad[2]||''));
 if(run.error)return fail(run.error.split('\n')[0]);
 if(!end||end.hp!==100||end.alert!=='calm'||steps.some(q=>q.hp<100||q.alarm||q.wanted||q.suspect>0))return fail('Compromised or incomplete');
 if(status!==0||!load?.grounded||!load.playing||!(load.distance>=0&&load.distance<3)||load.errors?.length!==0||load.other!==0)return fail('Missing successful reload');
 const underground=k=>Math.abs(at(k)?.depth-4.4)<.3;
 if(!underground('gallery')||!at('annex')?.grounded)return fail('Missing gallery crossing');
 if(base){
  if(!underground('return-gallery')||!at('apron')?.grounded||!at(id==='mast'?'declined-overload':'station'))return fail('Missing return or panel');
  const q=load.state,start=at('approach');
  if(kills||start?.site!==id||!(start.count>=13)||!q?.taken||!q.extracted||!load.receipt||q.captured||q.alarm)return fail('Base staffing or receipt');
  if(![1,2,3].every(n=>q.cards?.[n]&&q.open?.[n]&&at('card-'+n)?.speed>.5))return fail('Missing moving pass');
  if(events.filter(e=>e[1]==='city:baseReward'&&e[2]===id).length!==1)return fail('Reward count');
 }else{
  if(!at('cache')||!['liberty','baths','rustaveli'].includes(id)&&!at('station')||['stairs','liberty','vera','baths','rustaveli'].includes(id)&&!at('stationB'))return fail('Missing workshop');
  const roster=at('roster');
  if(roster?.id!==id||!(roster.guards?.length>=7)||!at('start')?.street||end.rescues!==0)return fail('Invalid street start or recovery');
  if(!load.done||load.state!=='escaped'||load.escort||load.released!==(at('individual')?2:1))return fail('Rescue receipt');
 }
 return {name,ok:true,t:end.t,kills,guards:base?at('approach').count:at('roster').guards.length}
}
