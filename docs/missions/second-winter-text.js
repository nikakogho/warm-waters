// DRAFT texts for the winter mission, "The Second Winter". Story and design: docs/missions/second-winter.md. Nothing loads this file yet.
// Same shapes as src/story/data.js (secondWinter), src/story/lines.js (RADIO, PLACES, PA, TALK, RANKS) and src/missions/baths.js (objectives, side, goals).
// CHECK = a native speaker should read this line first. Coordinates: [x,z] of second-winter-slope.json.
// NEW = needs code that does not exist yet (shot, bark kind, objective type or goal test).

// To merge into SPEAKER in story/data.js.
export const SPEAKER={lift:'Vazha',driver:'Maro',captain:'Captain Ostrovoy',corporal:'Corporal Zimin'};
export const cast=[
 {id:'vazha',name:'Vazha',role:'Lift mechanic',age:61,bio:'Has kept the same cable turning for thirty years, for four different owners. Speaks mostly by lift bell. One ring is go, two is stop, three is his opinion.'},
 {id:'maro',name:'Maro',role:'Minibus driver',age:44,bio:'Tbilisi to Stepantsminda, twice a day, no refunds. Stuck in the gallery with eight passengers and a crate of tangerines. Has the passengers on a rota.'},
 {id:'ostrovoy',name:'Captain Gleb Ostrovoy',role:'Commander, winter post',age:44,bio:'Holds a ski resort with no guests and runs it as if they were late. Keeps the pistes groomed, the guest book open and his voice pleasant. Has never been on skis.'},
 {id:'zimin',name:'Corporal Mitya Zimin',role:'Avalanche technician',age:23,bio:'Knows more about snow than anyone at the post, and has the rank to prove nobody asked. Reported voices in the gallery. Twice.'}];

