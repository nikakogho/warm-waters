// The real prompt code with a small corridor made of boxes; no pictures and no game launch.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {createInteract} from '../src/player/interact.js';
import {tunnelLocks} from '../src/city/tunnel-locks.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// A corridor along z with a door at z=0. The interactables look at a physics stand-in made of boxes.
function setup(method='card',extra={}){
 const subs={},events=[],calls=[],toasts=[];let saves=0;
 const bus={on:(k,f)=>((subs[k]??=[]).push(f)),emit(k,e){events.push([k,e]);for(const f of subs[k]||[])f(e)}};
 const boxes=[new THREE.Box3(V(-9,0,-.1),V(-1,3,.1)),new THREE.Box3(V(1,0,-.1),V(9,3,.1))],leaf=new THREE.Box3(V(-1,0,-.1),V(1,3,.1));let shut=true;
 const ray=new THREE.Ray(),hit=V(0,0,0);
 const physics={lineOfSight(a,b){const l=a.distanceTo(b);if(l<.01)return true;ray.origin.copy(a);ray.direction.copy(b).sub(a).normalize();return ![...boxes,...(shut?[leaf]:[])].some(x=>ray.intersectBox(x,hit)&&hit.distanceTo(a)<l-.05)}};
 const keys=new Set(),input={down:k=>keys.has(k),pressed:k=>keys.has(k),usingTouch:false};
 const p={pos:V(0,0,1.4),yaw:0,pitch:0,alive:true,mode:'walk',eye(){return V(this.pos.x,this.pos.y+1.6,this.pos.z)}};
 const base={id:'liberty',captured:false,state:{cards:[false,false,false,false],captured:false}};
 const g={THREE,bus,input,player:p,physics,state:'playing',mission:{id:'stairs'},story:{roaming:true},ai:{enemies:[]},world:{markers:{}},settings:{},
  audio:{playAt(){}},ui:{toast:t=>toasts.push(t)},city:{bases:{sites:[base]},requestSave:()=>saves++}};
 const it=createInteract(g,p,{},{});it.reset();
 const door={id:'d1',pos:V(0,0,0),normal:V(0,0,1),district:'liberty',tier:2,method,setOpen(v){calls.push(v);shut=!v},...extra};
 const locks=tunnelLocks(g,[door]);
 const step=(s=.1)=>{for(let t=0;t<s;t+=.05){locks.update(.05);it.update(.05)}};
 const use=()=>{keys.add('interact');step(2);keys.clear();step()};
 const boom=(pos,by='player',radius=6)=>bus.emit('explosion',{pos,radius,by});
 return {g,p,base,locks,step,use,boom,calls,toasts,events,door,it,shut:()=>shut,saves:()=>saves,look:yaw=>{p.yaw=yaw}}
}
test('a card door asks for the right clearance and opens for good',()=>{
 const t=setup();t.step();assert.match(t.p.promptText,/Needs clearance 2 from the Freedom Square base/);t.use();assert.ok(t.shut());
 t.base.state.cards[1]=t.base.state.cards[3]=true;t.use();assert.ok(t.shut(),'other clearances do not count');
 t.base.state.cards[2]=true;t.step();assert.match(t.p.promptText,/clearance 2/);t.use();
 assert.ok(!t.shut());assert.ok(t.locks.isOpen('d1'));assert.equal(t.saves(),1);assert.deepEqual(t.calls,[false,true]);
 assert.equal(t.events.filter(e=>e[0]==='city:tunnelOpen').length,1);t.use();assert.equal(t.saves(),1)
});
test('a card door reads from both faces, and a captured base needs no card',()=>{
 for(const [z,yaw] of [[1.4,0],[-1.4,Math.PI]]){const t=setup();t.p.pos.z=z;t.look(yaw);t.base.captured=true;t.step();t.use();assert.ok(!t.shut(),'z='+z)}
 const t=setup('card',{district:'vera'});t.base.state.cards[2]=true;t.use();assert.ok(t.shut(),'another district')
});
test('a one-way door opens from the bolt side only, then works both ways',()=>{
 const t=setup('oneway');t.p.pos.z=-1.4;t.look(Math.PI);t.step();assert.match(t.p.promptText,/other side/);t.use();assert.ok(t.shut());
 t.p.pos.z=1.4;t.look(0);t.step();t.use();assert.ok(!t.shut())
});
test('a sealed door needs the player\u2019s own blast, near and with a clear line',()=>{
 const t=setup('blast');t.step();assert.match(t.p.promptText,/explosive/);t.use();assert.ok(t.shut());
 for(const [q,by,why] of [[V(0,.1,1),'enemy','enemy blast'],[V(0,.1,1),null,'unknown blast'],[V(0,.1,3.4),'player','too far'],[V(0,5,1),'player','a floor above'],[V(0,-4,1),'player','a floor below'],[V(5,.1,1),'player','along the wall']]){t.boom(q,by);t.step();assert.ok(t.shut(),why)}
 t.boom(V(0,.1,-1.5));t.step();assert.ok(!t.shut(),'from behind too')
});
test('a wall between blast and door protects it',()=>{
 const t=setup('blast'),los=t.g.physics.lineOfSight;t.step();
 t.g.physics.lineOfSight=()=>false;t.boom(V(0,.1,1.5));t.step();assert.ok(t.shut());
 t.boom(V(.4,1,.15));t.step();assert.ok(!t.shut(),'stuck on the door');t.g.physics.lineOfSight=los
});
test('the door still shields him while the blast is being worked out',()=>{
 const t=setup('blast');t.step();t.p.pos.set(0,0,-1);t.boom(V(0,.1,1));assert.ok(t.shut());t.locks.update(.05);assert.ok(!t.shut())
});
test('mines, grenades and rockets do report the player as the real weapon code is written',()=>{
 const src=readFileSync(new URL('../src/weapons/ballistics.js',import.meta.url),'utf8'),traps=readFileSync(new URL('../src/player/traps.js',import.meta.url),'utf8');
 assert.match(src,/emit\('explosion',\{pos:pos\.clone\(\),radius:r,by\}\)/);assert.match(src,/B\.explode\(o\.p,T\.radius,T\.dmg,'player'\)/);assert.match(traps,/explode\(i\.c,T\.radius,T\.dmg,'player'\)/)
});
test('never shuts on somebody standing in the doorway after a restore',()=>{
 const t=setup();t.base.captured=true;t.step();t.use();assert.ok(!t.shut());
 t.p.pos.set(0,0,.3);t.locks.restore({open:[]});t.step();assert.ok(!t.shut(),'player');
 t.p.pos.set(0,0,3);t.g.ai.enemies=[{alive:true,pos:V(.2,0,0)}];t.step();assert.ok(!t.shut(),'soldier');
 t.g.ai.enemies[0].alive=false;t.step();assert.ok(t.shut())
});
test('saves, unknown doors and damaged saves',()=>{
 const t=setup();t.base.captured=true;t.step();t.use();const s=JSON.parse(JSON.stringify(t.locks.snapshot()));
 const u=setup();u.locks.restore({open:[...s.open,'later-door']});u.step();assert.ok(!u.shut());assert.deepEqual(u.locks.snapshot().open,['d1','later-door']);assert.equal(u.saves(),0);assert.equal(u.toasts.length,0);
 for(const q of [undefined,null,{},{open:'d1'},{open:[1,null,'']}]){const v=setup();v.locks.restore(q);v.step();assert.ok(v.shut())}
});
test('a reset drops the prompts and they come back',()=>{
 const t=setup();t.base.captured=true;t.step();t.it.reset();t.g.bus.emit('reset');t.step();t.use();assert.ok(!t.shut())
});
test('replay shows it shut and Compact keeps the saved doors',()=>{
 const g={replayId:'x',player:{},city:{},bus:{on(){}}},calls=[],q={v:1,open:['d1']};
 const r=tunnelLocks(g,[{id:'d1',setOpen:v=>calls.push(v)}]);r.restore(q);r.update();r.update();assert.deepEqual(calls,[false]);assert.equal(r.snapshot(),q);
 const m=tunnelLocks({player:{},city:{},bus:{on(){}}},[]);m.restore(q);m.update();assert.equal(m.snapshot(),q)
});
test('outside free roam, driving, in a chapter or in the metro nothing opens',()=>{
 for(const f of [t=>t.g.story.roaming=false,t=>t.p.mode='drive',t=>t.g.city.chapters={inside:true},t=>t.g.metro={active:true}]){const t=setup();t.base.captured=true;f(t);t.use();assert.ok(t.shut())}
});
test('wrong door data is refused at once',()=>{
 const g={player:{pos:V(0,0,0)},city:{},bus:{on(){}}},d={id:'a',pos:V(0,0,0),normal:V(0,0,1),method:'card',setOpen(){}};
 assert.throws(()=>tunnelLocks(g,[{...d,method:'key'}]));assert.throws(()=>tunnelLocks(g,[{...d,normal:V(0,1,0)}]));assert.throws(()=>tunnelLocks(g,[d,{...d}]))
});
