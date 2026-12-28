// Keyboard capture is active only while a counter owns the game state.
export function createCounterPanel(g,market){
 const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text||'';return el};
 const css=node('style',`
 #wwShop{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:flex-end;padding:5vh 6vw;box-sizing:border-box;background:linear-gradient(90deg,#13110f24,#16120fa8);font:500 clamp(14px,1.08vw,22px) "Warm Sans",sans-serif;color:#f6ebd6;cursor:default;pointer-events:auto}
 #wwShop[hidden]{display:none}
 #wwShop article{width:min(45vw,36em);min-width:min(29em,88vw);max-height:90vh;display:flex;flex-direction:column;background:#181a1afa;box-shadow:0 1em 4em #0009;border-top:5px solid #e4b867;overflow:hidden}
 #wwShop header{padding:1.15em 1.4em;background:var(--shop);display:flex;align-items:center;justify-content:space-between;gap:1em}
 #wwShop header strong{font-size:1.5em;line-height:1.25} #wwShop header b{font-size:1.4em;white-space:nowrap}
 #wwShop small{font-size:.82em;display:block;opacity:.84}
 #wwShop section{overflow:auto;padding:.45em .8em}
 #wwShop button{font:inherit;display:flex;align-items:center;justify-content:space-between;gap:1em;text-align:left;background:transparent;border:none;border-bottom:1px solid #ffffff24;outline:none;color:inherit;width:100%;padding:.65em;cursor:pointer}
 #wwShop button b{font-size:.92em;color:#ffce7f;white-space:nowrap}
 #wwShop button.off b{color:#c6b9aa} #wwShop button.off{color:#c2b7aa}
 #wwShop button.pick{color:#1e2021;background:#f5d699} #wwShop button.pick b{color:inherit}
 #wwShop footer{background:#292926;padding:.8em 1.45em;display:flex;align-items:center;justify-content:space-between;gap:1em}
 #wwShop footer button{width:auto;border:1px solid #a0937f;white-space:nowrap;padding:.43em .7em;font-size:.86em}
 #wwShop footer button:hover{background:#ffffff30}
 `);
 const root=node('div');root.id='wwShop';root.hidden=true;
 const box=node('article'),head=node('header'),list=node('section'),foot=node('footer'),status=node('span'),back=node('button','Esc   Leave');
 root.append(box);box.append(head,list,foot);foot.append(status,back);
 document.head.append(css);document.body.append(root);
 let site,index=0,dirty=false;
 const select=i=>{
  index=(i+list.children.length)%list.children.length;
  Array.from(list.children).forEach((row,j)=>row.classList.toggle('pick',j===index));
  list.children[index]?.scrollIntoView({block:'nearest'})
 };
 function draw(message){
  const wallet=g.city.progression;
  head.replaceChildren();list.replaceChildren();
  const label=node('span'),cash=node('b','₾'+wallet.cash);
  label.append(node('small',site.ka+'    /    '+site.label),node('strong',site.name));
  head.append(label,cash);root.style.setProperty('--shop',site.color);
  market.offers(site).forEach((o,j)=>{
   const button=node('button'),text=node('span',o.name);
   text.append(node('small',o.detail+(o.why&&o.price>0?' · ₾'+o.price:'')));
   button.append(text,node('b',o.why||(o.price<0?'+₾'+(-o.price):o.price?'₾'+o.price:'Free')));
   if(o.why)button.classList.add('off');
   button.onmouseenter=()=>select(j);
   button.onclick=()=>buy(j);
   list.append(button)
  });
  select(index);
  status.replaceChildren(node('span',message||(wallet.has('bargain')?'Bargain · 15% off':'Choose a service')),node('small','↑ ↓   Browse      Enter   Confirm'));
 }
 function buy(j){
  if(!site)return;
  const o=market.offers(site)[j];
  if(!o)return;
  index=j;
  if(!market.trade(site,o.key))return draw(o.why||'Unavailable');
  dirty=true;g.audio?.play?.('ui_confirm');
  draw(o.name+'  ·  Done')
 }
 function leave(){
  if(!site)return;
  site=null;root.hidden=true;g.input.clear();
  g.setState('playing');
  if(dirty&&g.city.save())g.ui.toast('Campaign saved','good')
 }
 back.onclick=leave;
 window.addEventListener('keydown',e=>{
  if(!site)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.code==='ArrowDown'||e.code==='KeyS')select(index+1);
  else if(e.code==='ArrowUp'||e.code==='KeyW')select(index-1);
  else if(e.repeat)return;
  else if(e.code==='Enter'||e.code==='Space')buy(index);
  else if(e.code==='Escape'||e.code==='KeyE')leave()
 },true);
 return {get open(){return !!site},enter(s){
  if(site||g.state!=='playing')return;
  site=s;dirty=false;index=0;
  g.input.clear();g.setState('shopping');
  root.hidden=false;draw()
 }}
}