export const secondWinter={
 mission:{name:'The Second Winter',place:'Gudauri, the military road',time:'16:50',
  brief:'A year before the baths. The road over the mountains is buried, and at six the brigade will bring the slope down to clear it. Nine people are sheltering underneath. Ride the lift up, stop the gas cannons, and ski down before the snow does.',
  routes:['Piste 4, wide and watched','The back gully, deep and quiet','Straight down under the lift']},

 intro:[ // 50 s. All shots NEW.
  {id:'road',anchor:'road',seconds:9,shot:'Dusk. The military road runs into a snowbank and does not come out. Low sun, blue shadow, one bent sign.',card:'Gudauri. The second winter of the Russian occupation.',
   lines:[{at:1,seconds:6.5,speaker:'Tako',via:'vo',text:'There is one road over the mountains. In winter it belongs to whoever owns the snow above it.'}]},
  {id:'hotel',anchor:'hotel',seconds:8,shot:'Hotel Endzela, brigade banner over the ski rental. A piste machine combs an empty slope.',
   lines:[{at:.5,seconds:6.5,speaker:'Captain Ostrovoy',via:'pa',text:'Good afternoon. The pistes are in excellent condition. There are no guests.'}]},
  {id:'boiler',anchor:'boiler',seconds:11,shot:'Boiler room. Tako on her back under a pipe, work jacket, rust-red scarf. A wall telephone nobody has dusted begins to ring.',
   lines:[{at:.5,seconds:5,speaker:'Tako',via:'vo',text:'They drove me up from Tbilisi to fix their heating. My father said wear the scarf.'},
    {at:7,seconds:3,speaker:'Tako',via:'live',text:'Boiler room.'}]},
  {id:'phone',anchor:'boiler',seconds:14,shot:'Close on Tako, receiver against her shoulder, spanner still in her hand. The spanner stops.',
   lines:[{at:.3,seconds:3.6,speaker:'Nanuli',via:'radio',text:'Tako? It\'s Nanuli, from the balcony opposite. Have you eaten?'},
    {at:4.2,seconds:2.2,speaker:'Tako',via:'live',text:'How did you get this number?'},
    {at:6.8,seconds:6.5,speaker:'Nanuli',via:'radio',text:'I ran the exchange for thirty years. Listen. Somebody is ringing me from a snowdrift.'}]},
  {id:'gallery',anchor:'gallery',seconds:8,shot:'Inside the avalanche gallery: a minibus, nine people, a crate of tangerines, snow packed to the roof at both ends. Maro at the emergency phone.',card:'THE SECOND WINTER',
   lines:[{at:.5,seconds:6.5,speaker:'Maro',via:'radio',text:'Nine people, one dog, one road. The plough ahead of us stopped. Then the snow didn\'t.'}]}],

 outro:[ // 46 s. NEW shots.
  {id:'dig',anchor:'gallery',seconds:9,shot:'Snow falls inward and there is light. Maro looks out. Behind Tako, Corporal Zimin has put his rifle down and picked up a shovel.',
   lines:[{at:.6,seconds:3,speaker:'Corporal Zimin',via:'live',text:'I wrote it down. Twice. Nobody read it.'},
    {at:4.4,seconds:3.6,speaker:'Maro',via:'live',text:'Then dig, dear. You can write about it after.'}]},
  {id:'tangerines',anchor:'gallery',seconds:7,shot:'The passengers climb out. An old woman puts a tangerine in Tako\'s glove, then, after a moment, one in Zimin\'s.',
   lines:[{at:1,seconds:4.5,speaker:'Nanuli',via:'radio',text:'I can hear nine of them. And a dog. Good. Good.'}]},
  {id:'form',anchor:'hotel',seconds:12,shot:'Ostrovoy at the reception desk with a telephone and a form. The guest book lies open beside it.',
   lines:[{at:.4,seconds:3.4,speaker:'Captain Ostrovoy',via:'live',text:'There were people on the road, Major. Nine.'},
    {at:4.2,seconds:3,speaker:'Major Belsky',via:'radio',text:'The form says none.'},
    {at:7.6,seconds:1.6,speaker:'Captain Ostrovoy',via:'live',text:'Yes.'},
    {at:9.4,seconds:2.2,speaker:'Major Belsky',via:'radio',text:'Then amend the form.'}]},
  {id:'names',anchor:'road',seconds:12,shot:'Night. The minibus crawls south behind the plough. Tako in the back with the stolen radio on her knees.',
   lines:[{at:.4,seconds:3.2,speaker:'Nanuli',via:'radio',text:'We shouldn\'t use names on this. What was your number, when you raced?'},
    {at:3.9,seconds:2,speaker:'Tako',via:'live',text:'I came forty-first.'},
    {at:6.2,seconds:2.4,speaker:'Nanuli',via:'radio',text:'Forty-One, then. It\'s a good number.'},
    {at:8.9,seconds:2.8,speaker:'Tako',via:'live',text:'And where are you?'}]},
  {id:'balcony',anchor:'backdrop',seconds:6,shot:'Tbilisi, one lit window above the bath quarter. A small old woman hangs out a wire that is not a washing line.',card:'მეორე ზამთარი',
   lines:[{at:.8,seconds:4,speaker:'Nanuli',via:'radio',text:'Where I always am, dear. On my balcony.'}]}],

 barks:{
  idle:['Ноги не чувствую. (I can\'t feel my feet.)','He\'s grooming the piste again. For who?','Whose turn is it at the stove?','They told us the south. Warm, they said.','Кофе замёрз. В руке. (The coffee froze. In my hand.)','Four days of snow. I\'ve run out of things to say to you.','If the road opens, there\'s post.'],
  suspicious:['Стой. Слышишь? (Stop. Hear that?)','Is that the wind?','Там кто-то есть, у вышки. (Someone\'s there, by the pylon.)','Hello? Lift\'s closed.','That chair had somebody in it.'],
  search:['Посвети сюда. (Shine it over here.)','Snow doesn\'t lie. Look down.','Check under the station.','Осторожно, там карниз. (Careful, that\'s a cornice.)','Nobody walks far in this.'],
  combat:['Контакт! На склоне! (Contact! On the slope!)','Вон, на лыжах! (There, on the skis!)','Ложись! (Get down!)','She\'s behind the drift!','Слева обходи! (Go round the left!)'],
  reload:['Перезаряжаюсь! (Reloading!)','Hands are frozen! Wait!','Прикрой! (Cover me!)'],
  manDown:['Раненый! Здесь раненый! (Man down! Here!)','He\'s in the snow! Get him out of the snow!','Кто-нибудь, помогите ему! (Somebody help him!)'],
  allClear:['Никого. Замело. (Nobody. The snow\'s covered it.)','Must have been a fox.','Write "wind". It\'s always wind.','Пошли греться. (Let\'s go and get warm.)'],
  reinforcements:['Ракета! Все на лыжи! (Flare! Everyone on skis!)','Снегоход пошёл! (Snowmobile\'s on its way!)','Second group, down the piste!'],
  // NEW kinds
  tracks:['Следы. Свежие. (Tracks. Fresh ones.)','One person. Small boots. Going up.','Эти не наши. (These aren\'t ours.)','They stop here. Why do they stop here?'],
  whiteout:['Ничего не вижу! Стоим! (Can\'t see a thing! Stand still!)','Hold the rope! Nobody move!','Ждём, пока пройдёт. (We wait until it passes.)'],
  chase:['Уходит вниз! (She\'s going down!)','Cut her off at the bench!','Не гони, там обрыв! (Slow down, there\'s a drop!)','Where did she learn that?'],
  fell:['Я в порядке! Лыжа где? (I\'m fine! Where\'s my ski?)','Knee! My knee!'],
  standDown:['Не стрелять! Там люди! (Don\'t shoot! There are people in there!)','Отставить! Лопаты сюда! (Stand down! Bring shovels!)','Господи. Сколько их там? (My God. How many are in there?)']},

 // In the order of mission.papers.
 notes:[
  {id:'order',title:'Order No. 61: Clearing of the road',author:'Supply Office, Tbilisi. Maj. A. Belsky',body:'The road has been closed to traffic since the 14th. A closed road is an empty road. No search of the galleries is therefore required.\n\nThe slope is to be brought down at 18:00 and the road ploughed overnight. The convoy carries wages, boots and four hundred towels.',remark:'Good ink. He underlined "towels".'},
  {id:'log',title:'Avalanche log, page 9',author:'Cpl. D. Zimin',body:'15th. Strong wind, new snow on old ice. The slope wants to go. One push would do it.\n16th. Heard voices from the north gallery while checking the pipe. Reported.\n17th. Heard a dog. Reported.\n17th, later. Told that dogs are not traffic.',remark:'So somebody did listen.'},
  {id:'guestbook',title:'Guest book, Hotel Endzela',author:'Capt. G. Ostrovoy',body:'We regret that the sauna is out of order. The view remains.\n\nThe last guests before us wrote: "Wonderful week, terrible soup, we will come every year." I have read it more often than I should. I had the soup changed.',remark:'He\'s lonely. He could try leaving.'},
  {id:'lomov',title:'Letter, not sent',author:'Private P. Lomov',body:'Mama, I am on the ski lift. Not for fun, I count the chairs. There are fifty. There are always fifty.\n\nThey are moving some of us down to Tbilisi in spring, to a place with hot baths. I said yes before he finished the sentence.',remark:'Fifty chairs. Someone should have told him he could sit in one.'},
  {id:'lines',title:'Telephone lines, winter post',author:'Signals',body:'Line 1, hotel. Line 2, upper station. Line 3, road galleries (dead, do not repair).\nLine 4, Tbilisi, Vera. Number only. Do not ask who answers.\n\nIn pencil: "I asked. Somebody breathed, and there was an echo, like a big cellar."',remark:'Line three isn\'t dead. And I don\'t like line four.'},
  {id:'liftbook',title:'Lift book',author:'Vazha',body:'Wind 14 metres. Ran at four, they wanted five. They may want.\n\nBearing on pylon five is singing. I told the Captain it needs grease. He asked if the guests had complained.',remark:'I\'d trust this man with a boiler.'}],

 deathLines:['The snow has it all covered by morning.','Nanuli lets the line ring for a long time.','Maro peels another tangerine and counts again. Nine.','The road is cleared by six. Nobody asks what was on it.','Vazha stops the lift. Two bells.','Your father only asked you to wear the scarf.','The mountain was here first. Try being politer to it.'],
 civilianFail:['You hurt someone who was only trying to get home. We don\'t do that.','Vazha was on your side. So was everyone else on that side of the gun.'],
 // NEW: lines for the two other ways to fail.
 timeFail:['Six o\'clock. The slope comes down. The line to the gallery goes quiet, and Nanuli keeps holding the receiver.'],
 slideFail:['The snow was faster. It has had more practice.'],
 loadingTips:['Snow remembers where you walked. So do the people who read it.','Walk in the soldiers\' own footprints and you leave none of yours.','The piste machine wipes out every track behind it. Walk where it has just been.','When the wind rises, they can\'t hear you and can hardly see you. Move then.','A whiteout is a door. It closes again after about twenty seconds.','Turning costs speed. Tucking gains it. Trees don\'t care either way.','Cold hands shake. A stove or a warm engine fixes that in a few seconds.','If the lift stops, sit still. Everybody looks at the chair that moves.','Fire the rifle while gliding straight, never in a turn.','A flare in the snow is bright, loud and very hard to explain. Put it where you aren\'t.']
};

