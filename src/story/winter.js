// Everything written for the winter mission, "The Second Winter" (missions/winter.js). Every spoken line lives in voices/winter.js; here is who says it when. Story and design: docs/missions/second-winter.md.
// Captain Ostrovoy (invented) keeps a ski resort for guests who will never come. Colonel Lyutov (invented) makes prisoners sing. Everybody on this mountain knows there are people under the road, and nobody says so.
import {WINTER as W} from './voices/winter.js';
export const NAME={tako:'Tako',nanuli:'Nanuli',vazha:'Vazha',maro:'Maro',eteri:'Eteri',gela:'Gela',lyutov:'Colonel Lyutov',ostrovoy:'Captain Ostrovoy',belsky:'Major Belsky',soldier:'Soldier',soldier2:'Soldier',soldier3:'Soldier'};
// how a voice reaches her, unless the scene says otherwise
const WAY={nanuli:{radio:true},maro:{phone:true},ostrovoy:{radio:true},belsky:{phone:true}};
export const say=(id,o)=>{const l=W[id];if(!l)throw new Error('no line '+id);return[NAME[l.who],l.en,{voice:l,sound:{...WAY[l.who],...o}}]},all=(...ids)=>ids.map(i=>say(i));
const shot=(at,seconds,id,via,o)=>{const[speaker,text,x]=say(id,o);return{at,seconds,speaker,text,via,...x}};
const v=(...sets)=>sets.map(s=>all(...s)),bark=(...ids)=>ids.map(i=>({text:W[i].en,voice:W[i]}));
export const winter={
 mission:{name:'The Second Winter',place:'Gudauri, the military road',time:'18:20',
  brief:'In April the snow has come back and buried the mountain road. A bus of prisoners is trapped in a gallery under it. The brigade knows, and will bring the slope down on them at half past seven. Ride the lift up, stop the gas cannons, and ski down to the door.',
  routes:['Piste 4, wide and watched','The back gully, deep and quiet','Straight down under the lift']},
 intro:[ // 55 s. The pictures are in src/winter/shots.js, by these ids
  {id:'road',seconds:9,shot:'Evening. The military road runs into a snowbank and does not come out.',card:'Gudauri. April. Five weeks after the baths.',lines:[shot(1,7,'inRoad','vo')]},
  {id:'phone',seconds:14,shot:'Hotel boiler room. Tako under a pipe in her work jacket. The spanner stops.',lines:[shot(.4,5,'inRinging','radio'),shot(5.8,2.2,'inWho','live'),shot(8.4,5,'inNine','radio')]},
  {id:'gallery',seconds:13,shot:'Inside the avalanche gallery: a minibus with barred windows, nine people, snow at both ends. Nobody sits close to the door.',lines:[shot(.5,5.4,'inBus','radio'),shot(6.4,5.6,'inThanks','radio')]},
  {id:'choir',seconds:13,shot:'The hotel terrace. Soldiers in a row in the wind. A man in a white sheepskin taps a tuning fork and listens to it, delighted.',lines:[shot(1.5,4,'inJoy','live'),shot(6.5,5.5,'inName','vo')]},
  {id:'boiler',seconds:11,shot:'Tako packs her bag: spanner, bread, tape. She lifts the grate of the coal hatch.',card:'THE SECOND WINTER',lines:[shot(.4,4.2,'inTape','live'),shot(5.2,4.8,'inPlumber','vo')]}],
 outro:[ // 63 s. The soldiers say nothing in it
  {id:'light',seconds:14,shot:'Snow falls inward and there is light. Maro climbs out and looks along the soldiers. They look at their shovels.',lines:[shot(7,3.4,'eKnocked','live')]},
  {id:'hand',seconds:10,shot:'A young soldier, eyes down, holds out a hand to an old woman. She looks at it and climbs out without it.',lines:[]},
  {id:'form',seconds:13,shot:'Ostrovoy alone at the reception desk with a telephone and a form. On the terrace behind him, nobody.',lines:[shot(.4,3.4,'fPeople','live',{radio:false}),shot(4.4,2.6,'fNone','radio'),shot(7.4,2,'fSigned','live',{radio:false}),shot(10,2.6,'fAmend','radio')]},
  {id:'eteri',seconds:12,shot:'Night. The minibus crawls south behind the plough. Eteri beside Tako, looking at her hands.',lines:[shot(1.6,3,'bWhat','live'),shot(5.8,1.4,'bPipes','live'),shot(8,2.8,'bGood','live')]},
  {id:'home',seconds:14,shot:'Nanuli\'s window. Her lamp on the exchange set. Then a second lamp, on a line she did not open. She looks at it.',card:'მეორე ზამთარი',lines:[shot(1,6.6,'hNine','live',{radio:false})]}],
 barks:{idle:bark('bkFeet','bkHum','bkStove','bkFlat','bkCoffee','bkHear'),suspicious:bark('bkStop','bkWind','bkPylon','bkClosed'),search:bark('bkShine','bkDown','bkCornice','bkFar'),
  combat:bark('bkContact','bkSkis','bkGetDown','bkDrift','bkLeft'),reload:bark('bkReload','bkHands'),manDown:bark('bkMan','bkOut'),allClear:bark('bkNobody','bkFox','bkWrite','bkWarm'),reinforcements:bark('bkUp'),
  tracks:bark('bkTracks','bkSmall','bkOurs'),chase:bark('bkGoing','bkSlow','bkLearn'),fell:bark('bkKnee'),section:bark('bkColonel','bkAim')},
 notes:[ // in the order of mission.papers
  {id:'order',title:'Order No. 140: Clearing of the road',author:'Maj. A. Belsky, at the request of the Order Section',body:'The road has been closed to traffic since Monday. A closed road is an empty road. No search of the galleries is therefore required.\n\nThe slope is to be brought down at 19:30. Lt. Col. Lyutov is expected in the north in the morning to receive a medal.',remark:'Belsky\'s good ink. He always knows exactly what not to ask.'},
  {id:'log',title:'Avalanche log, page 9',author:'Cpl. D. Zimin',body:'Mon. New snow on old ice. Knocking from the gallery, regular, in threes. Reported.\nTue. Knocking. Reported. Told that it is the pipe.\nWed. Knocking. Told that if I hear it again I may go and join it.\nThu. Pipe quiet.',remark:'It wasn\'t quiet. He stopped writing.'},
  {id:'list',title:'Transfer list, one page',author:'Order Section',body:'Nine lines. Eight names and "driver". Against each: TRANSFERRED NORTH, dated tomorrow.\n\nThe column for the receiving officer is already signed. The column "state of health on departure" says "not applicable", nine times.',remark:'I\'m keeping this. Every name.'},
  {id:'confession',title:'Confessions, for signature',author:'Order Section',body:'"I regret my ingratitude and my wrong opinons. I was not hit."\n\nEight sheets, eight names, the same words. "Opinions" is spelled wrong on all eight.',remark:'He wrote them himself. And nobody told him about the spelling.'},
  {id:'lines',title:'Telephone lines, winter post',author:'Signals',body:'Line 1, hotel. Line 2, upper station. Line 3, road galleries. Out of use. Do not answer.\nLine 4, Tbilisi, Vera. Order Section only.\n\nIn pencil: "Rang four by mistake. Somebody was reading aloud, the same page again and again. There was an echo, like a big cellar."',remark:'Line three is people. So what is line four?'},
  {id:'lomov',title:'Letter, not sent',author:'Private P. Lomov',body:'Mama, I am well. It is only that he makes us stand outside and sing, and Kolya lost two fingers.\n\nThere are people under the road. All of us know it. At supper everyone looked at his plate. I looked at mine too. I wanted to tell somebody, so I am telling you, and I will not send this.',remark:'All of them know. All of them.'}],
 deathLines:['The snow has it all covered by morning.','Nanuli lets the line ring for a long time.','Maro counts again. Nine. She doesn\'t say it aloud.','The road is open by morning. Nobody asks what was on it.','Vazha stops the lift. Two bells.','Somewhere below, a tuning fork, and then a dozen men singing.','The mountain was here first. Try being politer to it.'],
 civilianFail:['You hurt someone who was only trying to get home. We don\'t do that.','Vazha was on your side. So was everyone else on that side of the gun.'],
 timeFail:['Half past seven. The slope comes down. The line to the gallery goes quiet, and Nanuli keeps holding the receiver.'],
 doorFail:['The machine pushes the last of the light out of the doorway. On the telephone, Maro says: oh. Then she says it to the others, more gently.'],
 yieldFail:['He had a shovel in his hands.'],slideFail:['The snow was faster. It has had more practice.'],gelaFail:['He stopped talking at the third bend. You talked to him all the way down.'],
 loadingTips:['Snow remembers where you walked. So do the people who read it.','Walk in the soldiers\' own footprints, or where the snow is trodden, and you leave none of yours.','Turning costs speed. Tucking gains it. Trees don\'t care either way.','If the lift stops, sit still. Everybody looks at the chair that moves.','Fire the rifle while gliding straight, never in a turn.','A man on your back feels every bump. Ski for him.','An order takes a moment to become a shot. Somebody has to want it.']};
