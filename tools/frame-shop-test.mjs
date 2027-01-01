import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createInteract} from '../src/player/interact.js';
import {frameShop} from '../src/city/frame-shop.js';

function fixture(){
 const v=x=>new THREE.Vector3(x,0,0);
 const site={gate:{district:'rustaveli'},service:v(0),shop:v(-4),intro:v(14),press:v(10),audit:v(6),introYaw:0,pressYaw:0,shopYaw:0};
 const player={pos:v(0),grounded:true,alive:true,mode:'walk',pitch:0,yaw:0,medkits:0,maxMedkits:3};
 const city={weather:{time:23},progression:{cash:50,spend(cost){
  if(this.cash<cost)return false;this.cash-=cost;return true
 }},occupation:{inspection:{checkpoint:{staffed:()=>true}}},territories:{liberated:()=>false}};
 const events={},lines=[];
 let down=false;
 const g={THREE,world:{markers:{}},player,city,mission:{id:'stairs'},story:{roaming:true},state:'playing',
  bus:{on(k,f){events[k]=f},emit(){}},physics:{lineOfSight:()=>true},ai:{alert:'calm'},
  input:{down:k=>k==='interact'&&down,pressed:()=>false},ui:{subtitle:(n,t)=>lines.push(t)},scene:new THREE.Scene()};
 const i=createInteract(g,player,{},{}),s={shop:{claimed:false,lastDay:null}},job=frameShop(g,site,s);
 i.reset();events.reset();
 function hold(point=site.service,n=115){
  player.pos.copy(point);player.pos.z+=1.2;
  down=false;for(let j=0;j<8;j++)i.update(1/60);
  down=true;for(let j=0;j<n;j++)i.update(1/60)
 }
 return {s,g,site,job,hold,lines,p:player,c:city,i,events}
}
test('Co-op · real E hold, one recovered roll, capacity and interruption',()=>{
 const {s,hold,p,c,job,g}=fixture();
 hold();assert.equal(p.medkits,0);
 s.delivered='roll';p.medkits=3;hold();assert.equal(s.shop.claimed,false);
 p.medkits=0;hold(undefined,46);g.ai.alert='combat';hold();assert.equal(s.shop.claimed,false);
 g.ai.alert='calm';hold();assert.equal(p.medkits,1);assert.equal(c.progression.cash,50);
 c.weather.time+=48;hold();assert.equal(p.medkits,1);assert.match(job.locations[0].status,/used/)
});
test('Co-op · truck unlock, midnight, save replay, affordability and reset',()=>{
 const {s,hold,p,c,job,i,events}=fixture();
 s.delivered='truck';hold();assert.equal(p.medkits,1);assert.equal(c.progression.cash,50);
 s.shop=JSON.parse(JSON.stringify(s.shop));job.restore();i.reset();events.reset();events.reset();
 assert.equal(i.extra.length,2);
 hold();assert.equal(p.medkits,1);assert.equal(c.progression.cash,50);
 c.weather.time=24;hold();assert.equal(p.medkits,2);assert.equal(c.progression.cash,22);
 c.weather.time=48;hold();assert.equal(p.medkits,2);assert.equal(c.progression.cash,22);
 assert.equal(s.shop.lastDay,1)
});
test('Paper · publication reveals live duty information only',()=>{
 const {s,hold,site,c,job,lines}=fixture();
 hold(site.audit);assert.deepEqual(lines,[]);
 s.published=true;hold(site.audit);assert.equal(job.locations.length,1);
 assert.match(lines[0],/staffed/);c.occupation.inspection.checkpoint.staffed=()=>false;
 hold(site.audit);assert.match(lines[1],/unstaffed/);
 c.territories.liberated=()=>true;hold(site.audit);assert.match(lines[2],/liberated/)
});