const N='Nanuli',T='Tako',V='Vazha',M='Maro',O='Captain Ostrovoy',Z='Corporal Zimin';
export const RADIO={
 // spine
 start:{p:4,v:[[[N,'There\'s a coal hatch behind the boiler. My cousin worked there. Don\'t ask what he used it for.'],[T,'And the lift?'],[N,'Ask for Vazha. He owes me for a phone call in 1994.']]]},
 restart:{p:4,v:[[[N,'Still here. Still ringing. Go on.']],[[N,'Again. They\'ve started on the second row of tangerines.']]]},
 reachLift:{p:4,v:[[[V,'You\'re the plumber.'],[T,'Fitter. I need to get up there.'],[V,'Skis are by the door. One bell is go.']]]},
 skis:{p:4,once:1,v:[[[T,'These are downhill skis.'],[V,'It\'s a downhill mountain.'],[T,'I raced on the flat. Mine went uphill.'],[V,'Then you\'ll find these easier.']]]},
 board:{p:4,v:[[[V,'Sit when it touches your legs. Don\'t wave at anybody.']]]},
 rideView:{p:2,once:1,ttl:12,v:[[[T,'I can see all of it from here. The post at the top, the gas house, the road.'],[N,'Then tell me, and I\'ll write it down. Envelope and pencil, ready.']]]},
 liftStops:{p:5,v:[[[V,'They\'ve asked me to stop it. Somebody counted a chair twice.'],[N,'Tako, be luggage.']]]},
 liftGoes:{p:4,v:[[[V,'Told them it was ice on the switch. It usually is.']]]},
 liftSeen:{p:5,v:[[[V,'They\'ve seen you. I can\'t make it go faster. I can make it go.']]]},
 top:{p:4,v:[[[N,'The firing panel is inside the upper station. There will be a key in it. There always is.'],[T,'And if there isn\'t?'],[N,'Then somebody tidy works there, and we have a problem.']]]},
 key:{p:5,v:[[[T,'I\'ve got the key. The panel\'s dark.'],[O,'This is the Captain. The panel has failed. Fire by hand from the gas house, please. Five minutes.'],[T,'By hand.'],[N,'Can you ski, Tako? Properly?'],[T,'We\'ll both find out.']]]},
 radioTaken:{p:3,v:[[[N,'Oh, that\'s clear. You sound like you\'re in my kitchen.'],[T,'I took their radio.'],[N,'Good. Mind the aerial.']]]},
 valve:{p:5,v:[[[T,'Feed\'s shut. Vent\'s open. It\'s only gas in a pipe.'],[N,'And you\'re only a fitter.'],[T,'One cannon was already full. I can hear it.'],[N,'Then don\'t stand there listening!']]]},
 slide:{p:5,v:[[[T,'It\'s coming down. The side gully.'],[N,'How far behind you?'],[T,'Ask me at the bottom.']]]},
 slideOver:{p:4,v:[[[N,'Tako? Tako.'],[T,'Still going.'],[N,'I\'m too old for this, you know. I was too old for it at lunch.']]]},
 gallery:{p:5,v:[[[M,'Somebody\'s knocking. Quiet, all of you, somebody is knocking!'],[T,'It\'s the plumber.']]]},
 standDown:{p:5,v:[[[Z,'Не стрелять! Don\'t shoot! There are people in there. I told you there were people in there.']]]},
 // reactions
 firstTag:{p:3,once:1,ttl:4,v:[[[N,'One. I\'m drawing him with a hat.']]]},
 tagSniper:{p:3,once:1,ttl:8,v:[[[N,'By the mast, with a long rifle. He\'s the only one who likes the view.']]]},
 tagFlare:{p:3,once:1,ttl:8,v:[[[N,'That one carries flares. If one goes up, the whole hill puts its skis on.']]]},
 tracksFound:{p:4,cool:60,ttl:4,v:[[[N,'They\'ve found your footprints. Walk in somebody else\'s.']],[[N,'He\'s reading the snow. Get onto the groomed part.']]]},
 gust:{p:3,once:1,ttl:3,v:[[[N,'I can hear the wind down the telephone. Go while it\'s blowing.']]]},
 cold:{p:3,cool:90,ttl:5,v:[[[N,'Your teeth are chattering. Find a stove.']],[[T,'I can\'t feel the trigger.'],[N,'Then you shouldn\'t be holding it. Get warm.']]]},
 warm:{p:2,once:1,ttl:5,v:[[[T,'There\'s a stove. Ten seconds.'],[N,'Take twenty. Nobody ever regretted a stove.']]]},
 firstShot:{p:3,once:1,ttl:8,v:[[[T,'Eleven years. I only ever shot at paper.'],[N,'I know, dear. Come home and don\'t tell me, or come home and tell me.']]]},
 detected:{p:5,cool:30,ttl:3,v:[[[N,'That\'s shouting. Get behind something!']],[[N,'They know. Move!']]]},
 lost:{p:4,cool:35,ttl:6,v:[[[N,'They\'ve gone quiet. Let them get cold.']],[[N,'I think you\'ve lost them.'],[T,'I think I\'ve lost me.']]]},
 flareUp:{p:5,cool:20,v:[[[N,'Even I heard that. Get out of the light!']]]},
 chase:{p:5,once:1,v:[[[T,'Two behind me. On skis.'],[N,'Are they any good?'],[T,'Better than me on the turns.'],[N,'Then don\'t turn.']]]},
 fall:{p:3,cool:40,ttl:3,v:[[[T,'I\'m fine.'],[N,'You didn\'t sound fine.'],[T,'I fell off a mountain a little.']],[[T,'Ow.'],[N,'Up. Up, up.']]]},
 lowHealth:{p:5,cool:45,ttl:3,v:[[[N,'You\'re hurt. Bandage it, the snow will still be there.']]]},
 deadline:{p:5,once:1,v:[[[N,'Two minutes, Tako. I don\'t want to be the one to tell her.']]]},
 intelAll:{p:3,ttl:20,v:[[[N,'That\'s every page. I\'ll have it read out on the stairs. Properly, with pauses.']]]},
 nagStart:{p:1,cool:60,v:[[[N,'The coal hatch, Tako. Behind the boiler.']]]},
 nagLift:{p:1,cool:60,v:[[[N,'The lift, dear. Below the hotel sign, with the big wheel.']]]},
 nagKey:{p:1,cool:60,v:[[[N,'The panel is inside the upper station. Under the wheel, I should think.']]]},
 nagValve:{p:1,cool:40,v:[[[N,'The gas house. Halfway down, small roof, large pipe.']]]},
 nagGallery:{p:1,cool:40,v:[[[N,'All the way down. Maro says she can hear skis, but she\'s been saying that since four.']]]}
};

