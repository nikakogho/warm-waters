// Deterministic chapter check: no renderer or nav bake required.
import {installKitchen} from '../src/city/kitchen.js';
import * as T from 'three';
import assert from 'node:assert/strict';
const noop=()=>{},gradient={addColorStop:noop};
globalThis.document={createElement:()=>({getContext:()=>new Proxy({createLinearGradient:()=>gradient},{get:(o,k)=>o[k]||noop})})};
const at=(x,z,y=.14)=>new T.Vector3(x,y,z);
const h={at,yaw:0,stand:at(2,-15,3.2),nan:at(2,-16.7,3.2),table:at(4.4,-16.5,4),door:at(1,-12,3.2),lower:at(1,-4.2),street:at(12,-15),cellar:[1,2,3,4].map(x=>at(x,-14)),inside:(x,z)=>x<10};
for(const mode of ['miss','hold','tap']){
 let paid=0,events={},frame=0;
 const prompts=[],spoken=[],p={alive:true,pos:h.stand.clone(),grounded:true,mode:'walk',yaw:0,pitch:0,health:100,vel:at(0,0,0),
  addInteractable:i=>prompts.push(i),_:{move:{motor:{},setCrouch:noop}},setHands:noop,
  damage(n){this.health-=n;this.alive=this.health>0}};
 const g={player:p,scene:new T.Scene(),camera:new T.PerspectiveCamera(),world:{uptown:{kitchen:h}},
  settings:{struggleHold:mode==='hold'},input:{axis:()=>({x:mode==='miss'?0:1}),pressed:()=>mode==='tap'&&frame%12===0,down:()=>true},
  city:{save:()=>true,requestSave:noop},bus:{on:(id,f)=>events[id]=f},voice:{say:line=>{spoken.push(line.en);return {seconds:1}}},
  ui:{prompt:noop,subtitle:noop},ai:{alert:'calm',enemies:[],placePost(s){const e={...s,alive:true,health:100};this.enemies.push(e);return e}},
  actors:{spawn:()=>({root:new T.Group(),play:noop,setMove:noop,dispose:noop,bone:(b,m)=>m.identity()})}};
 const k=installKitchen(g,()=>paid++);
 events.reset();k.restore(null,false);k.update(.1);
 assert.equal(prompts[0].enabled(),false);
 k.start();k.update(.1);p.pos.copy(h.lower);assert.equal(prompts[0].enabled(),false);
 p.pos.copy(h.stand);assert.equal(prompts[0].enabled(),true);prompts[0].onUse();
 for(;frame<6000&&p.alive&&k.stage!=='escape';frame++)k.update(1/60);
 assert.equal(p.alive,mode!=='miss');
 if(p.alive){
  assert.equal(k.stage,'escape');assert.equal(g.ai.enemies.length,4);
  const guard=g.ai.enemies[0];guard.alive=false;events['enemy:killed']({enemy:guard});
  const s=k.snapshot();g.ai.enemies=[];k.restore(s,false);k.update(.1);
  assert.equal(g.ai.enemies.length,3);
  p.pos.copy(h.street);g.ai.alert='combat';k.update(1);assert.equal(paid,0);
  g.ai.alert='calm';k.update(1);k.update(1);assert.equal(paid,1)
 }
 console.log(mode,{frame,paid,spoken:spoken.length})
}
