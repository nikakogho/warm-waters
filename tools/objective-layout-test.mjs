// node --test tools/objective-layout-test.mjs (no renderer or profile)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createMarkers} from '../src/ui/markers.js';
import {activeGoals,freeSlot,splitMini,alarmName,lookReminder,waveNotice} from '../src/ui/objective-layout.js';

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

test('Nearby alarm and captive markers stay distinct on compass and street when slots are recycled',()=>{
 globalThis.document={createElement:element};
 globalThis.innerWidth=1600;globalThis.innerHeight=900;
 const goal=(id,z)=>({id,state:'active',text:'Find '+id,pos:new THREE.Vector3(0,0,z),optional:true});
 const a=goal('alarms',-9),b=goal('captives',-10),root=element();
 const hud=createMarkers({THREE,camera:new THREE.PerspectiveCamera(75,16/9,.1,1000),
  player:{pos:new THREE.Vector3(),yaw:0},story:{objectives:[a,b]}},root);
 hud.fit(16);hud.update(false);
 const [layer,compass]=root.children,pips=compass.children[0].children[1].children;
 const [bell,lock]=layer.children.map(e=>e.children[1].innerHTML);
 assert.ok(bell&&lock&&bell!==lock);
 assert.deepEqual(pips.map(e=>e.innerHTML),[bell,lock]);
 assert.deepEqual(layer.children.map(e=>e.children[2].children[0].textContent),['Alarm','Captive']);
 a.state='done';hud.update(false);
 assert.equal(layer.children[0].children[1].innerHTML,lock);
 assert.equal(pips[0].innerHTML,lock);
 hud.update(true);assert.equal(layer.children[0].children[2].children[0].textContent,'Find captives')
});
test('Baths warnings name the actual reporting box and preserve other mission timers',()=>{
 assert.equal(alarmName('alarmNorth'),'North alarm');
 assert.equal(waveNotice(alarmName('alarmSouth'),21.25),'South alarm · Reinforcements in 22 s');
 assert.equal(waveNotice(alarmName('alarmPost'),19.6),'Reinforcements in 20 s')
});
test('Only teach fallback turning on quiet feet and preserve actual loss of pointer control',()=>{
 const c={input:{down:()=>false,fallback:true},player:{mode:'walk'},ai:{alert:'calm'}};
 assert.match(lookReminder(c,2,false),/mouse/);
 assert.equal(lookReminder(c,6,false),'');assert.equal(lookReminder(c,1,true),'');
 for(const mode of ['drive','zip','climb']){
  c.player.mode=mode;assert.equal(lookReminder(c,1,false),'')
 }
 c.player.mode='walk';c.player.binoculars=true;assert.equal(lookReminder(c,1,false),'');
 c.player.binoculars=false;c.input.down=()=>true;assert.equal(lookReminder(c,1,false),'');
 c.input.down=()=>false;c.ai.alert='combat';assert.equal(lookReminder(c,1,false),'');
 c.input.fallback=false;assert.match(lookReminder(c,9,true),/Click/);
 c.input.locked=true;assert.equal(lookReminder(c,1,false),'')
});

test('Aiming clears the sight but keeps compass bearings, tag information and off-axis distances',()=>{
 globalThis.document={createElement:element};
 for(const [w,h,rem] of [[1024,576,13],[1280,720,14],[3840,2160,38]]){
  globalThis.innerWidth=w;globalThis.innerHeight=h;
  const goal=(x,z,optional=false)=>({id:optional?'captives':'clear',state:'active',optional,
   text:optional?'Free captives at any time':'Clear the quarter',pos:new THREE.Vector3(x,-2.4,z)});
  const root=element(),ctx={THREE,player:{pos:new THREE.Vector3(),yaw:0},weapons:{aiming:false},
   ai:{enemies:[{type:'rifleman',alive:true,tagged:true,pos:new THREE.Vector3(-9,0,-90)}]},
   camera:new THREE.PerspectiveCamera(55,16/9,.1,500),story:{objectives:[goal(0,-52),goal(4,-70,true),goal(47,-70,true)]}};
  const hud=createMarkers(ctx,root);hud.fit(rem);hud.update(false);
  const [layer,compass]=root.children,[guard,clear,lock,edge]=layer.children;
  const pips=compass.children[0].children[1].children;
  const earlier=pips.map(p=>[p.style.opacity,p.style.transform]);
  assert.ok(clear._c.named&&lock._c.named);
  ctx.weapons.aiming=true;
  for(const optic of [0,2]){
   hud.update(false,optic);
   assert.equal(clear.style.opacity,0);assert.equal(lock.style.opacity,0);
   assert.equal(guard.style.opacity,1);
   assert.ok(edge.style.opacity>0&&!edge._c.named);assert.match(edge.children[2].children[1].textContent,/ m$/);
   assert.deepEqual(pips.map(p=>[p.style.opacity,p.style.transform]),earlier)
  }
  hud.update(false,1);
  assert.ok(clear._c.named&&lock._c.named);
  ctx.weapons.aiming=false;hud.update(false);
  assert.equal(clear.style.opacity,1);assert.ok(lock.style.opacity>0)
 }
});