export const PLACES=[
 {id:'patrol',x:-30,z:18,r:14,v:[[T,'Ski patrol hut. There\'s a stove going.'],[N,'Then somebody will be back for it.']]},
 {id:'cornice',x:-20,z:-540,r:16,v:[[T,'That edge isn\'t ground. It\'s only snow being polite.']]},
 {id:'kazbek',x:60,z:-552,r:12,v:[[T,'I can see Mkinvartsveri from up here.'],[N,'Say good evening for me.']]},
 {id:'pines',x:-205,z:-10,r:26,v:[[T,'Somebody planted these.'],[N,'My Vakho\'s school. One tree each. They were promised shade.']]}
];

// Captain Ostrovoy on the piste loudspeakers. Always the perfect host.
export const PA=[
 'Good afternoon. Rental boots are due back by five. All boots have been returned. There are no guests.',
 'The piste is now closed for grooming. It will reopen for further grooming.',
 'Hot wine is served on the terrace from four. This is a joke for the staff. There is tea.',
 'The red flag means avalanche danger. It has been red for nine days. Please enjoy the terrace.',
 'Whoever made the snowman outside the command post: it is very like. Please remove the towel.',
 'At six the slope will be cleared. You may hear a loud noise. This is the mountain, on schedule.',
 'Уважаемые гости, подъёмник работает до семнадцати часов. (Dear guests, the lift runs until five.)',
 'The lift mechanic is asked to stop ringing three times. Nobody knows what three means.'];
