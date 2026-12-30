import test from 'node:test';
import assert from 'node:assert/strict';
import {directReplay,isCityReplay,isHostedReplay,replayExit,replayIds,replayRoute} from '../src/core/replay-route.js';

const title='app://game/index.html';
const chapters=['cups','vera','rustaveli','mast'];
const missions=['baths','stairs','winter',...chapters];
function checkMap(route,id,survey){
 const q=route.searchParams,hosted=survey&&chapters.includes(id),city=hosted||['baths','stairs'].includes(id);
 assert.equal(isHostedReplay(id,survey),hosted);
 assert.equal(isCityReplay(id,survey),city);
 assert.equal(q.get('mission'),hosted?'stairs':id);
 assert.equal(q.get('replay'),id);
 assert.equal(q.get('survey'),survey?'1':'0');
 assert.equal(q.get('city'),city?'1':null);
 assert.equal(q.get('auto'),'1');
 assert.equal(directReplay(route),null,'canonical URL should not need another correction');
}
for(const survey of [true,false])for(const id of missions){
 test((survey?'Survey ':'Compact ')+id+' title, replay, checkpoint reload and exit',()=>{
  const fresh=replayRoute(title,id,'partisan',{survey});
  checkMap(fresh,id,survey);
  assert.equal(fresh.searchParams.get('diff'),'partisan');
  assert.equal(fresh.searchParams.get('replayFresh'),'1');
  assert.ok(!fresh.searchParams.has('skipIntro'));
  const resume=replayRoute(fresh,id,'rebel',{survey,continueRun:true,skipIntro:true});
  checkMap(resume,id,survey);
  assert.ok(!resume.searchParams.has('replayFresh'));
  assert.equal(resume.searchParams.get('replayContinue'),'1');
  assert.equal(resume.searchParams.get('skipIntro'),'1');
  const restart=replayRoute(resume,id,'story',{survey});
  assert.ok(!restart.searchParams.has('replayContinue'));
  assert.ok(!restart.searchParams.has('skipIntro'));
  assert.equal(replayExit(restart.href+'#old').href,title);
 });
 test((survey?'Survey ':'Compact ')+id+' direct and mismatched access',()=>{
  const layout=survey?'':'&survey=0';
  const direct=directReplay(title+'?mission='+id+'&auto=1&hold=1'+layout);
  checkMap(direct,id,survey);
  assert.equal(direct.searchParams.get('hold'),'1');
  assert.equal(direct.searchParams.get('skipIntro'),'1');
  assert.equal(direct.searchParams.get('replayFresh'),'1');
  const route=directReplay(title+'?mission=wrong&replay='+id+'&city=1&cityNew=1&legacy=1&trip=winter&stage=2&entrance=a'+layout);
  checkMap(route,id,survey);
  assert.equal(route.searchParams.get('replayContinue'),'1');
  for(const k of ['replayFresh','legacy','trip','stage','entrance','cityNew'])assert.ok(!route.searchParams.has(k));
 });
}
test('Campaign, title, district trips and explicit development pages remain untouched',()=>{
 assert.deepEqual(replayIds,missions);
 assert.equal(directReplay(title),null);
 for(const flag of ['city=1&survey=1','city=1&survey=0','city=1','legacy=1','trip=winter','entrance=vera','stage=2','bake=nav','gym=1','real=ui','stub=world'])
  assert.equal(directReplay(title+'?mission=baths&hold=1&'+flag),null,flag);
});
test('Reject invalid or ambiguous replay IDs before selecting a map or save',()=>{
 for(const id of ['','__proto__','constructor','toString','bad','baths&city=1','../mast']){
  assert.throws(()=>replayRoute(title,id),/Unknown replay/);
  assert.equal(directReplay(title+'?city=1&mission=baths&replayFresh=1&replay='+encodeURIComponent(id)).href,title);
 }
 assert.equal(directReplay(title+'?replay=vera&replay=cups').href,title);
});
test('Reload or ambiguous resume must never re-arm one-shot erase',()=>{
 for(const suffix of ['','&replayFresh=0','&replayContinue=1&replayFresh=1']){
  const route=directReplay(title+'?replay=vera'+suffix);
  checkMap(route,'vera',true);
  assert.ok(!route.searchParams.has('replayFresh'));
  assert.equal(route.searchParams.get('replayContinue'),'1');
 }
 const next=replayRoute(replayRoute(title,'winter'),'cups');
 checkMap(next,'cups',true);
});
