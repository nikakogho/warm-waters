// Must stay dependency-free. The map, mission registry and storage prefixes
// all read location at module evaluation, after boot has resolved the route.
export const replayIds=Object.freeze(['baths','stairs','winter','cups','vera','rustaveli','mast']);
export function isHostedReplay(id,survey=true){
 return survey&&['cups','vera','rustaveli','mast'].includes(id)
}
export function isCityReplay(id,survey=true){
 return id==='baths'||id==='stairs'||isHostedReplay(id,survey)
}
export function replayRoute(url,id,difficulty='rebel',{survey=true,skipIntro=false,continueRun=false}={}){
 if(!replayIds.includes(id))throw Error('Unknown replay mission '+id);
 const out=new URL(url),q=out.searchParams;
 for(const key of ['city','cityNew','survey','legacy','entrance','trip','stage','replayFresh','replayContinue','skipIntro'])q.delete(key);
 if(isCityReplay(id,survey))q.set('city','1');
 q.set('survey',survey?'1':'0');
 q.set('mission',isHostedReplay(id,survey)?'stairs':id);
 q.set('replay',id);
 q.set(continueRun?'replayContinue':'replayFresh','1');
 q.set('diff',difficulty||'rebel');q.set('auto','1');
 if(skipIntro)q.set('skipIntro','1');
 return out
}
export function replayExit(url){
 const out=new URL(url);
 out.search='';out.hash='';
 return out
}
export function directReplay(url){
 const original=new URL(url),q=original.searchParams,id=q.get('mission');
 // The replay slot determines the map, even for pasted links with a stale
 // mission, city or trip. Never clear an existing save unless explicitly fresh.
 if(q.has('replay')){
  if(q.getAll('replay').length!==1||!replayIds.includes(q.get('replay')))return replayExit(url);
  const route=replayRoute(url,q.get('replay'),q.get('diff'),{
   survey:q.get('survey')!=='0',skipIntro:q.get('skipIntro')==='1',
   continueRun:q.get('replayFresh')!=='1'||q.get('replayContinue')==='1'
  });
  // The runtime replaces replayFresh with replayContinue in place.
  q.sort();route.searchParams.sort();
  return route.href===original.href?null:route
 }
 // Exempt normal campaign transfers and explicit single-map tooling.
 if(!replayIds.includes(id)||q.get('legacy')==='1'||q.get('city')==='1'||
    ['trip','stage','gym','real','stub','bake','entrance'].some(k=>q.has(k)))return null;
 return replayRoute(url,id,q.get('diff'),{
  survey:q.get('survey')!=='0',skipIntro:q.get('skipIntro')==='1'||q.get('auto')==='1',
  continueRun:q.get('replayContinue')==='1'
 })
}