export const PA_ALARM='This is Captain Ostrovoy. There is somebody on the mountain without a lift pass. Please be careful, all of you.';

export const TALK=[
 {id:'guests',n:2,l:[[0,'He had me lay the breakfast tables again.'],[1,'For who?'],[0,'Forty covers. Folded napkins.'],[1,'What happens after?'],[0,'We eat forty small breakfasts.']]},
 {id:'dog',n:2,l:[[0,'Zimin says he heard a dog. Under the road.'],[1,'There\'s no dog on the list.'],[0,'That\'s what they told him.'],[1,'Did you hear it?'],[0,'I heard something. I came inside.'],[1,'Yes. Me too.']]},
 {id:'snow',n:2,l:[[0,'You\'re from the north. This should be nothing.'],[1,'I\'m from a city. We had a tram.'],[0,'I told the lads you wrestled bears.'],[1,'I had a hamster.']]},
 {id:'wages',n:2,l:[[0,'If the road opens, there\'s wages.'],[1,'And if it doesn\'t?'],[0,'Then we\'re doing this for nothing.'],[1,'We could do nothing for nothing. At home.']]},
 {id:'learn',n:2,l:[[0,'I went down the small slope yesterday. Standing up.'],[1,'All of it?'],[0,'The end part. The old mechanic pushed me.'],[1,'Was he laughing?'],[0,'He rang the bell three times.']]},
 {id:'thermos',n:1,l:[[0,'Come on. Unscrew. Unscrew, you pig.'],[0,'Fine. Stay hot in there. Without me.']]},
 {id:'phone',n:1,l:[[0,'No, it\'s beautiful, Lena. It\'s like the calendar in your mother\'s kitchen.'],[0,'Yes, that month. All the time that month.'],[0,'I know. I\'d rather have the kitchen.']]}
];

