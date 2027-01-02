// Serialised into the game page. Only geometry is read from the authored
// plan. Both ladder transitions and every bend use the normal input motor.
export async function annexWalk({g,s,kind,go,wait,check,log,aim,shot,action}){
 const {tunnelPlan}=await import(typeof window==='undefined'?'../../src/city/site-tunnels.js':'/src/city/site-tunnels.js');
 const {player:p,input:i}=g,{walk}=tunnelPlan(s,kind),base=kind==='base';
 const [outer,inner]=s.tunnel.climbs,x=walk[0][0],z=base?62:37;
 const crouch=on=>{if(p.crouched!==on){i.tap('crouch');wait(.35)}check(p.crouched===on,'Stance')};
 function ladder(k,up){
  if(p._.move.activeClimb!==k){
   aim(up?k.top:k.bottom,0);wait(.18);
   if(p._.move.activeClimb!==k){
    check(p._.move.climbTarget?.k===k,'Not at ladder '+k.tunnel);
    i.tap('interact');wait(.2)
   }
  }
  check(p._.move.activeClimb===k,'Did not grab '+k.tunnel);
  i.set(up?'forward':'back',true);wait(7,()=>p.mode==='walk');i.clear();wait(.32);
  check(p.grounded&&Math.abs(p.pos.y-(up?k.top:k.bottom).y)<.3,'Failed climb '+k.tunnel)
 }
 async function gallery(reverse){
  ladder(reverse?inner:outer,false);
  crouch(true);
  log(reverse?'return-gallery':'gallery',{depth:s.y-p.pos.y});
  const way=reverse?[...walk].reverse():walk;
  for(const [a,b] of way.slice(1)){
   if(!base&&b===-14){go(-27,-7,.16);await action('cache')}
   go(a,b,.15)
  }
  ladder(reverse?outer:inner,true);
  crouch(!base);
  log(reverse?'apron':'annex',{grounded:p.grounded})
 }
 if(base)go(0,z);
 go(x,z);go(x,base?56.22:32.22,.2);
 await gallery(false);
 if(base){
  go(-47,-34.8);
  aim(s.station,0);wait(.25);
  const prompt=()=>p._.interact.current;
  check(wait(20,()=>prompt()?.id==='base-'+s.id+'-station'&&!prompt().deny),'Station unavailable');
  if(s.id==='mast'){
   // The timed overload breaches the door. Deliberately leave it intact.
   log('declined-overload');await shot('overload')
  }else await action('station');
  go(-47,-26.6,.2);
  await gallery(true);
  go(x,z);go(0,z);
  return
 }
 if(!['liberty','baths','rustaveli'].includes(s.id)){go(-27,-18.5,.16);await action('station')}
 if(['stairs','vera','liberty','baths','rustaveli'].includes(s.id)){
  go(-24.7,-15.8);go(-24.7,-4.52);go(-27,-4.52,.16);await action('stationB');
  go(-24.7,-4.52)
 }else go(-24.7,-15.8);
 check(s.state.bypass&&!s.state.keys,'No quiet bypass');
 go(-24.7,-12,.12)
}

// Crouch along the inside of the west wall, using the watch booth
// to cross behind the service guard. No bought equipment required.
export function westExit(go){
 for(const [x,z] of [[-22,-.32],[-28.85,-.32],[-28.85,21],[-28.85,28.5],[-23,28.5],[-23,30]])go(x,z,.2)
}
