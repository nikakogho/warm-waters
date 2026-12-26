// DRAFT 2 of the texts for the winter mission, "The Second Winter". Story and design: second-winter.md; the plot of the whole game: ../STORY-ARC.md. Nothing loads this file yet.
// Same shapes as src/story/data.js (secondWinter), src/story/lines.js (RADIO, PLACES, PA, TALK, RANKS) and src/missions/baths.js (objectives, side, goals).
// CHECK = a native speaker should read this line first. Coordinates: [x,z] of second-winter-slope.json.
// NEW = needs code that does not exist yet (shot, bark kind, objective type or goal test).

// To merge into SPEAKER in story/data.js.
export const SPEAKER={lift:'Vazha',driver:'Maro',teacher:'Eteri',captain:'Captain Ostrovoy',colonel:'Colonel Lyutov',corporal:'Corporal Zimin',private:'Private Lomov'};
export const cast=[
 {id:'lyutov',name:'Lieutenant Colonel Rodion Lyutov',role:'Head of the Order Section',age:52,bio:'White sheepskin, tuning fork, a medal he awarded himself. Makes prisoners sing for their bread and calls them his choir. He has no ear at all. In three years nobody has dared to tell him.'},
 {id:'ostrovoy',name:'Captain Gleb Ostrovoy',role:'Commander, winter post',age:44,bio:'Holds a ski resort with no guests and runs it as if they were late. Perfect manners. He knows there are nine people under the road, and has mentioned it to nobody who did not already know.'},
 {id:'zimin',name:'Corporal Mitya Zimin',role:'Avalanche technician',age:23,bio:'Heard the knocking on the first day. Reported it twice, in good handwriting, and then did as he was told.'},
 {id:'lomov',name:'Private Pyotr Lomov',role:'Soldier',age:20,bio:'Was at the baths, was at the viewpoint. Once left bread by a cage and was sick with fear for a week. Sent up here for riding a cable.'},
 {id:'vazha',name:'Vazha',role:'Lift mechanic',age:61,bio:'Has kept the same cable turning for thirty years, for four different owners. Speaks mostly by lift bell. One ring is go, two is stop, three is his opinion.'},
 {id:'maro',name:'Maro',role:'Minibus driver',age:44,bio:'Tbilisi to Stepantsminda, twice a day. The brigade took her bus to carry prisoners north, and took her with it. Has everyone in the gallery on a rota.'},
 {id:'eteri',name:'Eteri',role:'Prisoner',age:66,bio:'Taught geography for forty years. Fourteen months in a cellar she can describe exactly. She does not describe the rest.'}];