export const RANKS={S:['Fresh snow','Not a line on it to show you were there. Vazha rang three times, and somebody finally asked him what it meant.'],A:['Clean run','The snow took a few notes. The wind has already lost them.'],B:['Hard landing','Everyone is home. There is a Tako-shaped hole on Piste 4.'],C:['Avalanche','It worked. The mountain would like a word.']};

// For src/missions/second-winter.js. 'ride', 'use' and mode:'ski' are NEW objective features; the others exist.
export const objectives=[
 {id:'out',type:'reach',text:'Reach the lift without a fuss',at:[0,4],r:7,say:'reachLift',nag:'nagStart',save:'lift'},
 {id:'ride',type:'ride',text:'Ride the lift to the upper station',at:[30,-570],say:'top',nag:'nagLift',save:'top'},
 {id:'key',type:'use',text:'Pull the firing key',at:[30,-574],hold:2,say:'key',nag:'nagKey',save:'key'},
 {id:'valve',type:'use',text:'Ski to the gas house and shut the valves',at:[-28,-228],hold:4,mode:'ski',under:300,say:'valve',nag:'nagValve',save:'valve'},
 {id:'gallery',type:'reach',text:'Ski to the gallery ahead of the snow',at:[-334,150],r:12,mode:'ski',say:'gallery',nag:'nagGallery',save:'gallery'},
 {id:'dig',type:'use',text:'Dig out the door',at:[-334,150],hold:5}];
