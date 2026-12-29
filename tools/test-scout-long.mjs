// node tools/gpu.mjs tools/test-scout-long.mjs
// Continue the scout-trip review from the first fort. Stage the Stairs receipt
// and move the parked scout once. Drive from there with ordinary game inputs.
import {open} from './lib/open.mjs';
import {roadTest} from './survey-driver.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function setup(test){
 const g=window.__game,{player:p,input:i,vehicles:v,world:w,city}=g;
 const {wait,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const k=v.cars.find(c=>c.id==='survey-scout'),road=w.uptown.roads[0],draw=g.render;
 const {along}=await import('/src/city/survey-sites.js');
 const [x,z]=along(road,300),[a,b]=along(road,304);
 let from=0;
 for(let j=1;j<road.length;j++){
  const [u,t]=road[j-1],d=from+Math.hypot(road[j][0]-u,road[j][1]-t);
  if(d>300){from=j;break}
  from=d
 }
 // on the right, as everybody drives: at the bends patrols come close to the middle
 const line=[[x,z],...road.slice(from)],length=line.reduce((d,q,j)=>j?d+Math.hypot(q[0]-line[j-1][0],q[1]-line[j-1][1]):0,0);
 const lane=Array.from({length:Math.floor(length/6)},(_,j)=>along(line,j*6,Math.min(4,j*.4,(length/6-j)*.4)));
 const drive=test([...lane,line.at(-1)],[],{through:true}),end=drive.end+300;
 g.step(.4);g.render=()=>{};
 if(!g.weapons.holstered){i.tap('holster');wait(.5)}
 for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
 k.body.place(new g.THREE.Vector3(x,w.groundAt(x,z)+.66,z),Math.atan2(x-a,z-b));wait(.65);
 p.teleport(v.driver.spot(k));wait(.5);look(k.door.x,k.door.z,-.43);wait(.3);
 const goal=g.streetIndex().find(f=>f.kind==='Route'&&f.z< -2100);
 g.bus.emit('city:directions',goal);
 const initial={goal,end,path:city.footpath?.length,roaming:g.story.roaming,clock:city.weather.hour};
 const rescues=p._.move.rescues.length,events=[];
 for(const event of ['city:convoyHit','city:trafficWreck','city:convoyDown','city:brandish','city:heat'])
  g.bus.on(event,({id,by,level})=>events.push({event,at:drive.index+300,id,by,level}));
 i.set('interact',true);wait(.25);i.clear();wait(.45);
 if(v.mine!==k||v.driver.post||p.godMode||!initial.roaming)throw Error('Invalid trip setup '+JSON.stringify(initial));
 const guide=document.querySelector('[data-city-compass]'),zone=document.querySelector('.zone-readout');
 let failure,heading=null,waited=0,longest=0;
 window.toVera=(metre,shot)=>{
  try{
   while(drive.index+300<metre){
    if(!p.alive||v.mine!==k||g.state!=='playing')throw Error('Lost scout');
    // brake for whoever is in front; a wait of 40 s means the street is jammed
    const f=k.body.fwd>1?k.body.vel.clone().normalize():null,F=f||heading;if(f)heading=f;
    const queue=F&&city.life.traffic.some(q=>{if(q.away||q.captured)return false;const X=q.mesh.position.x-k.body.pos.x,Z=q.mesh.position.z-k.body.pos.z,m=X*F.x+Z*F.z;return m>0&&m<7.5+k.body.speed*1.5&&Math.abs(X*F.z-Z*F.x)<1.1+(q.width||1)&&(m<9||q.dir.dot(F)>-.3||q.speed<1)});
    waited=queue?waited+1/30:0;longest=Math.max(longest,waited);if(waited>40)throw Error('Jammed behind traffic');
    if(queue){i.set('forward',false);i.set('left',false);i.set('right',false);// nose to nose with a truck that is turning round: back off a little, as anyone would
     const back=waited>8&&waited%8<2.5;i.set('back',back||k.body.fwd>.4);i.set('jump',!back&&k.body.fwd<=.4);g.step(.015,1/30);continue}
    i.set('jump',false);
    const cmd=drive.action(k.body);
    if(!cmd)break;
    const gate=w.uptown.army?.gates.some(q=>Math.hypot(q.x-k.body.pos.x,q.z-k.body.pos.z)<42);if(gate&&k.body.speed>7.5)Object.assign(cmd,{forward:false,back:k.body.speed>8.6}); // an ordinary driver slows down at a checkpoint
    for(const name in cmd)i.set(name,cmd[name]);
    g.step(.015,1/30)
   }
  }catch(e){failure=e.message}
  if(metre===end){i.clear();i.set('jump',true);wait(3);i.clear()}
  if(shot||failure)for(let j=0;j<4;j++)draw.call(g,.016);
  const residents=[...city.life.walkers,...city.life.crossings].flatMap(w=>w.actors||[]).map(a=>a.root).filter(o=>o.visible);
  const dist=o=>Math.round(o.position.distanceTo(p.pos));
  const cars=city.life.traffic.map(a=>[a.id,dist(a.mesh)]).sort((a,b)=>a[1]-b[1]);
  return {at:drive.index+300,speed:+k.body.speed.toFixed(1),guide:guide?.textContent,
   people:residents.length,near:residents.filter(o=>dist(o)<40).length,zone:zone?.innerText,closest:cars[0],
   health:[p.health,k.health],alert:g.ai.alert,events:events.splice(0),errors:g.errors,
   rescues:p._.move.rescues.length-rescues,longest:+longest.toFixed(1),failure,stats:shot?drive.stats():undefined}
 };
 return initial
}
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'scout-long',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:210000});
 const start=await p.evaluate('('+setup.toString()+')('+roadTest.toString()+')');
 console.log(start);assert.ok(start.path>80);
 mkdirSync('shots/milestones',{recursive:true});
 const shots=new Set([450,650,850,1100,1450,1600,2150,start.end-120,start.end]);
 const samples=new Set(shots);
 for(let s=350;s<start.end;s+=50)samples.add(s);
 for(const s of [...samples].sort((a,b)=>a-b)){
  const row=await p.evaluate(([m,shot])=>window.toVera(m,shot),[s,shots.has(s)]);
  console.log(JSON.stringify(row));
  if(shots.has(s)||row.failure){
   await p.waitForTimeout(200);
   const jpg=await app.evaluate(async({BrowserWindow})=>{
    const img=await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true});
    return img.resize({width:1152}).toJPEG(89).toString('base64')
   });
   assert.ok(jpg);writeFileSync('shots/milestones/long-trip-'+row.at+'.jpg',Buffer.from(jpg,'base64'))
  }
  assert.ok(!row.failure,row.failure);assert.deepEqual(row.errors,[]);assert.equal(row.rescues,0);
  if(s===start.end){
   assert.ok(row.at>=start.end-3&&row.speed<1);
   assert.match(row.guide,/Vera Park · Arrived/)
  }
 }
}finally{await close()}
