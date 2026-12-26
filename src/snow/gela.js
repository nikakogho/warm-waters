// A hurt man in the snow who is carried down on the player's back (skis only). He sits and waits, talks when it goes well, falls silent when it does not.
//   const G=createRider(ctx,ski,{pos,yaw,home:{pos,yaw},lines:GELA,onDone,onLost}); G.offer() after every reset, G.update(dt) each frame, G.knock(a,why)
// state: 'waits' | 'rides' | 'home'. step 0 talks, 1 shaken, 2 fading, 3 silent (only breath). Numbers: MAN in player/ski-tune.js.
import {MAN as K} from '../player/ski-tune.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v;
// docs/missions/two-cups-and-vera-script.md, section 4. [speaker, text, seconds]; `new` lines are not in the script yet
export const GELA={name:'Gela',found:[['Gela','Is the bar open?',2.6]],take:[['Gela','Nine. There are nine down there. I am the tenth, I don\'t count, I left.',5.2]],lifted:[['Gela','I should warn you, I had a big breakfast. On Tuesday.',4]],
 smooth:[[['Gela','My wife says I drive too fast. I would like her to see this.',4.4]],[['Gela','Left is Kobi. Right is a hole. I would take left.',4]],[['Gela','Do you know any songs? No. Nobody ever does when you need them.',4.8]],[['Gela','What did you do before pipes?',2.8],['Tako','I came forty-first.',2.2],['Gela','In what?',1.8],['Tako','In stopping.',2.2]]],
 knock:[[['Gela','Mm.',1.6]],[['Gela','That one I felt.',2.4]]],fading:[[['Gela','I\'m just closing one eye.',3]],[['Gela','Tell me something. Anything. What do you do?',3.6],['Tako','Pipes. Talk to me about pipes.',2.8],['Gela','I know nothing about pipes.',2.8],['Tako','Good. Ask me.',2.4]]],
 silent:[[null,'(He has stopped talking. Slow, shallow breathing.)',4]],back:[['Gela','...You were saying. Pipes.',3.4]],strike:[['Tako','Gela. Gela. Breathe.',2.6]],lost:[[null,'(No breathing.)',3]], // `silent`, `strike` and `lost` are new
 down:[['Gela','You can put me down now. No? All right.',3.8]]};