export const RADIO={
 start:{p:4,v:v(['startHatch','startLift','startVazha'])},restart:{p:4,v:v(['again1'],['again2'])},
 reachLift:{p:4,channel:'talk',v:v(['vPlumber','vUp','vSkis','vFace','vFlat'])},skis:{p:4,once:1,channel:'talk',v:v(['sDownhill','sMountain','sFlat','sEasier'])},board:{p:4,once:1,channel:'talk',v:v(['vSit'])},
 rideView:{p:2,once:1,ttl:12,v:v(['rSee','rWrite'])},liftStops:{p:5,once:1,v:v(['lStop','lLuggage'])},liftListens:{p:4,once:1,v:v(['lFlat','lYes'])},liftGoes:{p:4,once:1,v:v(['lGoes'])},liftSeen:{p:5,once:1,v:v(['lSeen'])},
 top:{p:4,v:v(['tPanel','tIfNot','tTidy'])},key:{p:5,v:v(['kKey','kFailed','kHand','kYes','kCan','kBoth'])},radiosAll:{p:3,v:v(['radClear','radTook','radMind'])},
 valve:{p:5,v:v(['gShut','gFitter','gHand','gWhere'])},gelaUp:{p:5,v:v(['pFull','pGo'])},slide:{p:5,once:1,v:v(['sSlide','sFar','sBottom'])},slideOver:{p:4,once:1,v:v(['sTako','sGoing','sOld'])},
 gallery:{p:5,once:1,v:v(['dKnock','dPlumber'])},catClose:{p:5,once:1,v:v(['oDarker'])},lineShot:{p:4,once:1,ttl:6,v:v(['hHadnt','hMight','hYes'])},
 firstTag:{p:3,once:1,ttl:4,v:v(['qHat'])},tagSniper:{p:3,once:1,ttl:8,v:v(['qMast'])},tracksFound:{p:4,cool:60,ttl:4,v:v(['qPrints'],['qReading'])},
 detected:{p:5,cool:30,ttl:3,v:v(['qShout'],['qKnow'])},lost:{p:4,cool:35,ttl:6,v:v(['qCold'],['qLost','qMe'])},alarm:{p:5,cool:20,v:v(['qSiren'])},chase:{p:5,once:1,v:v(['cTwo','cGood','cBetter','cTurn'])},
 fall:{p:3,cool:40,ttl:3,v:v(['fFine','fSound','fMountain'],['fOw','fUp'])},lowHealth:{p:5,cool:45,ttl:3,v:v(['qHurt'])},deadline:{p:5,once:1,v:v(['qMinutes'])},intelAll:{p:3,ttl:20,v:v(['qPages'])},
 nagLift:{p:1,cool:60,v:v(['nHatch'])},nagKey:{p:1,cool:60,v:v(['nPanel'])},nagValve:{p:1,cool:40,v:v(['nGas'])},nagGela:{p:1,cool:40,v:v(['nGela'])},nagGallery:{p:1,cool:40,v:v(['nDown'])}};
