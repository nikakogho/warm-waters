// The top of the opening cable: Tako whispers "Wait…" and then "Now." when the man at the landing has just stopped.
// She goes by what can be seen from up there: who is walking, which way, who stands. Never by how long he will stand
// (docs/changes/cable-cue.md has the measurements). It promises nothing: he may turn round, and she says so the first time.
// Guards, their sight and the ride are untouched. One "Wait…" for each time she steps up to the board, and a "Now." for each new chance.
const NEAR=2.6,FRESH=.8,GAP=5,flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const quiet=e=>e?.alive&&!e.asleep&&(e.state==='patrol'||e.state==='post'||e.state==='return');
export function createCableCue(ctx,story,{landing,street}){
 let at=0,stood=99,was=true,waited=false,street2=false,told=false,last=-99,open=false,t=0,called=false;
 const man=id=>ctx.ai.enemies?.find(e=>e.id===id);
 // the cable that ends beside him
 const board=e=>(ctx.world.markers.ziplines||[]).find(z=>flat(z.to,e.home||e.pos)<14);
 // the man in the street is a danger while he comes up towards the landing, the last stretch before he is close
 function coming(e,to){if(!quiet(e)||!e.moving)return false;const q=e.route?.[e.ri],d=flat(e.pos,to);return!!q&&flat(q,to)<d&&d>31&&d<50}
 const dismiss=(...ids)=>{story.hush(...ids);for(const id of ids)ctx.ui?.hideSubtitle?.(id)};
 const said=()=>dismiss('cableWait','cableStreet','cableNow','cableNowFirst');
 return{
  reset(){at=0;stood=99;was=true;waited=street2=told=open=false;last=-99;t=0;called=false},
  // for tests: is this a good moment?
  get open(){return open},
  update(dt){t+=dt;const P=ctx.player,e=man(landing);open=false;
   if(!e){if(at)said();at=0;waited=street2=false;return}
   // how long he has stood: the first wait of the morning does not count, nobody saw him stop
   const walks=!!e.moving||e.speed>.3;if(walks)stood=0;else if(was)stood=0;else stood+=dt;if(!walks&&t<.5)stood=99;was=walks;
   const z=board(e);if(!z)return;
   if(P.mode!=='walk'||flat(P.pos,z.from)>NEAR||Math.abs(P.pos.y-z.from.y)>4){if(at){
     // Boarding early never needs permission. Stop the waiting line immediately.
     if(P.mode==='zip')dismiss('cableWait','cableStreet');else said()
    }
    at=0;waited=street2=false;return}
   at+=dt;
   if(!quiet(e)||e.chat||ctx.ai.alert!=='calm'){
    if(waited)said();
    waited=street2=false;return
   }
   // A new stride closes the observed opportunity, even before the line expires.
   if(called&&(walks||coming(man(street),z.to))){dismiss('cableNow','cableNowFirst');called=false}
   const stopped=!walks&&stood<FRESH,up=stopped&&coming(man(street),z.to);open=stopped&&!up;
   if(open&&at>.3&&t-last>GAP){
    dismiss('cableWait','cableStreet');if(story.talking)return; // Nanuli is speaking: the next chance will do
    if(story.cue(told?'cableNow':'cableNowFirst',{valid:()=>ctx.ai.alert==='calm'})){called=told=waited=true;last=t}
   }else if(up&&!street2&&at>.6&&!story.talking)street2=waited=story.cue('cableStreet'); // why she let that one pass
   else if(!waited&&at>.6&&!story.talking&&!open)waited=story.cue('cableWait')}
 }}
