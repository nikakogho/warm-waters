import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {directory} from '../src/ui/directory.js';

function fixture(t){
 let key;
 function node(){
  const children=[];
  return {children,style:{},classList:{contains:k=>k==='on',toggle(){},remove(){}},
   append(...kids){children.push(...kids)},insertBefore(a,b){children.splice(children.indexOf(b),0,a)},
   get lastChild(){return children.at(-1)},replaceChildren(...kids){children.splice(0,children.length,...kids)},
   querySelector(){return node()}}
 }
 globalThis.document={createElement:node};
 globalThis.addEventListener=(k,fn)=>{if(k==='keydown')key=fn};
 t.after(()=>{delete globalThis.document;delete globalThis.addEventListener});
 const board=node(),city={
  surveyStops:[{label:'Bridge',x:23,z:0}],
  shops:{locations:[{label:'Diner',x:5,z:0},{label:'Corner',x:40,z:0}]},
  prisons:{locations:[{id:'stairs',x:10,z:0,label:'South',status:'Closed',summary:'Come back later'}]},
  territories:{liberated:()=>false,status:()=>({state:'occupied'})}
 };
 const g={state:'playing',city,mission:{id:'baths'},player:{pos:new Vector3()},story:{roaming:false},
  THREE:{Vector3},bus:{on(){}},ui:{toast(){}},world:{groundAt:()=>0,
  uptown:{survey:true,roads:[[[0,0],[100,0]]],relays:Array(4).fill([0,0])}}};
 const index=directory(g,board);index.draw();
 const visible=n=>n&&typeof n==='object'&&!n.hidden?[n,...n.children.flatMap(visible)]:[];
 const find=(cls,label)=>visible(board).find(n=>n.className?.split(' ').includes(cls)&&(!label||n.children.includes(label)));
 function press(cls,label){
  const el=find(cls,label);
  assert.ok(el,'no visible '+cls+' '+(label||''));
  el.onclick({stopPropagation(){}});index.draw()
 }
 return {city,index,find,press,story:()=>key({code:'KeyS',preventDefault(){},stopImmediatePropagation(){}}),enter:()=>key({code:'Enter',preventDefault(){},stopImmediatePropagation(){}})}
}

test('Filters narrow the map. Choosing a stop previews it. Only Pin replaces the route.',t=>{
 const {city,index,find,press}=fixture(t);
 press('map-row');assert.equal(index.focus,1);assert.equal(index.reframe,1);
 press('map-pin');assert.equal(city.pin.label,'Bridge');
 press('map-filter');press('map-button','Shops & leisure');
 assert.equal(index.focus,0);assert.equal(index.reframe,2);
 assert.equal(index.filtered,true);assert.equal(index.points.length,2);
 assert.equal(city.pin.label,'Bridge');
 const q=index.points[1];index.draw();
 assert.ok(index.select(q));assert.equal(index.selected.label,'Corner');
 assert.equal(city.pin.label,'Bridge');
 press('map-pin');assert.equal(city.pin.label,'Corner');
 press('map-back');assert.equal(index.filtered,false);
 press('map-clear');assert.equal(city.pin,null);assert.equal(city.footpath,null);
 assert.equal(find('map-clear'),undefined)
});

test('Closed gates and occupied districts refuse pin and travel. Atlas blocks custom waypoint edits.',t=>{
 const {city,index,find,press,enter}=fixture(t);
 assert.ok(index.pin({custom:true,x:32,z:0,label:'Street waypoint'}));
 const old=city.pin;assert.equal(old.custom,true);
 press('map-filter');press('map-button','Prisons');
 assert.ok(find('map-pin').disabled);press('map-pin');enter();
 assert.equal(index.pin(index.selected),false);assert.equal(city.pin,old);
 assert.ok(index.report.select('stairs'));index.draw();
 assert.ok(find('map-travel').disabled);press('map-travel');press('map-back');
 press('map-atlas');assert.ok(index.atlas);
 assert.equal(index.pin({custom:true,x:8,z:0,label:'Street waypoint'}),false);
 press('map-back');assert.equal(index.atlas,false);assert.equal(city.pin,old);
 index.reset();index.draw();assert.equal(index.filtered,false)
});

test('Story shortcut and base markers respect the same lock as the pin button',t=>{
 const {city,index,story,enter,find,press}=fixture(t);
 city.chapters={locations:[{x:25,z:0,label:'Future chapter',locked:true}]};
 city.bases={locations:[{x:30,z:0,label:'Base',id:'vera',status:'Closed'}]};
 index.draw();story();enter();assert.ok(find('map-pin').disabled);
 assert.equal(city.pin,undefined);
 press('map-filter');press('map-button','Bases');enter();
 assert.equal(index.selected.base,'vera');assert.equal(city.pin,undefined);
 city.chapters.locations[0].locked=false;
 story();assert.equal(city.pin.label,'Future chapter')
});
