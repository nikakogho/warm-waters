import {strict as assert} from 'node:assert';
import test from 'node:test';
import {createBout} from '../src/city/bout.js';

const ready=(seed=1)=>{
 const b=createBout(seed);
 b.step(1);
 assert.equal(b.phase,'windup');
 return b
};
function until(b,phase,t=0){
 for(let i=0;i<600;i++){
  if(b.phase===phase&&b.t>=t)return;
  b.step(1/120)
 }
 assert.fail('Never reached '+phase)
}
const dodge=b=>(b.phase==='windup'&&b.t>=.5||b.phase==='strike'&&b.t<.5)
 ?{[b.move==='left'?'left':'right']:true}:{};
const guard=b=>b.phase==='windup'&&b.t>=.93||b.phase==='strike'&&b.t<.5;
function play(b,controls,fps=60){
 const events=[];
 for(let i=0;i<=60*fps&&!b.result;i++)events.push(...b.step(1/fps,controls(b,i)));
 assert.ok(b.result);
 assert.equal(events.at(-1),b.result);
 assert.deepEqual(b.step(1,{punch:true}),[]);
 return events
}

test('sparring has an inert opening posture and ignores paused or invalid frames',()=>{
 const b=createBout();
 assert.deepEqual([b.phase,b.t,b.move,b.remaining,b.stamina,b.result],['ready',0,null,60,1,null]);
 const before=JSON.stringify(b);
 for(const t of [0,-1,NaN,Infinity])assert.deepEqual(b.step(t,{punch:true}),[]);
 assert.equal(JSON.stringify(b),before);
 assert.deepEqual(b.step(1/240,{punch:true}),[]);
 assert.deepEqual(b.step(11.5/120),['miss']);
 assert.equal(b.punch,1)
});

test('seeded tells alternate and windups shorten as the round progresses',()=>{
 const b=createBout(34),moves=[],times=[];
 let windup=0;
 play(b,q=>{
  if(q.phase==='windup')windup++;
  else if(windup){
   times.push(windup/120);moves.push(q.move);windup=0
  }
  return {}
 },120);
 assert.equal(times.length,8);
 assert.ok(times[0]>1&&times.at(-1)<.81&&Math.min(...times)>=.61);
 for(let i=1;i<moves.length;i++)assert.notEqual(moves[i],moves[i-1]);
 assert.deepEqual([b.you,b.them,b.result],[0,8,'loss'])
});

test('a slip must be in the safe direction at impact and a straight accepts both',()=>{
 const seen=new Set();
 for(const seed of [0,1,2])for(const side of ['left','right','both','neither']){
  const b=ready(seed);seen.add(b.move);
  until(b,'strike');
  const input={left:side==='left'||side==='both',right:side==='right'||side==='both'};
  const pass=['left','right'].includes(side)&&(b.move===side||b.move==='straight');
  assert.deepEqual(b.step(14/120,input),[]);
  assert.deepEqual(b.step(1/120,input),[pass?'dodge':'hit']);
  assert.equal(b.t,.5);
  assert.equal(b.reply,+pass);
  assert.equal(b.them,+!pass)
 }
 assert.equal(seen.size,3)
});

test('precise guard pays two points, early guard blocks, late guard concedes',()=>{
 const clock=ready();
 let contact=0;
 while(!clock.them){clock.step(1/120);contact++}
 for(const [lead,event,points] of [[24,'parry',2],[42,'block',0],[3,'hit',0]]){
  const b=ready();
  b.step((contact-lead)/120);
  assert.deepEqual(b.step(lead/120,{guard:true}),[event]);
  assert.equal(b.reply,points);
  assert.equal(b.them,+(event==='hit'));
  assert.deepEqual(b.step(.1,{punch:true}),[points?'score':'miss']);
  assert.equal(b.you,points)
 }
});

test('one opening buys one committed punch, even at its last tick',()=>{
 for(const late of [false,true]){
  const b=ready();until(b,'strike');
  assert.deepEqual(b.step(.125,{guard:true}),['parry']);
  b.step(late?b.open:b.open-1/120);
  assert.deepEqual(b.step(1/120,{punch:true}),[]);
  assert.equal(b.open,0);
  assert.deepEqual(b.step(11/120,{punch:true}),[late?'miss':'score']);
  assert.deepEqual(b.step(2,{punch:true}),[]);
  assert.equal(b.you,late?0:2)
 }
});

test('timed counters and directional slips both win at varied display rates',()=>{
 for(const fps of [24,30,60,90,120,144,240])for(const parry of [false,true]){
  const b=createBout(fps);
  const events=play(b,q=>({...(parry?{guard:guard(q)}:dodge(q)),punch:q.open>0}),fps);
  assert.equal(events.filter(e=>e==='score').length,parry?4:8);
  assert.deepEqual([b.you,b.them,b.result],[8,0,'win']);
  assert.ok(b.remaining>30)
 }
});

test('holding guard or a direction, and mashing the buttons all lose',()=>{
 for(const controls of [
  ()=>({guard:true}),()=>({punch:true}),q=>({left:true,punch:q.open>0}),
  (_,f)=>({guard:f%12<6,punch:f%12===0})
 ]){
  const b=createBout(102);
  play(b,controls);
  assert.equal(b.result,'loss');
  assert.ok(b.remaining>0)
 }
});

test('the one-minute bell resolves a draw and a slim lead without sudden death',()=>{
 for(const score of [0,1]){
  const b=createBout(17);
  play(b,q=>({...dodge(q),punch:q.open>0&&q.you<score}));
  assert.equal(b.remaining,0);
  assert.deepEqual([b.you,b.them,b.result],[score,0,score?'win':'draw'])
 }
});
