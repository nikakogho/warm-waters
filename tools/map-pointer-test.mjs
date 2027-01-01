import test from 'node:test';
import assert from 'node:assert/strict';
import {mapPointer,streetPin,targets} from '../src/ui/map-pointer.js';
const world={uptown:{survey:true,lines:[[[0,-260],[0,-220],[80,-220]]]},groundAt:()=>20,
 geo:{geo:{roads:[{pts:[[-40,75],[-95,75]]},{pts:[[120,50],[260,50]]}]}}};

test('custom pins use the playable street grid and real near-ground walkable nodes',()=>{
 const g={world,city:{},nav:{nearest:q=>q}};
 assert.deepEqual(streetPin(g,{x:1,z:-250},4),{x:0,z:-250,custom:true,label:'Street waypoint'});
 assert.equal(streetPin(g,{x:-81,z:77},1).z,75);
 for(const at of [{x:0,z:1000},{x:160,z:50},{x:NaN,z:0}])assert.equal(streetPin(g,at,.1),undefined);
 for(const node of [null,{x:0,y:28,z:-240},{x:0,y:18,z:-240},{x:0,y:20,z:-240,blocked:true},{x:1,y:20,z:-240,link:true}]){
  g.nav.nearest=()=>node;assert.equal(streetPin(g,{x:0,z:-240},1),undefined)
 }
});

test('multiple drawn shapes belonging to a marker count as a single choice',()=>{
 const p={q:{label:'Stop'},x:2,y:3,w:10,h:10},q={...p,q:{label:'Driver'}};
 assert.deepEqual(targets([p,p,q],3,4),[q,p]);
 assert.deepEqual(targets([p],3,15),[])
});

function fixture(t){
 const old=globalThis.document;
 t.after(()=>{globalThis.document=old});
 function el(){
  return {style:{},dataset:{},children:[],events:{},offsetWidth:100,offsetHeight:40,offsetTop:20,offsetLeft:10,
   addEventListener(k,f){this.events[k]=f},setAttribute(){},append(...a){this.children.push(...a)},
   replaceChildren(...a){this.children=a},setPointerCapture(){},hasPointerCapture:()=>false,
   getBoundingClientRect:()=>({left:30,top:50,width:400,height:400})}
 }
 globalThis.document={createElement:el};
 const board=el(),big={c:el(),w:400,h:400},pins=[],selected=[];
 const index={focus:0,points:[],report:{select:id=>selected.push(id)},pin:q=>pins.push(q),select(q){this.selected=q}};
 const city={};
 const api=mapPointer({city,world,nav:{nearest:q=>q}},board,big,index,()=>{});
 function frame(){api.start({view:{x:0,z:-240,w:400,h:400}},null,12)}
 frame();
 const [tip,menu]=board.children;
 function click(x,y){
  for(const type of ['pointerdown','pointerup'])big.c.events[type]({button:0,pointerId:1,clientX:x+30,clientY:y+50,preventDefault(){}})
 }
 return {api,index,click,frame,pins,selected,tip,menu,city,canvas:big.c}
}

test('single click inspects refreshed rows and second click pins only if unlocked',t=>{
 const {api,index,click,pins}=fixture(t);
 const q={x:20,z:-220,kind:'Prison',label:'Clinic'};
 api.hit(q,20,20);index.points=[{...q,locked:true}];
 click(220,220);assert.equal(index.selected,index.points[0]);click(220,220);assert.equal(pins.length,0);
 index.points=[{...q}];click(220,220);assert.deepEqual(pins,index.points)
});

test('overlap menu resolves moving targets by identity and drops stale pins',t=>{
 const {api,index,click,pins,menu}=fixture(t);
 const q={x:0,z:-230,kind:'Convoy',label:'Truck',transport:4},r={...q,transport:7};
 api.hit(q,0,10);api.hit(r,0,10);click(200,210);
 assert.ok(!menu.hidden);assert.equal(menu.children.length,2);
 index.points=[{...r,z:-210}];
 menu.children[0].onclick({stopPropagation(){}});assert.equal(index.selected,index.points[0]);
 click(200,210);index.points=[];menu.children[0].onclick({stopPropagation(){}});
 assert.equal(pins.length,0)
});

test('street click pins while district mode and disabled sheets never route',t=>{
 const {api,index,click,frame,pins,selected}=fixture(t);
 click(200,200);assert.equal(pins[0].custom,true);
 index.report.active=true;index.report.rows=[{id:'stairs'}];frame();api.hit(index.report.rows[0],0,0,60,25,'District');
 click(200,200);assert.deepEqual(selected,['stairs']);
 api.disable();click(200,200);assert.equal(pins.length,1)
});

test('right click clears the route without changing story state or acting after close',t=>{
 const {api,index,city,canvas}=fixture(t);
 const e={preventDefault(){}};
 let draws=0;
 index.draw=()=>draws++;
 city.pin={x:1,z:2,custom:true};city.footpath=[1];city.objective='rescue';
 canvas.events.contextmenu(e);
 assert.deepEqual(city,{pin:null,footpath:null,objective:'rescue'});
 assert.equal(draws,1);
 city.pin={x:3,z:4};api.disable();canvas.events.contextmenu(e);
 assert.equal(city.pin.x,3);
 assert.equal(draws,1)
});
