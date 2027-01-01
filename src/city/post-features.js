// One thing of its own for every street post (docs/changes/post-features.md). What it looks like is post-features-art.js.
//  Betlemi         line    army blankets beside the side gap: they hide a crouching man and stop no bullet
//  Lermontov       cans    tin cans on a string over the low back wall: cut it, or let it rattle and wait for the one who looks
//  Kostava         fuse    the post hangs on the fuse of the stairwell next door: switch it off and one man puts it back
//  Abkhazi         birds   the men keep pigeons behind the container: let them out and one man goes after them, out to the street
//  Upper Lermontov radio   their radio stands on the back wall: carry it off, and one man comes wherever it plays
//  Square          horn    the carrier at the kerb has an alarm: a stone sets it off, one man goes to silence it
//  Griboedov       lamp    a stage lamp lights the back lane: turned round it blinds the yard until one man turns it back
//  Lower avenue    meal    at mealtimes one man carries the pot to the checkpoint's table, waits, and goes back
//  Upper avenue    ring    a call box over the road rings their telephone, as long as nobody has cut the wire
//  Parliament      list    a list of parked cars to be checked: mark a far one and one man walks there a little later
//  Kiacheli        barrel  a barrel on the slope behind the kiosk: without its wedge it rolls off and one man goes to see
//  Park end        smoke   a heap of leaves in the back lane: its smoke hides the gap, then one man comes to stamp it out
//  Station         clock   the station clock put forward: one man believes his watch is over and dozes off
//  Besiki          mail    the flag on the field post box: one man walks over and reads a letter with his back to the post
// Nothing here is solid and nobody is added, so navigation, garrisons and saves stay as they are; a load sets all of it afresh.
// Never more than one man at a time, and CALLS of them at most.
import {Vector3} from 'three';
import {go,halt} from '../ai/move.js';
import {yawTo} from '../ai/types.js';
import {drawFeatures} from './post-features-art.js';

export const FEATURES={'vera-outpost-3':'fuse','stairs-outpost-2':'cans','stairs-outpost-1':'line',
 'liberty-outpost-1':'birds','liberty-outpost-2':'radio','liberty-outpost-3':'horn',
 'rustaveli-outpost-1':'lamp','rustaveli-outpost-2':'meal','rustaveli-outpost-3':'ring','rustaveli-outpost-4':'list',
 'vera-outpost-1':'barrel','vera-outpost-2':'smoke','mast-outpost-1':'clock','mast-outpost-2':'mail'};
const RATTLE=6,AGAIN=45,CALLS=3;             // s between two rattles; s until the next man is sent when one does not return; men at most
export const CLOTH=[2.75,1.7,.65].map(n=>({m:5.5,n,w:.98,lo:.28,h:1.24}));
export const GAP={m:2.3,n:-3.4,w:1.62};
export const SCREEN={m:2.6,n:-3.75,w:6.2,lo:.2,h:3.3};   // glare or smoke over the back gap, as high as the lookout sees over the sheets
export const MEALS=[[1,3],[7,9],[13,15],[19,21]],ROUND=75;  // hours; s between two walks with the pot
export const mealtime=h=>MEALS.some(([a,b])=>h>=a&&h<b);
// Places in the lot, metres (outpost-plan.js). at: the thing, foot: where the man goes, face: what he looks at there
export const SPOTS={
 birds:{at:[7.4,-3.6],foot:[-6,9.3],face:[-9,15]},
 radio:{at:[-.35,-3.45],foot:[-.35,-4.3]},
 horn:{at:[-6.9,6.4],foot:[-10.5,5.7],face:[-10.5,8.2]},
 lamp:{at:[7.5,-2.7],foot:[6.7,-2.3],face:[7.5,-2.7]},
 meal:{at:[-12,6.2],foot:[-11.7,5.2],face:[-12,14],pot:[2.75,.35]},
 ring:{at:[-3,31.5],foot:[1,.5],face:[1,-.6]},
 list:{at:[7.4,.9]},
 barrel:{at:[8.2,-6.2],end:[-8.4,-6.5],foot:[-6.9,-5.5],face:[-9.4,-6.6]},
 smoke:{at:[4.1,-5.3],foot:[3.3,-4.7],face:[4.1,-5.3]},
 clock:{at:[-8.2,-5.4]},
 mail:{at:[-8.4,8.5],foot:[-7,8.6],face:[-6,16]}
};

