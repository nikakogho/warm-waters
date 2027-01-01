// A patrol called from outside keeps to the entrance: no "stay back" order, not even when the garrison loses the player and searches anew.
import test from 'node:test';import assert from 'node:assert/strict';import {Vector3} from 'three';import {startSearch} from '../src/ai/calm.js';
const man=(id,x,o={})=>({id,alive:true,state:'patrol',type:'rifleman',role:null,awareness:0,n:1,yaw:0,pos:new Vector3(x,0,0),actor:{aimAt(){},play(){}},...o});
const world=L=>({t:50,enemies:L,hides:[],search:{on:false,t0:0,center:new Vector3(),done:[]},paths:{snap:()=>false,cancel(){}},bark(){},enter(e,s){e.state=s},P:{pos:new Vector3()}});
test('called men walk to a far entrance although the squad has given them the rear',()=>{
 const e=man('watch-0-0',60,{role:'guard'}),A=world([e]);startSearch(A,new Vector3(),[e],null,{at:new Vector3(),keep:()=>false});assert.equal(e.watch,false);assert.ok(e.cordon)});
test('a new search of the garrison leaves them their entrance',()=>{
 const e=man('watch-0-0',60,{role:'guard'}),g=man('hall',5,{state:'combat'}),A=world([e,g]);const post={at:new Vector3(),keep:()=>false};startSearch(A,new Vector3(),[e],null,post);
 startSearch(A,new Vector3(9,0,0),[g,e]);assert.equal(e.cordon,post);assert.equal(e.watch,false);assert.equal(g.state,'search');assert.equal(g.cordon,null)});
test('after a fight of their own they search like everybody else',()=>{
 const e=man('watch-0-0',10),A=world([e]);startSearch(A,new Vector3(),[e],null,{at:new Vector3(),keep:()=>false});e.state='combat';startSearch(A,new Vector3(),[e]);assert.equal(e.cordon,null)});
test('a garrison man far away still keeps his place',()=>{const e=man('tower',60,{role:'guard'}),A=world([e]);startSearch(A,new Vector3(),[e]);assert.equal(e.watch,true)});
