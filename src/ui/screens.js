import {fatalHit,missed} from './fatal-hit.js';
// Full-screen states: loading, menu, missions (only when there is a choice), difficulty, settings, controls, credits, pause, papers, death, results.
import {trackTripConduct} from '../city/conduct.js';
import {launch} from '../core/launch.js';
import {replayRoute,replayExit,isHostedReplay} from '../core/replay-route.js';
import {latestReplay,replaySave} from '../core/replay-storage.js';
import {nextTrip,tripName,tripLabel,returnTrip,trips,fieldTrip,departureURL} from '../city/trips.js';
import {citySave,openCampaign,exitCampaign} from './campaign.js';
import {kept,swap} from '../city/campaign-shelf.js';
import {siteDossiers} from './dossiers.js';
import {gearPanel,gearCount} from './gear.js';
import {fieldGuide} from './guide.js';
import{h,ka}from'./dom.js';import{QUALITIES}from'./settings.js';import{DIFFICULTY}from'../core/difficulty.js';import{lettering,facadeHead,poster,domesArt}from'./ornament.js';import{FLAGS,createResults}from'../story/results.js';import{visible,missionOf,textOf}from'../missions/index.js';
const DIFF=[
 ['story','Story','ამბავი','Soldiers are slower to notice you and shoot worse. You recover quickly. For the walk, and the company.'],
 ['rebel','Rebel','მეამბოხე','The intended balance. Soldiers call for help, and one alarm brings trucks from the embankment.'],
 ['partisan','Partisan','პარტიზანი','Sharp eyes, hard hits, slow recovery, and twice the reinforcements. Go quietly.']];
const SKI_KEYS=[['Skis: on, off','V'],['Skis: pole, tuck','W'],['Skis: carve','A D'],['Skis: plough','S'],['Skis: hard stop','S with A or D'],['Skis: jump (hold: higher)','Space'],['In the air: tricks (hold)','Space again'],['Flip forwards, back','Space with W or S'],['Spin','Space with A or D'],['Grab','Space with a mouse button'],['Skis: skate','Left Shift with W']];
const KEYS=[['Move','W A S D'],['Look','Mouse'],['Fire','Left mouse'],['Aim','Right mouse (hold)'],['Reload','R'],['Sprint','Left Shift'],['Crouch','C or Ctrl'],['Jump, climb','Space'],
 ['Interact, enter or exit vehicle','E'],['Drive, steer and reverse','W A S D'],['Handbrake','Space'],['Horn while driving','H'],['Automatic lights or blackout','L'],['Cut or restart engine','X'],['Scout gun or driver seat','C'],['Wingsuit at striped rail (hold)','E'],['Wingsuit in a long clear fall','E'],['Open parachute on a high fall or glide','Space'],['Carry a body (hold)','E'],['Take down, slash, fight for his rifle','F'],['Binoculars','B'],['Heal on foot','H'],['Throw rock (hold to aim)','T'],['Grenade (hold to aim)','G'],['Place a trap (hold)','X'],['Set off mines','Z'],['Torch, where you carry one','L'],['Weapons','1 2 3 4 5'],['Holster or draw in the city','0'],['Demand surrender or question','Y'],['Release a prisoner','U'],['Take, put on or take off a uniform','Hold K'],['Next weapon','Q or wheel'],['Map','M'],['Campaign character sheet','I'],['Objectives','Tab'],['Skip a scene','Enter'],['Pause','Esc or P']];