// Boards of leaf-cover.js: sight stops, bullets pass. Betlemi's blankets always hang; the glare and the smoke are switched
export const clothBoards=(sites=[])=>sites.flatMap(s=>{
 const kind=FEATURES[s.id],unit=(m,n)=>{const a=s.P(0,0),b=s.P(m,n),l=Math.hypot(b.x-a.x,b.z-a.z);return [(b.x-a.x)/l,(b.z-a.z)/l]};
 const board=(c,[dx,dz])=>{const p=s.P(c.m,c.n);return {x:p.x,y:p.y+c.lo,z:p.z,dx,dz,w:c.w,h:c.h}};
 if(kind==='line')return CLOTH.map(c=>board(c,unit(1,0)));
 if(kind!=='lamp'&&kind!=='smoke')return [];
 const b=board(SCREEN,unit(0,1)),y=b.y;
 s.screen=on=>{b.y=on?y:-1e5};s.screen(false);return [b]
});

const calm=e=>e.state==='post'||e.state==='patrol'||e.state==='return';
const free=e=>!!e?.alive&&!e.held&&!e.yielded&&!e.tied&&!e.disarmed;
const ready=e=>free(e)&&!e.asleep&&e.type!=='sniper'&&!e.fetching&&calm(e);
export function nearest(men,point,reach=30){
 let best=null,far=reach;
 for(const {e} of men)if(ready(e)){const d=e.pos.distanceTo(point);if(d<far){far=d;best=e}}
 return best
}
// The nearest calm man goes to look, as after a stone. The others stay
export function lure(men,point,reach=30){
 const best=nearest(men,point,reach);if(!best)return null;
 best.stim.copy(point);best.awareness=Math.max(best.awareness,.66);best.curious=true;best.calmT=0;return best
}

// off his seat, or done with what he had in his hands
function rise(e){
 if(!e.dressed)return;e.dressed=false;const r=e.actor?.rig;if(!r||!e.alive)return;
 if(r.clip?.loop)r.clipOut();if(r.mode==='sit')r.setMode('normal')
}
// An errand is no alarm: he walks over with his rifle on his back, does his thing and goes back to his place. It borrows the fixed
// job of ai/calm.js, so whatever he sees or hears on the way is worth more to him than the errand
export function errand(e,foot,{stay=10,speed=1.45,face=null,walk='',clip=''}={}){
 const old=e.duty,job={e,phase:'go',t:0,tries:0},home=e.home?.clone();
 const wear=k=>{rise(e);if(k){e.actor?.play?.(k);e.dressed=true}};
 const walkTo=(A,to)=>{
  if(e.path||e.waiting){e.faceYaw=null;return false}
  if(Math.hypot(e.pos.x-to.x,e.pos.z-to.z)<1.7)return true;
  if(job.tries++>3){job.failed=true;return true}
  go(A,e,to,speed);e.faceYaw=null;return false
 };
 const duty=(A,_,dt)=>{
  if(job.turn){job.turn=false;halt(A,e)}
  if(job.phase==='go'){
   if(!walkTo(A,foot))return;
   if(job.failed)return job.stop();
   halt(A,e);wear(clip);job.phase='stay';return
  }
  if(job.phase==='stay'){
   if(face)e.faceYaw=yawTo(e.pos,face);
   if((job.t+=dt)<stay)return;
   wear('');job.phase='back';job.tries=0;job.failed=false
  }
  if(!home||walkTo(A,home))job.stop()
 };
 // called off: he turns round where he is
 job.cancel=()=>{if(job.phase==='done'||job.phase==='back')return;wear('');job.phase='back';job.tries=0;job.turn=true};
 job.stop=()=>{if(job.phase==='done')return;job.phase='done';if(e.duty===duty)e.duty=old||null;if(e.alive)rise(e)};
 e.chat=null;e.chatCd=Math.max(e.chatCd||0,60);wear(walk);e.duty=duty;return job
}

const TEXT={
 fuse:'Switch off the army’s power · one man will come',cans:'Cut the string with the tin cans',
 birds:'Open the soldiers’ pigeon cage',radio:'Take the soldiers’ radio',lamp:'Turn the stage lamp on the yard',
 ring:'Ring the army post across the road',list:'Mark a far car for checking',barrel:'Knock the wedge out from under the barrel',
 smoke:'Light the leaves',clock:'Put the station clock forward',mail:'Put up the flag on the post box'
};

