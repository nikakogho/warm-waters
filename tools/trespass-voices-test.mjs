import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {Vector3} from 'three';
import {TRESPASS,trespassLine} from '../src/story/voices/trespass.js';
import {ALL} from '../src/story/voices/index.js';
import {CAST,NAMES} from '../src/story/voices/cast.js';
import {POOLS,KINDS} from '../src/city/uniform.js';
import {createVoice,key} from '../src/audio/voice.js';
import {installTrespass,TIMES} from '../src/city/trespass.js';
import {yawTo} from '../src/ai/types.js';
const SAID=['shout','again','aim','leave','pass','wrong','spy'],kindOf=id=>id.replace(/\d+$/,'');
function bus(){const M=new Map();return {on(k,f){(M.get(k)||M.set(k,[]).get(k)).push(f)},emit(k,o={}){for(const f of M.get(k)||[])f(o)}}}
test('every line has a subtitle, Russian words and a voice, and the recorder and the player know it',()=>{
 assert.ok(ALL.includes(TRESPASS));
 const keys=new Set();
 for(const [id,l] of Object.entries(TRESPASS)){
  assert.ok([...SAID,...KINDS].includes(kindOf(id)),id);assert.ok(l.en&&!/[а-яё]/i.test(l.en),id);assert.match(l.say,/^[А-ЯЁ][А-Яа-яЁё ,.!?-]+$/,id);assert.ok(CAST[l.who]&&NAMES[l.who],id);
  assert.ok(!keys.has(key(l)),id+' twice');keys.add(key(l))
 }
});
test('what trespass.js says exists for privates and officers, and no kind is left over',()=>{
 const src=fs.readFileSync(new URL('../src/city/trespass.js',import.meta.url),'utf8');
 for(const k of SAID)assert.ok(src.includes(`'${k}'`),k);
 for(const k of [...SAID,...KINDS])for(const officer of [false,true])for(let i=0;i<20;i++){const l=trespassLine(k,{officer});assert.ok(l,k);assert.equal(l.who==='officer',officer,k)}
});
test('every wording of a question is recorded by a private, and nothing is asked that uniform.js does not ask',()=>{
 for(const k of KINDS){const L=Object.entries(TRESPASS).filter(([id])=>kindOf(id)===k).map(q=>q[1]);
  for(const en of POOLS[k].ask)assert.equal(trespassLine(k,{en}).en,en);
  for(const l of L)assert.ok(POOLS[k].ask.includes(l.en),l.en)}
});
test('a guard keeps his voice from the question to the end',()=>{for(const who of ['soldier4','young'])for(const k of [...KINDS,'wrong','pass','spy','shout','aim','leave'])for(let i=0;i<20;i++)assert.equal(trespassLine(k,{who}).who,who,k)});

// one guard in a fort, the real voice player without recordings or sound card
function scene(type='rifleman',voice=true){
 const B=bus(),subs=[],played=[],down=new Set(),pos=new Vector3(0,0,8);let tap=null;
 const e={id:1,type,alive:true,state:'post',route:[],ri:0,home:new Vector3(),goal:new Vector3(),fortGuard:'f',pos:new Vector3(),eye:new Vector3(0,1.6,0),yaw:yawTo(new Vector3(),pos),script:null,actor:{play(){},aimAt(){}},mem:{pos:new Vector3()},stim:new Vector3(),awareness:0};
 const g={state:'playing',bus:B,settings:{},player:{pos,vel:new Vector3(),alive:true,mode:'walk',grounded:true,eye:()=>pos.clone().setY(1.6)},
  ui:{subtitle:(who,text,s,o)=>subs.push({who,text,o}),toast(){},note(){}},input:{down:k=>down.has(k),pressed:k=>k===tap},weapons:{holstered:true},
  city:{forts:{has:()=>false}},world:{uptown:{survey:true,forts:[{id:'f',district:'baths',inside:(x,z)=>Math.hypot(x,z)<20}]}}};
 g.ai={alert:'calm',enemies:[e],debug:{ctx:g,P:g.player,los:()=>true,enter(){},paths:{request(){},cancel(){}},bodies:[],t:0}};
 if(voice){g.voice=createVoice(g,{});const play=g.voice.play;g.voice.play=(l,o)=>{played.push({l,o});return play(l,o)}}
 const T=installTrespass(g),step=async s=>{for(let i=0;i<s*20;i++){T.update(.05);g.voice?.update(.05);await null;await null}};
 return {g,e,T,subs,played,step,answer:async i=>{tap='slot'+(i+1);T.update(.001);tap=null;await null}}
}
test('without a recording the subtitle still shows, with one or without a voice player at all',async()=>{
 for(const voice of [true,false])for(const type of ['rifleman','officer']){
  const s=scene(type,voice);assert.ok(s.T.meet(s.e));
  const first=s.subs.at(-1);assert.equal(first.who,type==='officer'?'Officer':'Soldier');assert.ok(Object.entries(TRESPASS).some(([id,l])=>kindOf(id)==='shout'&&l.en===first.text));assert.equal(first.o.pos,s.e.pos);
  await s.step(TIMES.shout+.2);assert.equal(s.T.stage,'aim');assert.equal(s.subs.length,2);
  if(voice){assert.equal(s.played.length,2);assert.equal(s.played[1].o.follow,s.e);assert.equal(s.played[0].l.who,s.played[1].l.who);assert.equal(s.g.voice.live,1)}
 }
});
test('at the gate: question, wrong answer, then the next question after he has finished, then the pass',async()=>{
 const s=scene();s.g.player.pos.set(0,0,3);s.T.dress();await s.step(.5);assert.ok(s.T.asking);
 assert.equal(s.played.length,1);assert.equal(s.played[0].l.en,s.T.question().ask);
 await s.answer((s.T.question().right+1)%3);
 assert.ok(s.T.asking);assert.equal(kindOf(Object.keys(TRESPASS).find(k=>TRESPASS[k]===s.played[1].l)),'wrong');assert.equal(s.played.length,2,'not two sentences at once');assert.equal(s.g.voice.live,1);
 await s.step(4);assert.equal(s.played.length,3);assert.equal(s.played[2].l.en,s.T.question().ask);
 await s.answer(s.T.question().right);assert.ok(!s.T.asking);assert.equal(s.played.length,4);assert.equal(new Set(s.played.map(q=>q.l.who)).size,1);
});
test('a man who goes down stops talking, and so does a guard when the shooting starts',async()=>{
 const s=scene();s.T.meet(s.e);assert.equal(s.g.voice.live,1);s.e.alive=false;await s.step(.1);assert.equal(s.g.voice.live,0);
 const q=scene();q.T.meet(q.e);q.g.bus.emit('shot',{});assert.equal(q.g.voice.live,0)
});
