// Recorded lines. A line: {who,en,say,dir}. en is the subtitle, say what is spoken (Georgian or Russian), dir a note to the actor.
// Files are made once by tools/voices.mjs and shipped (assets/voice/index.json: key -> seconds); a line without a file is a subtitle only.
//  ctx.voice.say(line,{pos,radio,phone,pa,muffled,volume,quiet}) -> {seconds,done,stop()}   it keeps time with the game: a pause holds it, a reset ends it
//  ctx.voice.seconds(line)   ctx.voice.find(speaker,english text) -> the line, for dialogue that only knows its subtitle
import {NAMES} from '../story/voices/cast.js';import {ALL} from '../story/voices/index.js';
const id=(speaker,en)=>(/soldier/i.test(speaker||'')?'Soldier':speaker||'')+'|'+en; // the same words may be said by two people
export const key=l=>{let a=0x811c9dc5,b=0x1b873593;const s=[l.who,l.say,l.dir||''].join('|');for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,0x01000193);b=Math.imul(b^c,0x5bd1e995);b^=b>>>13}return(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')};
const reading=t=>Math.max(1.6,Math.min(7,.9+t.split(/\s+/).length*.31));
export function createVoice(ctx,A){let index={};const text=new Map(),buf=new Map(),live=new Set(),base='assets/voice/';
 const ready=typeof fetch==='function'?fetch(base+'index.json').then(r=>r.ok?r.json():{}).then(j=>{index=j}).catch(()=>{}):Promise.resolve();
 const has=l=>!!l?.say&&index[key(l)]!==undefined;
 function decoded(l,ac){const k=key(l);let p=buf.get(k);if(!p){p=fetch(base+k+'.mp3').then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b));p.catch(e=>{console.warn('voice',k,e);buf.delete(k)});if(buf.size>70)buf.delete(buf.keys().next().value)}else buf.delete(k);buf.set(k,p);return p}
 const drop=v=>{if(!v.src)return;const n=v.nodes;v.src=null;v.nodes=[];for(const q of n)try{q.disconnect()}catch{}};
 function sound(v){const m=A.mixer,ac=m?.ac;if(!ac||ac.state!=='running'||!v.buf)return;const o=v.o,N=x=>(v.nodes.push(x),x),f=(type,hz,q=.6)=>{const b=N(ac.createBiquadFilter());b.type=type;b.frequency.value=hz;b.Q.value=q;return b};
  const s=N(ac.createBufferSource());s.buffer=v.buf;const g=N(ac.createGain());g.gain.value=o.volume??1;let out=s;
  if(o.radio||o.phone||o.pa){out=out.connect(f('highpass',o.phone?420:340)).connect(f('lowpass',o.phone?2900:3300)).connect(f('peaking',1700));const w=N(ac.createWaveShaper()),c=new Float32Array(257);for(let i=0;i<257;i++)c[i]=Math.tanh((i/128-1)*(o.pa?3:2))/Math.tanh(o.pa?3:2)*.8;w.curve=c;out=out.connect(w)}
  if(o.muffled)out=out.connect(f('lowpass',520));out=out.connect(g);
  if(o.pos){const p=N(ac.createPanner());p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=o.pa?14:o.loud?6:2.6;p.rolloffFactor=1.1;p.positionX.value=o.pos.x;p.positionY.value=o.pos.y+(o.pa?3:1.5);p.positionZ.value=o.pos.z;out=out.connect(p);v.pan=p}
  out.connect(m.voice);if(o.pos||o.pa){const w=N(ac.createGain());w.gain.value=o.pa?.6:.16;out.connect(w).connect(m.send)}
  s.start(0,Math.min(v.t,v.buf.duration));v.src=s;v.ac=ac}
 const running=()=>['playing','intro','outro','dead','complete'].includes(ctx.state);
 const V={key,has,ready,get live(){return live.size},add(lines){for(const l of Object.values(lines))if(l?.en&&l.say){const k=id(NAMES[l.who],l.en);if(!text.has(k))text.set(k,l)}return V},find:(speaker,en)=>text.get(id(speaker,en))||null,
  seconds(l){return has(l)?index[key(l)]+.25:reading(l.en||'')},
  // only the sound, for a line whose subtitle is already shown
  play(l,o={}){const v={l,o,t:0,buf:null,src:null,nodes:[],end:V.seconds(l)};v.done=new Promise(r=>v.fin=r);live.add(v);const ac=A.mixer?.ac;if(has(l)&&ac)decoded(l,ac).then(b=>{if(live.has(v))v.buf=b}).catch(()=>{});return{seconds:v.end,done:v.done,stop(){end(v,false)}}},
  say(l,o={}){const seconds=V.seconds(l),ch=o.pa?'pa':o.radio||o.phone?'radio':'talk';if(!o.quiet){ctx.ui?.subtitle?.(NAMES[l.who]??'',l.en,seconds,o);ctx.bus.emit('dialogue',{speaker:NAMES[l.who]||'',text:l.en,seconds,channel:ch,pos:o.pos,voiced:true})}return V.play(l,o)},
  stopAll(){for(const v of[...live])end(v,false)},
  update(dt){for(const v of[...live]){if(!running()){drop(v);continue}if(v.buf&&!v.src&&v.t<v.buf.duration)sound(v);if(v.pan&&v.o.follow){const p=v.o.follow.pos||v.o.follow;v.pan.positionX.value=p.x;v.pan.positionY.value=p.y+1.5;v.pan.positionZ.value=p.z}v.t+=dt;if(v.t>=v.end)end(v,true)}}};
 function end(v,ok){if(!live.delete(v))return;drop(v);v.fin(ok)}
 ctx.bus.on('reset',()=>V.stopAll());
 // dialogue that knows only its English text (story/dialogue.js): the recording plays under it
 let cur=null;ctx.bus.on('dialogue',({speaker,text:t,channel,pos,enemy,voiced})=>{if(voiced)return;const l=V.find(speaker,t);if(!l||!has(l))return;if(channel!=='bark'&&channel!=='overheard')cur?.stop();const h=V.play(l,{radio:channel==='radio'&&l.who!=='tako',pa:channel==='pa',pos:enemy?.pos||pos,follow:enemy});if(channel!=='bark'&&channel!=='overheard')cur=h});
 for(const t of ALL)V.add(t);return V}