export function createRider(ctx,ski,{pos,yaw=0,home,lines=GELA,onDone,onLost}){const{THREE,bus}=ctx,P=ctx.player,V=()=>new THREE.Vector3(),q=[],a=V();
 let actor=null,hurt=0,step=0,since=0,calm=0,gap=0,strikes=0,said={},talk=0,breath=0,lift=0,sayT=0,near=false,bye=false;
 const say=(L,cut)=>{if(!L)return;if(cut){q.length=0;sayT=Math.min(sayT,.12)}q.push(...L)},once=(k,L,cut)=>{if(said[k])return false;said[k]=1;say(L,cut);return true};
 const S={state:'waits',lines,get step(){return step},get hurt(){return hurt},get strikes(){return strikes},get riding(){return S.state==='rides'},get lifting(){return lift},get busy(){return q.length>0||sayT>0},get actor(){return actor},log:[],
  reset(){S.state='waits';hurt=0;step=0;since=calm=gap=strikes=talk=breath=lift=sayT=0;said={};q.length=0;S.log.length=0;near=bye=false;ski.man=null;ski.B.in.man=0;if(actor?.gone||!ctx.actors.list.has(actor))actor=null;if(!actor){actor=ctx.actors.spawn('civilian',{look:'gela',seat:.02});actor.rig.broken=true;actor.play('sit')}seat(pos,yaw)},
  offer(){P.addInteractable({kind:'gela',id:'take',pos:pos.clone(),radius:3,blind:true,once:false,hold:.7,text:'Take him on your back',enabled:()=>S.state==='waits'&&P.speed<2.2&&(P.mode==='ski'||P.mode==='walk'),onUse:S.take});
   P.addInteractable({kind:'gela',id:'put',pos:home.pos.clone(),radius:6,blind:true,once:false,hold:.7,text:'Set him down',enabled:()=>S.state==='rides'&&P.speed<2.2&&P.mode==='ski'&&!ski.fall,onUse:S.put})},
  take(){if(S.state!=='waits')return false;if(P.mode!=='ski'){ctx.ui?.toast?.('Put your skis on first','warn');return false}S.state='rides';ski.man=S;ski.B.in.man=1;lift=1;said.found=1;q.length=0;say(said.take?[]:lines.take,true);said.take=1;say(said.lifted?[]:lines.lifted);said.lifted=1;talk=9;calm=9;ski.laden(true);bus.emit('rider',{kind:'take'});return true},
  put(){if(S.state!=='rides')return false;S.state='home';ski.man=null;ski.B.in.man=0;lift=1;ski.laden(false);seat(home.pos,home.yaw);bus.emit('rider',{kind:'home',hurt});onDone?.(S);return true},
  // a: 0..1. One knock costs at most one step, and there is time to breathe between two of them. True if it counted
  knock(a,why=''){if(S.state!=='rides'||a<=0||gap>0)return false;calm=0;gap=K.gap;
   if(step===3){if(since<K.settle||a<K.rough)return false;strikes++;S.log.push('strike '+why);if(strikes>=K.strikes){S.state='lost';ski.man=null;ski.B.in.man=0;ski.laden(false);say(lines.lost,true);bus.emit('rider',{kind:'lost',why});onLost?.(S);return true}say(lines.strike,true);breath=.9;bus.emit('rider',{kind:'strike',why});return true}
   const s0=step;hurt=Math.min(K.cap[step],hurt+a);S.log.push(why+' '+hurt.toFixed(2));set();if(step===s0&&step<2&&a>.05)say(lines.knock[a>.16?1:0],true);talk=Math.max(talk,6);return true},
  // steady roughness, per second
  wear(k,dt){if(S.state!=='rides'||step===3)return;calm=0;hurt=Math.min(K.cap[step],hurt+k*dt);set()},
  update(dt){if(sayT>0)sayT-=dt;if(sayT<=0&&q.length){const[w,t,s]=q.shift();sayT=s+.35;ctx.ui.subtitle?.(w,t,s+.3);bus.emit('dialogue',{speaker:w||'',text:t,seconds:s,channel:'live'});S.log.push('says '+t)}
   lift=Math.max(0,lift-dt/.9);if(!P.alive)return;
   if(S.state==='waits'){const d=pos.distanceTo(P.pos);if(d<14)once('found',lines.found);actor.aimAt(d<16?a.copy(P.pos).setY(P.pos.y+1.5):null);return}
   if(S.state==='home'){actor.aimAt(a.copy(P.pos).setY(P.pos.y+1.5));return}
   if(S.state!=='rides')return;gap-=dt;since+=dt;calm+=dt;
   if(calm>K.calm){hurt=Math.max(0,hurt-(P.speed>2.5?K.mend:K.rest)*dt);if(strikes&&calm>K.again){strikes=0}set()}
   const d=home.pos.distanceTo(P.pos);if(!bye&&d<30&&step<3){bye=true;say(lines.down,true)}
   talk-=dt;if(talk<=0&&!S.busy&&!bye&&step<2&&calm>3){const i=lines.smooth.findIndex((_,i)=>!said['s'+i]);if(i>=0&&step===0){once('s'+i,lines.smooth[i]);talk=9+Math.random()*4}else talk=4}
   // breathing tells how he is: quiet talkers breathe unheard, a silent man is all breath
   breath-=dt;if(breath<=0){breath=[4.4,3.2,2.5,3.3][step];ski.breathe(step,strikes)}}};
 function set(){const T=K.steps,s=hurt>=T[2]?3:hurt>=T[1]?2:hurt>=T[0]?1:0,was=step;if(s===was)return;if(s<was&&hurt>T[was-1]-.10)return; // he comes round a little later than he went
  step=s;since=0;S.log.push('step '+s);bus.emit('rider',{kind:'step',step:s,was});if(s>was){if(s===1)say(lines.knock[1],true);if(s===2){say(lines.fading[said.f1?1:0],true);if(!said.f1){said.f1=1;say(lines.fading[1])}}if(s===3)say(lines.silent,true)}else if(was===3){strikes=0;say(lines.back,true)}}
 function seat(p,y){actor.root.position.copy(p);actor.root.rotation.y=y;actor.rig.snap=true;actor.posed=false}
 // seen while he sits; on the back only his arms are drawn (player/ski-view.js)
 S.show=()=>{if(actor)actor.root.visible=S.state==='waits'||S.state==='home'||(S.state==='rides'&&lift>.62)};
 S.crash=(d)=>{hurt=d;set()};return S}
