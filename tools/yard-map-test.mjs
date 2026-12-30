import {warning,perimeters} from '../src/ui/yard-map.js';
import {fortSites} from '../src/city/fort-sites.js';
import {buildRibbon} from '../src/city/ribbon.js';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
test('all five yard warnings match rotated trespass areas and clear on capture',()=>{
 const nop={quad(){}},u=buildRibbon({heightAt:()=>8.52},nop,nop,null,null,JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 const forts=u.forts=fortSites(u),captured=new Set();
 const ctx={mission:{id:'stairs'},story:{roaming:true},world:{uptown:u},city:{forts:{sites:forts.map(t=>({id:t.id,label:t.id})),has:id=>captured.has(id)}}};
 const h=forts[0];
 u.subsurface={relay:{y:15,inside:(x,z)=>Math.hypot(x-h.x,z-h.z)<15}};
 ctx.player={pos:{y:15}};
 assert.equal(warning(ctx,h.x,h.z).label,'Relay No. 6');
 ctx.player.pos.y=21;
 assert.equal(warning(ctx,h.x,h.z).label,h.id);
 let stripes=0;
 const g=new Proxy({clip(){stripes++}},{get:(o,k)=>o[k]||(()=>{})});
 for(const t of forts){
  const at=(x,z)=>{const p=t.at(x,z);return warning(ctx,p.x,p.z)};
  assert.equal(at(0,0).label,t.id);
  for(const [x,z] of [[21.9,11.9],[22.1,12.1],[-22.1,0],[0,12.1],[0,-11.9]]){
   const p=t.at(x,z);assert.equal(at(x,z).inside,t.inside(p.x,p.z))
  }
  assert.equal(at(0,38),undefined);
  stripes=0;perimeters(g,ctx,t.x,t.z,1,55);assert.equal(stripes,1);
  captured.add(t.id);assert.equal(at(0,0),undefined);
  perimeters(g,ctx,t.x,t.z,1,55);assert.equal(stripes,1)
 }
});
import {parkChart} from '../src/ui/park-chart.js';
import {buildMastSite} from '../src/city/mast-site.js';
import {installMastGuards} from '../src/city/mast-guards.js';
import {Bus} from '../src/core/bus.js';
import {Scene} from 'three';
import {Colliders} from '../src/world/batch.js';

test('Park, wheel and service stair footprints fit the overview and warn on the same metre as sentries',()=>{
 const u={forts:[],chapters:{mast:[-1615,-798]}};
 const mast=buildMastSite({climbs:[],ziplines:[]},null,new Colliders(),{},new Scene(),u);
 const ctx={bus:new Bus(),world:{uptown:u},mission:{id:'stairs'},story:{roaming:true},city:{forts:{},chapters:{}}};
 const guards=installMastGuards(ctx);ctx.city.chapters.mast={guards};
 for(let i=-351;i<=80;i+=3)for(let j=-38;j<=86;j+=3){
  const p=mast.at(i,j);
  assert.equal(!!warning(ctx,p.x,p.z)?.inside,guards.restricted(p))
 }
 const old=globalThis.Path2D;
 globalThis.Path2D=class{moveTo(){}lineTo(){}closePath(){}rect(){}arc(){}};
 try{
  const {view,paint}=parkChart(ctx);
  for(const q of mast.outline){
   assert.ok(Math.abs(q.x-view.x)<view.w/2&&Math.abs(q.z-view.z)<view.h/2)
  }
  let circles=0;
  const canvas=new Proxy({arc(){circles++}},{get:(o,k)=>o[k]||(()=>{})});
  paint(canvas,0,0,1,55,true);assert.equal(circles,0);
  paint(canvas,-2152,-851,1,55,true);assert.equal(circles,3)
 }finally{if(old)globalThis.Path2D=old;else delete globalThis.Path2D}
});
