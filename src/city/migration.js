import {ledger} from './progression.js';

// Upgrade the last city format in memory. The next ordinary safe save commits
// the upgraded snapshot. Do not replay gameplay events or infer stealth bonuses.
export function upgradeCity(data){
 const state={...data};
 state.occupation??={cameraOff:!!state.life?.cameraOff};
 if(state.progression)return state;
 const wallet=ledger(),story=state.checkpoint?.story;
 const chapter=district=>wallet.award('mission:'+district,{xp:750,cash:210,rep:6,district,influence:45});
 if(state.mission==='stairs'||state.mission==='baths'&&story?.roaming)chapter('baths');
 if(state.mission==='stairs'&&story?.roaming)chapter('stairs');
 const rescued=state.prior?.freed||story?.freed;
 if(Array.isArray(rescued))for(const id of rescued)wallet.award('baths:rescue:'+id,{xp:100,cash:40,rep:3,district:'baths'});
 for(const [i,district] of ['liberty','rustaveli','vera','mast'].entries()){
  if(state.jobs?.bits&(1<<i))wallet.award('relay:'+i,{xp:i===3?320:110,cash:i===3?170:35,rep:i===3?5:2,district})
 }
 if(state.home?.phase===5)wallet.award('home',{xp:300,cash:110,rep:5,district:'liberty'});
 if(state.life?.cameraOff)wallet.award('camera',{xp:40,rep:1,district:'rustaveli'});
 state.progression=wallet.snapshot();
 return state
}
