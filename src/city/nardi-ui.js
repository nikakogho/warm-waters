import {startRace,roll,count,plays,opponent} from './nardi.js';
import {h} from '../ui/dom.js';
const faces=['','⚀','⚁','⚂','⚃','⚄','⚅'];
const style=`
#race{position:fixed;inset:0;z-index:90;overflow:auto;background:#0f181bba;color:#f3e5c5;display:grid;place-items:center;font:clamp(11px,min(2.1vh,2.2vw),22px) "Warm Sans",sans-serif}
#race article{width:min(90vw,38em);padding:1.4em 1.8em;background:#172d2b;box-shadow:0 1em 5em #0009;border:1px solid #c7ab75}
#race header,#race footer,#race section{display:flex;align-items:center;justify-content:space-between;gap:.5em}
#race small{color:#edc182;letter-spacing:.16em}
#race h2{font:2em Georgia;margin:.18em 0}
#race section{margin:.8em 0;gap:0;background:linear-gradient(120deg,#d79a60,#efd09c,#ca8e56);border:.55em ridge #884a2a}
#race .point{width:16.666%;display:grid;justify-items:center;padding:.38em;color:#422718;font-weight:bold}
#race .pile{position:relative;height:6.35em;width:100%;display:flex;align-items:center;flex-direction:column}
#race .pile:before{content:"";position:absolute;inset:0 8%;background:#9b4329;clip-path:polygon(0 0,100% 0,50% 100%)}
#race .point:nth-child(even) .pile:before{background:#25605a}
#race .pile:last-child{transform:rotate(180deg)}
#race i{width:2.24em;height:2.24em;flex:none;position:relative;border-radius:50%;box-shadow:0 2px 3px #140a05ab;background:radial-gradient(#372920 48%,#624e40 50%,#231b16 64%);margin-bottom:-1.45em}
#race .pile:last-child i{background:radial-gradient(#f6e2b6 48%,#c39564 50%,#fff2d6 64%)}
#race button{cursor:pointer;color:inherit;font:inherit;border:1px solid #e6c69280;padding:.42em .7em;background:#ffffff09}
#race button:hover,#race button:focus-visible{background:#f8d28d;color:#2d2017}
#race .dice{font:2em "Segoe UI Symbol";color:#ffd392}
#race p{margin:.65em 0}
#race nav{display:flex;gap:.36em;flex-wrap:wrap;min-height:2.5em;margin:.7em 0}
#race footer{border-top:1px solid #ffffff25;padding-top:.7em;font-size:.86em}
`;
export function sitDown(g){
 if(g.state!=='playing'||!g.canTravel()||g.city.occupation?.wanted||g.city.activities?.snapshot()?.remaining>0){
  g.ui.toast('Finish your job and lose any pursuers before sitting down','warn');return
 }
 const root=h('div',{id:'race'}),box=h('article');
 document.body.append(root);root.append(h('style',{},style),box);
 g.input.clear();g.setState('shopping');
 let you=startRace(),vano=startRace(),dice=roll(),last='Vano slides the ivory stones across to you.',ended=false,paid=false;
 const button=(text,action)=>h('button',{onclick:action},text);
 function leave(){
  window.removeEventListener('keydown',key,true);root.remove();g.input.clear();g.setState('playing');
  if(paid)g.city.save()
 }
 function key(e){
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat)return;
  if(e.code==='Escape')leave();
  else if(e.key>='1'&&e.key<='9')box.querySelectorAll('nav button')[Number(e.key)-1]?.click()
 }
 window.addEventListener('keydown',key,true);
 function move(m){
  you=m.next;dice=m.left;
  if(!count(you)){
   ended=true;paid=g.city.progression.award('resident.nardi',{xp:40});
   last='“You’ll have to teach Davit that one.”'+(paid?'   +40 XP':'')
  }else if(!dice.length){
   const theirs=roll(),before=count(vano);
   vano=opponent(vano,theirs);
   last='Vano rolled '+theirs.slice(0,2).join(' + ')+' and took off '+(before-count(vano))+'.';
   if(!count(vano)){ended=true;last='“Leave the dice. I’ll keep your place.”'}
   else dice=roll()
  }
  draw()
 }
 function draw(){
  const pile=n=>h('div',{class:'pile'},Array.from({length:n},()=>h('i')));
  const options=ended?[]:plays(you,dice);
  box.replaceChildren(
   h('header',{},h('small',{},'VERA PARK    /    ნარდი'),button('Esc   Leave',leave)),
   h('h2',{},ended?count(you)?'Vano wins':'You win':'Last six stones'),
   h('p',{},last),
   h('header',{},'Vano  ·  '+count(vano)+' left',h('span',{class:'dice'},ended?'':dice.map(d=>faces[d]).join(' '))),
   h('section',{},[6,5,4,3,2,1].map(n=>h('div',{class:'point'},pile(vano[n]),String(n),pile(you[n])))),
   h('header',{},h('span',{},'You  ·  '+count(you)+' left'),h('span',{},ended?'':'Move right to bear off →')),
   h('nav',{},options.map((m,i)=>button((i+1)+'.   '+m.from+' → '+(m.to||'off')+'   '+faces[m.die],()=>move(m)))),
   h('footer',{},ended?'The board stays here until ten tonight.':'Choose a move by number or click. First to clear all six wins. Doubles play four times.')
  )
 }
 draw()
}
