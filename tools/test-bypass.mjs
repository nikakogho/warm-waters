// One Electron boot. Survey the two new links from the pavement using
// staged walking positions. The continuous two-way body test is lanes-ground.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'bypass',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('shot',async id=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(90).toString('base64')
  });
  writeFileSync('shots/milestones/bypass-'+id+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async()=>{
  const g=window.__game,{world:{uptown:u},input:i,player:p,city:c}=g;
  if(g.errors.length)throw Error(g.errors.join());
  const {surveyRoute}=await import('/src/ui/directory.js');
  const {along}=await import('/src/city/survey-sites.js');
  const point=([x,z])=>({x,z});
  const end=point(u.roads[1][36]),route=surveyRoute(u.lines,point(u.lanes[3].points[6]),end);
  const line=route.map(({x,z})=>[x,z]);
  const draw=g.render;
  async function capture(id){
   for(let n=0;n<5;n++)draw(.03);
   await new Promise(r=>setTimeout(r,250));
   await window.shot(id)
  }
  g.step(.4);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  g.step(.5);
  if(!g.weapons.holstered)i.tap('holster');
  const rescues=p._.move.rescues.length,views=[];
  for(const d of [12,80,119,164,207,296,380,448,490,554]){
   const [x,z]=along(line,d,-5.43),[a,b]=along(line,d+28);
   p.teleport(new g.THREE.Vector3(x,u.ground(x,z)+.05,z),Math.atan2(x-a,z-b));p.pitch=-.075;
   g.step(.7);
   if(d===12){
    g.bus.emit('city:directions',{...end,label:'Hill road'});
    i.tap('map');g.step(.4);await capture('map');i.tap('map');g.step(.4)
   }
   i.set('forward',true);g.step(.48);i.clear();g.step(.3);
   await capture(d);
   const crowd=c.life.walkers.flatMap(w=>w.actors||[]).filter(a=>a.root.visible&&a.root.position.distanceTo(p.pos)<50);
   views.push({d,name:u.streetName(x,z),grounded:p.grounded,walk:Math.hypot(p.pos.x-x,p.pos.z-z),
    crowd:crowd.length,cars:c.life.traffic.filter(a=>a.mesh.position.distanceTo(p.pos)<60).length,hp:p.health})
  }
  return {views,errors:g.errors,rescues:p._.move.rescues.length-rescues}
 });
 console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);assert.equal(result.rescues,0);
 assert.ok(result.views.every(s=>s.grounded&&s.hp>0&&s.walk>.5));
 for(const road of ['Griboedov','Besiki','Kirile Ukleba'])assert.ok(result.views.some(s=>s.name.includes(road)));
}finally{await close()}
