import test from 'node:test';
import assert from 'node:assert/strict';
import {Bus} from '../src/core/bus.js';
import {Input} from '../src/core/input.js';
import {checkpointUI} from '../src/city/checkpoint-ui.js';

function fixture(t){
 const el=()=>({
  style:{setProperty(){}},children:[],setAttribute(){},
  append(e){this.children.push(e)},replaceChildren(){this.children=[]},
  matches(){return false}
 });
 let callback,gameplay;
 const root=el(),old=new Map();
 for(const [k,value] of Object.entries({
  document:{createElement:el,getElementById:()=>root,addEventListener(){}},
  addEventListener(name,fn,capture){
   if(name!=='keydown')return;
   if(capture)callback=fn;else gameplay=fn
  }
 })){
  old.set(k,Object.getOwnPropertyDescriptor(globalThis,k));Object.defineProperty(globalThis,k,{value,configurable:true})
 }
 t.after(()=>{for(const [k,descriptor] of old)if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k]});
 const selected=[];
 const g={state:'playing',bus:new Bus(),input:new Input(new EventTarget())};
 const edges=g.input.edge;
 const ui=checkpointUI(g),q={title:'Checkpoint · Today’s answer?',options:['Sky','Stone','Door','Leave'],select:n=>selected.push(n)};
 function press(code,repeat=false){
  let blocked=false,ignored=false;
  const event={code,repeat,preventDefault(){ignored=true},stopImmediatePropagation(){blocked=true}};
  callback(event);if(!blocked)gameplay(event);return ignored&&blocked
 }
 return {g,ui,q,selected,press,edges,root}
}
test('one notice, one challenge, no slot change, movement and map keys intact',t=>{
 const {ui,q,press,selected,edges,root}=fixture(t);
 ui.notice('Reverse to leave','refused');ui.question(q);
 const panel=root.children[0],[head,options,body]=panel.children;
 assert.equal(head.textContent,q.title);assert.equal(options.children.length,4);
 assert.match(body.textContent,/surrendered/);
 for(const k of ['KeyW','KeyS','ArrowUp','KeyM','Escape','Digit0','KeyY'])assert.equal(press(k),false);
 assert(edges.has('forward')&&edges.has('back')&&edges.has('map'));edges.clear();
 assert(press('Digit1',true));assert(!edges.size);
 assert(press('Digit2'));assert.deepEqual([...edges],['checkpoint2']);ui.question(q);ui.question(q);
 assert.deepEqual(selected,[1]);assert.equal(root.children.length,1);
 ui.question(null);assert(!press('Digit1'));assert(edges.has('slot1'));assert.equal(head.textContent,'Turn back');
 assert.equal(body.textContent,'Reverse to leave');
 ui.notice('');assert(panel.hidden)
});
test('known word changes with the day, map and pause defer input, cancel uses fourth key',t=>{
 const {g,ui,q,press,selected,root}=fixture(t);
 q.known='Stone';ui.question(q);
 const panel=root.children[0],body=panel.children[2];
 assert.match(body.textContent,/Stone/);
 q.known=null;ui.question(q);assert(!body.textContent.includes('Stone'));
 g.input.mapped=true;assert(!press('Digit1'));ui.question(q);assert(panel.hidden);
 g.input.mapped=false;g.state='paused';g.bus.emit('state');assert(!press('Digit1'));
 g.state='playing';g.bus.emit('state');assert(!panel.hidden);
 assert(press('Numpad4'));ui.question(q);assert.deepEqual(selected,[3]);
 g.bus.emit('reset');assert(panel.hidden);assert(!press('Digit3'))
});
test('headless challenge still accepts simulated actions',()=>{
 const ui=checkpointUI({state:'playing',input:{pressed:k=>k==='checkpoint3'}});
 let selected;
 ui.question({options:['A','B','C','Leave'],select:k=>selected=k});
 assert.equal(selected,2)
});
test('a notice received under the map survives until explicitly cleared',t=>{
 const {g,ui,root}=fixture(t);
 g.input.mapped=true;
 ui.notice('Stop at the line');
 assert.equal(root.children[0].hidden,false);
 g.input.mapped=false;
 assert.equal(root.children[0].children[2].textContent,'Stop at the line');
 ui.notice('');assert(root.children[0].hidden)
});
