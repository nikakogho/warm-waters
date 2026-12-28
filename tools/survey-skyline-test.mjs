import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {GRID} from '../src/cine/far-data.js';

globalThis.location={search:'?city=1&survey=1'};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},beginPath(){},arc(){},fill(){}})})};
const {createBackdrop,farHeight}=await import('../src/cine/backdrop.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const uptown={...makeSurvey(data),ground:roadHeight,survey:true};
const bg=new T.Scene(),ctx={world:{uptown,MAP:{city:true}},mission:{id:'baths'}};
createBackdrop(ctx,bg,330,[-190,0]);
const pos=bg.getObjectByName('far-terrain').geometry.attributes.position;

function underRoad(x,z){
 const i=GRID.findLastIndex(a=>a<=x),j=GRID.findLastIndex(b=>b<=z);
 const corners=[i+j*GRID.length,i+1+j*GRID.length,i+(j+1)*GRID.length,i+1+(j+1)*GRID.length];
 return Math.max(...corners.map(k=>pos.getY(k)))
}
test('Vera and Betlemi no longer place the camera below the backdrop',()=>{
 assert.ok(farHeight(-1851.87,-2198.81)>roadHeight(-1851.87,-2198.81)+15);
 for(const [x,z] of [[-1851.87,-2198.81],[-440.92,-209.42],[-1557,-801],[-1867,-2202]]){
  assert.ok(underRoad(x,z)<roadHeight(x,z))
 }
});
test('DEM beneath both shoulders and lane at every 2 metres, no invalid structures',()=>{
 let checked=0;
 for(const line of uptown.roads)for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i],d=Math.hypot(u-x,v-z);
  for(let s=0;s<d;s+=2)for(const t of [-20,0,20]){
   const a=x+((u-x)*s-(v-z)*t)/d,b=z+((v-z)*s+(u-x)*t)/d;
   assert.ok(underRoad(a,b)<roadHeight(a,b)-2,'backdrop above road at '+a+', '+b);
   checked++
  }
 }
 assert.ok(checked>6000);
 const mesh=bg.getObjectByName('far-city');
 for(const n of mesh.geometry.attributes.position.array)assert.ok(Number.isFinite(n))
});
test('Vera escarpment grades into the first ring and compact terrain stays unchanged',()=>{
 const height=(p,x,z)=>p.getY(GRID.indexOf(z)*GRID.length+GRID.indexOf(x));
 const a=height(pos,-1947,-2199),b=height(pos,-2028,-2199);
 assert.ok(b-a<15,'81 metre DEM edge rises too fast');
 const small=new T.Scene();
 createBackdrop({world:{MAP:{city:true},uptown:{}},mission:{id:'baths'}},small,330,[-190,0]);
 const base=small.getObjectByName('far-terrain').geometry.attributes.position;
 assert.ok(height(base,-2028,-2199)-b>12,'compact slope should keep original profile');
 assert.equal(height(base,-2478,-2199),height(pos,-2478,-2199));
 for(let i=0;i<base.count;i++)assert.ok(pos.getY(i)<=base.getY(i),'survey grade can only lower terrain')
});
