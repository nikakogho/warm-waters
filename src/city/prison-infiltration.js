import {L} from '../world/textures.js';

// Local to the annex benches. The blue and ochre plates identify the
// two circuits even in low light. All details live in the yard batch.
export function buildPrisonPuzzles(B,t){
 const metal=0x4a4943,paper=0xeddcbd,ink=0x423b32;
 for(const second of [false,true]){
  const c=second?0xdf8a34:0x4d9fc1;
  B.at(-27,t.y+.93,second?-3:-20,second?Math.PI:0,()=>{
   const box=(x,y,z,w,h,d,col=metal)=>B.box(x,y,z,w,h,d,L.metalWorn,col,{skip:'b'});
   box(0,.002,.53,1.5,.04,.09,c);
   if(t.district==='liberty'||t.district==='stairs'&&second){
    // A thick ledger with spine, folded slips and the clerk's seal.
    box(.03,0,0,.86,.095,.55,c);box(.03,.095,0,.8,.012,.51,paper);
    box(.03,.107,0,.026,.008,.52,ink);
    for(const x of [-.18,.18])box(x,.107,-.1,.24,.008,.029,ink);
    box(-.71,0,0,.23,.05,.15,ink);
    B.cyl(-.71,.05,0,.05,.16,8,L.woodTrim,c,{r1:.075})
   }else if(t.district==='baths'||t.district==='vera'){
    // Stem and open horizontal valve wheel.
    box(0,0,0,.43,.12,.43);box(0,.12,0,.09,.22,.09);
    const pt=i=>[.32*Math.sin(i*Math.PI/3),.32,.32*Math.cos(i*Math.PI/3)];
    for(let i=0;i<6;i++)B.beam(pt(i),pt(i+1),.045,.045,L.metalWorn,c);
    B.beam(pt(0),pt(3),.04,.04,L.metalWorn,c)
   }else if(t.district==='stairs'){
    box(0,0,0,.6,.05,.29,ink);box(-.18,.05,0,.24,.25,.29,0x825437);
    box(.12,.05,0,.36,.11,.28,0x946341);box(-.18,.3,0,.18,.01,.22,ink);
    box(.63,0,0,.17,.02,.27,paper)
   }else{
    box(0,0,0,.84,.32,.58);box(0,.32,0,.86,.06,.6,c);
    for(const x of [-.25,.25]){
     box(x,.38,0,.09,.07,.09,x<0?ink:0xbc4430);
     box(x,.11,.304,.16,.12,.035,paper)
    }
    if(t.district==='rustaveli')box(0,.38,0,.08,.26,.11)
   }
  })
 }
}

