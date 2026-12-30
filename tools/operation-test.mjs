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
test('nothing is loaded before he goes in, and a late failure is harmless',async t=>{
 const {frames,events,stage,data,authorize}=scene(t);
 assert.equal(stage.approach,undefined,'no loading on the way past a gate');assert.equal(frames.length,0);
 authorize();assert.ok(stage.enter('cups'));assert.equal(frames.length,1);
 const host=stage.bind(frames[0].contentWindow,'cups');
 assert.equal(stage.bind({},'cups'),undefined);
 assert.equal(stage.bind(frames[0].contentWindow,'vera'),undefined);
 host.ready(()=>{});data.chapters.away=null;assert.ok(host.leave(data));await Promise.resolve();
 assert.equal(frames.length,0);const n=events.length;
 host.fail('late load failure');
 assert.equal(events.length,n);assert.equal(stage.prepared,null)
});
test('same city returns after an operation',async t=>{
 const {g,frames,events,audio,stage,data,authorize}=scene(t);
 let started;
 const sizes=[];
 g.renderer.setSize=(w,h)=>sizes.push([w,h]);
 g.cine={post:{resize(){}}};
 g.world={materials:{shared:{uC:{value:{dispose(){events.push('trimmed')}}}}}};
 authorize();stage.enter('cups');
 const host=stage.bind(frames[0].contentWindow,'cups');
 host.ready(x=>{started=x.trip});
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
