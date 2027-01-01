// GPU FIFO only. Visual A/B from fixed post-Stairs eye points, AI paused.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const dir='shots/asset-trials/buildings';
mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'workshop-window',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:320000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:p,city:c,story:S}=g,draw=g.render,photos={},stats={};
  const wait=t=>g.step(t,1/30);
  try{
   g.render=()=>{};wait(.3);
   for(const phase of ['roof','scout','power','radios','out'])S.advance(phase);
   wait(6);S.hush();if(!g.weapons.holstered)g.input.tap('holster');wait(1);
   c.weather.advance((12-c.weather.hour+24)%24);g.ai.update=()=>{};
   for(const [name,site,x,z,a,b] of [
    ['base',c.bases.sites.find(s=>s.id==='rustaveli'),-38,-24,-43,-24],
    ['prison',c.prisons.sites.find(s=>s.id==='stairs'),-19,-15,-23.5,-16]
   ]){
    const from=site.at(x,z,.06),to=site.at(a,b,1.8);
    p.teleport(from,Math.atan2(from.x-to.x,from.z-to.z));p.pitch=.04;wait(.6);
    const find=()=>g.scene.getObjectByName('Workshop windows');
    for(let i=0;i<80&&!find();i++)await new Promise(r=>setTimeout(r,100));
    wait(.4);const mesh=find();
    if(!mesh?.visible)throw Error('No visible window instances at '+name);
    let calls=0;mesh.onBeforeRender=()=>{calls++};
    for(const visible of [false,true]){
     mesh.visible=visible;
     for(let i=0;i<7;i++)draw(1/30);
     calls=0;draw(1/30);
     photos[name+(visible?'-after':'-before')]=g.renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]
    }
    stats[name]={calls,instances:mesh.count,eye:p.eye().toArray()}
   }
   const views=[];
   function interior(site,x,z,to,label){
    const from=site.at(x,z,.06),name=label+'-'+site.id;
    p.teleport(from,Math.atan2(from.x-to.x,from.z-to.z));
    p.pitch=Math.atan2(to.y-from.y-1.6,from.distanceTo(to));wait(.45);
    for(let j=0;j<5;j++)draw(1/30);
    photos[name]=g.renderer.domElement.toDataURL('image/jpeg',.91).split(',')[1];
    views.push({name,eye:p.eye().toArray(),offset:p.pos.distanceTo(from)})
   }
   for(const t of c.bases.sites)interior(t,-47,-28.6,t.station,'base');
   for(const t of c.prisons.sites){
    interior(t,-27,-16.5,t.station,'prison');
    interior(t,-24.8,-7.4,t.stationB,'south')
   }
   return {photos,stats,views,errors:g.errors}
  }finally{g.render=draw}
 });
 for(const [name,data] of Object.entries(result.photos))writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data,'base64'));
 writeFileSync(dir+'/angles.json',JSON.stringify({stats:result.stats,views:result.views},null,2));
 console.log(result.stats,result.views.filter(v=>v.offset>.4));assert.deepEqual(result.errors,[]);
 assert.equal(result.views.length,18);
 for(const q of Object.values(result.stats))assert.ok(q.calls>0)
}finally{await close()}