export const secondWinter={
 mission:{name:'The Second Winter',place:'Gudauri, the military road',time:'18:20',
  brief:'In April the snow has come back and buried the mountain road. A bus of prisoners is trapped in a gallery under it. The brigade knows, and will bring the slope down on them at half past seven. Ride the lift up, stop the gas cannons, and ski down to the door.',
  routes:['Piste 4, wide and watched','The back gully, deep and quiet','Straight down under the lift']},

 intro:[ // 57 s. All shots NEW.
  {id:'road',anchor:'road',seconds:9,shot:'Evening. The military road runs into a snowbank and does not come out. Low sun, blue shadow, one bent sign.',card:'Gudauri. April. Five weeks after the baths.',
   lines:[{at:1,seconds:7,speaker:'Tako',via:'vo',text:'In April the winter came back. There is one road over the mountains, and it went under.'}]},
  {id:'phone',anchor:'boiler',seconds:14,shot:'Hotel boiler room. Tako under a pipe in her work jacket, earpiece in. The spanner stops.',
   lines:[{at:.4,seconds:5,speaker:'Nanuli',via:'radio',text:'That old exchange set you carried home still has the road lines on it. One of them is ringing.'},
    {at:5.8,seconds:2.2,speaker:'Tako',via:'live',text:'Who is it?'},
    {at:8.4,seconds:5,speaker:'Nanuli',via:'radio',text:'Nine people. Have you eaten? Never mind. Listen to her.'}]},
  {id:'gallery',anchor:'gallery',seconds:13,shot:'Inside the avalanche gallery: a minibus with barred windows, nine people, snow packed to the roof at both ends. Maro at the emergency phone. Nobody is sitting close to the door.',
   lines:[{at:.5,seconds:5.4,speaker:'Maro',via:'radio',text:'They took my bus to drive prisoners north. The snow came, and the guards walked home.'},
    {at:6.4,seconds:5.6,speaker:'Maro',via:'radio',text:'We rang the brigade first. They know we\'re here. They said thank you and hung up.'}]},
  {id:'choir',anchor:'hotel',seconds:13,shot:'The hotel terrace. A dozen soldiers in a row in the wind, singing badly. One has no gloves. A man in a white sheepskin taps a tuning fork and listens to it, delighted.',
   lines:[{at:1.5,seconds:4,speaker:'Colonel Lyutov',via:'live',text:'From the top. And with joy. I can hear who has no joy.'},
    {at:6.5,seconds:5.5,speaker:'Tako',via:'vo',text:'Lyutov. At the baths they went quiet when they said his name. The soldiers too.'}]},
  {id:'boiler',anchor:'boiler',seconds:8,shot:'Tako wipes her hands and lifts the grate of the coal hatch. Settle into her eyes.',card:'THE SECOND WINTER',
   lines:[{at:.5,seconds:5.5,speaker:'Tako',via:'vo',text:'They are looking for a woman with a rifle. Nobody ever looks at the plumber.'}]}],

 outro:[ // 70 s. NEW shots. Lines marked ALIVE are left out when no soldier of the line lived.
  {id:'light',anchor:'gallery',seconds:15,shot:'Snow falls inward and there is light. Maro climbs out and looks along the soldiers, one face at a time. Their rifles lie in the snow.',
   lines:[{at:.8,seconds:3,speaker:'Maro',via:'live',text:'Which of you heard us knocking?'}, // ALIVE
    {at:4.8,seconds:2.6,speaker:'Corporal Zimin',via:'live',text:'I did. On Monday. I wrote it down.'}, // ALIVE
    {at:8,seconds:1.6,speaker:'Maro',via:'live',text:'And then?'}]}, // ALIVE. He has no answer; hold on him.
  {id:'hand',anchor:'gallery',seconds:12,shot:'Lomov holds out a hand to an old woman in a thin coat. Eteri looks at it and climbs out without it. She puts a tangerine in Tako\'s glove.',
   lines:[{at:1,seconds:3.6,speaker:'Private Lomov',via:'live',text:'I left you bread once. At the baths. By the cage.'}, // ALIVE
    {at:6,seconds:2.4,speaker:'Eteri',via:'live',text:'Yes. Once.'}]}, // ALIVE
  {id:'form',anchor:'hotel',seconds:13,shot:'Ostrovoy alone at the reception desk with a telephone and a form. On the terrace behind him, a row of footprints and nobody in it.',
   lines:[{at:.4,seconds:3.4,speaker:'Captain Ostrovoy',via:'live',text:'There were people on the road, Major. Nine. We knew.'},
    {at:4.4,seconds:2.6,speaker:'Major Belsky',via:'radio',text:'The form says none.'},
    {at:7.4,seconds:2,speaker:'Captain Ostrovoy',via:'live',text:'I signed it too.'},
    {at:10,seconds:2.6,speaker:'Major Belsky',via:'radio',text:'Then we shall have to amend the form.'}]},
  {id:'eteri',anchor:'road',seconds:13,shot:'Night. The minibus crawls south behind the plough. Eteri beside Tako, peeling nothing, looking at her hands.',
   lines:[{at:.6,seconds:5.4,speaker:'Eteri',via:'live',text:'A man mended their telephones. Under a park. He told us a recipe through the wall. Beans.'},
    {at:7,seconds:2.6,speaker:'Eteri',via:'live',text:'Vakho. He was very exact about the garlic.'},
    {at:10.4,seconds:2,speaker:'Nanuli',via:'radio',text:'Say that name again.'}]},
  {id:'son',anchor:'backdrop',seconds:17,shot:'Tbilisi, one lit window above the bath quarter. Nanuli with the heavy exchange set on the kitchen table, two plates laid, one of them dusty.',card:'მეორე ზამთარი',
   lines:[{at:.6,seconds:2,speaker:'Tako',via:'radio',text:'You have a son.'},
    {at:3.2,seconds:2.6,speaker:'Nanuli',via:'live',text:'I have a son. Two years in May.'},
    {at:6.6,seconds:2.2,speaker:'Tako',via:'radio',text:'You could have told me.'},
    {at:9.6,seconds:5.6,speaker:'Nanuli',via:'live',text:'You\'d have gone up that mountain looking for one person. There were nine.'}]}],

 barks:{
  idle:['Ноги не чувствую. (I can\'t feel my feet.)','Don\'t hum. He\'ll hear you humming.','Whose turn is it at the stove?','He was flat this morning. Did I say that? I didn\'t say that.','Кофе замёрз. В руке. (The coffee froze. In my hand.)','Four days of snow. I\'ve run out of things to say to you.','I can still hear it. The knocking. You can\'t? Fine.'],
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
  wide:['Выше бери. Выше. (Aim higher. Higher.)','I can\'t see her. I can\'t see her, sir!','Господи, прости. (God forgive me.)','Just shoot at the snow. Just the snow.'], // the line, while he watches them
  section:['За Полковника! (For the Colonel!)','He is watching, so aim properly!','Дверь! Засыпай дверь! (The door! Bury the door!)'], // his two own men
  refuse:['Нет. (No.)','Не буду. (I won\'t.)','Лопаты сюда! (Bring shovels!)']},

 // In the order of mission.papers.
 notes:[
  {id:'order',title:'Order No. 140: Clearing of the road',author:'Maj. A. Belsky, at the request of the Order Section',body:'The road has been closed to traffic since Monday. A closed road is an empty road. No search of the galleries is therefore required.\n\nThe slope is to be brought down at 19:30. Lt. Col. Lyutov is expected in the north in the morning to receive a medal.',remark:'Belsky\'s good ink. He always knows exactly what not to ask.'},
  {id:'log',title:'Avalanche log, page 9',author:'Cpl. D. Zimin',body:'Mon. New snow on old ice. Knocking from the gallery, regular, in threes. Reported.\nTue. Knocking. Reported. Told that it is the pipe.\nWed. Knocking. Told that if I hear it again I may go and join it.\nThu. Pipe quiet.',remark:'It wasn\'t quiet. He stopped writing.'},
  {id:'list',title:'Transfer list, one page',author:'Order Section',body:'Nine lines. Eight names and "driver". Against each: TRANSFERRED NORTH, dated tomorrow.\n\nThe column for the receiving officer is already signed. The column "state of health on departure" says "not applicable", nine times.',remark:'I\'m keeping this. Every name.'},
  {id:'confession',title:'Confessions, for signature',author:'Order Section',body:'"I regret my ingratitude and my wrong opinons. I was not hit."\n\nEight sheets, eight names, the same words. "Opinions" is spelled wrong on all eight.',remark:'He wrote them himself. And nobody told him about the spelling.'},
  {id:'lines',title:'Telephone lines, winter post',author:'Signals',body:'Line 1, hotel. Line 2, upper station. Line 3, road galleries. Out of use. Do not answer.\nLine 4, Tbilisi, Vera. Order Section only.\n\nIn pencil: "Rang four by mistake. Somebody was reading aloud, the same page again and again. There was an echo, like a big cellar."',remark:'Line three is people. So what is line four?'},
  {id:'lomov',title:'Letter, not sent',author:'Private P. Lomov',body:'Mama, I am well. It is only that he makes us stand outside and sing, and Kolya lost two fingers.\n\nThere are people under the road. All of us know it. At supper everyone looked at his plate. I looked at mine too. I wanted to tell somebody, so I am telling you, and I will not send this.',remark:'All of them know. All of them.'}],

 deathLines:['The snow has it all covered by morning.','Nanuli lets the line ring for a long time.','Maro counts again. Nine. She doesn\'t say it aloud.','The road is open by morning. Nobody asks what was on it.','Vazha stops the lift. Two bells.','Somewhere below, a tuning fork, and then a dozen men singing.','The mountain was here first. Try being politer to it.'],
 civilianFail:['You hurt someone who was only trying to get home. We don\'t do that.','Vazha was on your side. So was everyone else on that side of the gun.'],
 // NEW: lines for the other ways to fail.
 timeFail:['Half past seven. The slope comes down. The line to the gallery goes quiet, and Nanuli keeps holding the receiver.'],
 doorFail:['The machine pushes the last of the light out of the doorway. On the telephone, Maro says: oh. Then she says it to the others, more gently.'],
 yieldFail:['He had put it down. You saw him put it down.'], // shot a soldier after the refusal
 slideFail:['The snow was faster. It has had more practice.'],
 loadingTips:['Snow remembers where you walked. So do the people who read it.','Walk in the soldiers\' own footprints and you leave none of yours.','The piste machine wipes out every track behind it. Walk where it has just been.','When the wind rises, they can\'t hear you and can hardly see you. Move then.','A whiteout is a door. It closes again after about twenty seconds.','Turning costs speed. Tucking gains it. Trees don\'t care either way.','Cold hands shake. A stove or a warm engine fixes that in a few seconds.','If the lift stops, sit still. Everybody looks at the chair that moves.','Fire the rifle while gliding straight, never in a turn.','Not everyone who shoots at you is trying to hit you. Look at who is.','A flare in the snow is bright, loud and very hard to explain. Put it where you aren\'t.']
};

