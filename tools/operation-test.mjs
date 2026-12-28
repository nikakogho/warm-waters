import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createStage} from '../src/city/operation.js';
import {cityKey} from '../src/city/trips.js';

function scene(t){
 const prior={},frames=[],events=[],audio=[],store=new Map();
 const env={
  location:{href:'app://game/index.html?city=1&mission=stairs&survey=1',search:'?city=1',replace:url=>events.push(url.searchParams.get('trip'))},
  localStorage:{getItem:k=>store.get(k)},
  document:{createElement:()=>({style:{},dataset:{},remove(){frames.splice(frames.indexOf(this),1)},
    contentWindow:{focus(){},__game:{settings:{volume:.1},renderer:{dispose(){events.push('disposed')},forceContextLoss(){events.push('released')}},input:{unlock(){}}}}}),
   body:{append(f){frames.push(f)}}},
  window:{focus(){}},innerWidth:1920,innerHeight:1080
 };
 for(const [k,v] of Object.entries(env)){prior[k]=globalThis[k];globalThis[k]=v}
 t.after(()=>{for(const k in env)if(prior[k]===undefined)delete globalThis[k];else globalThis[k]=prior[k]});
 const g={state:'playing',renderer:{},input:{clear(){},lock(){},endFrame(){},unlock(){}},settings:{},mission:{id:'stairs'},city:{occupation:{}},difficultyId:'rebel',
  audio:{dormant:v=>audio.push(v)},bus:{emit:n=>events.push(n)}};
 const data={mission:'stairs',difficulty:'rebel',checkpoint:{story:{roaming:true}},chapters:{away:'cups',done:['winter']}};
 const stage=createStage(g,()=>events.push('restored'));
 return {g,stage,frames,events,audio,data,authorize:()=>store.set(cityKey,JSON.stringify(data))}
}
test('preparation stays idle, obeys the budget and drops distant stages',t=>{
 const {g,frames,events,stage}=scene(t);
 g.city.occupation.wanted=true;stage.approach('cups',40);assert.equal(frames.length,0);
 g.city.occupation.wanted=false;
 stage.approach('cups',84);stage.approach('cups',10);
 assert.equal(frames.length,1);
 const host=stage.bind(frames[0].contentWindow,'cups');
 assert.equal(stage.bind({},'cups'),undefined);
 assert.equal(stage.bind(frames[0].contentWindow,'vera'),undefined);
 host.ready(()=>assert.fail('preload activated'));
 assert.equal(stage.prepared,'cups');
 stage.approach('cups',130);assert.equal(frames.length,1);
 stage.approach('cups',151);assert.equal(frames.length,0);
 assert.deepEqual(events,['disposed','released']);
 host.fail('late load failure');
 assert.equal(stage.prepared,null)
});
for(const warm of [false,true])test('same city returns after '+(warm?'prepared':'cold')+' entry',async t=>{
 const {g,frames,events,audio,stage,data,authorize}=scene(t);
 let started;
 const sizes=[];
 g.renderer.setSize=(w,h)=>sizes.push([w,h]);
 g.cine={post:{resize(){}}};
 g.world={materials:{shared:{uC:{value:{dispose(){events.push('trimmed')}}}}}};
 if(warm)stage.approach('cups',40);
 else {authorize();stage.enter('cups')}
 const host=stage.bind(frames[0].contentWindow,'cups');
 host.ready(x=>{started=x.trip});
 if(warm){assert.equal(started,undefined);authorize();stage.enter('cups')}
 assert.equal(started,'cups');assert.ok(stage.active);
 assert.equal(stage.enter('cups'),false);
 assert.equal(host.leave(data),false);
 data.chapters.away=null;assert.ok(host.leave(data));
 await Promise.resolve();
 assert.deepEqual(sizes,[[64,64],[1920,1080]]);assert.ok(events.includes('trimmed'));
 assert.equal(stage.active,false);assert.equal(frames.length,0);
 assert.equal(g.settings.volume,.1);
 assert.deepEqual(audio,[true,false]);assert.ok(events.includes('restored'))
});
