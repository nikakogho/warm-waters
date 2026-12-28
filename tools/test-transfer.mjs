import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'transfer',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const ready=async()=>p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 await ready();
 for(const survey of [true,false]){
  const before=await p.evaluate(survey=>{
   const g=window.__game;
   g.step(.6);
   const car=g.vehicles.cars.find(v=>v.id==='liberty-saloon');
   if(survey)car.health=202;
   g.setState('paused');
   return {state:g.state,pos:g.player.pos.toArray(),cash:g.city.progression.cash,car:car.health,errors:g.errors}
  },survey);
  console.log('Leaving',before);
  assert.equal(before.car,202);
  assert.deepEqual(before.errors,[]);
  const button=p.getByRole('button',{name:survey?/Full-scale streets/:/Compact city/});
  await button.click({timeout:10000});
  const nav=p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame(),timeout:20000});
  await p.locator('button.armed').click({timeout:8000});
  await nav;await ready();
  const result=await p.evaluate(()=>{
   const g=window.__game;
   g.step(.8);
   return {survey:!!g.world.uptown.survey,pos:g.player.pos.toArray(),cash:g.city.progression.cash,
    car:g.vehicles.cars.find(v=>v.id==='liberty-saloon').health,
    residents:g.city.residents.people.filter(q=>q.name).length,grounded:g.player.grounded,errors:g.errors}
  });
  console.log('Arrived',result);
  assert.equal(result.survey,survey);assert.equal(result.car,202);
  assert.ok(result.cash>=before.cash);assert.equal(result.residents,8);
  assert.ok(result.grounded&&Math.abs(result.pos[0]+405)<2);assert.deepEqual(result.errors,[])
 }
 assert.deepEqual(errors,[])
}finally{await close()}