const N='Nanuli',T='Tako',V='Vazha',M='Maro',O='Captain Ostrovoy',Z='Corporal Zimin',C='Colonel Lyutov',P='Private Lomov';
export const RADIO={
 // spine
 start:{p:4,v:[[[N,'There\'s a coal hatch behind the boiler. My cousin worked there. Don\'t ask what he used it for.'],[T,'And the lift?'],[N,'Ask for Vazha. He owes me for a phone call in 1994.']]]},
 restart:{p:4,v:[[[N,'Still here. Still ringing. Go on.']],[[N,'Again. Maro is cutting the last tangerines into quarters.']]]},
 reachLift:{p:4,v:[[[V,'You\'re the plumber.'],[T,'Fitter. I need to get up there.'],[V,'Skis are by the door. One bell is go.'],[T,'What happened to your face?'],[V,'I said he was flat.']]]},
 skis:{p:4,once:1,v:[[[T,'These are downhill skis.'],[V,'It\'s a downhill mountain.'],[T,'I raced on the flat. Mine went uphill.'],[V,'Then you\'ll find these easier.']]]},
 board:{p:4,v:[[[V,'Sit when it touches your legs. Don\'t wave at anybody.']]]},
 rideView:{p:2,once:1,ttl:12,v:[[[T,'I can see all of it from here. The post at the top, the gas house, the road.'],[N,'Then tell me, and I\'ll write it down. Envelope and pencil, ready.']]]},
 liftStops:{p:5,v:[[[C,'Stop the lift. I wish to hear the mountain.'],[N,'Tako, be luggage.']]]},
 liftListens:{p:4,v:[[[C,'There. B flat. Is that not B flat, Captain?'],[O,'As you say, Colonel.']]]},
 liftGoes:{p:4,v:[[[V,'He\'s finished listening. It wasn\'t B flat.']]]},
 liftSeen:{p:5,v:[[[V,'They\'ve seen you. I can\'t make it go faster. I can make it go.']]]},
 top:{p:4,v:[[[N,'The firing panel is inside the upper station. There will be a key in it. There always is.'],[T,'And if there isn\'t?'],[N,'Then somebody tidy works there, and we have a problem.']]]},
 key:{p:5,v:[[[T,'I\'ve got the key. The panel\'s dark.'],[O,'The panel has failed, Colonel. Perhaps, given the... perhaps tomorrow?'],[C,'By hand. From the gas house. Five minutes.'],[O,'Yes, Colonel.'],[N,'Can you do this, Tako? On those?'],[T,'We\'ll both find out.']]]},
 radioTaken:{p:3,v:[[[N,'Oh, that\'s clear. You sound like you\'re in my kitchen.'],[T,'I took their radio.'],[N,'Good. Mind the aerial.']]]},
 valve:{p:5,v:[[[T,'Feed\'s shut. Vent\'s open. It\'s only gas in a pipe.'],[N,'And you\'re only a fitter.'],[C,'One is still full? Then fire one. She is on the slope? Better.'],[N,'Tako. Go. Go!']]]},
 slide:{p:5,v:[[[T,'It\'s coming down. The side gully.'],[N,'How far behind you?'],[T,'Ask me at the bottom.']]]},
 slideOver:{p:4,v:[[[N,'Tako? Tako.'],[T,'Still going.'],[N,'I\'m too old for this, you know. I was too old for it at lunch.']]]},
 // The last fight (NEW). lyutovOrder plays while the player already has control; cut it off at once if he dies.
 gallery:{p:5,v:[[[M,'Somebody\'s knocking. Quiet, everybody, that\'s from outside!'],[T,'It\'s the plumber. Stay back from the door.']]]},
 lyutovOrder:{p:5,v:[[[C,'Good evening! One woman at the door, nine mistakes behind it. We shall correct all ten.'],[C,'Rifles. On my note.'],[C,'One. Two. And...'],[C,'I did not hear you.']]]},
 lyutovAgain:{p:5,v:[[[C,'Lomov. Do you miss the cage? There is always room in the cage.'],[C,'Again. From the top. With joy.']]]},
 lyutovCat:{p:5,v:[[[C,'Then I shall do it myself, as usual. Driver! Close that door.']]]},
 lineWide:{p:4,once:1,ttl:4,v:[[[T,'They\'re shooting over my head.'],[N,'All of them?'],[T,'Not the ones in grey.']]]},
 catClose:{p:5,once:1,v:[[[M,'Something\'s pushing the snow in. Tako? It\'s getting darker in here.']]]},
 lyutovDown:{p:5,v:[[[T,'He\'s down.'],[N,'And the others?'],[T,'They\'re just standing there.']]]},
 refuse:{p:5,v:[[[O,'The Colonel\'s order stands until it is withdrawn. Please carry on.'],[P,'Нет.'],[O,'I beg your pardon?'],[P,'No. There are people in there. We\'ve known for three days.']]]},
 digAlone:{p:5,v:[[[N,'Is nobody helping you?'],[T,'There\'s nobody left to.']]]}, // instead of refuse, when the whole line is dead
 lineShot:{p:4,once:1,ttl:6,v:[[[N,'That one was missing you on purpose.'],[T,'I know. I know that now.']]]}, // killed a soldier of the line before Lyutov fell
 // reactions
 firstTag:{p:3,once:1,ttl:4,v:[[[N,'One. I\'m drawing him with a hat.']]]},
 tagSniper:{p:3,once:1,ttl:8,v:[[[N,'By the mast, with a long rifle. He\'s the only one who likes the view.']]]},
 tagFlare:{p:3,once:1,ttl:8,v:[[[N,'That one carries flares. If one goes up, the whole hill puts its skis on.']]]},
 tracksFound:{p:4,cool:60,ttl:4,v:[[[N,'They\'ve found your footprints. Walk in somebody else\'s.']],[[N,'He\'s reading the snow. Get onto the groomed part.']]]},
 gust:{p:3,once:1,ttl:3,v:[[[N,'I can hear the wind down the telephone. Go while it\'s blowing.']]]},
 cold:{p:3,cool:90,ttl:5,v:[[[N,'Your teeth are chattering. Find a stove.']],[[T,'I can\'t feel the trigger.'],[N,'Then you shouldn\'t be holding it. Get warm.']]]},
 warm:{p:2,once:1,ttl:5,v:[[[T,'There\'s a stove. Ten seconds.'],[N,'Take twenty. Nobody ever regretted a stove.']]]},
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
 {id:'pines',x:-205,z:-10,r:26,v:[[T,'Somebody planted these.'],[N,'A school did, from Tbilisi. One tree each. My... somebody\'s boy was very proud of his.']]}
];

