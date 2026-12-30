// Reactive dialogue. RADIO[key]={p priority, once?, cool? seconds, ttl? seconds it may wait, v:[variants]}; a variant is [[speaker,text],...].
// Priorities: 0 bark, 1 ambient, 2 place/overheard, 3 reaction, 4 objective, 5 urgent.
const N='Nanuli',T='Tako',O='Otar',L='Luka',Z='Zaira',B='Major Belsky';
// 'Nice evening' is a recorded line: keep it for the evening. Without a city clock the hour is unknown and it is left out.
export const timely=(lines,hour)=>hour>=17&&hour<23?lines:lines.filter(l=>!/\bevening\b/i.test(l));
export const RADIO={
 // mission spine
 start:{p:4,v:[[[N,'I have the kettle on and the good chair. Binoculars first, child. Count them before they count you.'],[T,'You sound like my coach.'],[N,'Your coach had a worse view.']]]},
 restart:{p:4,v:[[[N,'Again, from the wall. Binoculars first.']],[[N,'I\'m still here. The tea is not as good, but I\'m still here.']],[[N,'Take your time. They\'re not going anywhere, that\'s the whole problem.']]]},
 firstTag:{p:3,once:1,ttl:4,v:[[[N,'Good, I\'ve got him written down.']]]},
 tagSniper:{p:3,once:1,ttl:8,v:[[[N,'That one has a long rifle and a chair. Stay out of his street.']]]},
 tagHeavy:{p:3,once:1,ttl:8,v:[[[N,'The big one is wearing half a car. Go for the head, or go around.']]]},
 tagOfficer:{p:3,once:1,ttl:8,v:[[[N,'That\'s the Major\'s adjutant. Look how he folds that towel.'],[T,'And the Major?'],[N,'Behind his blinds. He doesn\'t like to watch.']]]},
 scouted:{p:4,v:[[[N,'That will do. Three ways down: the wall stairs, the lanes by the mosque, or the gorge. The gorge is the quiet one.'],[T,'And the wet one.']]]},
 scoutSkipped:{p:4,v:[[[N,'Going already? Fine. I\'ll count, you walk.']]]},
 allTagged:{p:3,once:1,v:[[[N,'That\'s every one I know about. I\'ve run out of envelope.']]]},
 arrive:{p:4,v:[[[N,'You\'re in the quarter. Two alarm boxes, one wire each. Cut them and nobody comes to help.'],[N,'And your father is by the square. I didn\'t want to say it first.']]]},
 half:{p:3,once:1,v:[[[N,'Half of them gone. Zaira\'s neighbour has opened one shutter.']]]},
 lastTwo:{p:3,once:1,v:[[[N,'Two left. Don\'t hurry now, that\'s when people fall over things.']]]},
 lastOne:{p:4,once:1,v:[[[N,'One left, Tako.']]]},
 clearedQuiet:{p:5,v:[[[N,'That\'s all of them. I didn\'t hear a thing, and I hear everything.'],[N,'The flag, Tako. The pole in the bath square.']]]},
 clearedLoud:{p:5,v:[[[N,'That\'s all of them. You can stop now. Breathe.'],[N,'The flag, Tako. The pole in the bath square.']]]},
 flagEarly:{p:4,cool:15,v:[[[N,'Not yet. If it goes up now they\'ll only shoot at it, and Zaira will hear about it.']]]},
 // stealth and noise
 stealthKill:{p:3,once:1,v:[[[N,'I was looking right at him and I missed it.'],[T,'Good.']]]},
 stealthFive:{p:3,once:1,v:[[[N,'Five, and not a shutter has moved. Forty-first, they said.']]]},
 // on the way to the meeting, only if he does not find it (story/betlemi-reminder.js)
 toBetlemi:{p:2,once:1,ttl:4,v:[[[N,'Betlemi, Tako. West of the baths, near the bell tower. Someone is waiting there for you.']]]},
 // at the top of the cable (story/cable-cue.js): Tako to herself. She watches the man at the landing and the one in the street
 cableWait:{p:3,ttl:1,v:[[[T,'(whispering) Wait… Watch the man at the landing. Could take half a minute.']]]},
 cableStreet:{p:3,ttl:1,v:[[[T,'(whispering) Not yet. One is coming up the street.']]]},
 cableNow:{p:4,ttl:.6,v:[[[T,'(whispering) Now.']]]},
 cableNowFirst:{p:4,ttl:.6,v:[[[T,'(whispering) Now.'],[T,'(whispering) He can still turn round.']]]},
 suspicious:{p:3,cool:50,ttl:2,v:[[[N,'One of them is looking your way. Be furniture.']],[[N,'Someone heard that. Stay still.']],[[N,'Down, down. He\'s turning.']]]},
 suspicionOver:{p:3,cool:60,ttl:4,v:[[[N,'He\'s given up. They always blame the cat.']],[[N,'He\'s going back. You can breathe out.']]]},
 detected:{p:5,cool:30,ttl:3,v:[[[N,'They\'ve seen you! Get behind something!']],[[N,'That\'s you they\'re shouting about. Move!']],[[N,'They know. Get off the street!']]]},
 loud:{p:3,once:1,ttl:5,v:[[[N,'Well, the street is awake.']]]},
 lost:{p:4,cool:35,ttl:6,v:[[[N,'They\'ve lost you. Stay lost.']],[[N,'They\'re walking back. Let them.']],[[N,'It\'s gone quiet. Are you all right?'],[T,'Ask me later.']]]},
 grenade:{p:3,cool:90,ttl:4,v:[[[N,'I felt that in the teacups.']],[[N,'Mind the domes. They\'re older than both of us.']]]},
 manyKills:{p:3,once:1,ttl:6,v:[[[N,'Tako. Slow down a little.'],[T,'I\'m trying.']]]},
 officerDown:{p:4,ttl:10,v:[[[N,'The adjutant\'s down. The loudspeaker has gone quiet.'],[T,'And Belsky?'],[N,'His car left by the river road. He took the ink.']]]},
 lowHealth:{p:5,cool:45,ttl:3,v:[[[N,'You\'re hurt, child. Bandage it, now.']],[[N,'I can hear you breathing. Find a doorway and patch yourself up.']],[[N,'Tako. Sit down somewhere and stop bleeding.']]]},
 cageSeen:{p:3,once:1,ttl:10,v:[[[N,'The grey coat by the cage is Kruchin. He kicks the bucket out from under your father.'],[T,'And the others?'],[N,'They look at the river. They\'ve become very good at the river.']]]},
 // optional work
 alarmCutFirst:{p:4,v:[[[T,'One box cut.'],[N,'Good. The other one has the same wire. They have a budget.']]]},
 alarmCutAll:{p:4,v:[[[T,'That\'s the last alarm box.'],[N,'Now they can shout all they like. It\'s a good city for shouting.']]]},
 alarmNorth:{p:5,v:[[[N,'The north box, Tako! Trucks coming down the embankment.']]]},
 alarmSouth:{p:5,v:[[[N,'South alarm! Get off the road, Tako. I can see their trucks.']]]},
 alarmLate:{p:4,v:[[[N,'The wire’s dead, but the call got through. Stay under cover.']]]},
 alarm:{p:5,v:[[[N,'That\'s the alarm. Trucks on the embankment. Get off the road, Tako.']]]},
 reinforcements:{p:5,cool:20,v:[[[N,'They\'re here. I can see headlights and a lot of boots.']],[[N,'More of them. Put a wall between you.']]]},
 otarFree:{p:4,v:[[[O,'You\'re thin.'],[T,'Papa. Your eye.'],[O,'I fell on a sergeant. Did you see my mitt? They took my mitt.']]]},
 lukaFree:{p:4,v:[[[L,'Is he gone? The one in grey?'],[T,'Go. Stay low.'],[L,'I signed something. Tell them I signed it. Is my bassoon...'],[T,'Later, Luka. Go.']]]},
 zairaFree:{p:4,v:[[[Z,'Is that my tablecloth in your bag?'],[T,'Keep your head down, Zaira.'],[Z,'The good one?']]]},
 captivesAll:{p:4,ttl:25,v:[[[N,'Three out. There were eleven names on that cage since New Year. I\'m going to put more water in the kettle.']]]},
 intelAll:{p:3,ttl:20,v:[[[N,'That\'s all their paperwork. I\'ll read it to the courtyard. With voices.']]]},
 // nudges when nothing happens for a while
 nagScout:{p:1,cool:60,v:[[[N,'Tag three of them through the binoculars and I\'ll keep track from here.']],[[N,'It\'s a lovely view. It was also lovely before the garrison.']]]},
 nagDescend:{p:1,cool:60,v:[[[N,'Down the hill, Tako. The stairs by the wall, the lanes, or the gorge.']],[[N,'Your knees are thirty-four. Mine would have been there by now.']]]},
 nagClear:{p:1,cool:60,v:[[[N,'Throw a stone if one of them won\'t move. It worked on my brother.']],[[N,'They\'re still about. Use the tall grass, it\'s the only thing the brigade ever let grow.']],[[N,'Look for the ones standing alone.']]]},
 nagFlag:{p:1,cool:45,v:[[[N,'The square, Tako. The pole. People are pretending not to watch.']],[[N,'Whenever you like. It has only been three years.']]]}
};
// One-time lines on entering a real place (metres; see the map).
export const PLACES=[
 {id:'mosque',x:-63,z:107,r:32,v:[[N,'That\'s the Juma Mosque. Two kinds of prayer under one roof, and never a quarrel about it. Go softly.']]},
 {id:'gorge',x:-150,z:142,r:38,v:[[T,'I can hear the waterfall.'],[N,'Good. So can they, instead of you.']]},
 {id:'stairs',x:-84,z:22,r:18,v:[[N,'Mind the stairs. One of them is loose, and nobody will admit which.']]},
 {id:'chreli',x:-4,z:94,r:26,v:[[N,'The blue tiles. Every poet who came here washed first and wrote after.']]},
 {id:'royal',x:15,z:12,r:26,v:[[T,'The main runs right under here. I can feel it\'s still hot.'],[N,'Three years I\'ve been boiling a pot.']]}
];
// Major Belsky on the loudspeaker while things are calm.
export const PA=[
 'Attention. A towel has been reported missing. This is the sixty-first towel.',
 'Residents are reminded that balconies are for standing, not for observing.',
 'The smell is natural and requires no further written complaints.',
 'Whoever is feeding the cat is asked to stop. The cat has been informed.',
 'The hot water will be restored to residents following a review. The review has not been scheduled.',
 'Good morning again. Backgammon with detainees is not permitted. Losing to them is not permitted either.',
 'A resident has complained about shouting near the bath square. The resident has since withdrawn the complaint, and moved.',
 'Would the person singing in the second courtyard please finish the song or not begin it.'];
