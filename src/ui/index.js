// UI entry point. See screens.js (menus), hud.js (in mission), messages.js (subtitles, toasts, fades).
import{installTiles}from'./ornament.js';import{loadSettings}from'./settings.js';import{createScreens}from'./screens.js';import{createHud}from'./hud.js';import{createMessages}from'./messages.js';import{createLookAssist}from'./lookassist.js';import{h,cls,text}from'./dom.js';
const NAMES={audio:'Tuning the radio',ui:'Printing the map',story:'Waking Nanuli',world:'Laying the streets',actors:'Counting the garrison',weapons:'Cleaning the rifle',player:'Lacing boots',ai:'Setting the patrols',cine:'Raising the sun'};
export async function create(ctx){
 const root=document.getElementById('ui')||document.body.appendChild(h('div',{id:'ui'}));installTiles();
 // Local files, so this is quick; it stops the first screen flashing in a fallback face.
 await Promise.race([Promise.all(['400 16px','700 16px'].flatMap(f=>['Aa','აბ'].map(t=>document.fonts.load(f+' "Warm Sans"',t)))).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);
const store=loadSettings(ctx);
 let data={};try{data=(await import('../story/data.js')).data||{}}catch{/* defaults are fine */}
 let hud=null,deadT=0,frames=0,fpsAt=performance.now();const fps=h('div',{class:'fps','aria-hidden':'true'});root.append(fps);const msgs=createMessages(ctx,root),screens=createScreens(ctx,root,store,data),assist=createLookAssist(ctx);
 // Our poster replaces the plain boot text, unless loading fails and that text is needed.
 const boot=document.getElementById('boot');if(boot){boot.style.opacity=0;new MutationObserver(()=>{if(/fail/i.test(boot.textContent))boot.style.opacity=1}).observe(boot,{childList:true,characterData:true,subtree:true})}
 screens.show('loading');let part=.1;
 ctx.loadProgress=t=>{const m=/^Loading materials\D*(\d+)?/.exec(t);if(m){screens.progress('Unpacking bricks and tiles',part=.03+(m[1]||0)*.0007);return}const sys=/^Loading (\w+)/.exec(t),pct=/(\d+)%/.exec(t);if(sys){part=Math.max(part,{world:.2,actors:.72,weapons:.79,player:.85,ai:.9,cine:.95}[sys[1]]||.12);screens.progress(NAMES[sys[1]]||t,part)}else if(pct)screens.progress('Walking every street',part=.42+pct[1]*.0028);else screens.progress('Checking the walls',part=.4)};
 const {bus}=ctx;
 bus.on('state',({state,prev})=>{deadT=0;if((state==='playing'&&prev==='intro')||state==='menu'||state==='complete')msgs.clearSubtitles();if(state==='playing')ctx.input.edge.delete('pause');
  screens.show({menu:'menu',paused:'pause',complete:'complete'}[state]||null);if(state==='dead')deadT=1.6;if(state==='menu')msgs.fade(0,.8)});
 bus.on('resize',()=>hud?.fit());
 const pauseIfPlaying=()=>{if(!ctx.city?.chapters?.stage?.active&&ctx.state==='playing')ctx.setState('paused')};document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseIfPlaying()});
 return{recent:msgs.recent,get coversGuide(){return msgs.coversGuide},subtitle:msgs.subtitle,hideSubtitle:msgs.hideSubtitle,clearSubtitles:msgs.clearSubtitles,toast:msgs.toast,note:msgs.note,card:msgs.card,letterbox:msgs.letterbox,fade:msgs.fade,
  // ask: a prompt of the mission itself, shown whenever nothing nearer has one; null ends it
  prompt(t,p,o){hud?.prompt(t,p,o)},ask(t){hud?.ask(t)},show:screens.show,get screen(){return screens.name},
  async init(){hud=await createHud(ctx,root);root.prepend(hud.root);hud.fit()},
  reset(){msgs.reset();hud?.reset()},
  // Wall-clock frame count: rawDt is clamped, so it would flatter slow machines.
  countFrame(){frames++;const now=performance.now();if(now-fpsAt<500)return;cls(fps,'on',ctx.settings.showFps);if(ctx.settings.showFps)text(fps,Math.round(frames*1000/(now-fpsAt))+' fps');frames=0;fpsAt=now},
  update(dt,rawDt){this.countFrame();assist.update(rawDt);msgs.update(dt,rawDt);if(deadT>0&&(deadT-=rawDt)<=0&&ctx.state==='dead')screens.show('dead')},
  // Late, so markers use this frame's camera and prompts set by player this frame.
  lateUpdate(dt,rawDt){hud?.update(dt,rawDt)}}}