// plPeak and plGreet ("I can see Mkinvartsveri") are recorded but not used: with the real heights the ridge of Sadzele hides it from here
export const PLACES=[{id:'patrol',x:-30,z:18,r:12,v:all('plHut','plBack')},{id:'cornice',x:22,z:-600,r:13,v:all('plEdge')},{id:'pines',x:-205,z:-10,r:26,v:all('plTrees','plSchool')}];
const pa=id=>{const l=W[id];return{text:l.en,by:NAME[l.who],voice:l}};
export const PA=['paBoots','paGroom','paWine','paFlag','paTeacher','paPitch','paHalf','paSeven','paRing'].map(pa),PA_ALARM=pa('paAlarm');
const talk=(id,n,who,k)=>({id,n,l:who.map((w,i)=>[w,W[k+(i+1)].en,W[k+(i+1)]])});
export const TALK=[talk('guests',2,[0,1,0,1,0],'tkGuests'),talk('knocking',2,[0,1,0,1,0,1,0,1],'tkKnock'),talk('flat',2,[0,1,0,1,0,1],'tkFlat'),talk('snow',2,[0,1,0,1],'tkSnow'),talk('wages',2,[0,1,0,1,0,1],'tkWages'),talk('learn',2,[0,1,0,1,0],'tkLearn'),talk('thermos',1,[0,0],'tkThermos'),talk('phone',1,[0,0,0],'tkPhone')];
export const RANKS={S:['Fresh snow','Not a line on it to show you were there. Vazha rang three times, and somebody finally asked him what it meant.'],A:['Clean run','The snow took a few notes. The wind has already lost them.'],B:['Hard landing','Everyone is home. There is a Tako-shaped hole on Piste 4.'],C:['Avalanche','It worked. The mountain would like a word.']};
