// After the flag: one line from Nanuli for a player who does not find the way to the meeting in Betlemi.
// A minute without coming closer counts, not a minute of walking: who is on the way hears nothing.
// It waits for a quiet moment: no fight or search, no pin of his own, no open map or guide card, nobody speaking,
// and nobody still locked up (last-call.js shows the way to them). Said once; the save remembers it.
const FAR=80,STEP=12,WAIT=60;
const card=()=>!!globalThis.document?.querySelector?.('.field-hint:not([hidden]),#ui.map-open');
export function createBetlemiReminder(ctx,story,covered=card){
 let best=Infinity,lost=0,done=false;
 return{
  reset(){best=Infinity;lost=0;done=false},
  get lost(){return lost},
  update(dt,cue){
   const at=ctx.city?.meetup,P=ctx.player;if(done||!at||!story.roaming||!P.alive)return;
   const d=Math.hypot(at.x-P.pos.x,at.z-P.pos.z);
   if(d<best-STEP){best=d;lost=0}
   if(d<=FAR||ctx.city.pin){lost=0;return} // there, or going somewhere he chose himself
   const quiet=ctx.ai.alert==='calm'&&!ctx.city.occupation?.wanted&&!ctx.city.occupation?.inspection?.active;
   if(!quiet||story.rescued.length<(ctx.world.markers.cages||[]).length)return;
   lost+=dt;if(lost<WAIT||story.talking||covered())return;
   done=true;cue('toBetlemi',{valid:()=>ctx.ai.alert==='calm'})
  }
 }
}
