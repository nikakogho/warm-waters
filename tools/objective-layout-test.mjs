// node --test tools/objective-layout-test.mjs (no renderer or profile)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createMarkers} from '../src/ui/markers.js';
import {activeGoals,freeSlot,splitMini} from '../src/ui/objective-layout.js';

function element(){
 return {children:[],style:{},classList:{toggle(){}},setAttribute(){},
  append(...nodes){this.children.push(...nodes)}};
}
const coords=e=>e.style.transform.match(/-?[0-9.]+(?=px)/g).map(Number);

test('Last Dispatch alignment keeps both distances and the gold bearing, even with the alarm first',()=>{
 globalThis.document={createElement:element};
 globalThis.innerWidth=1600;
 globalThis.innerHeight=900;
 const goal=(text,z,optional)=>({state:'active',text,pos:new THREE.Vector3(0,0,z),optional});
 const alarm=goal('Cut both alarms',-246,true),list=goal('Get the list',-240,false);
 const objectives=[alarm,list],root=element();
 const ctx={THREE,camera:new THREE.PerspectiveCamera(75,16/9,.1,1000),
  player:{pos:new THREE.Vector3(),yaw:0},story:{objectives}};
 ctx.camera.position.y=1.6;
 const hud=createMarkers(ctx,root);
 const [layer,compass]=root.children,pips=compass.children[0].children[1].children;
 for(const rem of [12,16,20]){
  hud.fit(rem);
  hud.update(true);
  const [main,side]=layer.children;
  assert.deepEqual(objectives,[alarm,list]);
  assert.deepEqual(coords(pips[0]),[0]);
  assert.ok(Math.abs(coords(pips[1])[0])>rem);
  assert.ok(+main.style.zIndex>+side.style.zIndex);
  assert.equal(main.children[2].children[1].textContent,'240 m');
  assert.equal(side.children[2].children[1].textContent,'246 m');
  assert.ok(Math.abs(coords(main)[1]-coords(side)[1])>5*rem);
  const anchor=coords(main);
  alarm.state='done';
  hud.update(true);
  assert.deepEqual(coords(main),anchor);
  assert.equal(side.style.opacity,0);
  assert.equal(pips[1].style.opacity,0);
  alarm.state='active';
 }
 list.state='done';
 hud.update(true);
 assert.deepEqual(coords(pips[0]),[0]);
 assert.equal(layer.children[0].children[2].children[1].textContent,'246 m');
});

test('compass and label stacks respect both edges and already occupied slots',()=>{
 assert.equal(freeSlot(14,[14],1.2,-14.4,14.4),12.8);
 assert.equal(freeSlot(-14,[-14],1.2,-14.4,14.4),-12.8);
 assert.equal(freeSlot(7,[7,12,17],5,7,30),22);
 assert.equal(freeSlot(10,[0],1,-15,15),10);
});

test('clipped minimap bearings remain distinct at any heading and scale',()=>{
 const list={pos:{x:0},state:'active'},alarm={...list,optional:true};
 assert.deepEqual(activeGoals([],[alarm,{...list,state:'done'},list]),[list,alarm]);
 for(const u of [12,16,24,32])for(let a=0;a<Math.PI*2;a+=.05){
  const edge=4.45*u;
  const primary=[Math.cos(a)*edge,Math.sin(a)*edge],original=primary.slice();
  const optional=[Math.cos(a+.02)*edge,Math.sin(a+.02)*edge];
  splitMini(optional,[primary],u,edge);
  assert.deepEqual(primary,original);
  assert.ok(Math.hypot(...optional)<=edge+.001);
  assert.ok(Math.hypot(primary[0]-optional[0],primary[1]-optional[1])>1.15*u);
  const clear=[0,0];
  splitMini(clear,[primary],u,edge);
  assert.deepEqual(clear,[0,0]);
 }
});
