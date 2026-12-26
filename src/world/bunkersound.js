// What the park and the bunker sound like. world.ambience=bunkerSound(ctx,data,{on:()=>power}); audio/ambience.js hands over to it.
// Below: mains hum and air while the power is on, the diesels, buzzing tubes, drips over the puddles, and a long hard echo in place of the street's.
import {impulse} from '../audio/mixer.js';
export function bunkerSound(ctx,data,{on=()=>true}={}){let hall=null,T=2,was=null,k=0;const D=data.hot.diesel;
 return{start(am){const E=am.en,L=am.loops,m=am.mx;L.wind.setVolume(.4);L.hum=E.play('bunker_hum',{fade:3,volume:0});L.air=E.play('bunker_air',{fade:3,volume:0});L.hatch=E.playAt('hatch_wind',data.hatch.pos,{occlude:false});L.diesel=[];was=null;
   if(!hall&&m.ac){const c=m.ac.createConvolver();c.buffer=impulse(m.ac,2.6,'hall',23);hall=m.ac.createGain();hall.gain.value=0;m.send.connect(c).connect(hall).connect(m.worldLP)}},
  update(am,dt){const L=am.loops,m=am.mx,E=am.en,u=ctx.world.under?.()||0,H=data.room(e)==='H'?.12:1, // the classroom: the hum drops and nothing drips
    p=on(),e=E.ear;if((k-=dt)<0){k=.2;L.wind.setVolume?.(.4*(1-u));L.city.setVolume?.(.5*(1-u));L.hum.setVolume?.(u*H*(p?1:0));L.air.setVolume?.(u*H*(p?1:.35));
    if(hall){m.to('bunkerHall',hall.gain,u*1.15,.4);if(u>.5){m.enc=-1;m.to('ustreet',m.street.gain,.12,.4);m.to('uopen',m.open.gain,0,.4)}else{delete m.vals.ustreet;delete m.vals.uopen}}
    if(p!==was){was=p;for(const l of L.diesel)l.stop?.(1.8);L.diesel=p?[E.playAt('diesel',D[0],{fade:2})]:[]}}
   if((T-=dt)<0){T=.5+Math.random()*2.2;if(u>.3&&H===1){const near=data.puddles.filter(q=>Math.abs((q[0]+q[2])/2+data.at[0]-e.x)<(q[2]-q[0])/2+9&&Math.abs((q[1]+q[3])/2+data.at[2]-e.z)<(q[3]-q[1])/2+7),q=near[Math.random()*near.length|0];if(q)E.playAt('drip',{x:data.at[0]+q[0]+Math.random()*(q[2]-q[0]),y:data.at[1]+q[4]+.1,z:data.at[2]+q[1]+Math.random()*(q[3]-q[1])},{pitch:.7+Math.random()*.6})}}}}}
