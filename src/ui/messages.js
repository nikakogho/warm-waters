// Subtitles, toasts, title cards, found papers, letterbox and fade. All timing runs on update(rawDt).
import{h,cls,xf,op,text,clamp}from'./dom.js';import{icon}from'./ornament.js';import{paper}from'./screens.js';
const VOICE={Tako:'tako',Nanuli:'nanuli','Major Belsky':'foe',Loudspeaker:'foe',Soldier:'foe'};
export function createMessages(ctx,root){
 const subs=h('div',{class:'subs','aria-live':'polite'}),toasts=h('div',{class:'toasts',role:'status'}),card=h('div',{class:'cardline'}),note=h('div',{class:'note'}),
  bt=h('div',{class:'lb top'}),bb=h('div',{class:'lb bottom'}),black=h('div',{class:'fade'}),skip=h('div',{class:'skip'},h('kbd',{},'Enter'),' Skip');
 root.append(bt,bb,subs,toasts,note,card,skip,black);
 // Newest first. Keep text only, never retain UI elements or write a campaign save.
 const recent=[];
 function remember(speaker,line){
  if(ctx.state!=='playing'&&ctx.state!=='intro')return;
  if(recent[0]?.speaker===speaker&&recent[0]?.line===line)return;
  recent.unshift({speaker,line});
  if(recent.length>20)recent.pop();
 }
 const S=[],T=[];let cardT=0,noteT=0,calm=0,told=true,title='',lb=0,lbTo=0,f={v:0,from:0,to:0,t:1,d:0,done:null},skipT=0;
 // A paper waits while there is shooting, with its time left, and comes back two seconds after it.
 const fight=()=>ctx.ai?.alert==='combat',held=()=>noteT>0&&calm>0;
 const o={recent,
  get coversGuide(){return T.length>0||noteT>0&&!held()},
  subtitle(speaker,line,seconds=3,info){if(!line)return;
   remember(speaker,line);
   if(!ctx.settings.subtitles)return;
   for(let i=S.length;i--;)if(S[i].sp===speaker){S[i].e.remove();S.splice(i,1)}
   const e=h('p',{class:'sub '+(VOICE[speaker]||'')},speaker&&h('b',{},speaker),h('span',{},line));subs.append(e);S.push({e,t:seconds,sp:speaker,id:info?.id});if(S.length>2)S.shift().e.remove()},
  hideSubtitle(id){
   if(!id)return;
   for(let i=S.length;i--;)if(S[i].id===id){S[i].e.remove();S.splice(i,1)}
  },
  clearSubtitles(){for(const s of S)s.e.remove();S.length=0;cardT=0},
  toast(msg,kind='info'){if(!msg)return;const old=T.find(x=>x.msg===msg);if(old){old.t=3.5;return}
   remember('',msg);
   const e=h('div',{class:'toast '+kind},h('i',{html:icon('star')}),h('span',{},msg));toasts.append(e);T.push({e,t:3.5,msg});if(T.length>4)T[0].t=0},
  card(t,seconds=4){text(card,t||'');cardT=t?seconds:0},
  note(n){note.replaceChildren(paper(n));noteT=clamp(6+String(n.body||'').length/18,9,20);title=n.title||'';told=false;calm=fight()?2:0;ctx.audio?.play?.('ui_page')},
  letterbox(on){lbTo=on?1:0},
  fade(to=1,seconds=.5,color='#000'){f.done?.();black.style.background=color;f={...f,from:f.v,to,t:0,d:Math.max(.001,seconds)};return new Promise(r=>{f.done=r})},
  reset(){recent.length=0;for(const s of S)s.e.remove();for(const t of T)t.e.remove();S.length=T.length=0;cardT=noteT=calm=0;lbTo=0;if(f.to>0||f.v>0)o.fade(0,.6)},
  update(dt,rawDt){const st=ctx.state,run=st==='paused'?0:rawDt;
   // Keep a line available after closing the paper map.
   if(S.length&&!root.classList.contains('map-open'))for(let i=S.length;i--;){const s=S[i];s.t-=run;if(s.t<=0){s.e.remove();S.splice(i,1)}}
   for(let i=T.length;i--;){const s=T[i];s.t-=run;cls(s.e,'out',s.t<.3);if(s.t<=0){s.e.remove();T.splice(i,1)}}
   cardT-=run;cls(card,'on',cardT>0);
   if(st==='playing'&&noteT>0){if(fight()){calm=2;if(!told){told=true;o.toast((title?title+' · ':'')+'Paper kept for later','intel')}}else if(calm>0&&(calm-=run)<=0){calm=0;noteT=Math.max(noteT,6)}}
   if(!held())noteT-=run;cls(note,'on',noteT>0&&!held()&&st==='playing');
   if(lb!==lbTo){lb=clamp(lb+Math.sign(lbTo-lb)*rawDt*2.2,0,1);const p=((1-lb)**2*100).toFixed(1);xf(bt,`translateY(-${p}%)`);xf(bb,`translateY(${p}%)`)}
   if(f.t<1){f.t=Math.min(1,f.t+rawDt/f.d);f.v=f.from+(f.to-f.from)*f.t;black.style.opacity=f.v;if(f.t===1){const d=f.done;f.done=null;d?.()}}
   const cut=st==='intro'||st==='outro';skipT=cut?skipT+rawDt:0;op(skip,cut&&skipT>1.2?1:0);cls(root,'cine',cut||lb>.02)}};
 xf(bt,'translateY(-100%)');xf(bb,'translateY(100%)');op(skip,0);return o}