// Captain Ostrovoy on the piste loudspeakers, always the perfect host. A line may be {by,text}: the Colonel takes the microphone (NEW); a tuning fork is heard first.
export const PA=[
 'Good afternoon. Rental boots are due back by five. All boots have been returned. There are no guests.',
 'The piste is now closed for grooming. It will reopen for further grooming.',
 'Hot wine is served on the terrace from four. This is a joke for the staff. There is tea.',
 'The red flag means avalanche danger. It has been red for nine days. Please enjoy the terrace.',
 {by:'Colonel Lyutov',text:'This is your Colonel. Tonight, the confession of a geography teacher. I shall read it. She is shy.'},
 {by:'Colonel Lyutov',text:'I have perfect pitch. This has been confirmed by everyone I have asked.'},
 'At half past seven the slope will be cleared. There may be a noise. Please... please enjoy the terrace.',
 'Уважаемые гости, подъёмник работает до девятнадцати часов. (Dear guests, the lift runs until seven.)',
 'The lift mechanic is asked to stop ringing three times. Nobody knows what three means.'];
export const PA_ALARM='This is Captain Ostrovoy. There is somebody on the mountain without a lift pass. Please be careful, all of you.';

export const TALK=[
 {id:'guests',n:2,l:[[0,'He had me lay the breakfast tables again.'],[1,'For who?'],[0,'Forty covers. Folded napkins.'],[1,'What happens after?'],[0,'We eat forty small breakfasts.']]},
 {id:'knocking',n:2,l:[[0,'It\'s stopped.'],[1,'What has?'],[0,'You know what.'],[1,'It\'s the pipe. He said it\'s the pipe.'],[0,'Pipes don\'t knock in threes.'],[1,'Do you want to go and tell him that?'],[0,'No.'],[1,'No.']]},
 {id:'flat',n:2,l:[[0,'He was flat again.'],[1,'Quiet.'],[0,'My mother teaches singing. He is a whole tone flat.'],[1,'Then tell him.'],[0,'You tell him.'],[1,'The lift man told him.']]},
 {id:'snow',n:2,l:[[0,'You\'re from the north. This should be nothing.'],[1,'I\'m from a city. We had a tram.'],[0,'I told the lads you wrestled bears.'],[1,'I had a hamster.']]},
 {id:'wages',n:2,l:[[0,'If the road opens, he goes north for his medal.'],[1,'And if it doesn\'t?'],[0,'He stays.'],[1,'Then I hope it opens.'],[0,'You know what\'s under it.'],[1,'I said I hope it opens. I didn\'t say I sleep.']]},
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
 {id:'gallery',type:'reach',text:'Ski to the gallery ahead of the snow',at:[-296,166],r:12,mode:'ski',say:'gallery',nag:'nagGallery',save:'gallery'},
 {id:'lyutov',type:'boss',text:'Stop Colonel Lyutov before he closes the door',foe:'lyutov',under:90,say:'lyutovDown',save:'refused'}, // NEW
 {id:'dig',type:'use',text:'Dig out the door',at:[-304,160],hold:5}];
export const side={undetected:'Stay undetected until the key is out',radio:'Take the brigade\'s radio from the mast hut',intel:'Collect the winter post\'s papers'}; // radio: NEW
export const goals=[
 {id:'ghost',name:'Fresh snow',text:'Reach the gas house without being detected.'}, // NEW test: baths counts the whole mission
 {id:'noAlarm',name:'Dark sky',text:'Finish with no flare fired by a soldier.'},
 {id:'oneMan',name:'One man',text:'Finish with nobody dead but the Colonel.'}, // NEW
 {id:'noFall',name:'On both feet',text:'Reach the gallery without a fall.'}, // NEW
 {id:'fast',name:'Better than forty-first',text:'Finish in under 16 minutes.',under:16*60},
 {id:'partisan',name:'The hard way',text:'Finish on Partisan.'}];
export const won=['Nine people out','ცხრა ადამიანი გადარჩა']; // CHECK Georgian: "nine people survived"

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
