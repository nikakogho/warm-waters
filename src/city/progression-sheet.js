import {actions} from './skills.js';
// Standalone DOM layer to keep the profile keyboard-operable with pointer lock off.
export function characterSheet(g,data,{DISTRICTS,TREES,SKILLS,threshold}){
 const panel=document.createElement('div'),tip=document.createElement('div'),style=document.createElement('style');
 panel.id='ww-skills';tip.id='ww-pay';panel.hidden=tip.hidden=true;
 panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Resistance fieldbook');
 style.textContent=`
 #ww-skills,#ww-pay{position:fixed;z-index:100;font:500 clamp(10px,min(1.3vw,1.86vh),25px)/1.32 "Warm Sans",sans-serif;color:#fff1d5}
 .map-open>#ww-pay{visibility:hidden}
 #ww-pay{left:1.5rem;bottom:17.5rem;pointer-events:none;background:linear-gradient(95deg,#0a252def,#0a252d80);padding:.5em 1em;border-left:3px solid #e7b55a}
 #ww-skills{inset:0;background:radial-gradient(circle at 30% 0,#17464ad4,#08151df5 85%);overflow:auto;pointer-events:auto;cursor:default;user-select:none}
 #ww-skills *{box-sizing:border-box}
 #ww-skills section{width:min(93%,65em);margin:2vh auto;padding-bottom:1em}
 #ww-skills header,#ww-skills footer,#ww-skills  .fb-row{display:flex;align-items:center;justify-content:space-between;gap:.72em}
 #ww-skills h1,#ww-skills h2{margin:0;font:600 2.22em/1.12 Georgia,serif}
 #ww-skills h2{font-size:1.55em;color:var(--tone)}
 #ww-skills .fb-eyebrow,#ww-skills small{font-size:.68em;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:#b1caca}
 #ww-skills .fb-ribbon{background:#072427c2;border-block:1px solid #65878480;padding:.72em 1em;margin:1em 0;display:grid;grid-template-columns:2fr repeat(3,1fr);gap:2em}
 #ww-skills b{font-weight:700}
 #ww-skills .fb-ribbon b{color:#ffd07e;font-size:1.35em}
 #ww-skills .fb-progress{background:#436165;height:.3em;margin-top:.32em}
 #ww-skills .fb-progress i{display:block;height:100%;background:var(--tone,#eab455)}
 #ww-skills .fb-branches{display:grid;grid-template-columns:repeat(3,1fr);gap:1em}
 #ww-skills article{border-top:3px solid var(--tone);background:#061b2288;padding:.72em;display:grid;grid-template-rows:auto repeat(4,1fr) auto;gap:.38em}
 #ww-skills aside{border-top:1px solid var(--tone);padding:.58em .3em .12em;color:#d0dedb;font-size:.84em}
 #ww-skills aside b{font-size:1.09em;color:var(--tone)}
 #ww-skills aside .fb-row{margin-bottom:.28em}
 #ww-skills aside kbd{padding:.03em .4em;color:#14292b;background:var(--tone)}
 #ww-skills article small{color:var(--tone);font-size:.66em}
 #ww-skills button{font:inherit;cursor:pointer;display:block;background:#153138;color:inherit;border:1px solid transparent;padding:.55em .72em;text-align:left;outline:none}
 #ww-skills button span{display:block;color:#c8d7d6;font-size:.79em;margin-top:.25em}
 #ww-skills button.fb-locked{background:#0f2930;color:#bccecd}
 #ww-skills button.fb-owned{border-left:3px solid var(--tone);background:#294643}
 #ww-skills .fb-chosen,#ww-skills button:focus-visible,#ww-skills button:hover{border-color:#ffd07e;color:#ffdb94;background:#2a484e}
 #ww-skills button.fb-ready small{color:#ffdb94}
 #ww-skills .fb-districts{display:grid;grid-template-columns:repeat(6,1fr);gap:1.8em;margin:.5em 0 1.4em;font-size:.82em;--tone:#73dfc5}
 #ww-skills footer{padding-top:.8em;border-top:1px solid #89beba54;font-size:.84em;color:#bdd9d6}
 #ww-skills strong{color:#ffdf9d}
 #ww-skills kbd{color:#ffe9c4;font-weight:600}
 #ww-skills button.fb-close{border-color:#789e99;font-size:.8em}
 `;
 document.head.append(style);document.body.append(panel);
 (document.getElementById('ui')||document.body).append(tip);
 const meter=n=>'<div class="fb-progress"><i style="width:'+n+'%"></i></div>';
 const tones=['#77dfcb','#ffc275','#f28f80'];
 let selection=0,armed=false,t=0;
 function render(){
  if(panel.hidden)return;
  const lv=data.level,lo=threshold(lv),hi=threshold(lv+1),xp=lv===30?'MAX':(data.xp-lo)+' / '+(hi-lo)+' XP';
  const q=SKILLS[selection],owned=data.has(q.id),ready=data.canLearn(q.id);
  const need=SKILLS.find(k=>k.id===q.requires);
  const action=owned?'Already learned':need&&!data.has(need.id)?'Learn '+need.name+' first':!ready?'Need '+(q.cost-data.points)+' more point'+(q.cost-data.points===1?'':'s'):armed?'Confirm '+q.name+' · Enter again':'Enter · Learn '+q.name;
  const trees=TREES.map(([tree,tag,rows],i)=>{
   let html='<article style="--tone:'+tones[i]+'"><div><h2>'+tree+'</h2><small>'+tag+'</small></div>';
   for(let j=0;j<rows.length;j++){
    const idx=i*4+j,k=SKILLS[idx],learned=data.has(k.id);
    html+='<button type="button" data-id="'+idx+'" class="'+(idx===selection?'fb-chosen ':'')+(learned?'fb-owned':data.canLearn(k.id)?'fb-ready':'fb-locked')+'"><div class="fb-row"><b>'+k.name+'</b><small>'+(learned?'✓ Learned':k.cost+' PT')+'</small></div><span>'+k.description+'</span></button>'
   }
   const technique=actions[i],ready=data.has(technique.rank);
   const state=ready?g.city.skills?.status(i)||'Ready':'Learn '+SKILLS[i*4+1].name;
   return html+'<aside><div class="fb-row"><b><kbd>'+technique.key+'</kbd> &nbsp;'+technique.name+'</b><small>'+state+'</small></div>'+technique.how+'</aside></article>'
  }).join('');
  const influence=data.influence;
  const control=id=>{
   const state=g.city.territories?.status(id).state;
   const color={liberated:'#73dfc5',contested:'#ffd07e',occupied:'#f69e89'}[state];
   return color?'<small style="color:'+color+'">'+state+'</small>':''
  };
  panel.innerHTML='<section><header><div><div class="fb-eyebrow">თბილისი &nbsp; / &nbsp; Resistance file &nbsp; 01</div><h1>Tako’s fieldbook</h1></div><button type="button" class="fb-close">I &nbsp; / &nbsp; Close</button></header>'+
   '<div class="fb-ribbon"><div><div class="fb-row"><b>Level '+lv+'</b><small>'+xp+'</small></div>'+meter(lv===30?100:100*(data.xp-lo)/(hi-lo))+'</div>'+
   [['Skill points',data.points],['Wallet','₾ '+data.cash],['Reputation',data.rep+' / 100']].map(([k,v])=>'<div><small>'+k+'</small><br><b>'+v+'</b></div>').join('')+'</div>'+
   '<div class="fb-branches">'+trees+'</div><br><small>District influence &nbsp; / &nbsp; ₾75 grant every 25 reputation</small><div class="fb-districts">'+Object.entries(DISTRICTS).map(([k,v])=>'<div><div class="fb-row">'+v+'<b>'+influence[k]+'%</b></div>'+meter(influence[k])+control(k)+'</div>').join('')+'</div>'+
   '<footer><span><kbd>← ↑ ↓ →</kbd> &nbsp; Select &nbsp; · &nbsp; <kbd>I</kbd> &nbsp; Return</span><strong>'+action+'</strong></footer></section>'
 }
 function close(){
  panel.hidden=true;g.input.clear();g.setState('playing');g.city.save()
 }
 function choose(i){
  if(selection!==i){selection=i;armed=false}
  else if(armed){armed=false;data.learn(SKILLS[i].id)}
  else armed=data.canLearn(SKILLS[i].id);
  render()
 }
 panel.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('fb-close'))close();else choose(+b.dataset.id)
 });
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const {code}=e;
  if(panel.hidden){
   if(code!=='KeyI'||g.state!=='playing'||g.metro?.active||g.city?.funicular?.active||e.repeat||!g.player.alive||document.querySelector('#ui.map-open'))return;
   e.stopImmediatePropagation();e.preventDefault();g.input.clear();
   g.setState('skills');tip.hidden=true;panel.hidden=false;armed=false;render();return
  }
  if(code==='F11'||code==='F12')return;
  e.stopImmediatePropagation();e.preventDefault();
  if(code==='Escape'||code==='KeyI'){if(!e.repeat)close();return}
  if(code==='Enter'||code==='Space'){if(!e.repeat)choose(selection);return}
  const dx=Number(code==='ArrowRight')-Number(code==='ArrowLeft'),dy=Number(code==='ArrowDown')-Number(code==='ArrowUp');
  if(!dx&&!dy)return;
  selection=(Math.floor(selection/4)+dx+3)%3*4+(selection%4+dy+4)%4;
  armed=false;render()
 },true);
 g.bus.on('state',({state})=>{if(state!=='skills')panel.hidden=true;if(state!=='playing')tip.hidden=true});
 return {
  refresh(change){
   if(!panel.hidden)render();
   if(g.state!=='playing'||!change?.id)return;
   const a=[change.xp?'+'+change.xp+' XP':'',change.cash?'+₾'+change.cash:''].filter(Boolean);
   if(!a.length)return;
   tip.textContent=a.join('  ·  ')+'    /    I   Fieldbook';tip.hidden=false;t=2.4
  },
  tick(dt){if(t>0&&(t-=dt)<=0)tip.hidden=true},
  hint(){if(!tip.hidden)return;tip.textContent='I   Fieldbook    ·    Level '+data.level+'    ·    ₾'+data.cash;tip.hidden=false;t=5}
 }
}