export function installPostFeatures(g){
 const {player:p,bus,physics}=g,posts=g.city.warOutposts,u=g.world?.uptown,list=[];
 const on=()=>g.mission.id==='stairs'&&!!g.story?.roaming&&!g.metro?.active;
 const say=(t,k='info')=>g.ui?.toast?.(t,k),sound=(n,at,volume=.8,o)=>g.audio?.playAt?.(n,at,{volume,...o});
 const dark=()=>(g.city.weather?.daylight??1)<.35;
 for(const {site} of posts?.posts||[]){
  const kind=FEATURES[site.id];if(!kind)continue;
  const q={id:site.id,kind,site,state:'set',man:null,job:null,sent:0,t:0,calls:0,cool:0,side:0},s=SPOTS[kind];
  if(kind==='fuse'){
   // on the wall beside the public stairwell, an arm's length from its door
   const w=u.walkups?.find(k=>k.id===19161);if(!w)continue;
   const y=w.path[0].y,out=w.at(-1.75,1.6);out.y=y+1.4;
   const back=w.at(-1.75,-2);back.y=out.y;const dir=back.clone().sub(out).normalize(),h=physics?.raycast?.(out,dir,4);
   q.at=h?h.point.clone().addScaledVector(dir,-.02):w.at(-1.75,.05).setY(out.y);q.face=dir.negate();
   q.foot=q.at.clone().addScaledVector(q.face,.75).setY(y)
  }else if(kind==='cans'){
   const a=site.P(GAP.m-.7,GAP.n),b=site.P(GAP.m+.7,GAP.n);
   q.at=site.P(GAP.m,GAP.n);q.at.y=Math.max(a.y,b.y)+1;q.foot=site.P(GAP.m,GAP.n+.9)
  }else if(s){
   q.at=site.P(...s.at);q.foot=s.foot&&site.P(...s.foot);q.look=s.face&&site.P(...s.face);
   if(kind==='radio'){const h=physics?.raycast?.(q.at.clone().setY(q.at.y+2),new Vector3(0,-1,0),3);if(h)q.at.y=h.point.y;q.shelf=q.at.clone();q.wall=q.foot}
   if(kind==='horn'){q.car=u.army?.vehicles?.find(v=>v.kind==='apc'&&Math.hypot(v.x-q.look.x,v.z-q.look.z)<8);if(!q.car)continue}
   if(kind==='list'){
    // the parked car farthest along the pavement to the side the gate does not watch, not further than he would walk
    let best=0;for(const c of u.parked||[]){const [a,n]=site.local(c.x,c.z),m=site.flip?-a:a;if(n>5&&n<16&&m<-14&&m>-34&&-m>best){best=-m;q.car=c;q.foot=site.P(m,n-1.9);q.look=new Vector3(c.x,q.foot.y,c.z)}}
    if(!q.car)continue
   }
   if(kind==='barrel')q.end=site.P(...s.end)
  }
  list.push(q)
 }
 const men=q=>posts.garrison(q.id),taken=q=>!!posts.state(q.id)?.taken,byId=id=>list.find(q=>q.id===id);
 const art=typeof document==='undefined'||!g.scene||!g.world.materials?null:drawFeatures(g,list);

 // ---- one man, sent and followed
 function drop(q){
  const e=q.man;if(e&&q.job&&free(e)&&calm(e))q.job.cancel();else q.job?.stop();
  if(e&&!q.job)e.lookFor=0;
  q.job=q.man=null;q.gone=false;q.t=0
 }
 // o.lure: he comes with his rifle up, as after a noise; otherwise it is an errand
 function send(q,o={}){
  if(q.calls>=CALLS||q.man)return null;
  const foot=o.foot||q.foot,face=o.face||q.look,e=o.pick?.()||nearest(men(q),foot,o.reach??60);if(!e)return null;
  q.sent=0;q.gone=false;q.calls++;q.man=e;q.eyes=face;
  if(o.lure){e.stim.copy(foot);e.awareness=Math.max(e.awareness,.66);e.curious=true;e.calmT=0;e.lookFor=o.stay;q.job=null}
  else q.job=errand(e,foot,{...o,face});
  return e
 }
 // where he is: 'way', 'here', 'left' (done, he goes back) or 'lost' (fallen, or busy with something worse)
 function follow(q,dt){
  const e=q.man;if(!e)return null;
  if(!free(e)||e.state==='combat'||e.state==='search'||e.state==='alarm'||q.job&&!calm(e)){drop(q);return 'lost'}
  if(q.job){
   const {phase,failed}=q.job;
   if(phase==='go')return 'way';if(phase==='stay')return 'here';
   if(phase==='back')return q.gone?'back':(q.gone=true,'left');
   const was=q.gone;q.job=null;q.man=null;q.t=0;q.gone=false;return failed&&!was?'lost':was?null:'left'
  }
  q.sent+=dt;
  if(e.state==='investigate'&&e.phase==='look'&&e.pos.distanceTo(q.foot)<4){
   q.gone=true;
   if(q.eyes&&!(e.rate>0)){e.faceYaw=yawTo(e.pos,q.eyes);e.lookT=1}      // he keeps his eyes on the thing itself
   return 'here'
  }
  if(calm(e)&&(q.gone||q.sent>4)){const was=q.gone;q.man=null;q.t=0;q.gone=false;return was?'left':'lost'}
  return 'way'
 }
 // nobody is on his way although somebody should be: after a while the next one
 const again=(q,dt)=>!q.man&&q.calls<CALLS&&(q.t+=dt)>AGAIN&&(q.t=0,g.ai.alert==='calm');

 function rattle(q){
  if(q.state!=='set'||q.cool>0||taken(q))return false;
  q.cool=RATTLE;sound('impact_metal',q.at,.9);lure(men(q),q.foot,16);return true
 }
 function fetch(q){
  if(q.calls>=CALLS)return;
  const e=lure(men(q),q.foot,40);if(!e)return;
  q.man=e;q.calls++;q.t=0;q.sent=0;e.lookFor=3
 }
 const night=()=>{const h=g.city.weather?.hour??12;return h>=22||h<6};

 // ---- what each one does: use() when he touches it, tick() while he is within 90 m
 const T={
  fuse:{
   use(q){q.state='off';sound('radio_off',q.at);q.calls=0;q.t=0;fetch(q);say(q.man?'Power off · somebody is coming to look':'Power off')},
   tick(q,dt){
    if(q.state==='set')return;
    const e=q.man;
    if(e&&(!e.alive||e.yielded||e.tied||e.held)){q.man=null;q.t=0;return}
    if(e){
     q.sent+=dt;
     // anything worse than a dead lamp, and the lamp can wait
     if(e.state==='combat'||e.state==='search'||e.state==='alarm'){q.man=null;q.t=0;return}
     if(e.pos.distanceTo(q.foot)<1.3&&!e.path){
      if((q.t+=dt)>1.6){q.state='set';q.man=null;q.t=0;e.actor?.play?.('valve');sound('radio_on',q.at)}
     }else if(q.sent>4&&(e.state==='post'||e.state==='patrol')){q.man=null;q.t=0}   // he needs a moment to notice, then he is on his way
     return
    }
    if((q.t+=dt)>AGAIN){q.t=0;if(g.ai.alert==='calm')fetch(q)}
   }
  },
  cans:{
   use(q){q.state='off';say('String cut · nothing will rattle','good')},
   tick(q,dt){
    q.cool=Math.max(0,q.cool-dt);
    let [m,n]=q.site.local(p.pos.x,p.pos.z);if(q.site.flip)m=-m;
    const side=Math.abs(m-GAP.m)<GAP.w/2&&Math.abs(n-GAP.n)<1.6&&Math.abs(p.pos.y-q.at.y)<1.8?Math.sign(n-GAP.n):0;
    if(side&&q.side&&side!==q.side)rattle(q);
    q.side=side
   }
  },
  // The birds come down on the pavement in front, and so does he: the way round the back is the empty one
  birds:{
   use(q){
    q.state='off';q.air=0;sound('mesh_door',q.at);sound('pigeons',q.at,1.3);
    say(send(q,{speed:2.3,stay:14,walk:'rtSling',clip:'rtGive'})?'The birds are out · somebody is going after them':'The birds are out')
   },
   tick(q,dt){
    if(q.state!=='off')return;
    q.air+=dt;
    if(q.air>45&&!q.man){q.state='set';q.air=0;sound('pigeons',q.at)}
   }
  },
  // The player chooses the place. He carries it off, sets it down, and it plays until somebody fetches it
  radio:{
   use(q){drop(q);q.state='held';q.cool=0;T.radio.place(q);sound('radio_off',q.at,.6);say('Radio in hand · put it down where you want one of them')},
   // where it would stand now, and whether a soldier could come for it there: they keep to the street and the ground round the post
   place(q){
    const f=p.yaw,at=new Vector3(p.pos.x-Math.sin(f)*.75,p.pos.y,p.pos.z-Math.cos(f)*.75),h=physics?.raycast?.(at.clone().setY(at.y+1),new Vector3(0,-1,0),2.2);
    if(h)at.y=h.point.y;
    const n=g.nav?g.nav.nearest(at,1.2):u.navWhere(at.x,at.z)?at:null;
    const far=!n||Math.abs(n.y-at.y)>.7||!physics.lineOfSight(p.pos.clone().setY(p.pos.y+1),at.clone().setY(at.y+.4));
    return q.fit={at,n,no:at.distanceTo(q.site.pole)<7?'near':far?'far':''}
   },
   put(q){
    const {at,n,no}=T.radio.place(q);if(no)return;
    q.at.copy(at);q.foot=new Vector3(n.x,n.y,n.z);q.look=at.clone();q.state='down';q.t=AGAIN-1.5;q.cool=0;sound('radio_on',q.at)
   },
   tick(q,dt,s){
    if(q.state==='held'){
     q.at.copy(p.pos);if((q.cool-=dt)<=0){q.cool=.2;T.radio.place(q)}
     if(Math.hypot(p.pos.x-q.site.x,p.pos.z-q.site.z)>60){q.state='set';q.at.copy(q.shelf);say('Too far from the post · nobody will miss the radio here')}
     return
    }
    if(q.state==='down'){
     if((q.cool-=dt)<=0){q.cool=3.4;sound('radio_on',q.at);sound('vox_mumble',q.at,1.3,{pitch:1.3})}
     // he picks it up, and carries it back
     if(s==='here'&&q.job.t>2.2){q.state='back';q.air=0;sound('radio_off',q.at);return}
     if(!s&&again(q,dt)&&send(q,{stay:3,clip:'rtTake'}))say('Somebody has noticed that the radio is gone');
     return
    }
    if(q.state==='back'){
     q.air+=dt;if(!q.man||q.air>40){q.state='set';q.at.copy(q.shelf);q.t=0}
    }
   }
  },
  horn:{
   tick(q,dt,s){
    q.cool=Math.max(0,q.cool-dt);
    if(q.hit){
     q.hit=false;
     if(q.state==='set'&&q.calls<CALLS){
      q.state='off';q.blare=0;q.air=0;
      // the stone itself may already have turned one head: then it is him, not a second one
      const e=men(q).map(m=>m.e).find(e=>free(e)&&(e.curious||e.state==='investigate')&&e.stim.distanceTo(q.look)<8);
      send(q,{lure:true,stay:7,reach:45,pick:()=>e});say(q.man?'Horn on · one man is going to switch it off':'Horn on')
     }
    }
    if(q.state!=='off')return;
    q.air+=dt;if((q.blare-=dt)<=0){q.blare=1.1;sound('car_horn',q.look,1)}
    q.blink=q.air%.7<.35;
    if(s==='here')q.quiet=(q.quiet||0)+dt;
    if(q.quiet>1.4||q.air>28){q.state='set';q.quiet=0;q.blink=false;sound('lock_snap',q.look)}
   }
  },
  // By night the yard looks into the glare and sees nothing of the lane behind it. By day only the errand is left
  lamp:{
   use(q){q.state='off';q.t=0;sound('wheel_turn',q.at,.8);say(dark()?'The yard is blinded · one man will come to turn it back':'Lamp turned · one man will come to turn it back')},
   tick(q,dt,s){
    if(q.state==='off'){
     if(s==='here'&&q.job.t>1.6){q.state='set';sound('wheel_turn',q.at,.8)}
     else if(!s&&q.calls<CALLS&&(q.t+=dt)>(q.calls?AGAIN:14)){q.t=0;if(g.ai.alert==='calm')send(q,{stay:4,walk:'rtSling',clip:'rtTake'})}
    }
    q.site.screen?.(q.state==='off'&&dark())
   }
  },
  // Nobody has to touch anything: the hours are on the board, and the pot stands ready at the gate
  meal:{
   tick(q,dt,s){
    q.carry=s==='way'?q.man:null;
    if(s==='here')q.state='off';else if(s==='left'||s==='lost')q.state='set';
    if(s==='lost')q.lost=(q.lost||0)+1;
    if(q.man||!mealtime(g.city.weather?.hour??0)||g.ai.alert!=='calm'){if(!q.man)q.t=ROUND-14;return}
    if((q.t+=dt)>ROUND&&(q.lost||0)<CALLS){q.t=0;q.calls=0;if(send(q,{stay:14,speed:1.25,walk:'rtCarry',clip:'rtSmoke'})&&p.pos.distanceTo(q.site.pole)<45)say('Mealtime · one man is taking the pot to the checkpoint')}
   }
  },
  ring:{
   free:q=>!posts.state(q.id)?.muted,
   use(q){
    q.state='off';q.air=0;q.blare=0;q.t=0;
    say(send(q,{stay:18,clip:'rtPhone',reach:30})?'It is ringing · one man will answer':'It is ringing · nobody answers')
   },
   tick(q,dt,s){
    if(q.state!=='off')return;
    q.air+=dt;
    if(s==='way'&&(q.blare-=dt)<=0){q.blare=3;sound('phone_ring',q.site.box,1.1);sound('phone_ring',q.at,.12)}
    if(posts.state(q.id)?.muted)drop(q);          // the wire is cut while he talks
    if(!q.man||s==='left'||q.air>60)q.state='set'
   }
  },
  list:{
   use(q){q.state='off';q.t=0;sound('ui_page',q.at,.8);say('One car marked · somebody will walk over in a moment')},
   tick(q,dt,s){
    if(q.state!=='off')return;
    if(s==='left'){q.state='set';return}
    if(!s&&q.calls<CALLS&&(q.t+=dt)>(q.wait?AGAIN:15)){q.t=0;if(g.ai.alert==='calm'&&send(q,{stay:14,clip:'rtRead'})){q.wait=true;sound('vox_mumble',q.man.pos)}}
   }
  },
  barrel:{
   use(q){q.state='roll';q.run=0;q.v=1.1;q.blare=0;sound('impact_wood',q.at,.7);say('It is rolling')},
   tick(q,dt){
    if(q.state==='roll'){
     const l=q.at.distanceTo(q.end);q.v=Math.min(4.2,q.v+.55*dt);q.run=Math.min(l,q.run+q.v*dt);
     if((q.blare-=dt)<=0){q.blare=.42;sound('barrel_roll',q.at.clone().lerp(q.end,q.run/l),.5+q.v*.12)}
     if(q.run<l)return;
     q.state='spent';sound('impact_metal',q.end,1.4);send(q,{lure:true,stay:11});if(q.man)say('One man is going to see what that was')
    }
   }
  },
  // First it hides, then it brings somebody: whoever dawdles in the lane meets him there
  smoke:{
   use(q){q.state='off';q.air=0;sound('molotov_smash',q.at,.25);say('The leaves have caught · the smoke will hide the gap for a while')},
   tick(q,dt,s){
    if(q.state==='off'){
     q.air+=dt;q.site.screen?.(q.air>2.5&&q.air<33);
     if(q.air>17&&!q.calls&&g.ai.alert==='calm'&&send(q,{lure:true,stay:6}))say('Somebody is coming to stamp it out','warn');
     if(q.air>36||s==='here'&&q.air>33){q.state='spent';q.site.screen?.(false)}
    }
   }
  },
  // Only a man who sits there falls for it: the others are relieved by the officer, not by a clock
  clock:{
   free:q=>!!sitter(q),
   use(q){
    const m=sitter(q);q.state='off';q.t=0;sound('wheel_turn',q.at,.6);sound('relay',q.at);
    if(m){m.nap=true;q.calls++;q.nap=m;say('One man thinks his watch is over','good')}
   },
   tick(q,dt){
    const m=q.nap;if(!m)return;
    q.t+=dt;
    if(!m.nap||!free(m.e)||!calm(m.e)||q.t>150){m.nap=false;q.nap=null;q.state='spent'}
   }
  },
  mail:{
   use(q){
    q.state='off';sound('lock_snap',q.at,.6);
    say(send(q,{stay:18,clip:'rtRead',pick:()=>sitter(q)?.e})?'Flag up · one man is going for his letter':'Flag up')
   },
   tick(q,dt,s){
    if(q.state!=='off')return;
    if(s==='here'||s==='left')q.state='set';else if(!s&&again(q,dt))send(q,{stay:18,clip:'rtRead'})
   }
  }
 };
 // the one who sits with nothing to do: at a yard by night the first of them sleeps already
 const sitter=q=>men(q).find(m=>m.a?.seat&&m.now===m.own&&!m.nap&&ready(m.e)&&m.e.duty)||null;

 bus.on('reset',()=>{
  for(const q of list){
   if(q.nap)q.nap.nap=false;q.job?.stop();
   Object.assign(q,{state:'set',man:null,job:null,nap:null,carry:null,t:q.kind==='meal'?ROUND-14:0,calls:0,cool:0,side:0,air:0,run:0,lost:0,quiet:0,blare:0,hit:false,gone:false,wait:false,blink:false});
   q.site.screen?.(false);
   if(q.kind==='radio'){q.at.copy(q.shelf);q.foot=q.wall;q.look=null}
   const text=TEXT[q.kind],t=T[q.kind];
   const can=()=>on()&&p.mode==='walk'&&p.grounded&&!p.handsBusy&&!taken(q);
   if(q.kind==='horn')p.addInteractable({id:'post-'+q.id,kind:'outpost',once:false,pos:q.at,radius:2.4,deny:'Alarm on · a stone would set it off',enabled:()=>can()&&q.state==='set'&&q.calls<CALLS});
   if(!text)continue;
   const pos=q.kind==='fuse'?q.at.clone().setY(q.at.y-1):q.kind==='cans'?q.at.clone().setY(q.at.y-.7):q.kind==='radio'?q.prompt=new Vector3():q.at.clone();
   if(q.kind==='radio')q.prompt.copy(q.at).setY(q.at.y-.5);
   p.addInteractable({id:'post-'+q.id,kind:'outpost',once:false,pos,radius:q.kind==='fuse'?1.7:q.kind==='cans'?1.8:2,hold:q.kind==='fuse'?.5:.8,text,
    enabled:()=>can()&&(q.state==='set'||q.kind==='radio'&&q.state==='down')&&(q.kind==='fuse'||q.kind==='cans'||q.calls<CALLS&&(!q.man||q.kind==='radio'))&&(!t.free||t.free(q)),
    onUse:()=>t.use(q)});
   // the way out of his hands comes after everything else he could do here
   if(q.kind==='radio')for(const [no,id,o] of [['','put-',{text:'Put the radio down · one man will come for it',onUse:()=>t.put(q)}],['near','near-',{deny:'Too close to the post for the radio'}],['far','far-',{deny:'No soldier would come here for the radio · try beside the street'}]])
    p.addInteractable({id:'post-'+id+q.id,kind:'outpost',once:false,pos:p.pos,radius:9,blind:true,low:true,...o,enabled:()=>can()&&q.state==='held'&&q.fit?.no===no})
  }
 });
 bus.on('impact',({point})=>{
  if(!point||!on())return;
  for(const q of list){
   if(q.kind==='cans'&&point.distanceToSquared(q.at)<1.1**2)rattle(q);
   if(q.kind==='horn'&&!taken(q)&&onCar(q.car,point))q.hit=true
  }
 });
 function onCar(c,a){
  const x=a.x-c.x,z=a.z-c.z,s=Math.sin(c.yaw),k=Math.cos(c.yaw);
  return Math.abs(x*k-z*s)<1.8&&Math.abs(x*s+z*k)<4.1&&a.y>c.y-.2&&a.y<c.y+3
 }
 function clear(q){
  if(q.state==='set'&&!q.man&&!q.nap)return;
  if(q.nap){q.nap.nap=false;q.nap=null}
  drop(q);q.state='set';q.carry=null;q.blink=false;q.site.screen?.(false);if(q.shelf)q.at.copy(q.shelf)
 }
 return {list,rattle:id=>rattle(byId(id)),
  // for the tests
  use:id=>T[byId(id).kind].use(byId(id)),put:id=>T.radio.put(byId(id)),
  update(dt){
   if(!(dt>0)||g.state!=='playing')return;
   for(const q of list){
    const t=taken(q);
    if(t)clear(q);
    else if(on()&&T[q.kind]&&Math.hypot(p.pos.x-q.site.x,p.pos.z-q.site.z)<90)T[q.kind].tick(q,dt,q.kind==='fuse'?null:follow(q,dt));
    else if(q.state==='held'){q.state='set';q.at.copy(q.shelf)}
    if(q.kind==='radio'&&q.prompt)q.prompt.copy(q.at).setY(q.at.y-(q.state==='set'?.5:.6));
    art?.(q,t,dt)
   }
  }}
}
