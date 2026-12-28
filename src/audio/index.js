// Sound & music. Listens to the bus; see NAMES.md. No files: everything is synthesised at load, then mixed with WebAudio.
import {Bank} from './bank.js';import {Mixer} from './mixer.js';import {Engine,NOOP} from './engine.js';import {Ambience} from './ambience.js';import {Music} from './music.js';import {bind} from './events.js';import {createVoice} from './voice.js';
export function create(ctx,opt={}){
 const AC=globalThis.AudioContext||globalThis.webkitAudioContext,bank=ctx.operationHost?.bank||new Bank();let ac=opt.ac||null,ready=false,events,failed=!ac&&!AC;
 let dormant=false;
 const A={dormant(on){
   dormant=on;
   if(ac)(on||document.hidden?ac.suspend():ac.resume()).catch(()=>{})
  },
  close(){if(ac&&!opt.ac)ac.close().catch(()=>{})},
  bank,engine:null,mixer:null,music(m){if(events)events.S.manual=true;if(m==='none'||m==null)m='none';A.setMood(m)},wanted:'menu',health:1,cleared:false,
  setMood(m){A.wanted=m;A.score?.set(m)},
  play(n,o){return A.engine?A.engine.play(n,o):NOOP},playAt(n,p,o){return A.engine?A.engine.playAt(n,p,o):NOOP},
  duck(a,s){A.mixer?.duck(a,s)},
  // Silence world sounds; ambience restarts by itself while a state wants it.
  stopAll(){A.engine?.stopAll(.1);events?.clear();if(A.ambience)A.ambience.loops=null;A.setMood('none')},
  quiet(all=true){events?.clear();A.engine?.stopAll(.25,v=>!all&&(v.s.bus==='ui'||v.name==='body_fall')||v.s.bus==='amb'&&v.s.loop&&v.name!=='siren'||v.s.bus==='ui')},
  pause(on){A.paused=on;if(on)A.engine?.stopAll(.08,v=>v.s.loop||v.s.bus==='ui')},
  deafen(k){A.deaf=Math.max(A.deaf||0,k*1.8)},
  applySettings(){A.mixer?.settings(ctx.settings,!document?.hidden)},
  init(){return bank.all().catch(e=>console.warn('audio bake',e))},
  reset(){A.ambience?.reset()},
  update(dt,raw=dt){ctx.voice?.update(dt);if(!ac||!A.engine)return;try{if(opt.ac||ac.state==='running'){A.engine.on=true;frame(dt,raw)}else A.engine.on=false}catch(e){if(!A.err){A.err=e;console.warn('audio',e);if(opt.ac)throw e}}},
  lateUpdate(){if(A.engine?.on)try{A.engine.listener(ctx.camera)}catch{}},
  get debug(){return{state:ac?.state||'none',voices:A.engine?.voices.length||0,spawned:A.engine?.spawned||0,stolen:A.engine?.stolen||0,mood:A.score?.mood||A.wanted,intensity:A.score?.intensity,unbaked:bank.queue.length,players:A.score?.players.length}}};
 function build(){A.mixer=new Mixer(ac);A.engine=new Engine(ctx,A.mixer,bank);A.ambience=new Ambience(ctx,A.engine,A.mixer);A.score=new Music(A.mixer,bank);A.music.intensity=0;A.engine.on=false}
 function frame(dt,raw){const m=A.mixer;if(!ready){ready=true;A.refreshMood()}m.settings(ctx.settings,!globalThis.document?.hidden);
  const world=['playing','intro','outro','dead','complete','menu'].includes(ctx.state);if(world&&!A.ambience.loops)A.ambience.start();
  A.deaf=Math.max(0,(A.deaf||0)-raw);const slow=ctx.timeScale<.9,cut=A.deaf>0?500+5000*Math.max(0,1-A.deaf)**2:A.health<1?1600+9000*A.health:slow?2600:20000;
  m.to('wlp',m.worldLP.frequency,cut,.12);m.to('world',m.world.gain,A.paused?0:ctx.state==='menu'||ctx.state==='complete'?.5:ctx.state==='dead'?.45:1,.12);
  m.to('mlp',m.musicLP.frequency,A.paused?650:20000,.15);m.to('mpause',m.musicPause.gain,A.paused?.28:1,.15);
  if(ctx.state!=='playing')A.health=1;A.engine.update(raw);events.update(dt||0);if(!A.paused)A.ambience.update(raw);A.score.update()}
 events=bind(ctx,A);if(ctx.bus)ctx.voice=createVoice(ctx,A);
 // Music intensity lives on the score object; events writes through this shim.
 Object.defineProperty(A.music,'intensity',{get:()=>A.score?.intensity??0,set:v=>{if(A.score)A.score.intensity=v}});
 if(ac)build();else if(!failed&&globalThis.addEventListener){
  const wake=A.wake=()=>{if(failed||dormant)return;try{if(!ac){ac=new AC({latencyHint:'interactive'});build()}if(ac.state!=='running'&&!document.hidden)ac.resume()?.catch?.(()=>{})}catch(e){failed=true;ac=null;A.engine=null;console.warn('audio unavailable',e)}};
  for(const e of['pointerdown','mousedown','keydown','touchend'])addEventListener(e,wake,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(!ac)return;try{(document.hidden||dormant?ac.suspend():ac.resume())?.catch?.(()=>{})}catch{}})}
 if(!opt.lazy)bank.all().catch(()=>{});
 return A}
