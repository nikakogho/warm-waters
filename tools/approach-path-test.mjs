import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {approachPath} from '../src/ui/approach-path.js';

function fixture(){
 const goal={x:45,z:10},points=[{...goal,kind:'Story'}];
 const requests=[];
 const g={state:'playing',time:1,world:{groundAt:()=>2},city:{chapters:{}},ai:{alert:'calm'},
  player:{pos:new Vector3(0,2,0),mode:'walk',grounded:true,alive:true},
  story:{roaming:true},nav:{path(a,b,options){
   requests.push(options);
   return [a.clone(),new Vector3(6,2,0),new Vector3(6,2,6),b]
  }}};
 const update=approachPath(g);
 return {g,goal,points,requests,draw:()=>update(goal,points)}
}
test('follow the walked graph around a corner, without pinning or searching at redraw rate',()=>{
 const {g,draw,requests}=fixture();
 const line=draw();
 assert.equal(line.length,4);
 assert.deepEqual(line[1].toArray(),[6,2,0]);
 for(let i=0;i<60;i++)assert.equal(draw(),line);
 g.player.pos.copy(line[1]);g.time+=1;
 assert.deepEqual(draw(),line.slice(1));
 assert.equal(requests.length,1);
 assert.equal(requests[0].maxNodes,2048);
 assert.equal(g.city.pin,undefined);
 assert.equal(g.city.footpath,undefined);
 g.player.pos.set(20,2,10);
 assert.equal(draw(),undefined);
 g.time+=2;
 assert.ok(draw());assert.equal(requests.length,2);
});
test('pins, threats, prompts, vehicles and non-story leads keep their existing guidance',()=>{
 for(const change of [
  ({g})=>g.state='menu',({g})=>g.city.pin={},({g})=>g.ai.alert='combat',({g})=>g.player.mode='drive',
  ({g})=>g.story.roaming=false,({g})=>g.city.chapters.running=true,
  ({g})=>g.player.pos.set(44,2,10),({g})=>g.player.pos.set(180,2,10),
  ({goal})=>goal.prompt='Enter',({points})=>points[0].kind='Service',
  ({points})=>points[0].z++
 ]){
  const f=fixture();change(f);
  assert.equal(f.draw(),undefined);
  assert.equal(f.requests.length,0)
 }
});
test('no invented line through a wall or onto the wrong floor when search fails',()=>{
 for(const result of [null,[],[new Vector3(0,2,0),new Vector3(45,12,10)]]){
  const {g,draw}=fixture();let calls=0;
  g.nav.path=()=>{calls++;return result};
  for(let i=0;i<500;i++){g.time+=.04;assert.equal(draw(),undefined)}
  assert.equal(calls,1)
 }
});

test('walking along the full route only searches once, changing lead drops the old trail',()=>{
 const {g,goal,points,draw}=fixture();
 let count=0;
 g.nav.path=(a,b)=>{
  count++;
  return Array.from({length:10},(_,i)=>a.clone().lerp(b,i/9))
 };
 const line=draw();
 for(let i=1;i<8;i++){
  g.player.pos.copy(line[i]);g.time+=2;
  assert.deepEqual(draw(),line.slice(i))
 }
 assert.equal(count,1);
 goal.x=points[0].x=0;
 assert.equal(draw().at(-1).x,0);
 assert.equal(count,2)
});
