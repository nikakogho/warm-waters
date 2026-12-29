import {test} from 'node:test';
import assert from 'node:assert/strict';
import {destinations,directory} from '../src/ui/directory.js';

const world={uptown:{survey:true}},story={roaming:false};
const marker={parcel:0,label:'Radio battery',x:-405,z:-200};
const truck={transport:0,label:'Troop truck',x:-405,z:-200};
const setup=()=>({story,world,city:{seizures:{marker:null},dispatchIntel:{marker:truck}}});

test('an unseen seizure never leaks into the street index or replaces a tagged truck',()=>{
 const g=setup();
 assert.deepEqual(destinations(g).map(q=>q.kind),['Convoy']);
 g.city.seizures.marker=marker;
 for(const full of [false,true]){
  const [a,b]=destinations(g,full);
  assert.equal(a.transport,0);assert.equal(a.parcel,undefined);
  assert.equal(b.parcel,0);assert.equal(b.transport,undefined);
  assert.equal(b.label,marker.label);assert.notEqual(a.color,b.color)
 }
 g.city.seizures.marker=null;
 assert.deepEqual(destinations(g).map(q=>q.kind),['Convoy'])
});

test('pin uses live parcel coordinates, refuses stale sightings and keeps truck tracking separate',()=>{
 const g=setup();
 let pin;
 const element=()=>({style:{},append(){},insertBefore(){},querySelector:()=>({}),lastChild:{}});
 globalThis.document={createElement:element};globalThis.addEventListener=()=>{};
 try{
  g.bus={on(name,fn){if(name==='city:directions')pin=fn}};
  g.ui={toast(){}};
  directory(g,element());
  g.city.seizures.marker=marker;
  const [convoy,parcel]=destinations(g);
  g.city.footpath=[{x:50,z:-700}];
  g.city.seizures.marker={...marker,x:-465};
  pin(parcel);
  assert.deepEqual(g.city.pin,g.city.seizures.marker);
  assert.equal(g.city.footpath,null);
  pin(convoy);
  assert.deepEqual(g.city.pin,truck);
  g.city.seizures.marker={...marker,parcel:1};
  pin(parcel);assert.deepEqual(g.city.pin,truck);
  g.city.seizures.marker=null;
  pin(parcel);assert.deepEqual(g.city.pin,truck)
 }finally{delete globalThis.document;delete globalThis.addEventListener}
});

test('the case stays separate from truck, player and objective at the minimap rim',async()=>{
 globalThis.screen={height:720};globalThis.devicePixelRatio=1;
 try{
  const {satchelSpot}=await import('../src/ui/map.js');
  for(const u of [10,16,24]){
   const edge=4.45*u,origin=[0,0];
   assert.equal(satchelSpot(origin,u,edge,[null]),origin);
   for(let i=0;i<16;i++){
    const q=[edge*Math.cos(i*.39),edge*Math.sin(i*.39)],busy=[origin,q,[q[0]*.65,q[1]*.65]];
    const [a,b]=satchelSpot(q,u,edge,busy);
    assert.ok(Math.hypot(a,b)<=edge);
    for(const [x,y] of busy)assert.ok(Math.hypot(a-x,b-y)>1.48*u)
   }
  }
 }finally{delete globalThis.screen;delete globalThis.devicePixelRatio}
});