const DISTRICTS={
 baths:['Abanotubani','აბანოთუბანი'],
 stairs:['Sololaki','სოლოლაკი'],
 rustaveli:['Rustaveli','რუსთაველი'],
 mast:['Mtatsminda','მთაწმინდა']
};
const mmss=t=>{t=Math.max(0,Math.round(t||0));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
export function createScreens(ctx,root,store,story){
 const el=h('div',{class:'screens'});root.append(el);
 const title=(story.title?.en||story.title||'WARM WATER').toUpperCase(),titleGe=story.title?.ka||story.titleGe||'თბილი წყალი';
 const query=new URLSearchParams(location.search),legacy=query.get('legacy')==='1';
 const replay=missionOf(ctx.replayId||query.get('replay')),survey=query.get('survey')==='1';
 const hosted=replay&&isHostedReplay(replay.id,survey);
 let replaySurvey=replay?survey:true;
 const D=()=>hosted?textOf(replay):ctx.story?.data&&Object.keys(ctx.story.data).length?ctx.story.data:story;
 let cur=null,name=null,base=null,timers=[];
 const click=(n='ui_click')=>ctx.audio?.play?.(n);
 const btn=(en,ge,fn,c='')=>h('button',{type:'button',class:'item '+c,onclick:e=>{click(c==='back'?'ui_back':c==='primary'?'ui_confirm':'ui_click');fn(e)}},h('span',{class:'en'},en),ge&&ka(ge));
 const facade=(cls,...kids)=>h('section',{class:'facade '+cls},h('div',{class:'head',html:facadeHead()}),h('div',{class:'body'},...kids));
 const heading=(en,ge)=>h('header',{class:'heading'},ka(ge),h('h2',{},en));
 const logo=()=>h('h1',{class:'logo','aria-label':`${title}, ${titleGe}`},
  h('span',{class:'ge',html:lettering(titleGe,{ascent:50,descent:42,lang:'ka'})||titleGe}),h('span',{class:'lat',html:lettering(title)||title}));
 const kbd=t=>h('span',{class:'keys'},t.split(/( or |, | \(hold\))/).map(p=>!p||/^( or |, | \(hold\))$/.test(p)?p:/mouse|wheel/i.test(p)?h('kbd',{},p):p.includes(' ')&&p!=='Left Shift'?p.split(' ').map(k=>h('kbd',{},k)):h('kbd',{},p)));
 // the mission chosen on the way to the difficulty screen; null = the current one
 let campaign=false,fullCity=true,picked=null;const chosen=()=>missionOf(picked)||replay||ctx.mission,choose=()=>visible().length>1?show('missions'):show('difficulty');
 let dossierParent;
 const dossierLink=()=>!replay&&ctx.world?.uptown?.survey&&ctx.city&&btn('Base & prison dossiers','საქმეები',()=>{
  dossierParent=name;show('dossiers')
 },'dossier-link');
 const back=()=>show(name==='dossiers'?dossierParent:campaign&&name==='difficulty'?'layout':base);
 const backBtn=()=>btn('Back','უკან',back,'back');
 // A new map must be selected before the world modules initialize. Never
 // ask a hosted chapter's underlying Stairs instance to restart itself.
 function navigate(url){
  if(ctx.recorder?.busy){ctx.ui?.toast?.('Wait for the recording to finish saving','warn');return}
  ctx.input.clear?.();
  location.replace(url)
 }
 function start(id,skip){
  store.save({lastDifficulty:id});
  if(campaign){ctx.input.clear?.();return openCampaign({mission:'baths',difficulty:id,survey:fullCity},true)}
  if(!legacy&&(picked||replay))return navigate(replayRoute(location.href,chosen().id,id,{survey:skip?survey:replaySurvey,skipIntro:!!skip}));
  ctx.input.clear?.();ctx.startMission(id,skip?{skipIntro:true}:{mission:picked})
 }
 const resumeReplay=s=>navigate(replayRoute(location.href,s.mission,s.difficulty,{survey:s.survey,continueRun:true}));
 // Second press confirms, so nobody loses a run to a stray click.
 const confirmBtn=(en,ge,ask,fn)=>{let armed=0;const b=btn(en,ge,()=>{if(armed){clearTimeout(armed);armed=0;return fn()}b.firstChild.textContent=ask;b.classList.add('armed');armed=setTimeout(()=>{armed=0;b.firstChild.textContent=en;b.classList.remove('armed')},3000)});return b};
 const CP=()=>ctx.story?.checkpoint,R=()=>ctx.story?.results,diffName=id=>DIFF.find(d=>d[0]===id)?.[1]||'Rebel';
 const load=s=>{ctx.input.clear?.();ctx.startMission(s.difficulty,{from:s})};
 let preview;
 const records=()=>name==='difficulty'&&preview||R();
 const goals=(fresh=[],full=true)=>h('ul',{class:'goals'+(full?'':' short')},(records()?.goals(chosen().id)||[]).map(g=>{const on=records()?.goal(g.id,chosen().id),nu=fresh.includes(g.id);return h('li',{class:(on?'got':'')+(nu?' new':'')},h('i',{role:'img','aria-label':on?'Done':'Not done',html:'<svg viewBox="0 0 12 12"><path d="M2.2 6.4 4.9 9 9.8 3.2"/></svg>'}),h('span',{},g.name,nu&&h('em',{},'New'),full&&h('small',{},g.text)))}));
 const bestLine=id=>{const b=records()?.best(id,chosen().id);return!!b&&h('span',{class:'best'},h('b',{},`Best rank ${b.rank}, best time ${mmss(b.time)}`),FLAGS.filter(([f])=>b[f]).map(([,t])=>h('span',{},t)))};
 const inCity=()=>!replay&&!!ctx.city;
 const trip=!replay&&(ctx.operationId||launch?.trip);
 if(trip)trackTripConduct(ctx);
 let recorded=false;
 function recordTrip(won){
  if(!trip||recorded)return true;
  try{recorded=returnTrip(trip,won,localStorage,ctx.stats?.conduct)}catch{}
  if(!recorded)ctx.ui?.toast?.('Could not save the return to Tbilisi','warn');
  return recorded
 }
 function backToCity(){
  if(ctx.recorder?.busy){ctx.ui?.toast?.('Wait for the recording to finish saving','warn');return}
  if(!recordTrip(ctx.state==='complete'))return;
  const save=citySave();if(!save)return;
  if(ctx.operationHost?.leave(save))return;
  const url=new URL(location.href);url.searchParams.delete('trip');url.searchParams.delete('stage');
  url.searchParams.set('city','1');url.searchParams.set('mission',save.mission);
  if(save.survey)url.searchParams.set('survey','1');else url.searchParams.delete('survey');
  url.searchParams.set('auto','1');url.searchParams.set('diff',save.difficulty);
  location.replace(url)
 }
 const returnButton=()=>btn('Return to city','ქალაქში დაბრუნება',backToCity,'primary');
 // Only the campaign result returns automatically. Opening credits cancels this
 // screen's timers through show(). Give the player time to read the full ledger.
 const finishTrip=()=>{
  const leave=returnButton();
  if(!recorded)return leave;
  let remaining=10;
  const review=btn('Read results',null,()=>{clearInterval(timer);leave.firstChild.textContent='Return to city';review.remove();leave.focus()});
  const paint=()=>leave.firstChild.textContent=ctx.recorder?.busy?'Saving recording…':'Return to city · '+remaining+'s';
  const timer=setInterval(()=>{
   if(ctx.recorder?.busy){paint();return}
   if(--remaining===0){clearInterval(timer);backToCity();return}
   paint()
  },1000);
  timers.push(timer);paint();
  return [leave,review]
 };
 const toMenu=()=>{if(replay)return navigate(replayExit(location.href));if(inCity())return exitCampaign();ctx.reset();ctx.setState('menu')};
 const retryCity=()=>{ctx.city.reloading=true;openCampaign(citySave()||{mission:'baths',difficulty:ctx.difficultyId})};
 const layoutBtn=()=>{
  const b=confirmBtn(ctx.world.uptown.survey?'Compact city':'Full-scale streets','თბილისი','Travel to Betlemi? Press again',()=>{
   const why=ctx.city.changeLayout();
   if(why)b.firstChild.textContent=why
  });
  return b
 };
 const saveBtn=()=>{
  let timeout;
  const b=btn('Save campaign','შენახვა',()=>{
   const saved=ctx.city.save();
   b.firstChild.textContent=saved?'Campaign saved':'Cannot save here';
   if(!saved)b.firstChild.append(h('small',{},ctx.city.occupation?.wanted||ctx.city.life.alerted?'Break contact and wait for the search to end.':'Find a quiet place on foot.'));
   clearTimeout(timeout);timers.push(timeout=setTimeout(()=>{b.firstChild.textContent='Save campaign'},3500))
  });
  b.firstChild.setAttribute('role','status');return b;
 };
 function cityOrders(){
  const c=ctx.city,r=c.progression,t=c.target(),story=c.chapters.locations[0]||(ctx.mission.id==='baths'?c.meetup:null);
  const answer=c.dailyAnswer?.read().answer;
  const lead=c.secondKey?.lead;
  return h('aside',{class:'orders'},h('h3',{},'Across the city'),
   answer&&h('p',{},'Checkpoint · '+answer+' until midnight'),
   h('p',{},t?.label||'Explore the city.'),
   story&&story.x!==t?.x&&h('p',{},'Next story stop · '+story.label),
   h('p',{},'I   Fieldbook   ·   Level '+r.level+'   ·   ₾'+r.cash),
   h('p',{},lead?'M   Story & jobs · '+lead:'M   Street index   ·   ↑ ↓ Browse'),
   h('p',{},'Enter to pin a stop. Backspace clears it.'))
 }
 const newCity=()=>{picked='baths';campaign=true;fullCity=true;show('layout')};
 const chapter=s=>!s.checkpoint?.story?.roaming?missionOf(s.mission).title:
  s.mission==='baths'?'Betlemi rendezvous':nextTrip(s.chapters)?tripName(nextTrip(s.chapters)):s.jobs?.bits!==15?'Roll call':s.home?.phase===5?'Free roam':'Homecoming';
 const keptButton=()=>{const s=kept();return !!s&&!!missionOf(s.mission)&&confirmBtn('Earlier campaign','ადრინდელი',chapter(s)+' · Swap? Press again',()=>{if(swap())show('menu')})};
 const campaignButtons=s=>s?[
  btn(['Continue campaign',h('small',{},chapter(s)+' · '+diffName(s.difficulty)+(s.survey?' · Full-scale':' · Compact'))],'გაგრძელება',()=>{
   const t=fieldTrip(s);
   if(t)return location.replace(departureURL(location.href,t.id,s.difficulty));
   openCampaign(s)
  },'primary'),
  confirmBtn('New campaign','დაწყება','Start over? This one is kept',newCity),keptButton()
 ]:[btn(['New campaign',h('small',{},'Old Tbilisi to Mtatsminda')],'დაწყება',newCity,'primary'),keptButton()];
 const quitBtn=label=>!!window.desktop?.quit&&confirmBtn(label,'გასვლა','Quit? Press again',()=>window.desktop.quit());
 function beginCampaign(film){
  ctx.city.opening=false;
  ctx.input.clear?.();
  if(film)ctx.input.lock();
  ctx.setState(film?'intro':'playing')
 }
 const replayOpening=()=>replay&&(ctx.replayOpening||ctx.city?.replayOpening);
 const beginReplay=film=>{
  ctx.replayOpening=false;
  if(ctx.city)ctx.city.replayOpening=false;
  ctx.input.clear?.();
  if(film)ctx.input.lock();
  ctx.setState(film?'intro':'playing')
 };
 const resume=()=>{
  if(replayOpening())return beginReplay(true);
  if(!replay&&ctx.city?.opening)return beginCampaign(true);
  ctx.input.clear?.();ctx.setState('playing')
 };
 const slider=(label,key,min,max,step,fmt)=>{const out=h('output',{},fmt(ctx.settings[key])),id='set-'+key;
  const i=h('input',{type:'range',id,min,max,step,value:ctx.settings[key]});const fill=()=>i.style.setProperty('--f',(i.value-min)/(max-min));
  i.addEventListener('input',()=>{store.set(key,+i.value);out.textContent=fmt(+i.value);fill()});fill();
  return h('div',{class:'row'},h('label',{for:id},label),i,out)};
 const ON=[[true,'On'],[false,'Off']];
 const choice=(label,key,opts=ON,val=ctx.settings[key],put=v=>store.set(key,v))=>h('div',{class:'row pick',role:'radiogroup','aria-label':label},h('span',{},label),h('div',{class:'seg'},opts.map(([v,t])=>{const i=h('input',{type:'radio',name:'set-'+key,value:String(v),checked:val===v,onchange:()=>{click();put(v)}});return h('label',{},i,h('span',{},t))})));
 function briefing(){
  const m=textOf(chosen()).mission;
  if(campaign||!m.routeTitle)return h('aside',{class:'dateline brief'},h('p',{class:'tag'},m.brief||''));
  return h('aside',{class:'dateline brief','aria-label':m.routeTitle},
   h('h3',{},m.name,' · ',m.routeTitle),
   h('ul',{style:'display:grid;gap:.5rem;margin-top:.6rem'},m.routes.map(route=>
    h('li',{style:'display:flex;gap:.65rem'},h('b',{style:'color:var(--saffron)','aria-hidden':'true'},'◆'),route))))
 }
 const S={
  loading:()=>{const bar=h('i'),msg=h('p',{class:'msg',role:'status'},'Loading'),tip=h('p',{class:'tip'});const q=new URLSearchParams(location.search);
   const arrival=!replay&&q.get('city')==='1'&&q.get('cityNew')!=='1'&&citySave()?.chapters?.pending;
   const stop=trips.find(t=>t.id===(trip||arrival));
   const info=stop&&textOf(missionOf(stop.id)).mission;
   const chapter=replay?textOf(replay):ctx.mission&&textOf(ctx.mission);
   const tips=stop?[trip?info.brief:tripLabel(stop,q.get('survey')==='1')]:chapter?.loadingTips?.length?chapter.loadingTips:story.loadingTips||[];let n=Math.floor(Math.random()*tips.length);const next=()=>{tip.textContent=tips[n++%tips.length]||''};next();timers.push(setInterval(next,7000));
   const e=h('div',{class:'screen loading'},h('div',{class:'art',html:poster()}),h('div',{class:'plate'},stop?[
    ka(stop.ka),h('h2',{},trip?tripName(stop):'Back in Tbilisi'),
    h('p',{},trip?info.time+'  ·  '+info.place:tripName(stop)+' complete')
   ]:logo(),h('div',{class:'bar',role:'progressbar','aria-label':'Loading'},bar),msg,tip));e.bar=bar;e.msg=msg;return e},
  menu:()=>{
   const recent=!replay&&!legacy&&latestReplay(),s=recent||(!replay&&CP()?.latest()),city=!replay&&citySave();
   if(!replay)replaySurvey=city?!!city.survey:true;
   return h('div',{class:'screen left'},facade('',logo(),h('nav',{class:'items scroll','aria-label':'Main menu'},!replay&&campaignButtons(city),
     !!s&&btn(['Continue mission',h('small',{},`${missionOf(s.mission).title} \u00b7 ${diffName(s.difficulty)} \u00b7 ${recent?s.survey?'Full-scale':'Compact':'Legacy'} \u00b7 ${mmss(s.story?.time??0)}`)],'გაგრძელება',()=>recent?resumeReplay(recent):load(s),'replay'),btn('Start the mission','მისიები',choose,s?'':'replay'),btn('Settings','პარამეტრები',()=>show('settings')),btn('Controls','მართვა',()=>show('controls')),btn('Credits','ავტორები',()=>show('credits')),quitBtn('Quit')),h('div',{class:'domes',html:domesArt()})),
    h('aside',{class:'dateline'},h('p',{class:'when'},D().mission?.time||'05:40'),h('p',{class:'where'},D().mission?.place||'Abanotubani, Tbilisi'),h('p',{class:'tag'},D().tagline||'')))},
  missions:()=>h('div',{class:'screen left'},facade('wide',heading('Choose a mission','მისია'),h('div',{class:'cards scroll'},visible().map(m=>h('button',{type:'button',class:'card','data-focus':m===chosen(),onclick:()=>{click();picked=m.id;show('difficulty')}},h('span',{class:'en'},m.title),m.ka&&ka(m.ka),h('span',{class:'desc'},textOf(m).mission.brief||'')))),backBtn())),
  layout:()=>h('div',{class:'screen left'},facade('wide',heading('Choose your city','თბილისი'),
   h('div',{class:'cards'},[
    [true,'Full-scale streets','დიდი ქალაქი','Drive the avenue to Vera Park. Slip into the hotel, ride the funicular and climb the tower in one continuous city. Uses more memory.'],
    [false,'Compact city','პატარა ქალაქი','Shorter trips between story stops. Several missions open in separate areas. Lower memory use.']
   ].map(([full,title,ge,desc])=>h('button',{type:'button',class:'card','data-focus':full===fullCity,onclick:()=>{click();fullCity=full;show('difficulty')}},
    h('span',{class:'en'},title),ka(ge),h('span',{class:'desc'},desc)))),backBtn()),
   h('aside',{class:'orders'},h('h3',{},'One campaign'),h('p',{},'Both routes start at the baths. Switch layouts from Pause while free roaming. You keep your progress and return to Betlemi.'))),
  difficulty:()=>{
   // Moving to this page can put Story under a stationary pointer. Only
   // deliberate mouse motion changes which card Enter will activate.
   const point=e=>{
    if(e.pointerType==='mouse'&&(e.movementX||e.movementY)&&document.activeElement!==e.currentTarget)
     e.currentTarget.focus({preventScroll:true})
   };
   const last=store.lastDifficulty||'rebel',id=chosen().id;
   const remote=!campaign&&!legacy&&isHostedReplay(id,replaySurvey);
   preview=!campaign&&!legacy&&!remote?createResults(ctx,{replayId:id,survey:replaySurvey}):null;
   const switchMap=v=>{
    replaySurvey=v;show('difficulty');
    cur.querySelector('[name=set-replay-map]:checked')?.focus()
   };
   return h('div',{class:'screen left'},facade('wide',heading(campaign?(fullCity?'Full-scale streets':'Compact city'):'Choose difficulty','სირთულე'),!campaign&&!legacy&&chosen().id!=='winter'&&choice('Replay map','replay-map',[[true,'Full-scale'],[false,'Compact']],replaySurvey,switchMap),h('div',{class:'cards scroll'},DIFF.map(([id,en,ge,d])=>h('button',{type:'button',class:'card difficulty','data-focus':id===last,onpointermove:point,onclick:()=>{click();store.lastDifficulty=id;start(id)}},h('span',{class:'en'},DIFFICULTY[id]?.label||en),ka(ge),h('span',{class:'desc'},DIFFICULTY[id]?.blurb||d),!campaign&&!remote&&bestLine(id)))),backBtn()),
    campaign?h('aside',{class:'orders'},h('h3',{},'Old Tbilisi'),h('p',{},'Start at the baths. Follow the contacts across town on foot, by car or by Metro. M opens the map. I opens your character sheet. Follow the gold star for the next story lead.')):remote?h('aside',{class:'orders'},h('h3',{},chosen().title),h('p',{},'Follow the story marker in the city. This replay has a separate save.')):h('aside',{class:'orders'},h('h3',{},'Replay goals'),goals()),
    briefing())},
  settings:()=>{const pc=v=>Math.round(v*100)+'%';return h('div',{class:'screen left'},facade('ledger',heading('Settings','პარამეტრები'),h('div',{class:'form'},
    h('section',{},h('h3',{},'Picture'),choice('Graphics','quality',QUALITIES),slider('Render scale','renderScale',.5,1,.05,pc),slider('Field of view','fov',60,100,1,v=>v+'°'),
     choice('Full screen','fullscreen',ON,store.fullscreen,v=>store.setFullscreen(v)),choice('Show frame rate','showFps')),
    h('section',{},h('h3',{},'Play and sound'),slider('Mouse sensitivity','sensitivity',.2,3,.05,v=>v.toFixed(2)),choice('Invert vertical look','invertY'),choice('Camera sway','headBob'),choice('Hold F in a struggle, no tapping','struggleHold'),...(ctx.world?.skis?[choice('Calm camera on skis','skiComfort'),choice('Skis follow the look','skiMouse')]:[]),
     slider('Volume','volume',0,1,.05,pc),slider('Music','musicVolume',0,1,.05,pc),choice('Subtitles','subtitles'))),(!!R()?.any||!!CP()?.latest())&&confirmBtn('Clear saved progress','წაშლა','Delete results and checkpoint? Press again',()=>{CP().clear(true);R().clear(true);show('settings')}),backBtn()))},
  controls:()=>h('div',{class:'screen left'},facade('wide',heading('Controls','მართვა'),h('dl',{class:'controls scroll',tabindex:0},[...KEYS,...(ctx.world?.skis?SKI_KEYS:[]),...(window.desktop?[['Full screen','F11']]:[]),...(ctx.recorder?[['Record game','F8']]:[])].map(([a,k])=>h('div',{},h('dt',{},a),h('dd',{},kbd(k))))),backBtn())),
  credits:()=>{const cr=ctx.mats?.manifest?.credits,credited=Array.isArray(cr)?cr.filter(c=>typeof c==='string'&&c):[];return h('div',{class:'screen left'},facade('wide',heading('Credits','ავტორები'),h('div',{class:'prose scroll',tabindex:0},
    h('p',{},'The quarter is real. Streets, buildings and slopes come from open map data of Abanotubani and Narikala; the soldiers, the brigade and the story are invented.'),
    h('h3',{},'Map data'),h('p',{},'© OpenStreetMap contributors, Overture Maps Foundation. OpenStreetMap data is available under the Open Database License (ODbL).'),h('p',{},'Terrain: Mapzen / AWS Terrain Tiles.'),h('p',{},'Mountains of Gudauri: heights adjusted for the game, produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.'),
    h('h3',{},'Music'),h('p',{},'Georgian national anthem, from the video “',ka('საქართველოს ჰიმნი'),' / GEORGIAN ANTHEM WITH LYRICS” by GeorgianPeople, https://www.youtube.com/watch?v=4RRHnPnqFNE'),
    h('h3',{},'Characters'),h('p',{},'Bodies and faces of soldiers and townspeople: Microsoft Rocketbox Avatar Library, © Microsoft Corporation, MIT License. Clothes repainted for this game.'),
    h('h3',{},'Workshops'),h('p',{},'Industrial window adapted from Modular Factory Facade by James Ray Cock, https://polyhaven.com/a/modular_factory_facade. Valve adapted from Modular Industrial Pipes 01 by Jorge Camacho, https://polyhaven.com/a/modular_industrial_pipes_01. Nursery planting adapted from Fern 02 by Rob Tuytel and Rico Cilliers, https://polyhaven.com/a/fern_02. Hotel seating adapted from Mid Century Lounge Chair by Kuutti Siitonen, https://polyhaven.com/a/mid_century_lounge_chair, and Sofa 02 by Kirill Sannikov, https://polyhaven.com/a/sofa_02. All five models are CC0 1.0. Modern street bodies adapted from Mint, https://mint.gg/free-3d-models/silver-sedan-car and https://mint.gg/free-3d-models/black-suv (CC0 1.0).'),
    h('h3',{},'Vehicles'),h('p',{},'The tank is based on “T-90” by alexxx_xarchenko, https://sketchfab.com/3d-models/t-90-9bb8af8876a6478aa92089eff058d4db, licensed under CC BY 4.0, http://creativecommons.org/licenses/by/4.0/. Simplified, repainted and changed for this game.'),
    h('p',{},'The saloon and the taxi are based on “Old Car - VAZ 2107” by Arkady Gribachev (prephonat), https://sketchfab.com/3d-models/old-car-vaz-2107-91270dab9d1a47c7ba7ffaaf8c8b0beb, licensed under CC BY 4.0, http://creativecommons.org/licenses/by/4.0/. Simplified, repainted, badges and plate text removed, dashboard and taxi sign added for this game.'),
    h('p',{},'The sports coupé is based on “Generic Sport Coupé Car” by MMC Works (Márcio Meireles), https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882, licensed under CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. We simplified and resized the model, refitted the interior, adapted textures and added instruments, lights, stripes and a badge.'),
    h('p',{},'The supercar uses the “Supercar” body from Mint, https://mint.gg/free-3d-models/supercar, CC0 1.0. We opened the windows and wheel arches, repainted the shell, and refitted the cabin and wheels from the MMC Works coupé credited above.'),
    h('p',{},'The City hatch uses “1990s Compact Hatchback” by Mint, https://mint.gg/free-3d-models/1990s-compact-hatchback, CC0 1.0. We opened the windows, adapted the paint and wheels, and refitted the interior and steering wheel from the MMC Works coupé credited above.'),
    h('p',{},'“Black Crossover SUV” by Mint, https://mint.gg/free-3d-models/black-crossover-suv, CC0 1.0. We adapted the scale, materials, wheels, glazing and cabin.'),
    h('p',{},'This work is based on "Fictional supercar - V12 Goblin" (https://sketchfab.com/3d-models/fictional-supercar-v12-goblin-0a20e49ad5774d778567cb5c3f345786) by ollitei (https://sketchfab.com/ollitei) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). We resized and simplified the model, adapted its materials and glazing, and refitted the cabin from the MMC Works coupé credited above.'),
    h('p',{},'Metro car bodies, cabs, doors, interiors, underframes, platform furniture, speakers, signals and fixtures adapted from “FREE // Subway Station & R46 Subway” by Alex Murias (Xlay3D), https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/.'),
    h('p',{},'The metro cabinet is based on “Soda Machine USSR Second” by Milionna, https://sketchfab.com/3d-models/soda-machine-ussr-second-e35773c8665c4675b262fbeb13542297, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. We resized the model, compressed the textures and adjusted the finish and lighting.'),
    h('p',{},'The metro breaker is based on “Power Box 01” by Rico Cilliers and Yann Kervran, Poly Haven, https://polyhaven.com/a/power_box_01, CC0.'),
    h('p',{},'The skyline balconies are based on “Russian panel house (asset)” by Yury Misiyuk, https://sketchfab.com/3d-models/russian-panel-house-asset-d537595db4bf4a60b955b31cde198432, CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. We adapted the balconies to existing buildings and baked the colours.'),
    h('p',{},'The lime trees are based on “Linden tree” by Georgeous (intice184), https://sketchfab.com/3d-models/linden-tree-c0c3aa73cc9945d2a36c01a0d8d6d4bb, licensed under CC BY 4.0, http://creativecommons.org/licenses/by/4.0/. Simplified for this game.'),
    h('p',{},'The painted service doors and three of the spray tags come from “Random Tbilisi Doors” by Nik (nikska), https://sketchfab.com/3d-models/random-tbilisi-doors-a027c152e5ad4b9c866520ffe08a1d6b, licensed under CC BY 4.0, http://creativecommons.org/licenses/by/4.0/. Rebuilt and cropped for this game.'),
    h('p',{},'More graffiti was lifted from photographs and recoloured: “Dear Diary: I love you” by jtbrennan, https://www.flickr.com/photos/98526104@N00/5269960061; “Chat” by zigazou76, https://www.flickr.com/photos/38712296@N07/6144837824; “Blue graffiti tags on a newspaper stand” by Horia Varlan, https://www.flickr.com/photos/10361931@N06/4405893862; “sxvisi gadagebuli” by Gorod - SKY, https://www.flickr.com/photos/77837276@N00/2803404495, all licensed under CC BY 2.0, http://creativecommons.org/licenses/by/2.0/; and photographs by Fons Heijnsbroek, Amsterdam, CC0.'),
    h('p',{},'The armoured carrier is based on “Abandoned Soviet BTR - 80” by Coozy (GameDevNick), https://sketchfab.com/3d-models/abandoned-soviet-btr-80-32145d6303e5487e9d92097b9845ef02, licensed under CC BY 4.0, http://creativecommons.org/licenses/by/4.0/. Simplified, repaired, repainted, hatches added for this game.'),
    h('p',{},'The army truck is based on “Ural 4320” by Brout (davidbroutian), https://sketchfab.com/3d-models/ural-4320-f953c51a5dbc4a15949f4dcc0905c4e8, licensed under CC BY 4.0, http://creativecommons.org/licenses/by/4.0/. Simplified, repainted, windows and bench added for this game.'),
    h('p',{},'The game files also hold a model based on “UAZ 001” by hawol, https://sketchfab.com/3d-models/uaz-001-09016f12adde42e996c29209635e2b92, licensed under CC BY 4.0, http://creativecommons.org/licenses/by/4.0/. Simplified and repainted for this game.'),
    h('h3',{},'Winter'),h('p',{},'Snow light, mission card and settings ideas after ',h('i',{},'Half Breath'),', https://half-breath.kviskr.workers.dev/, used with permission.'),
    credited.length>0&&[h('h3',{},'Photo-scanned materials and sky'),h('ul',{class:'credits'},credited.map(c=>h('li',{},c)))],
    h('h3',{},'Software and type'),h('p',{},'three.js and three-mesh-bvh, MIT License.',window.desktop?' Electron, MIT License.':'',' Noto Sans and Noto Sans Georgian by the Noto Project Authors, SIL Open Font License 1.1.'),
    h('h3',{},'Made here'),h('p',{},(credited.length?'Other models, sound effects, score, lettering, tilework and all other textures':'All other models, textures, sound effects, score, lettering and tilework')+' are generated in code. Developed with Claude and Codex.'),
    h('p',{class:'thanks'},ka('გაიხარეთ'),' Thank you for playing.')),backBtn()))},
  districts:()=>{
   const stop=ctx.metro?.active?'Finish your Metro ride first.':ctx.recorder?.busy?'Stop recording and wait for the clip to save.':
    !ctx.canTravel()?'Travel when the street is quiet and you are safely on foot.':'';
   const status=h('p',{class:'route-status',role:'status'},stop||'Choose a district to travel.');
   const routes=visible().filter(m=>DISTRICTS[m.id]).map(m=>{
    const [name,ge]=DISTRICTS[m.id],here=m.id===ctx.mission.id,last=ctx.journal?.city?.[m.id];
    const summary=last?`Last clear · ${last.freed?.length||0} freed · ${last.spared?.length||0} spared · ${last.seen?'Spotted':'Undetected'}`:'No completed run';
    const go=()=>{
     if(ctx.metro?.active||!ctx.travel(m.id,'street')){
      status.textContent='Could not travel. Check that you are safe and have room to save.';return
     }
     click('ui_confirm');status.textContent='Loading '+name+'…';
    };
    return h('button',{class:'route',type:'button','data-district':m.id,'aria-current':here?'location':null,disabled:here||!!stop,onclick:go},
     h('span',{class:'station'}),
     h('span',{},h('b',{},name),ka(ge),h('span',{class:'chapter'},m.title),h('small',{},summary)),
     h('strong',{},here?'You are here':stop?'':'Travel →'))
   });
   return h('div',{class:'screen left'},facade('wide',heading('Districts','უბნები'),
    h('div',{class:'street-list scroll',tabindex:0},h('p',{},'Travelling saves your departure and loads the next district. Resume where you left on '+diffName(ctx.difficultyId)+' or start fresh if you have no departure on this difficulty.'),
     h('nav',{'aria-label':'City districts'},routes),status),backBtn()))
  },
  dossiers:()=>h('div',{class:'screen left'},facade('ledger',heading('Base & prison dossiers','საქმეები'),siteDossiers(btn),backBtn())),
  guide:()=>h('div',{class:'screen left'},facade('ledger',heading('Field guide','გზამკვლევი'),choice('Show tips in play','guide'),dossierLink(),fieldGuide(),backBtn())),
  gear:()=>h('div',{class:'screen left'},facade('ledger',heading('Prototype gear','აღჭურვილობა'),
   dossierLink(),gearPanel(ctx,btn),backBtn())),
  pause:()=>{
   if(!replay&&ctx.city?.opening)return h('div',{class:'screen left'},facade('',
    heading('Abanotubani','აბანოთუბანი'),
    h('aside',{class:'campaign-brief'},h('h3',{},'Tbilisi  ·  First light'),
     h('p',{},'You’re Tako Gelashvili, the pipe fitter at the sulfur baths. Russian troops have shut off the hot water and locked your father and two neighbours in cages by the square.'),
     h('p',{},'From the church, look for the steam. Find the cages before you go down.')),
    h('nav',{class:'items scroll','aria-label':'Campaign opening'},
     btn(['Begin story',h('small',{},'Press Enter during the opening to skip')],'დაწყება',resume,'primary'),
     btn('Skip opening','გამოტოვება',()=>beginCampaign(false)),
     btn('Controls','მართვა',()=>show('controls')))));
   const gear=inCity()&&!trip&&ctx.city.prototypes?.gear?.();
   const papers=ctx.story?.collected?.length||0;return h('div',{class:'screen left'},facade('',replayOpening()?heading(replay.title,replay.ka):heading('Paused','პაუზა'),h('nav',{class:'items scroll','aria-label':'Pause menu'},
    btn(replayOpening()?['Begin mission',h('small',{},'Press Enter during the opening to skip')]:'Resume','გაგრძელება',resume,'primary'),
    gear?.length>0&&btn('Gear · '+gearCount(gear),'აღჭურვილობა',()=>show('gear')),
    replayOpening()&&btn('Skip opening',null,()=>beginReplay(false)),trip?confirmBtn('Return to city','ქალაქში დაბრუნება','Leave operation? Press again',backToCity):inCity()?[saveBtn(),layoutBtn()]:!replay&&DISTRICTS[ctx.mission.id]&&ctx.travel&&btn('Districts','უბნები',()=>show('districts')),btn('Field guide','გზამკვლევი',()=>show('guide')),ctx.ui?.recent?.length>0&&btn('Recent messages','\u10e8\u10d4\u10e2\u10e7\u10dd\u10d1\u10d8\u10dc\u10d4\u10d1\u10d4\u10d1\u10d8',()=>show('recent')),papers>0&&btn(`Papers found (${papers})`,'საბუთები',()=>show('papers')),btn('Settings','პარამეტრები',()=>show('settings')),btn('Controls','მართვა',()=>show('controls')),
    ctx.recorder&&[btn(ctx.recorder.recording?'Stop recording':ctx.recorder.busy?'Saving…':'Record game','F8',()=>ctx.recorder.toggle()),btn('Open recordings','ვიდეოები',()=>ctx.recorder.openFolder())],
    inCity()?confirmBtn('Reload campaign','ჩატვირთვა','Reload? Press again',retryCity):confirmBtn('Restart the mission','თავიდან','Restart? Press again',()=>start(ctx.difficultyId||'rebel',true)),!trip&&confirmBtn('Quit to menu','მენიუ','Quit? Press again',toMenu),quitBtn('Quit to desktop')),h('div',{class:'domes',html:domesArt()})),
    hosted?h('aside',{class:'orders'},h('h3',{},replay.title),h('p',{},ctx.city?.chapters?.target?.()?.label||D().mission?.brief||'')):
    inCity()&&ctx.story.roaming?cityOrders():h('aside',{class:'orders'},h('h3',{},'Orders'),h('ul',{},(ctx.story?.objectives||[]).filter(o=>o.state!=='hidden').map(o=>h('li',{class:o.state+(o.optional?' opt':'')},o.text,o.optional&&h('small',{},'Optional'))))))},
  recent:()=>h('div',{class:'screen left'},facade('wide',heading('Recent messages','Newest first'),
   h('div',{class:'scroll',tabindex:0,'data-focus':'true'},h('div',{class:'paper recent'},ctx.ui.recent.map(({speaker,line})=>
    h('p',{},speaker&&h('strong',{},speaker+'  '),line)))),backBtn())),
  papers:()=>h('div',{class:'screen left'},facade('wide',heading('Papers found','საბუთები'),h('div',{class:'papers scroll',tabindex:0},(ctx.story?.collected||[]).map(n=>typeof n==='string'?D().notes?.find(x=>x.id===n):n).filter(Boolean).map(n=>paper(n))),backBtn())),
  dead:()=>{
   const cp=hosted?replaySave(replay.id,survey):CP()?.memory;
   const cause=fatalHit(ctx.player,ctx.story),fail=missed(ctx.story?.failReason),lines=D().deathLines||[];const line=(!hosted&&ctx.story?.deathLine)||lines[Math.floor(Math.random()*lines.length)]||'';
   return h('div',{class:'screen dead'},h('div',{class:'band'}),h('div',{class:'mid'},ka(fail?'არა':'დაეცი','huge'),h('h2',{},fail?'Mission failed':'You fell'),h('p',{class:'line'},line),cause&&h('p',{class:'cause'},cause),h('nav',{class:'items across','aria-label':'After death'},inCity()?btn('Reload campaign','ჩატვირთვა',retryCity,'primary'):[!!cp&&btn('Last checkpoint','ბოლო შენახვა',()=>hosted?resumeReplay(cp):load(cp),'primary'),btn('Restart mission','თავიდან',()=>start(ctx.difficultyId||'rebel',true),cp?'':'primary')],trip?returnButton():btn('Quit to menu','მენიუ',toMenu))),h('div',{class:'band'}))},
  complete:()=>{if(trip)recordTrip(true);const s=ctx.stats,r=s.rank||'C',nb=s.record||{},acc=s.shots?Math.min(100,Math.round(s.hits/s.shots*100))+'%':'No shots fired';
   const order=visible(),i=order.indexOf(replay||ctx.mission),next=i>=0&&order[i+1];
   const m=hosted?{}:ctx.world?.markers||{},of=(n,t)=>t?`${n||0} of ${t}`:String(n||0);
   const rows=[['Time',mmss(s.time??ctx.time-(s.startTime||0))],['Difficulty',diffName(ctx.difficultyId)]];
   if(!hosted)rows.push(['Soldiers defeated',s.kills||0],['Without a sound',s.stealthKills||0],...s.spared?[['Spared',s.spared]]:[],['Headshots',s.headshots||0],['Accuracy',acc],['Times spotted',s.detected||0],['Alarms sounded',s.alarms||0],...(s.captivesTotal??m.cages?.length)?[['Neighbours freed',of(s.captives,s.captivesTotal??m.cages?.length)]]:[],['Papers found',of(s.intel,s.intelTotal??m.intel?.length)]);
   return h('div',{class:'screen left results'},facade('ledger',heading(...(chosen().won||[`${chosen().title}: done`])),
    h('div',{class:'cols'},hosted?h('div',{class:'rank'},h('h3',{},replay.title),h('p',{},'Mission complete')):h('div',{class:'rank'},h('div',{class:'seal'},h('span',{},r)),nb.rank&&h('em',{},'New best rank'),h('h3',{},s.rankTitle||''),h('p',{},s.rankText||''),goals(nb.goals,false)),h('dl',{class:'stats'},rows.map(([k,v])=>h('div',{},h('dt',{},k),h('dd',{},k==='Time'&&nb.time&&h('em',{},'New best'),String(v)))))),
    h('nav',{class:'items across','aria-label':'After the mission'},trip?finishTrip():next&&btn('Next mission','შემდეგი მისია',()=>{picked=next.id;start(ctx.difficultyId||'rebel')},'primary'),!trip&&btn('Play again','თავიდან',()=>show('difficulty'),next?'':'primary'),btn('Credits','ავტორები',()=>show('credits')),!trip&&btn('Main menu','მენიუ',toMenu))))}};
 const BASE=new Set(['loading','menu','pause','dead','complete']);
 function show(n){timers.forEach(clearInterval);timers=[];root.classList.toggle('menu-open',!!n&&n!=='loading');cur?.remove();cur=null;name=n;if(!n){el.classList.remove('on');document.activeElement?.blur?.();return}
  if(BASE.has(n)){if(replay)replaySurvey=survey;base=n;picked=null;campaign=false}cur=S[n]();cur.dataset.name=n;el.classList.add('on');el.append(cur);
  if(n!=='loading')(cur.querySelector('[data-focus]')||cur.querySelector('.primary')||cur.querySelector('button:not(:disabled),input:not([type=radio]),input:checked'))?.focus({preventScroll:true})}
 ctx.bus.on('recording',()=>{if(name==='pause'||name==='districts')show(name)});
 // F11 or Esc may change full screen while the settings are open.
 addEventListener('resize',()=>{const i=cur?.querySelector(`[name=set-fullscreen][value=${store.fullscreen}]`);if(i)i.checked=true});
 // Menus own the keyboard while open: the game's input layer must not swallow Tab or Space.
 document.addEventListener('keydown',e=>{if(!name||name==='loading'||e.ctrlKey||e.metaKey||e.altKey)return;e.stopPropagation();
  const range=e.target.type==='range'||e.target.type==='radio';
  if(e.code==='Escape'||(e.code==='KeyP'&&name==='pause')){e.preventDefault();if(e.repeat)return;if(name!==base){click('ui_back');back()}else if(name==='pause')resume();return}
  const d={ArrowDown:1,ArrowUp:-1,ArrowRight:1,ArrowLeft:-1}[e.code];
  if(!d||(range&&(e.target.type==='radio'||/Left|Right/.test(e.code))))return;
  if(e.target.classList.contains('scroll')&&/Up|Down/.test(e.code))return;
  const f=[...cur.querySelectorAll('button:not(:disabled),input:not([type=radio]),input[type=radio]:checked')].filter(x=>x.offsetParent);if(!f.length)return;e.preventDefault();const i=f.indexOf(document.activeElement);f[(i+d+f.length)%f.length].focus()},true);
 return{show,get name(){return name},progress(t,f){if(name!=='loading')return;if(t)cur.msg.textContent=t;if(f!=null)cur.bar.style.transform=`scaleX(${f})`}}}
export const paper=n=>h('article',{class:'paper'},h('h3',{},n.title),n.author&&h('p',{class:'by'},n.author),String(n.body||'').split('\n').filter(Boolean).map(t=>h('p',{},t)),n.remark&&h('p',{class:'remark'},n.remark));
