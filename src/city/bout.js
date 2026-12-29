// One minute of supervised sparring. Scoring and visuals run off the same
// clock. The caller owns input, the surrounding city and any one-time prize.
const hz=120,limit=60*hz,target=8;
const approach=(x,y,s)=>x+Math.max(-s,Math.min(s,y-x));
const moves=['left','right','straight'];

export function createBout(seed=1){
 let state=seed>>>0;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 // Spread consecutive rematch seeds before picking the first tell.
 random();random();
 const b={phase:'ready',move:null,t:0,remaining:60,stamina:1,you:0,them:0,
  guard:0,lean:0,punch:0,open:0,reply:0,result:null,step};
 let frame=0,elapsed=0,length=hz,carry=0,pressure=0;
 let fists=false,cover=false,queued=false,lastRaise=-hz,swing=0,credit=0,window=0;
 function next(phase,seconds){
  b.phase=phase;b.t=0;elapsed=0;length=Math.round(seconds*hz)
 }
 function advance(){
  switch(b.phase){
   case 'ready':{
    // Never throw the same tell twice. Vary the pause, not the duration
    // of an attack once the opponent has shown his hand.
    const pool=moves.filter(m=>m!==b.move);
    b.move=pool[Math.floor(random()*pool.length)];
    pressure=Math.min(1,Math.max(frame/(45*hz),(b.you+b.them)/11));
    next('windup',1.05-.43*pressure);break
   }
   case 'windup':next('strike',.25);break;
   case 'strike':next('recover',.93-.18*pressure);break;
   case 'recover':next('ready',.86+random()*.60-.38*pressure);break
  }
 }
 function spend(n){b.stamina=Math.max(0,b.stamina-n)}
 function chance(points){
  b.reply=points;window=Math.round((.84-.23*pressure)*hz);b.open=window/hz
 }
 function contact(events){
  // Left and right name the safe direction as seen by the player.
  const slip=b.move==='left'?-b.lean:b.move==='right'?b.lean:Math.abs(b.lean);
  if(!swing&&slip>=.65){
   events.push('dodge');chance(1)
  }else if(!swing&&cover&&b.guard>=.65&&b.stamina>=.13){
   if(frame-lastRaise<=.25*hz){spend(.13);events.push('parry');chance(2)}
   else{spend(.24);events.push('block')}
  }else{
   b.them++;events.push('hit')
  }
 }
 function tick(input,events){
  frame++;b.remaining=(limit-frame)/hz;
  // Commit the opening on the press. A counter started just in time can
  // still land during follow-through. Air punches leave both hands busy.
  if(queued&&!swing&&b.stamina>=.22){
   swing=1;credit=b.reply;window=0;b.open=b.reply=0;spend(.22)
  }
  queued=false;
  if(swing){
   b.punch=swing<=12?swing/12:(42-swing)/30;
   if(swing===12){
    b.you=Math.min(target,b.you+credit);events.push(credit?'score':'miss')
   }
   swing=swing<42?swing+1:0
  }
  const high=!!input.guard&&!swing&&b.stamina>0;
  if(high&&!cover&&b.guard===0){lastRaise=frame;spend(.06)}
  cover=high;
  b.guard=approach(b.guard,high?1:0,.1);
  const side=Number(!!input.right)-Number(!!input.left);
  b.lean=approach(b.lean,high||swing||b.stamina===0?0:side,.06);
  if(input.guard)spend(.18/hz);
  else if(side)spend(.07/hz);
  else if(!swing)b.stamina=Math.min(1,b.stamina+.36/hz);
  if(window){
   b.open=--window/hz;
   if(!window)b.reply=0
  }
  b.t=++elapsed/length;
  if(b.phase==='strike'&&elapsed===length/2)contact(events);
  if(frame===limit||b.you>=target||b.them>=target){
   b.result=b.you===b.them?'draw':b.you>b.them?'win':'loss';
   b.phase='done';b.t=1;b.open=b.reply=b.guard=b.lean=b.punch=0;events.push(b.result)
  }else if(elapsed===length)advance()
 }
 function step(dt,input={}){
  const events=[];
  if(b.result||!(dt>0)||!Number.isFinite(dt))return events;
  if(input.punch&&!fists)queued=true;
  fists=!!input.punch;
  carry+=Math.min(60,dt)*hz;
  const ticks=Math.floor(carry+1e-9);carry-=ticks;
  for(let i=0;i<ticks&&!b.result;i++)tick(input,events);
  return events
 }
 return b
}
