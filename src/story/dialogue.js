// One voice at a time. Sequences wait in a priority queue, expire if stale, and only much more urgent lines interrupt.
export const lineSeconds=t=>Math.max(1.9,Math.min(6.5,1+t.split(/\s+/).length*.31));
export class Dialogue{
 constructor(say,rand=Math.random,seconds=lineSeconds){this.say=say;this.seconds=seconds;this.rand=rand;this.clear();this.forget()}
 forget(){this.done=new Set();this.last=new Map();this.used=new Map();this.now=0}   // per-mission memory
 clear(){const c=this.cur;this.cur=null;this.queue=[];this.wait=0;c?.end?.(false)}
 get busy(){return!!this.cur||this.queue.length>0}
 // Play a table entry, honouring once / cooldown and avoiding the variant used last.
 cue(id,def,opts={}){if(!def||def.once&&this.done.has(id)||this.now-(this.last.get(id)??-1e9)<(def.cool||0)||this.cur?.id===id||this.queue.some(q=>q.id===id))return false;
  const n=def.v.length,u=this.used.get(id);let i=Math.floor(this.rand()*n)%n;if(n>1&&i===u)i=(i+1)%n;
  if(!this.add({id,p:def.p,ttl:def.ttl??(def.p>=4?40:12),lines:def.v[i],...opts}))return false;
  this.used.set(id,i);this.done.add(id);this.last.set(id,this.now);return true}
 // {id,p,ttl,lines:[[speaker,text,info?]],valid?():bool,end?(finished)}
 add(s){const c=this.cur;s.t0=this.now;
  if(c&&(s.p>=c.p+2||s.p===5&&c.p<5)){this.cur=null;c.end?.(false);this.wait=.12}
  if(s.p===5)this.queue=this.queue.filter(q=>q.p>=4||(q.end?.(false),false));
  let i=this.queue.findIndex(q=>q.p<s.p);if(i<0)i=this.queue.length;this.queue.splice(i,0,s);
  while(this.queue.length>5)this.queue.pop().end?.(false);return this.queue.includes(s)}
 drop(id){this.queue=this.queue.filter(q=>q.id!==id||(q.end?.(false),false));if(this.cur?.id===id){const c=this.cur;this.cur=null;this.wait=.2;c.end?.(false)}}
 update(dt){this.now+=dt;const c=this.cur;
  if(c?.valid&&!c.valid()){this.cur=null;this.wait=.2;c.end?.(false);return}
  if((this.wait-=dt)>0)return;
  if(c){if(c.i<c.lines.length)return this.speak(c);this.cur=null;this.wait=c.p===0?.3:.9;c.end?.(true);return}
  while(this.queue.length){const q=this.queue.shift();if(this.now-q.t0>q.ttl||q.valid&&!q.valid()){q.end?.(false);continue}q.i=0;this.cur=q;return this.speak(q)}}
 speak(c){const[speaker,text,info]=c.lines[c.i++],s=this.seconds(text,speaker,info?.voice);this.wait=s+.18;this.say(speaker,text,s,{channel:c.channel||'radio',id:c.id,...info})}
}
