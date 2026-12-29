import * as T from 'three';
import {h,text} from '../ui/dom.js';
import {createBout} from './bout.js';
import {cellar} from './boxing-cellar.js';
import {fighters} from './boxing-gloves.js';

const style=`
#ui{visibility:hidden}
#chala{position:fixed;inset:0;z-index:91;color:#fff0d3;font:clamp(13px,min(2vh,1.17vw),23px) "Warm Sans",system-ui;letter-spacing:.02em;background:linear-gradient(#070f18b0,transparent 19%,transparent 70%,#050e13ea);display:grid;grid-template-rows:auto 1fr auto;pointer-events:auto;text-shadow:0 2px 5px #000}
#chala header,#chala footer{padding:1.7em 4vw;display:flex;align-items:center;justify-content:space-between;gap:1.2em}
#chala header{font-weight:bold;letter-spacing:.08em}
#chala strong{font:bold 1.8em Georgia;color:#ffd694}
#chala article{margin:auto 5vw auto auto;padding:1.5em;width:19em;background:#142324ed;border:1px solid #e6c58680;box-shadow:0 .4em 1em #140e0b66;line-height:1.4;pointer-events:auto}
#chala article p{margin:.75em 0}
#chala small{font-size:.8em;letter-spacing:.13em;color:#8fe4dc}
#chala button{display:block;cursor:pointer;width:100%;border:0;color:#1e2826;font:inherit;font-weight:bold;padding:.7em 0;background:#e6bb79}
#chala button:hover{background:#ffdfa5}
#chala aside{align-self:end;justify-self:center;padding:.5em 1em;text-align:center;font-size:1.25em;letter-spacing:.05em;background:#111918dc;min-width:12em;font-weight:700}
#chala aside div{height:.18em;background:currentColor;margin:.35em 0 0;transform-origin:left}
#chala footer span:first-child{border-bottom:.22em solid #8fe4dc;padding:.4em}
#chala [hidden]{display:none}
`;
export function spar(g,paid,payout,expose){
 const renderer=g.renderer,cam=new T.PerspectiveCamera(64,innerWidth/innerHeight,.035,22),scene=new T.Scene();
 const restore=g.render,keys={},club=h('div',{id:'chala'});
 const teardown=cellar(scene),pair=fighters(g,scene,cam);
 let time=0,b=createBout(),live=false,pause=false,flash='',ttl=0,edge=false,closed=false;
 const score=h('strong'),hint=h('span'),timer=h('div'),cue=h('aside',{},hint,timer),panel=h('article'),energy=h('span');
 document.body.append(club);
 club.append(h('style',{},style),h('header',{},h('span',{},'ჭალა    /    ABANOTUBANI'),score,h('span',{},'ESC    Leave')),panel,cue,
  h('footer',{},energy,h('span',{},'A / D   Slip       ·       Space   Guard       ·       F   Counter'),h('span',{},'First to 8   •   60 s')));
 const stop=new Promise(resolve=>{
  function reset(){for(const k in keys)keys[k]=false;edge=false}
  function leave(){
   if(closed)return;closed=true;
   off();window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);
   window.removeEventListener('blur',blur);g.render=restore;club.remove();pair.dispose();teardown();
   g.cine.post.cut=true;expose(null);resolve()
  }
  function start(){
   if(!pause){b=createBout((Math.random()*2**32)>>>0);expose(b)}
   reset();live=true;pause=false;ttl=0;panel.hidden=true;cue.hidden=false
  }
  function show(title,line,tip,button){
   cue.hidden=true;panel.hidden=false;
   panel.replaceChildren(h('small',{},'CLUB CHALA   /   SPARRING'),h('p',{},h('strong',{},title)),h('p',{},line),h('p',{},tip),
    h('button',{onclick:start},button+'   ·   Enter'))
  }
  function blur(){
   reset();if(!live)return;
   live=false;pause=true;show('Time out','The clock is stopped.','Press Enter when ready.','Resume')
  }
  function key(e){
   if(!['KeyF','KeyA','KeyD','Space','Escape','Enter'].includes(e.code))return;
   e.stopImmediatePropagation();e.preventDefault();
   const down=e.type==='keydown';
   if(e.repeat)return;
   if(down&&e.code==='Escape')return leave();
   if(down&&e.code==='Enter'&&!live)return start();
   if(live){
    if(e.code==='KeyF'&&down)edge=true;
    keys[e.code]=down
   }
  }
  const off=g.bus.on('state',({state})=>{if(state!=='shopping')leave()});
  window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);
  window.addEventListener('blur',blur);
  show('One minute','Davit trains the night porters down here. “Slip the punch, then answer. A late guard earns two points.”',
   paid?'Friendly rematch. No entry fee or purse.':'First win • ₾45 + 85 XP from the porters. Free entry.','Touch gloves');
  let last=performance.now();
  g.render=step=>{
   const now=performance.now(),dt=Math.min(.1,g.hold?step:(now-last)/1000);last=now;
   if(!pause)time+=dt;
   const events=live?b.step(dt,{left:keys.KeyA,right:keys.KeyD,guard:keys.Space,punch:edge||keys.KeyF}):[];
   edge=false;ttl-=dt;
   for(const e of events){
    const message={hit:'Davit scores',score:'Clean counter',block:'Guard held',miss:'Wait for the opening'}[e];
    if(message){flash=message;ttl=.48}
    if(e==='hit'||e==='score'||e==='block')g.audio.play('melee_hit');
    else if(['dodge','miss','parry'].includes(e))g.audio.play('melee_swing')
   }
   if(live&&b.result){
    live=false;const won=b.result==='win',first=won&&!paid&&payout();
    if(first)paid=true;
    show(won?'Well fought':b.result==='draw'?'Even at the bell':'Davit takes it',
     first?'The porters pass the hat. +₾45 and 85 XP before bonuses.':won?'Davit offers his glove for another round.':'“Watch the shoulder. Keep your breath for the counter.”',
     'No injuries. Your kit is upstairs.','Spar again')
   }
   text(score,'YOU  '+b.you+'     /     '+Math.ceil(b.remaining)+'s     /     '+b.them+'  DAVIT');
   text(energy,'Stamina  '+Math.round(b.stamina*100)+'%');
   const warn=b.phase==='windup'||b.phase==='strike';
   const label=b.move==='left'?'A    ←   Slip left':b.move==='right'?'Slip right   →    D':'Straight   ·   A or D';
   const prompt=b.open>0?'F    Counter   +'+b.reply:ttl>0?flash:warn?label:'Watch his shoulders';
   text(hint,prompt);cue.style.color=b.open?'#8fe4dc':warn?'#ffbf84':'#fff0d3';
   timer.style.transform='scaleX('+(b.open?Math.min(1,b.open/.84):warn?b.phase==='windup'?1-b.t:0:b.stamina)+')';
   const aspect=innerWidth/innerHeight;
   if(cam.aspect!==aspect){cam.aspect=aspect;cam.updateProjectionMatrix()}
   pair.pose(b,time,pause?0:dt,events);
   const ac=renderer.autoClear,tone=renderer.toneMapping,ex=renderer.toneMappingExposure,target=renderer.getRenderTarget();
   try{
    renderer.setRenderTarget(null);renderer.autoClear=true;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    renderer.render(scene,cam)
   }finally{
    renderer.autoClear=ac;renderer.toneMapping=tone;renderer.toneMappingExposure=ex;renderer.setRenderTarget(target)
   }
  }
 });
 return stop
}
