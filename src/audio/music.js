// Sequencer: schedules one bar ahead and changes mood on the beat grid. Old and new moods overlap on separate gains.
import {MOODS} from './score.js';
import {Choir} from './choir.js';
import {hz,CENTS} from './scale.js';
import {PLUCK_ROOTS} from './recipes-ui.js';
const AHEAD=.3,ROOT_HZ=PLUCK_ROOTS.map(d=>hz(d));
class Player{
 constructor(M,name,t){this.M=M;this.name=name;this.def=MOODS[name];this.next=t;this.n=0;const ac=M.ac;this.gain=ac.createGain();this.gain.gain.value=0;this.gain.gain.setTargetAtTime(this.def.level,t-.02,this.def.quick?.05:.25);this.gain.connect(M.mx.musicIn);this.choir=new Choir(M.mx,this.gain,this.def.scale||CENTS);this.notes=[];this.until=Infinity;this.barT=t}
 get intensity(){return this.M.intensity}
 sample(name,index,t,vel,rate=1,pan=0){const s=this.M.bank.get(name,Math.random,index);if(!s)return;const ac=this.M.ac,src=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner();const at=Math.max(ac.currentTime,t+(Math.random()-.5)*.007);src.buffer=s.buffer;src.playbackRate.value=rate;g.gain.value=s.gain*vel*(.92+Math.random()*.16);p.pan.value=pan;src.connect(g).connect(p).connect(this.gain);src.start(at);this.notes.push({end:at+s.buffer.duration/rate+.05,nodes:[src,g,p]})}
 pluck(deg,t,vel=1,mute=false){const f=hz(deg,this.def.scale||CENTS);let b=0,e=9;for(let i=0;i<ROOT_HZ.length;i++){const d=Math.abs(Math.log2(f/ROOT_HZ[i]));if(d<e){e=d;b=i}}this.sample(mute?'panduri_mute':'panduri',b,t,vel,f/ROOT_HZ[b],-.22)}
 drum(name,t,vel=1){this.sample(name,undefined,t,vel,1,name==='doli_edge'?.35:.12)}
 schedule(now){const d=this.def,len=d.beat*d.bar;if(this.next<now-.5){const k=Math.ceil((now-this.next)/len);this.next+=k*len;this.n+=k}
  while(this.next<Math.min(now+AHEAD,this.until)){this.barT=this.next;d.play(this,this.n++,this.next,d.beat);this.next+=len}}
 boundary(now,quick){const d=this.def,g=quick?d.beat:d.beat*d.bar;let t=this.barT;while(t<now+.06)t+=g;return t}
 leave(t,fast){this.until=t;const g=this.gain.gain,tau=fast?.13:.55;g.cancelScheduledValues(t);g.setTargetAtTime(0,t,tau);this.end=t+tau*7}
 sweep(t){let k=0;for(const n of this.notes)if(n.end<t)for(const x of n.nodes)x.disconnect();else this.notes[k++]=n;this.notes.length=k;this.choir.sweep(t)}
 dispose(){this.sweep(1e12);this.choir.dispose();this.gain.disconnect()}
}
export class Music{
 constructor(mx,bank){this.mx=mx;this.ac=mx.ac;this.bank=bank;this.players=[];this.cur=null;this.mood='none';this.intensity=.5;this.changes=[]}
 set(name){if(name!=='none'&&!MOODS[name]||name===this.mood)return;const now=this.ac.currentTime,old=this.cur;this.mood=name;const quick=!!MOODS[name]?.quick||name==='none';let t=now+.08;if(old)t=old.boundary(now,quick);if(old)old.leave(t,quick);this.changes.push({name,t});if(this.changes.length>50)this.changes.shift();
  this.cur=null;if(name!=='none'){this.cur=new Player(this,name,t);this.players.push(this.cur)}
  // never keep more than three overlapping players if moods flip rapidly
  while(this.players.length>3)this.players.shift().dispose()}
 update(){const t=this.ac.currentTime;let k=0;for(const p of this.players){if(p.end&&p.end<t){p.dispose();continue}p.schedule(t);p.sweep(t);this.players[k++]=p}this.players.length=k}
}
