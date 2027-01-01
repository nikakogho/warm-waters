// The inspector and the daily challenge share one strip, away from the
// lower driving controls. Only the four answer keys change meaning here.
const tone={stop:'#ffd08c',wait:'#b2dae4',clear:'#a0eed2',refused:'#ffb1a3',rushed:'#ffb1a3'};
const title={stop:'Checkpoint',wait:'Inspection',clear:'Cleared',refused:'Turn back',rushed:'Reported'};
export function checkpointUI(g){
 const root=globalThis.document?.getElementById?.('ui'),i=g.input;
 let current,line='',kind='stop',panel,head,body,choices,signature='',buttonDown=false;
 const available=()=>g.state==='playing'&&i?.enabled!==false&&!i?.mapped&&
  !root?.matches?.('.map-open,.menu-open,.cine');
 function key(e){
  if(!current||!available()||e.ctrlKey||e.altKey||e.metaKey)return;
  const index=/^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1];
  if(!index||index>current.options.length)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat)i.tap('checkpoint'+index)
 }
 function node(parent,tag,css){
  const el=document.createElement(tag);el.style.cssText=css;parent.append(el);return el
 }
 function mount(){
  panel=node(root,'aside','position:absolute;left:50%;top:12%;transform:translateX(-50%);width:min(46vw,36rem);box-sizing:border-box;text-align:center;padding:.6em .9em;background:#0e2127ed;border-top:3px solid var(--stripe);color:#fff3de;pointer-events:none;font:600 clamp(12px,1.08vw,19px)/1.35 "Warm Sans",sans-serif');
  panel.id='checkpoint-ui';panel.setAttribute('aria-live','polite');
  head=node(panel,'strong','color:var(--stripe);font-size:.9em;letter-spacing:.08em;text-transform:uppercase');
  choices=node(panel,'div','display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.3em');
  body=node(panel,'div','margin-top:.2em');
  globalThis.addEventListener?.('keydown',key,true);
  // The city destination normally sits in this same strip at 6rem. It
  // resumes automatically when inspection ends, with its pin undisturbed.
  node(panel,'style','').textContent=`
   .map-open #checkpoint-ui,.menu-open #checkpoint-ui,.cine #checkpoint-ui{display:none}
   #ui:has(> #checkpoint-ui:not([hidden])) > [data-city-compass]{visibility:hidden}
  `
 }
 function draw(){
  if(!root)return;
  // Notices are sent only when their text changes. Leave one mounted
  // behind an open map so CSS can reveal it again without a second event.
  if(current?!available():g.state!=='playing'||!line){
   if(panel)panel.hidden=true;
   return
  }
  if(!panel)mount();
  panel.hidden=false;
  const id=current?[current.title,...current.options,current.known,i.usingTouch].join('|'):kind+':'+line;
  if(id===signature)return;
  signature=id;
  choices.replaceChildren();
  panel.style.setProperty('--stripe',tone[current?'wait':kind]||tone.stop);
  if(!current){head.textContent=title[kind]||title.stop;body.textContent=line;return}
  head.textContent=current.title;
  const learned=current.known;
  body.textContent=learned?'Learned today · '+learned+' · Changes at midnight':
   'No answer learned · Tie a soldier who surrendered today.';
  current.options.forEach((word,index)=>{
   const known=word===learned;
   const button=node(choices,'button','margin-top:.2em;display:flex;align-items:center;gap:.6em;padding:.32em .68em;border:1px solid '+(known?'#98ebbc':'#60767b')+';color:inherit;font:inherit;background:'+(known?'#185043':'#1a3035')+';pointer-events:'+(i.usingTouch?'auto':'none'));
   button.tabIndex=-1;
   node(button,'kbd','font:inherit;border-radius:3px;background:#ead9b6;color:#172328;min-width:1.4em').textContent=index+1;
   node(button,'span','overflow-wrap:anywhere').textContent=word;
   button.onpointerdown=e=>{
    if(!i.usingTouch||!available()||!current)return;
    e.preventDefault();e.stopPropagation();i.tap('checkpoint'+(index+1))
   }
  })
 }
 function question(q){
  current=q;
  if(!q){buttonDown=false;draw();return}
  if(!available()){draw();return}
  const index=q.options.findIndex((_,n)=>i?.pressed?.('checkpoint'+(n+1)));
  if(index<0)buttonDown=false;
  if(index>=0&&!buttonDown){
   buttonDown=true;current=null;q.select(index)
  }
  draw()
 }
 function notice(text='',type='stop'){
  line=text;kind=type;draw()
 }
 function clear(){line='';current=null;buttonDown=false;draw()}
 g.bus?.on?.('reset',clear);
 g.bus?.on?.('state',draw);
 return {notice,question,clear}
}
