// node tools/gpu.mjs tools/test-tank.mjs (WW_PACKAGED=1 for installed build)
// Isolate the barracks gun crew, leaving collision, visibility, cannon,
// alarm response and blast damage live. Two staged impacts test persistence, then a live rocket checks the mesh.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'tank',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 const out=await p.evaluate(()=>{
  const g=window.__game,{city:c,player:P}=g,t=c.tank,draw=g.render,images={};
  const f=g.world.uptown.forts.find(q=>q.id==='barracks'),wait=s=>g.step(s,1/30);
  if(!t)throw Error('Tank system missing');
  wait(.4);g.render=()=>{};
  try{
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(6);if(!g.weapons.holstered)g.input.tap('holster');wait(.6);
   c.forts.restore({barracks:{guards:f.guards.map(()=>({hp:0}))}});
   const fresh=()=>t.restore({hp:300,x:9,disabled:false});
   const center=h=>t.root.position.clone().setY(t.root.position.y+h);
   const aim=()=>{
    const d=center(1.3).sub(P.eye()).normalize();
    P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.asin(d.y)
   };
   const stage=q=>{P.teleport(q,0);aim();wait(.18);aim();wait(.1)};
   const sight=()=>g.physics.lineOfSight(center(2),P.eye());
   const frame=name=>{
    for(let n=0;n<5;n++)draw(1/30);
    images[name]=g.renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1]
   };
   const shots=[];
   g.bus.on('tank:fire',()=>shots.push({time:g.time,clear:sight(),range:P.pos.distanceTo(t.root.position)}));
   fresh();
   const fov=g.settings.fov;
   g.settings.fov=43;
   stage(f.at(18.1,17.5,.08));wait(.55);aim();P.yaw+=.075;wait(.1);frame('tank-wide');
   g.settings.fov=fov;
   const start={active:t.active,visible:t.root.visible,...t.snapshot()};
   const lane=()=>{
    for(const x of [36,32,39,30,-16,-20])for(const z of [14,12,16,10]){
     const q=f.at(x,z,.08);
     if(q.distanceToSquared(t.root.position)>21**2&&g.physics.lineOfSight(center(2),q.clone().setY(q.y+1.45)))return q
    }
    throw Error('No clear lane')
   };
   stage(lane());wait(3.5);
   const quiet={shots:shots.length,clear:sight(),range:P.pos.distanceTo(t.root.position)};
   // East bunkhouse between the tank and the rear passage.
   stage(f.at(5,-10.5,.08));
   g.bus.emit('city:fortAlarm',{id:'barracks',district:f.district,pos:f.alarm.clone()});
   const hidden={clear:sight()};wait(3.8);hidden.shots=shots.length;
   const exposed=g.time;stage(lane());
   for(let i=0;i<100&&!shots.length;i++)wait(.1);
   const delay=shots[0]?.time-exposed;
   stage(f.at(5,-10.5,.08));wait(.45);
   const strike=()=>{
    const at=center(1);
    at.x+=Math.cos(t.root.rotation.y)*1.86;at.z-=Math.sin(t.root.rotation.y)*1.86;
    g.bus.emit('explosion',{pos:at,radius:8,by:'player'});
    wait(.12);return {...t.snapshot(),active:t.active}
   };
   const first=strike(),second=strike();
   fresh();t.restore(second);wait(.3);
   const restored=t.snapshot(),active=t.active;
   // Check the actual projectile against the moving collision mesh too.
   fresh();stage(f.at(9,24,.08));
   if(g.weapons.holstered){g.input.tap('holster');wait(.4)}
   g.weapons.give('launcher');wait(.4);g.weapons.select('launcher');wait(1);aim();wait(.1);aim();
   const before=g.weapons.current.mag;
   g.input.set('fire',true);wait(.08);g.input.clear();wait(.65);
   const rocket={state:g.state,health:P.health,mode:P.mode,owns:g.weapons.owns('launcher'),holstered:g.weapons.holstered,id:g.weapons.current.id,before,after:g.weapons.current.mag,hp:t.snapshot().hp};
   return {images,start,quiet,hidden,delay,shots,first,second,restored,active,rocket,errors:g.errors}
  }finally{g.render=draw}
 });
 const {images,...r}=out;
 mkdirSync('shots/milestones',{recursive:true});
 for(const [name,data] of Object.entries(images))writeFileSync('shots/milestones/'+name+'.jpg',Buffer.from(data,'base64'));
 console.log(JSON.stringify(r));
 assert.deepEqual(r.errors,[]);
 assert.ok(r.start.active&&r.start.visible&&r.start.hp===300);
 assert.ok(r.quiet.clear&&r.quiet.range>=18);assert.equal(r.quiet.shots,0);
 assert.deepEqual(r.hidden,{clear:false,shots:0});
 assert.ok(r.shots[0]?.clear&&r.delay>1&&r.delay<10);
 assert.ok(r.first.active&&r.first.hp>0&&r.first.hp<300);
 assert.equal(r.second.hp,0);assert.equal(r.second.active,false);
 assert.equal(r.rocket.id,'launcher');assert.ok(r.rocket.after<r.rocket.before&&r.rocket.hp<300);
 assert.equal(r.restored.hp,0);assert.equal(r.active,false)
}finally{await close()}
