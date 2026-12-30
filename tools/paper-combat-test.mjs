// A found paper must not cover the view in a firefight, and must still be readable after it.
import test from 'node:test';
import assert from 'node:assert/strict';
class El{
 constructor(){this.kids=[];this.style={};this.attrs={};this.set=new Set();this.textContent='';
  this.classList={toggle:(n,on)=>on?this.set.add(n):this.set.delete(n),contains:n=>this.set.has(n),add:n=>this.set.add(n),remove:n=>this.set.delete(n)}}
 set className(v){this.set.clear();for(const n of v.split(' '))if(n)this.set.add(n)}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(){}
 append(...k){for(const e of k){if(e instanceof El)e.up=this;this.kids.push(e)}}
 replaceChildren(...k){this.kids=[];this.append(...k)}
 remove(){if(this.up)this.up.kids=this.up.kids.filter(k=>k!==this)}
 get words(){return this.textContent+this.kids.map(k=>k instanceof El?k.words:String(k)).join(' ')}
}
globalThis.document={createElement:()=>new El(),createElementNS:()=>new El(),documentElement:new El()};
const {createMessages}=await import('../src/ui/messages.js');
const NOTE={title:'Blue carbon',author:'Clerk',body:'x'.repeat(108)}; // 6 + 108/18 = 12 s
function make(){
 const ctx={state:'playing',settings:{subtitles:true},ai:{alert:'calm'}},root=new El(),m=createMessages(ctx,root);
 const part=n=>root.kids.find(k=>k.set.has(n)),run=(s,step=.05)=>{for(let i=Math.round(s/step);i--;)m.update(step,step)};
 return{ctx,m,run,shown:()=>part('note').set.has('on'),toasts:()=>part('toasts').kids.map(k=>k.words)}
}
test('in calm a paper shows at once, for its full time, with no toast',()=>{
 const w=make();w.m.note(NOTE);w.run(.05);assert.ok(w.shown());assert.equal(w.toasts().length,0);
 w.run(11.5);assert.ok(w.shown());w.run(1);assert.ok(!w.shown())
});
test('a paper found in combat gives one toast, then opens after the fight',()=>{
 const w=make();w.ctx.ai.alert='combat';w.m.note(NOTE);assert.equal(w.m.coversGuide,false);
 w.run(.05);assert.ok(!w.shown());assert.equal(w.toasts().length,1);assert.match(w.toasts()[0],/Blue carbon/);
 w.run(60);assert.ok(!w.shown());assert.equal(w.toasts().length,0);
 w.ctx.ai.alert='suspicious';w.run(1.5);assert.ok(!w.shown());w.run(1);assert.ok(w.shown());
 w.run(10.5);assert.ok(w.shown(),'keeps its full time');w.run(2);assert.ok(!w.shown())
});
test('combat starting mid-read hides it on that frame and returns it with at least six seconds',()=>{
 const w=make();w.m.note(NOTE);w.run(10);assert.ok(w.shown());
 w.ctx.ai.alert='combat';w.run(.05);assert.ok(!w.shown());w.run(30);assert.ok(!w.shown());
 w.ctx.ai.alert='calm';w.run(2.2);assert.ok(w.shown());w.run(5.4);assert.ok(w.shown());w.run(1);assert.ok(!w.shown())
});
test('combat flickering on and off neither flashes the paper nor repeats the toast',()=>{
 const w=make();w.m.note(NOTE);w.run(1);let seen=0,most=0;
 for(let i=0;i<20;i++){w.ctx.ai.alert=i%2?'suspicious':'combat';w.run(1);seen+=w.shown();most=Math.max(most,w.toasts().length)}
 assert.equal(seen,0);assert.equal(most,1);w.run(5);assert.equal(w.toasts().length,0)
});
test('pausing keeps the wait and the reading time',()=>{
 const w=make();w.ctx.ai.alert='combat';w.m.note(NOTE);w.run(1);w.ctx.state='paused';w.ctx.ai.alert='calm';w.run(30);assert.ok(!w.shown());
 w.ctx.state='playing';w.run(1);assert.ok(!w.shown());w.run(1.2);assert.ok(w.shown())
});
test('a newer paper replaces a waiting one, and a reset forgets it',()=>{
 const w=make();w.ctx.ai.alert='combat';w.m.note(NOTE);w.run(1);w.m.note({...NOTE,title:'Second sheet'});w.run(.1);assert.match(w.toasts().join(),/Second sheet/);
 w.m.reset();w.ctx.ai.alert='calm';w.run(5);assert.ok(!w.shown());assert.equal(w.m.coversGuide,false)
});
test('no soldiers module at all, as on the home screen of the city, still shows papers',()=>{
 const w=make();delete w.ctx.ai;w.m.note(NOTE);w.run(.1);assert.ok(w.shown())
});

test('recent messages outlive the HUD, respect chapter reset and retain only 20 entries',()=>{
 const {ctx,m,run}=make();
 for(let i=0;i<25;i++)m.toast('Stop '+i);
 m.toast('Stop 24');
 ctx.settings.subtitles=false;
 m.subtitle('Natia','Blue Four');
 run(8);
 assert.equal(m.recent.length,20);
 assert.deepEqual(m.recent[0],{speaker:'Natia',line:'Blue Four'});
 assert.equal(m.recent[19].line,'Stop 6');
 ctx.state='menu';m.toast('Menu');
 assert.equal(m.recent[0].speaker,'Natia');
 m.reset();assert.equal(m.recent.length,0)
});

test('a stale radio cue can be withdrawn without clearing another voice or history',()=>{
 const root=new El(),m=createMessages({state:'playing',settings:{subtitles:true}},root);
 const subs=root.kids.find(e=>e.set.has('subs'));
 m.subtitle('Nanuli','Over here.',2);
 m.subtitle('Tako','Now.',2,{id:'cableNow'});
 assert.equal(subs.kids.length,2);
 m.hideSubtitle('cableNow');
 assert.equal(subs.kids.length,1);
 assert.match(subs.kids[0].words,/Over here/);
 assert.equal(m.recent.length,2)
});