export const side={undetected:'Stay undetected until the key is out',radio:'Take the brigade\'s radio from the mast hut',intel:'Collect the winter post\'s papers'}; // radio: NEW
export const goals=[
 {id:'ghost',name:'Fresh snow',text:'Reach the gas house without being detected.'}, // NEW test: baths counts the whole mission
 {id:'noAlarm',name:'Dark sky',text:'Finish with no flare fired by a soldier.'},
 {id:'paper',name:'Only paper',text:'Finish without killing anyone.'}, // NEW
 {id:'noFall',name:'On both feet',text:'Reach the gallery without a fall.'}, // NEW
 {id:'fast',name:'Better than forty-first',text:'Finish in under 14 minutes.',under:14*60},
 {id:'partisan',name:'The hard way',text:'Finish on Partisan.'}];
export const won=['Nine people home','ცხრა ადამიანი სახლშია']; // CHECK Georgian

// Text on signs and props (canvas textures).
export const SIGNS=[
 {id:'title',ka:'მეორე ზამთარი',en:'The Second Winter'},
 {id:'hotel',ka:'სასტუმრო ენძელა',en:'Hotel Endzela (snowdrop)'}, // CHECK natural as a hotel name
 {id:'lift',ka:'საბაგირო',ru:'ПОДЪЁМНИК',en:'Lift'}, // CHECK: everyday Georgian word for a chairlift
 {id:'danger',ka:'ზვავსაშიშია',ru:'ЛАВИНООПАСНО',en:'Avalanche danger'}, // CHECK Georgian
 {id:'closed',ka:'გზა დაკეტილია',ru:'ДОРОГА ЗАКРЫТА',en:'Road closed'}, // CHECK Georgian: wording on real road signs
 {id:'gas',ru:'ГАЗ. НЕ КУРИТЬ',en:'Gas. No smoking'},
 {id:'panel',ru:'ПУСК',en:'Fire'}, // CHECK Russian: the usual label on a firing panel
 {id:'warm',ru:'ОБОГРЕВ',en:'Warming point'},
 {id:'phone',ka:'სასწრაფო ტელეფონი',ru:'ТЕЛЕФОН ЭКСТРЕННОЙ СВЯЗИ',en:'Emergency telephone'} // CHECK both
];
// Also CHECK, Russian: the three spoken-over-radio barks 'Снегоход пошёл!', 'Ракета! Все на лыжи!', 'Отставить! Лопаты сюда!' (natural for soldiers?).
