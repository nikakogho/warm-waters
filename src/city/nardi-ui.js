import * as T from 'three';
import {start,resume,roll,count,plays,choose} from './nardi.js';
import {point} from './nardi-board.js';
import {h} from '../ui/dom.js';
const faces=['','⚀','⚁','⚂','⚃','⚄','⚅'];
const style=`
#ui .subs{visibility:hidden}
#race{position:fixed;inset:0;z-index:90;color:#ffeed4;display:flex;align-items:center;justify-content:flex-end;font:clamp(12px,min(2vh,1.13vw),24px) "Warm Sans",sans-serif;background:linear-gradient(90deg,#190d0522,transparent 17%,transparent 68%,#1c100b91)}
#race article{margin-right:2.3vw;width:22vw;max-height:88vh;overflow:auto;padding:1.3em 1.45em;border:1px solid #c9aa78aa;box-shadow:0 .45em 1.7em #100c0788;background:#122321ed;border-radius:.32em}
#race header,#race footer{display:flex;align-items:center;justify-content:space-between;gap:.5em}
#race small{color:#efc48c;letter-spacing:.13em;font-size:.8em}
#race h2{font:1.94em Georgia;margin:.45em 0 .25em}
#race button{cursor:pointer;color:inherit;font:inherit;border:1px solid #d0b0845a;padding:.43em .65em;background:#ffffff0a;border-radius:.18em;text-align:left}
#race button:hover,#race button.pick,#race button:focus-visible{background:#f1c787;color:#2a201b}
#race .dice{font:2.5em "Segoe UI Symbol";color:#ffcf87;line-height:1.2;letter-spacing:.1em;min-height:1.23em}
#race p{margin:.75em 0;line-height:1.42}
#race nav{display:grid;grid-template-columns:repeat(2,1fr);gap:.35em;margin:.6em 0}
#race nav button{display:flex;align-items:center;justify-content:space-between;white-space:nowrap}
#race nav b{font:1.35em "Segoe UI Symbol"}
#race footer{border-top:1px solid #ffffff34;padding-top:.75em;font-size:.87em;margin-top:1em}
#race .note{font-size:.92em;opacity:.84}
#race .count{font-size:1em;display:flex;gap:1em;align-items:center}
#race .count span{border-left:4px solid #efd3ad;padding-left:.5em}
#race .count span+span{border-color:#a87254}
#race .cue{position:absolute;width:3.8vw;height:3.8vw;transform:translate(-50%,-50%);border-radius:100%;border:.16em solid #ffe297;box-shadow:0 0 .5em #351700ad,inset 0 0 .6em #ffcf6566;pointer-events:none}
#race .cue.end{background:#48e1ca77;border-color:#cbfff3}
@media(max-aspect-ratio: 7/5){#race article{width:26vw;font-size:.9em;padding:1em}}
`;
const v=new T.Vector3();
const name=n=>n===25?'bar':n||'off';
export function sitDown(g,board){
 if(g.state!=='playing'||!g.canTravel()||g.city.occupation?.wanted||g.city.activities?.snapshot()?.remaining>0){
  g.ui.toast('Finish your job and lose any pursuers before sitting down','warn');return
 }
 const root=h('div',{id:'race'}),box=h('article'),cues=h('div');
 document.body.append(root);root.append(h('style',{},style),cues,box);
 g.input.clear();g.setState('shopping');board.populate();
 const cam=g.camera,render=g.render,base=board.position,original=cam.clone(false);
 const matches=board.matches;
 let full=matches.full===true,s=resume(matches[+full])||start(full),ended=false,options=[],last='Vano slides the ivory stones across to you.';
 let selected=null,marker=null,busy=true,anim=null,until=0,closed=false;
 const button=(text,action)=>h('button',{onclick:action},text);
 const perspective=new T.PerspectiveCamera();
 const restore=()=>{
  cam.position.copy(original.position);cam.quaternion.copy(original.quaternion);
  cam.fov=original.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 };
 const opening=performance.now();
 g.render=dt=>{
  const now=performance.now(),f=Math.min(1,(now-opening)/430),k=f*f*(3-2*f);
  const d=Math.max(1,1.81/cam.aspect);
  cam.position.copy(original.position).lerp(v.set(base.x+.157*d,base.y+.89+.765*d,base.z+.457*d),k);
  perspective.position.copy(cam.position);perspective.lookAt(base.x+.157*d,base.y+.89,base.z+.028);
  cam.quaternion.copy(original.quaternion).slerp(perspective.quaternion,k);
  cam.fov=T.MathUtils.lerp(original.fov,50,k);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  if(anim){
   const t=Math.min(1,Math.max(0,1-(until-now)/anim.duration));
   board.sync(s,t,anim.move);
   if(t>=1){
    const next=anim.next;anim=null;next()
   }
  }
  render(dt);
  if(k>=1)showCues()
 };
 function persist(){
  matches.full=full;
  // Finish a stone already in flight before saving. Mid-turn exit never
  // discards a match or grants a fresh roll on resuming.
  if(ended)matches[+full]=null;
  else if(count(s.you)&&count(s.vano)){
   matches[+full]=resume(s.dice.length?s:{...s,dice:roll(),turn:s.turn==='you'?'vano':'you'})
  }
 }
 function leave(){
  if(closed)return;
  closed=true;
  if(!ended&&(!count(s.you)||!count(s.vano)))advance();
  persist();board.sync(s);clearInterval(timer);off();
  window.removeEventListener('keydown',key,true);root.remove();
  g.render=render;restore();g.cine.post.cut=true;
  g.input.clear();if(g.state==='shopping'){g.setState('playing');g.city.save()}
 }
 const off=g.bus.on('state',({state})=>{if(state!=='shopping')leave()});
 // In deterministic probes the main frame loop is held.
 const timer=g.hold?setInterval(()=>g.render(1/30),50):undefined;
 function key(e){
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.code==='Escape')leave();
  else if(!busy&&!ended&&e.key>='1'&&e.key<='9')apply(options[Number(e.key)-1])
 }
 window.addEventListener('keydown',key,true);
 function cue(p,cls){
  const mark=h('div',{class:'cue '+cls});mark.at=p.add(base);
  cues.append(mark)
 }
 function project(p){
  v.copy(p).project(cam);return [(v.x+1)*innerWidth*.5,(1-v.y)*innerHeight*.5]
 }
 function showCues(){
  for(const el of cues.children){
   const [x,y]=project(el.at);
   el.style.left=x+'px';el.style.top=y+'px'
  }
 }
 function highlight(m){
  marker=m;cues.replaceChildren();
  if(busy||ended)return;
  const from=m?.from??selected,seen=new Set();
  for(const q of options){
   if(from&&q.from!==from)continue;
   if(!seen.has(q.from)){
    const p=point(q.from,1,s.you[q.from]-1);p.y+=.014;
    cue(p,'');seen.add(q.from)
   }
   if(m?q===m:from){
    const p=point(q.to,1,q.to?s.you[q.to]:(full?15:6)-count(s.you));
    p.y+=.012;cue(p,'end')
   }
  }
  showCues()
 }
 root.addEventListener('click',e=>{
  if(ended||busy||box.contains(e.target))return;
  const distance=(p)=>{
   const [x,y]=project(p.add(base));return Math.hypot(x-e.clientX,y-e.clientY)
  };
  const hit=innerWidth*.036;
  if(selected){
   // Adjacent rings can overlap in perspective. Pick the nearest centre.
   const dest=options.filter(m=>m.from===selected).map(m=>{
    const p=point(m.to,1,m.to?s.you[m.to]:(full?15:6)-count(s.you));p.y+=.012;
    return {m,d:distance(p)}
   }).sort((a,b)=>a.d-b.d)[0];
   if(dest&&dest.d<hit)return apply(dest.m)
  }
  const nearest=options.map(m=>({m,d:distance(point(m.from,1,s.you[m.from]-1))})).sort((a,b)=>a.d-b.d)[0];
  selected=nearest&&nearest.d<hit?nearest.m.from:null;
  draw()
 });
 function animate(duration,next,move){
  busy=true;until=performance.now()+duration;anim={duration,move,next};
  draw()
 }
 function apply(m){
  if(!m||ended)return;
  const own=s.turn,rival=own==='you'?'vano':'you';
  const side=own==='you'?1:-1,origin=point(m.from,side,s[own][m.from]-1);
  s={...s,[own]:m.next,[rival]:m.rival,dice:m.left};
  selected=null;g.audio.play?.('ui_confirm');
  animate(own==='you'?245:410,advance,{side,origin,to:m.to})
 }
 function advance(){
  if(!count(s.you)||!count(s.vano)){
   ended=true;busy=false;
   const paid=!count(s.you)&&g.city.progression.award('resident.nardi',{xp:40});
   last=!count(s.you)?'“You’ll have to teach Davit that one.”'+(paid?'   +40 XP':''):'“Leave the dice. I’ll keep your place.”';
   persist();draw();return
  }
  options=plays(s[s.turn],s.dice,s[s.turn==='you'?'vano':'you']);
  if(!options.length){
   last=s.dice.length?(s.turn==='you'?'You are blocked.':'Vano is blocked.'):'';
   s={...s,dice:roll(),turn:s.turn==='you'?'vano':'you'};
   animate(595,advance);return
  }
  if(s.turn==='vano'){
   const m=choose(options);last='Vano moves '+name(m.from)+' → '+name(m.to)+(m.hit?' and hits a stone.':'.');
   apply(m);return
  }
  busy=false;persist();draw()
 }
 function switchMode(){
  persist();full=!full;s=resume(matches[+full])||start(full);ended=false;selected=null;last='';
  animate(630,advance)
 }
 function draw(){
  const yourTurn=s.turn==='you',title=ended?count(s.you)?'Vano wins':'You win':busy?yourTurn?'Your roll':'Vano’s turn':full?'Your move':'Last six stones';
  const note=s.you[25]?'Enter from the bar first. A pair blocks a point.':full?'Move from 24 down to 1. Hit lone stones. Bring all fifteen home to bear off.':'Bear off to the right. Clear all six first. Doubles play four times.';
  box.replaceChildren(
   h('header',{},h('small',{},'VERA PARK  /  ნარდი'),button('Esc  Leave',leave)),
   h('h2',{},title),
   h('div',{class:'count'},h('span',{},'You  ·  '+count(s.you)+' left'),h('span',{},'Vano  ·  '+count(s.vano)+' left')),
   last?h('p',{},last):'',
   ended?'':h('div',{class:'dice'},s.dice.map(d=>faces[d]).join('')),
   h('nav',{},busy||ended?[]:options.map((m,i)=>{
    const b=button([h('span',{},(i<9?(i+1)+'.  ':'')+name(m.from)+' → '+name(m.to)),h('b',{},faces[m.die])],()=>apply(m));
    if(m.from===selected)b.classList.add('pick');
    b.onmouseenter=()=>highlight(m);b.onmouseleave=()=>{if(marker===m)highlight(null)};return b
   })),
   h('p',{class:'note'},ended?'The board stays here until ten tonight.':note),
   h('footer',{},ended?button('Play again',()=>{s=start(full);ended=false;last='';animate(610,advance)}):selected?'Moving from '+name(selected)+'. Click the teal destination.':'Click a stone or a move.',
    busy?'':button((matches[+!full]?'Resume ':'')+(full?'Quick race':'Full game'),switchMode))
  );highlight(null)
 }
 animate(920,advance)
}
