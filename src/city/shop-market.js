import {smokeCost,smokeLevel} from './smoke-bolt.js';
import {DEFS,ATTACH} from '../weapons/defs.js';
import {flatTyres} from '../vehicles/tyres.js';
import {CAR,HULL,MOUNT} from '../vehicles/tune.js';
import {nextFinish,applyRespray,applyBullbar} from './garage-custom.js';

import {vehicleStats} from '../vehicles/profiles.js';
function specs(k){
 const {kmh,hp,kg}=vehicleStats(k.m?.paint,k.view?.style);
 return kmh+' km/h · '+hp+' HP · '+kg+' kg';
}

// Recompute offers after every transaction. A stale quote can never bill twice.
const titles=[
 ['liberty-saloon','Liberty saloon',2,360],
 ['square-taxi','Square taxi',3,460],
 ['market-bus','Market minibus',5,720]
];
export function createMarket(g){
 const p=g.player,w=g.weapons;
 let locker={kits:0,rounds:0};
 function offers(site){
  const account=g.city.progression,rows=[];
  function line(key,name,detail,cost,action,why=''){
   const price=cost>0&&account.has('bargain')?Math.max(1,Math.round(cost*.85)):cost;
   rows.push({key,name,detail,price,action,why:why||(price>account.cash?'Short ₾'+(price-account.cash):'')})
  }
  const hp=Math.ceil(p.maxHealth-p.health);
  const food=(id,name,n,cost)=>line(id,name,'Restore up to '+n+' HP',cost,()=>p.heal(n),!hp?'Full health':'');
  switch(site.id){
   case 'bread':
    food('bread','Shoti · warm bread',12,5);
    food('cheese','Imeruli khachapuri',32,13);
    break;
   case 'med':
    line('kit','Field dressing',p.medkits+' / '+p.maxMedkits+' carried',35,()=>{p.medkits++},p.medkits>=p.maxMedkits?'Bag full':'');
    line('aid','First aid','Treat all wounds on site',20+Math.round(hp*.55),()=>p.heal(p.maxHealth),!hp?'Full health':'');
    line('sell','Sell a spare dressing','Hand one unused dressing to the night shift',-12,()=>{p.medkits--},p.medkits<1?'None carried':'');
    break;
   case 'car':{
    const fleet=g.vehicles?.cars||[];
    const locked=k=>k.m?.showroomLocked?.()||(typeof k.m?.garageLocked==='function'?k.m.garageLocked():k.m?.garageLocked);
    const noRebuild=k=>typeof k.m?.noRebuild==='function'?k.m.noRebuild():k.m?.noRebuild;
    const cars=fleet.filter(k=>!k.m?.temporary&&!locked(k)&&!k.wreck&&Math.hypot(k.body.pos.x-site.x,k.body.pos.z-site.z)<18);
    for(const k of cars){
     // A belt is separate from mechanical repairs. Partial top-ups cost
     // the same per round, including the depot's captured stock discount.
     if(k.mount&&k.mount.belt<MOUNT.belt){
      const n=Math.min(40,MOUNT.belt-k.mount.belt),depot=g.city.forts?.has?.('depot');
      const idle=k.body.speed<=1&&!k.crew?.driver?.ride&&!k.crew?.gunner?.ride;
      line('belt.'+k.id,'Mounted gun · '+k.id.replaceAll('-',' '),
       '+'+n+' rounds · '+k.mount.belt+' / '+MOUNT.belt+(depot?' · Depot rate':''),n*(depot?1:2),
       ()=>{k.mount.belt+=n},idle?'':'Park first')
     }
     const punctures=k.body.wheels?flatTyres(k):0,missing=Math.max(0,HULL.health-k.health),cost=20+Math.ceil(220*missing/HULL.health);
     const defects=[];
     if(punctures)defects.push(punctures+' flat');
     else if(k.body.wheels?.some(w=>w.air<1))defects.push('low air');
     if(k.engine<1)defects.push(Math.round(k.engine*100)+'% engine');
     if(k.view?.windows?.panes.some(p=>p.broken))defects.push('glass');
     if(k.blind)defects.push(k.blind===3?'headlights':'headlight');
     if(k.spare===0)defects.push('no spare');
     line(k.id,'Repair · '+k.id.replaceAll('-',' '),Math.round(100*k.health/HULL.health)+'% hull · '+(defects.join(' · ')||specs(k)),cost,()=>{
      g.vehicles.overhaul(k);k.health=HULL.health;k.fire=0;k.burning=false;k.view.burn(false);
     },!missing&&!defects.length?'Undamaged':k.body.speed>1?'Park first':'')
     const fin=nextFinish(k.custom?.color),hotPlate=g.city.occupation?.trackedPlate===k.id;
     line('respray.'+k.id,'Respray & fresh plates · '+fin.name,
      k.id.replaceAll('-',' ')+(hotPlate?' · Wipes checkpoint warrant':' · New coat & clean plates'),120,()=>{
       applyRespray(k,fin.id);
       g.city.occupation?.clearPlate?.(k.id);
       g.audio?.playAt?.('cloth',k.body.pos,{volume:.8});
       g.ui?.toast?.(`Resprayed ${fin.name} · Clean plates fitted`,'good')
      },k.body.speed>1?'Park first':'');
     if(!k.body.kit?.bike){
      line('bullbar.'+k.id,'Welded steel bullbar · '+k.id.replaceAll('-',' '),
       '+45% hull & crash armour · Heavy ramming bar',280,()=>{
        applyBullbar(k,true);
        g.audio?.playAt?.('impact_metal',k.body.pos,{volume:.8});
        g.ui?.toast?.('Welded bullbar & side armour rails bolted on','good')
       },k.custom?.bullbar?'Fitted':k.body.speed>1?'Park first':'')
     }
    }
    // Wreck recovery and delivery share a single physical bay.
    // Align the rebuild bay with the local kerb.
    const {x,z,yaw}=site.bay??{x:site.x-9,z:site.z-1.6,yaw:Math.PI/2};
    for(const k of fleet.filter(c=>!c.m?.temporary&&!locked(c)&&!noRebuild(c)&&c.wreck)){
     const blocked=fleet.some(c=>c!==k&&Math.hypot(c.body.pos.x-x,c.body.pos.z-z)<7);
     line('rebuild.'+k.id,'Rebuild · '+k.id.replaceAll('-',' '),specs(k)+(site.bay?' · Garage bay':' · West of counter'),530,()=>{
      const point=k.body.pos.clone().set(x,g.world.groundAt(x,z)+CAR.ride,z);
      k.body.dead=false;k.body.place(point,yaw);k.body.flips=0;
      Object.assign(k,{wreck:false,health:HULL.health,burning:false,running:false,fire:0,smokeT:0,crashT:0});
      g.vehicles.overhaul(k);k.ram.clear();k.view.burn(false);k.view.sync(k.body,1);
     },blocked?'Bay occupied':k.fire>0?'Still burning':'')
    }
    // Buy the existing car. Registration doesn't remove damage or clear
    // checkpoints' memory of the plate, and it never spawns another copy.
    for(const [id,label,level,price] of titles){
     const k=fleet.find(c=>c.id===id);
     if(!k)continue;
     const owned=locker.titles?.includes(id);
     const blocked=fleet.some(c=>c!==k&&Math.hypot(c.body.pos.x-x,c.body.pos.z-z)<7);
     const parked=Math.hypot(k.body.pos.x-x,k.body.pos.z-z)<7;
     const unavailable=k.wreck?'Rebuild first':k.burning?'On fire':k.body.speed>1||k.crew?.driver?.ride||k.crew?.gunner?.ride?'In use':
       g.city.activities?.snapshot()?.active?'Finish your job':!parked&&blocked?'Bay occupied':'';
     line((owned?'deliver.':'title.')+id,(owned?'Deliver':'Buy')+' · '+label,
      specs(k)+(owned?' · Garage bay':' · Title, paid delivery later'),
      owned?30:price,()=>{
       if(!owned)(locker.titles??=[]).push(id);
       if(!parked){
        const point=k.body.pos.clone().set(x,g.world.groundAt(x,z)+CAR.ride,z);
        k.body.place(point,yaw);k.running=false;k.ram.clear();k.view.sync(k.body,1)
       }
      },!owned&&account.level<level?'Level '+level:owned&&parked?'Already here':unavailable)
    }
    if(g.world.uptown?.survey)line('utility','Insulated tool roll','Trip yellow street breakers after dusk for 90 seconds',185,
     ()=>account.award('tools:utility',{}),account.claimed('tools:utility')?'Owned':account.has('wire')?'Quick hands learned':'');
    if(!rows.length)line('empty','No vehicle parked','Bring a damaged vehicle within 18 metres.',0,null,'No vehicle');
    break;
   }
   case 'arms':{
    const id=w.current.id,def=DEFS[id],count=Math.min(w.room(id),def.crate||def.mag);
    line('ammo','Resupply · '+def.name,count+' reserve rounds for the equipped weapon',id==='launcher'?180:45,()=>w.take(id,count),!count?'Full reserve':'');
    const skills=g.city.skills;
    if(skills&&account.has('brace'))line('pouch','Reserve pouch · [7]',
     'Spare magazine for '+def.name+' and one dressing',75,()=>skills.pack(id),
     skills.packed?'Already packed':id==='launcher'?'Choose a smaller weapon':'');
    for(const [key,a] of Object.entries(ATTACH)){
     const hasOwn=(id0,k)=>w.ownsAttach?w.ownsAttach(id0,k):w.has(id0,k);
     const weapon=a.fits[id]?id:Object.keys(a.fits).find(x=>w.owns(x)&&!hasOwn(x,key));
     if(weapon)line(key,a.name,'Fit to '+DEFS[weapon].name+(key==='suppressor'?' · [I] toggle in field':''),{reddot:180,bigmag:270,suppressor:350}[key],()=>w.attach(weapon,key),hasOwn(weapon,key)?'Installed':'')
    }
    line('smokeCan','Smoke canister','[G] + [Q]/wheel · 14 s LOS-blocking tactical smoke',65,()=>w.take('smoke',1),!w.room('smoke')?'Bag full':'');
    const smoke=g.city.smokeBolt;
    if(smoke?.available)line('smokeBolt','Crossbow · Smoke head','[9] Fit to a loaded bolt · 5 s cover · No damage',smokeCost,()=>smoke.buy(),
     smoke.stocked?'Packed':account.level<smokeLevel?'Level '+smokeLevel:'');
    // Otar's voucher follows the original Baths rescue receipt through saves.
    const otar=account.claimed?.('baths:rescue:c0');
    line('revolver',DEFS.revolver.name,'[1] Loud · 6 loaded + 12 spare'+(otar?' · Otar covered ₾90':''),otar?630:720,
     ()=>w.give('revolver'),w.owns('revolver')?'Owned':account.level<5?'Level 5':'');
    for(const [key,cost,lv] of [['smg',650,3],['shotgun',780,4],['launcher',1800,10]]){
     line(key,DEFS[key].name,'Includes a full load · Level '+lv,cost,()=>w.give(key),w.owns(key)?'Owned':account.level<lv?'Level '+lv:'')
    }
    break;
   }
   case 'house':{
    const ak=w.slots.find(s=>s.id==='ak');
    const beds=locker.upgraded?75:35,maxKits=locker.upgraded?16:8,maxRounds=locker.upgraded?360:180;
    const kits=locker.kits+' / '+maxKits+' stored · '+p.medkits+' carried';
    line('put','Store a dressing',kits,0,()=>{p.medkits--;locker.kits++},locker.kits>=maxKits?'Locker full':!p.medkits?'None carried':'');
    line('get','Collect a dressing',kits,0,()=>{p.medkits++;locker.kits--},p.medkits>=p.maxMedkits?'Bag full':!locker.kits?'Empty':'');
    if(ak){
     const a=Math.min(30,ak.reserve,maxRounds-locker.rounds),b=Math.min(30,locker.rounds,w.room('ak'));
     const rounds=locker.rounds+' / '+maxRounds+' stored · '+ak.reserve+' in reserve';
     line('store','Store '+a+' rifle rounds',rounds,0,()=>{ak.reserve-=a;locker.rounds+=a},!a?'Unavailable':'');
     line('take','Take '+b+' rifle rounds',rounds,0,()=>{locker.rounds-=w.take('ak',b)},!b?'Unavailable':'')
    }
    const clock=g.city.weather,timed=g.city.activities?.snapshot?.().remaining>0;
    if(clock?.advance)for(const [hour,label] of [[6,'dawn'],[21,'nightfall']]){
     const delta=(hour-clock.hour+24)%24||24;
     line('sleep'+hour,'Rest until '+label,'Wake at '+(hour===6?'06':'21')+':00 · recover '+beds+' HP',18,()=>{clock.advance(delta);p.heal(beds)},timed?'Job in progress':'')
    }
    line('upgrade','Refit the safehouse','Double locker capacity and recover 75 HP after rest',750,()=>{locker.upgraded=true},locker.upgraded?'Refitted':account.level<3?'Level 3':'');
    break;
   }
  }
  return rows
 }
 function trade(site,key){
  const item=offers(site).find(row=>row.key===key);
  if(!item||item.why||!item.action)return false;
  const a=g.city.progression;
  if(item.price>0&&!a.spend(item.price))return false;
  if(item.price<0&&!a.credit(-item.price))return false;
  item.action();
  g.bus.emit('city:trade',{shop:site.id,item:key,price:item.price});
  return true
 }
 return {offers,trade,snapshot:()=>locker.titles?{...locker,titles:[...locker.titles]}:{...locker},restore(s){
  const count=(n,max)=>Number.isInteger(n)?Math.max(0,Math.min(n,max)):0;
  const large=s?.upgraded===true;
  locker={kits:count(s?.kits,large?16:8),rounds:count(s?.rounds,large?360:180)};
  if(large)locker.upgraded=true;
  const valid=titles.map(([id])=>id).filter(id=>Array.isArray(s?.titles)&&s.titles.includes(id));
  if(valid.length)locker.titles=valid;
 }}
}