// A workshop never opens a cell or grants a reward. It gives the player a
// way past the first lock. The actual rescue still starts in front of 01.
const plans={
 baths:['Open boiler return','Blue · Vent hall at 01','Amber · Vent small gate during escape'],
 stairs:['Find Neli’s letter','Blue · Pull pick from heel','Amber · Cut quiet key from pick'],
 liberty:['Take confiscated seal','Blue · File Irma under arrivals','Amber · File Irma under departures'],
 rustaveli:['Wind stage motor','Blue · Sound cue inside east hall','Amber · Sound cue outside main doors'],
 vera:['Prime irrigation · 45 s','Blue · Open feed','Amber · Pressurise latch'],
 mast:['Disconnect spare battery','Blue · Bridge lock 01','Amber · Disable radio instead']
};
const clues={
 baths:'Choose steam at cell 01 (blue) or the small gate (amber)',
 stairs:'“The left shoe. Look inside the heel.” · Blue bench',
 liberty:'Irma’s slip · Night transfers go in the departures ledger',
 rustaveli:'Cue a distraction in the east hall (blue) or yard (amber)',
 vera:'Feed first, then pressure · Blue then amber within 45 s',
 mast:'One battery · Cell 01 (blue) or silence radio (amber)'
};
export const workshopFlags=['bypass','ventGate','pick','batteryUsed'];
export function prisonInfiltration(g,guards){
 const p=g.player,transient=new Map();
 const say=(line,kind)=>g.ui?.toast?.(line,kind);
 const play=(name,pos)=>g.audio?.playAt?.(name,pos);
 const locked=s=>s.people.prisoners[0].state==='locked';
 function attach(s,offer){
  const id=s.district,q=s.state,plan=plans[id];
  if(!plan||!s.station||!s.stationB)return;
  const ready=()=>locked(s)&&!q.bypass&&!q.keys&&!q.batteryUsed&&
   g.ai.alert!=='combat'&&p.grounded&&g.weapons?.holstered;
  const prepare=()=>ready()&&!transient.has(s)&&!q.pick;
  // Interaction points are at floor height. The player's normal occlusion
  // ray aims one metre above them. Outer wall and floor cannot be bypassed.
  s.cache=s.at(-27.83,-7,-4.4);
  const area=key=>{
   const [x,z]=s.local(p.pos.x,p.pos.z);
   if(key==='cache')return x> -27.99&&Math.abs(p.pos.y-s.y+4.4)<.55;
   return Math.abs(p.pos.y-s.y)<.55&&x< -24&&x> -29&&
    (key==='station'?z> -19.55:z< -3.45)
  };
  offer('cache',plan[0],1.1,()=>area('cache')&&prepare(),()=>{
   transient.set(s,{left:id==='vera'?45:Infinity});
   play('ui_confirm',s.cache);say(clues[id])
  });
  for(const second of [false,true]){
   const key=second?'stationB':'station';
   s[key]=s.at(-27,second?-3.5:-19.5);
   function can(){
    if(!area(key)||!ready())return false;
    const task=transient.get(s);
    if(id==='stairs')return second?q.pick:!!task;
    if(!task)return false;
    if(id==='vera')return second===!!task.feed;
    return !(id==='mast'&&second&&q.fuse)
   }
   offer(key,plan[second?2:1],second?1.5:1,can,()=>{
    play('impact_metal',s[key]);
    if(id==='vera'&&!second){
     const task=transient.get(s);task.feed=true;
     say('Feed open · Amber pump · '+Math.ceil(task.left)+' s');return
    }
    transient.delete(s);
    if(id==='liberty'&&!second){
     guards.challenge(s,s[key],1);say('Wrong ledger · Clerk called a guard · Fetch seal again','warn');return
    }
    if(id==='stairs'&&!second){
     q.pick=true;say('Pick lock 01 slowly or cut a key at the amber bench');return
    }
    if(id==='mast'&&second){
     q.batteryUsed=q.fuse=true;say('Radio silent · Take yard keys or force 01');return
    }
    if(id==='rustaveli'){
     const cue=second?s.at(0,2):s.at(10,-12);
     play('impact_metal',cue);guards.challenge(s,cue,2)
    }
    if(id==='baths')q.ventGate=second;
    q.pick=false;q.bypass=true;
    say('Cell 01 bypass · Unlock quietly at the back left')
   })
  }
 }
 function goal(s){
  const task=transient.get(s);
  if(!locked(s)||s.state.keys||s.state.batteryUsed||s.state.bypass)return;
  if(s.state.pick)return [s.lock,'Pick 01 or cut a key at the amber bench'];
  if(!s.cache)return;
  const [x,z]=s.local(p.pos.x,p.pos.z);
  const below=p.pos.y<s.y-2;
  if(!task){
   if(below&&s.inside(p.pos.x,p.pos.z,1))return [s.cache,'Orange cabinet · Stow your weapon'];
   if(x> -29&&x< -23.5&&z> -21&&z< -2)return [s.tunnel?.exit||s.cache,'Workshop supplies · Orange cabinet below'];
   return
  }
  const id=s.district;
  if(below&&s.tunnel)return [s.tunnel.exit,'Climb to the workshop · Keep weapon stowed'];
  if(id==='vera')return [task.feed?s.stationB:s.station,(task.feed?'Amber pump':'Blue feed')+' · '+Math.ceil(task.left)+' s'];
  return [id==='liberty'?s.stationB:s.station,clues[id]]
 }
 function vent(pos){g.city.steam?.screen?.(pos);play('wire_cut',pos)}
 function opened(s){
  const q=s.state;
  transient.delete(s);q.pick=false;
  if(s.district==='baths'&&q.bypass&&!q.ventGate)vent(s.at(-12,-13));
 }
 function update(s,dt,on){
  if(!on||!locked(s)||s.state.keys)transient.delete(s);
  const task=transient.get(s);
  if(task&&(task.left-=dt)<=0){
   transient.delete(s);say('Pressure lost · Prime the underground feed again','warn')
  }
  const q=s.state;
  if(on&&q.bypass&&q.ventGate&&s.district==='baths'&&s.people.escort&&
     !s.people.escort.held&&p.pos.distanceToSquared(s.covert)<6**2){
   q.ventGate=false;vent(s.at(-23,28));g.city.requestSave?.()
  }
 }
 return {attach,goal,opened,update,reset:()=>transient.clear()}
}