export const PA_ALARM='This is Major Belsky. All posts, stay calm, stay in pairs. Residents, please remain indoors. Please.';
// Overheard while undetected. Lines are [who, text]; who indexes the enemies involved. One-person entries are muttering or a phone.
export const TALK=[
 {id:'candles',n:2,l:[[0,'I bought those candles from the market. The brown ones, on a string.'],[1,'And?'],[0,'They don\'t light.'],[1,'That\'s churchkhela. It\'s walnuts and grape juice.'],[0,'I\'ve been burning dessert.'],[1,'For how long?'],[0,'Since the power cut.']]},
 {id:'backgammon',n:2,l:[[0,'How much do you owe the old man now?'],[1,'Eleven cigarettes.'],[0,'He\'s in a cage. How is he beating you?'],[1,'He says I play like someone waiting for orders.'],[0,'Is he wrong?'],[1,'That\'s what cost me the eleventh.']]},
 {id:'twoweeks',n:2,l:[[0,'What did they tell you? When you signed.'],[1,'Two weeks. Guard a railway.'],[0,'Have you ever seen the railway?'],[1,'I asked the Captain once. He said it was classified.'],[0,'I think it just isn\'t here.']]},
 {id:'supra',n:2,l:[[0,'I got invited to a dinner. Up those stairs, the blue door.'],[1,'You went?'],[0,'I went to check papers. They gave me a chair.'],[1,'And the papers?'],[0,'Six hours. Nine toasts. One was to my mother. They don\'t know my mother.'],[1,'Don\'t put that in the log.'],[0,'I cried a bit.'],[1,'Really don\'t put that in the log.']]},
 {id:'balcony',n:2,l:[[0,'That old woman is on her balcony again.'],[1,'She\'s hanging washing.'],[0,'It\'s the same shirt. She\'s hung it four times since midnight.'],[1,'Maybe it\'s still wet.'],[0,'She waved at me. By name.']]},
 {id:'bath',n:2,l:[[0,'You ever been in? The baths?'],[1,'Officers only.'],[0,'My first week, before the order. An old man scrubbed me. I lost a layer. I felt about nine years old.'],[1,'Was it worth it?'],[0,'I\'ve been trying to get arrested by him ever since.']]},
 // who: the soldier who must be person 0
 {id:'standing',who:'cageGuard',n:2,l:[[0,'Up. Did I say sit? Up!'],[1,'He\'s sixty-seven, Sergeant. He\'s been standing since midnight.'],[0,'Would you like to stand with him?'],[1,'No, Sergeant.'],[0,'Then what do you see over there?'],[1,'The river, Sergeant.']]},
 {id:'hush',n:2,l:[[0,'So the old man throws a double six, and he looks at me, and he says...'],[1,'Shh. Kruchin.'],[0,'Good evening, Sergeant.'],[1,'Good evening, Sergeant.'],[1,'He\'s gone. What did the old man say?'],[0,'Nothing. I forget.']]},
 {id:'reeds',who:'cageGuard',n:2,l:[[0,'The student had little reeds for his pipe. In a box. I broke them.'],[1,'All of them?'],[0,'One by one. He counted. Out loud, I made him.'],[1,'Ah.'],[0,'You\'re not laughing.'],[1,'No, no. It\'s funny.']]},
 {id:'soup',n:2,l:[[0,'Where does their soup go?'],[1,'Down the drain. Kruchin reads them the menu first.'],[0,'Somebody should say something.'],[1,'Somebody should.'],[0,'Cold tonight.'],[1,'Very cold.']]},
 {id:'fork',n:2,l:[[0,'Is he coming today?'],[1,'Who?'],[0,'With the fork. The Colonel.'],[1,'Don\'t say it out here.'],[0,'The cage goes quiet when they hear it.'],[1,'So do we.']]},
 {id:'beans',n:2,l:[[0,'Twenty to twelve again. Beans.'],[1,'On the radio? The old woman?'],[0,'Every night. The same beans. Who is she cooking for?'],[1,'Write it down as beans.']]},
 {id:'cage',who:'cageGuard',n:1,l:[[0,'Quiet in there! Did I ask if you were thirsty? I asked for quiet.'],[0,'Who are you looking at? Nobody\'s coming. Look at them. They\'re all admiring the river.']]},
 {id:'phone',n:1,l:[[0,'No, Mama, it\'s warm. It\'s very warm. That\'s the whole point of the place.'],[0,'Yes, I\'m eating. A woman here charges us triple.'],[0,'No, she\'s right to. I can\'t talk long.'],[0,'Soon. They said soon. I know they said it last time.']]},
 {id:'cat',n:1,l:[[0,'Don\'t look at me like that. I\'ve got nothing.'],[0,'All right. I\'ve got sausage.'],[0,'You didn\'t get it from me. You\'re a civilian.']]},
 {id:'report',n:1,l:[[0,'"Oh-four hundred. Nothing to report. Smell continues."'],[0,'"Oh-five hundred. Nothing to report. Smell continues."'],[0,'How do you spell sulfur?']]}
];
export const RANKS={S:['Mekise','Not a mark on the quarter. Otar inspected it and found one small thing, which is his highest praise.'],A:['Good neighbour','Clean work. The courtyard will talk about it, with improvements.'],B:['Noisy neighbour','The quarter is free and the whole street is awake.'],C:['Burst pipe','It worked. Nobody would call it plumbing.']};
