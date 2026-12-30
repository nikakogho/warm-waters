// Everything written for mission 2, "The Stairs" (missions/stairs.js). Formats: data.js (cutscenes, barks, notes) and lines.js (radio, places, loudspeaker, talk).
// Three weeks after the baths. The brigade has collected the radios of Sololaki and listens to the quarter from the viewpoint above it. Captain Sedov (invented) runs the post: a listener by trade, who tells himself that he only writes things down. Some soldiers here are friendly, some are openly cruel, and the others see it and say nothing; what is done to people shows in traces only, and nobody jokes about it.
const N='Nanuli',T='Tako',O='Otar',L='Luka',Z='Zaira',S='Captain Sedov';
export const stairs={
 mission:{name:'The Stairs',place:'Sololaki, Tbilisi',time:'05:10',
  brief:'The brigade has taken every radio in Sololaki and listens from the viewpoint above the courtyards. Two people who argued about it have not come home. Cut the generator that feeds the searchlights and bring the radios home.',
  routes:['Up the Betlemi stairs and along the lanes','By the lower street and the stair to Kldisubani','Round by the 144 Steps and down from the ridge']},
 intro:[ // 36 s
  {id:'hill',anchor:'at:vista',seconds:9.5,shot:'Sololaki before dawn: roofs in blue, a few lamps, three hard white beams from the ridge.',card:'Sololaki. Three weeks after the baths.',dolly:[14,-3,-8],fov:[50,44],
   lines:[{at:1.4,seconds:7.2,speaker:T,via:'vo',text:'We took the baths back. So the brigade went from door to door in Sololaki and took the radios. Every kitchen.'}]},
  {id:'beams',anchor:'at:lights',seconds:9.5,shot:'Up the slope to the viewpoint: mast, canopy, a searchlight swinging over the courtyards.',dolly:[5,3,-4],fov:[42,34],
   lines:[{at:.5,seconds:4.6,speaker:S,via:'pa',text:'Good morning, Sololaki. The light is for your protection. Please do not wave at it.'},
    {at:5.6,seconds:3.4,speaker:T,via:'vo',text:'He used to be a sound engineer. Now he listens to us.'}]},
  {id:'foot',anchor:'at:stairs',seconds:8,shot:'The foot of the Betlemi stairs. Worn steps going up into the dark between two houses.',dolly:[0,.5,-3],fov:[52,46],
   lines:[{at:.6,seconds:6.4,speaker:T,via:'vo',text:'My grandmother carried coal up these stairs, twice a day. I have carried pipe. It is the same stairs.'}]},
  {id:'overlook',anchor:'overlook',seconds:9,shot:'Over Tako\'s shoulder, up the street. The last radio in the quarter whispers in her ear. Settle into her eyes.',card:'THE STAIRS',
   lines:[{at:.3,seconds:2.4,speaker:T,via:'live',text:'Nanuli? They missed yours?'},{at:3,seconds:5.4,speaker:N,via:'radio',text:'It was in the oven. Nobody looks in an oven, they think it will ask them to stay for dinner.'}]}],
 outro:[ // 30 s
  {id:'dark',anchor:'at:roofs',seconds:8,shot:'The same roofs, no beams. Only windows now, and one of them opens.',dolly:[-8,2,-5],fov:[46,42],
   lines:[{at:.8,seconds:5.8,speaker:N,via:'radio',text:'No light on my ceiling. Three weeks I have been undressing in the pantry.'}]},
  {id:'kitchens',anchor:'at:landing',seconds:12,shot:'In the street below the 144 Steps. Neighbours in coats over pyjamas, radios passed from hand to hand.',dolly:[1.2,.2,.3],fov:[46,38],
   cast:[{type:'hero',look:'tako',at:[-283.4,-90.6],to:[-284.6,-89.4],anim:'talk'},{type:'captive',look:'otarwell',at:[-284.6,-89.2],to:[-283.4,-90.6],anim:'idle'},{type:'captive',look:'zaira',at:[-282.6,-89],to:[-283.4,-90.6],anim:'cheer'},{type:'civilian',at:[-280.6,-90.4],to:[-283.4,-90],anim:'idle'},{type:'captive',look:'luka',at:[-281.4,-88.8],to:[-283.4,-90],anim:'idle'}],
   lines:[{at:.5,seconds:3,speaker:Z,via:'live',text:'This one is not mine. Mine has flour in it.'},{at:3.9,seconds:3.4,speaker:O,via:'live',text:'Take it anyway. Then she has to visit you.'},{at:7.8,seconds:3.6,speaker:T,via:'live',text:'Papa. That is how you ended up with three samovars.'}]},
  {id:'morning',anchor:'at:dawn',seconds:10,shot:'From the empty viewpoint, east: the first line of light over the fortress. On the table one receiver is still warm.',card:'დილა მშვიდობისა',dolly:[2,.4,-3],fov:[48,42],
   lines:[{at:.6,seconds:5.4,speaker:N,via:'radio',text:'Good morning, all balconies. And good morning, Captain, if you are still listening.'},{at:6.3,seconds:3.2,speaker:N,via:'radio',text:'The beans want more salt than that.'}]}],
 barks:{
  idle:['How many steps is it? I lose count at ninety.','Somebody down there is frying onions. At five.','The Captain is humming again.','My knees were fine before this posting.','Who waters these plants? Somebody waters these plants.','Don\'t lean on that railing. It is older than Russia.','I dreamt in Georgian. I don\'t know any Georgian.','Окно закрой, старая! Второй раз не попрошу! (Shut that window, old woman! I won\'t ask twice!)','Third floor again. Somebody should teach them to be afraid of a knock.'],
  suspicious:['Стой. Кто на лестнице? (Hold on. Who is on the stairs?)','Hello? If you live here, go inside.','Что-то упало. (Something fell.)','That was a roof tile. Tiles don\'t walk.','Тихо. Слушай. (Quiet. Listen.)','Wait. I\'ll look round the corner.'],
  search:['Проверь дворы! (Check the courtyards!)','Look up as well. They go over the roofs here.','Свет сюда! (Get the light over here!)','Ты — вниз, я наверху. (You go down, I stay up here.)','Every courtyard has a second door. Find it.','Kick the doors in. Who are they going to complain to?','Осторожно, ступеньки. (Careful, the steps.)'],
  combat:['Контакт! На лестнице! (Contact! On the stairs!)','Вон там, у стены! (There, by the wall!)','В укрытие! (Take cover!)','I see them, I see them!','Обходи двором! (Go round through the yard!)','Stay off the steps, you\'re in the open!'],
  reload:['Перезаряжаюсь! (Reloading!)','Пустой! Прикрой! (Empty! Cover me!)','Can\'t see the magazine. Wait!','Changing!'],
  manDown:['Он упал! Помогите ему! (He\'s down! Help him!)','Санитара! (Medic!)','Somebody\'s hurt on the steps!','They got him! Stay low!'],
  allClear:['Никого. Возвращаемся. (Nobody. Back we go.)','A cat. This city is mostly cats.','Чисто. Ненавижу эти лестницы. (Clear. I hate these stairs.)','Write down: wind.','Gone. All right. Slowly back up.'],
  reinforcements:['Тревога! Машины идут! (Alarm! The trucks are coming!)','Hold on, they\'re coming up the street!','Помощь снизу и с хребта! (Help from below and from the ridge!)','Two minutes! Keep them busy!']},
 // markers.intel in this order
 notes:[
  {id:'orders',title:'Order No. 131: Receivers',author:'Maj. A. Belsky',body:'Following the events at the baths, all radio sets in Sololaki are to be collected, labelled and stored. Residents are to be given a receipt.\n\nSeveral residents have asked for a receipt for the receipt. Give it to them. We have the paper.',remark:'Belsky. He must have had a warm bath and thought of us.'},
  {id:'inventory',title:'Inventory of confiscated sets',author:'Quartermaster, 4th "Granit" Brigade',body:'Kitchen sets, 41. Car radios, 6. School set with microphone, 1. Exchange apparatus, heavy, origin unknown, 1.\nToaster, 1 (brought in by mistake).\nSet 17: stained. Cleaned. The owner has signed that he fell.\n\nThe best three are used by the post. The others are in crates on the lane and make noises at night.',remark:'The heavy one is Nanuli\'s. She never said they took it. And seventeen is Archil, from the third floor. Archil doesn\'t fall.'},
  {id:'transcript',title:'Intercept 212, 23:40',author:'Listening post, viewpoint',body:'FEMALE VOICE, ELDERLY: ...and you leave the beans until they give up. Then walnuts, and don\'t be a coward with the garlic.\nSECOND VOICE: How long?\nFEMALE VOICE: Until your mother would eat it.\n\nAssessment: code. "Beans" possibly ammunition.\nIn a different hand: It is a recipe. I have tried it. Sedov.',remark:'That is her lobio. He has got it all wrong, he used the wrong beans. She reads it out every night at twenty to twelve. I never asked why.'},
  {id:'letter',title:'Letter, not posted',author:'Corporal M. Belov',body:'Dear Lena, they gave us a searchlight and a hill. All night I light up other people\'s washing. Yesterday a small girl on a balcony made a rabbit with her hands, in my beam, on the wall of the church. So I held it still for a while.\n\nThe Captain saw. He said nothing. Then he said the ears were good.',remark:'I know that girl. She does a very good dog as well.'},
  {id:'zipline',title:'Notice at the upper station',author:'Post commander',body:'The tourist cable from the viewpoint to the roofs is out of service. It is to be removed when a tool is found.\n\nUntil then nobody is to ride it. This includes Private Lomov. This includes a second time.',remark:'So it holds a private. Good to know.'}],
 deathLines:['Nanuli turns the oven off and listens to nothing.','The beam goes over the roofs again, and again.','Stairs are patient. They have waited for worse.','A small girl on a balcony makes a bird with her hands.','Zaira puts one loaf aside, in case.','Captain Sedov writes down the time, and takes his headphones off.'],
 civilianFail:['You hurt a neighbour. There is no version of this where that is all right.','That was one of ours. Nanuli has stopped talking.'],
 loadingTips:['A searchlight finds you standing or crouching. Wait for it to pass.','No generator, no searchlights. An explosion next to it works too, and so does everybody\'s hearing.','It is dark. Away from lamps and beams they need longer to see you.','The hill is a way too. So are the roofs.']};
export const RADIO={
 start:{p:4,v:[[[N,'Whisper, Tako. He hears us both, and he takes notes. Get up on the long roof under the hill first. From there you see everything.'],[T,'Which one is the long roof?'],[N,'The long one.']]]},
 restart:{p:4,v:[[[N,'From the bottom again. That is what stairs are like.']],[[N,'I have not moved. Neither has the light.']],[[N,'The long roof first. And keep out of the white.']]]},
 onRoof:{p:4,v:[[[T,'I\'m up. I can see the post.'],[N,'Good. Binoculars. Three of them at least, and tell me where the light stands.']]]},
 firstTag:{p:3,once:1,ttl:4,v:[[[N,'Written down. On the back of a receipt they gave me.']]]},
 tagSniper:{p:3,once:1,ttl:8,v:[[[N,'One on a tower with a long rifle. He sees what the light sees.']]]},
 tagHeavy:{p:3,once:1,ttl:8,v:[[[N,'He came up all those stairs in that armour? His poor mother.']]]},
 tagOfficer:{p:3,once:1,ttl:8,v:[[[N,'That will be the Captain. Headphones round his neck?'],[T,'Yes.'],[N,'He has very good ears. I say that as a professional.']]]},
 scouted:{p:4,v:[[[N,'Now the generator. It is in the yard east of Saint George\'s, I hear it through my pillow. Cut it and the lights are three expensive buckets.']]]},
 scoutSkipped:{p:4,v:[[[N,'In a hurry. Fine. The generator is in the yard east of Saint George\'s. Follow the noise.']]]},
 allTagged:{p:3,once:1,v:[[[N,'That is all of them. My receipt is full.']]]},
 powerCutDay:{p:5,v:[[[N,'The transformer has stopped. I\'d forgotten this hill could be quiet.'],[T,'Three sets, you said?'],[N,'One on the lane by the trucks, one under the 144 Steps, and one the Captain uses himself.']]]}, // in the city the sun may be up by then
 powerCut:{p:5,v:[[[N,'Oh. Oh, look at that. Stars.'],[T,'Three sets, you said?'],[N,'One on the lane by the trucks, one under the 144 Steps, and one the Captain uses himself.']]]},
 radio1:{p:4,ttl:14,v:[[[T,'One set. It still has a price on it, in roubles.'],[N,'The old kind of roubles. Keep going.']]]},
 radio2:{p:4,ttl:14,v:[[[T,'Second one. It says "Property of School Number 6".'],[N,'They used it for gymnastics. One, two, three, four.']]]},
 radiosAll:{p:5,v:[[[T,'That\'s all three. Nanuli, one of these is from the exchange.'],[N,'Is it. Well. Mind the dial, it sticks. That one still has the road lines on it. And the ones they forgot.'],[T,'There\'s a tape in this one.'],[N,'Does it say what\'s on it?'],[T,'It says do not record over.'],[N,'Then don\'t.'],[N,'Take the tourists\' cable from the viewpoint, down to the roofs. Then the street, and the foot of the stairs.']]]},
 half:{p:3,once:1,v:[[[N,'I count half. You are not here for that, Tako. You are here for radios.']]]},
 lastTwo:{p:3,once:1,v:[[[N,'Two left up there.']]]},
 lastOne:{p:4,once:1,v:[[[N,'One left. He must be wondering where everybody is.']]]},
 stealthKill:{p:3,once:1,v:[[[N,'I heard nothing. And I was listening.']]]},
 stealthFive:{p:3,once:1,v:[[[N,'Five. The whole hill is holding its breath.']]]},
 suspicious:{p:3,cool:50,ttl:2,v:[[[N,'Someone stopped walking. Stay in the dark part.']],[[N,'He heard that. Be a flowerpot.']],[[N,'Still. Still. He\'s listening.']]]},
 suspicionOver:{p:3,cool:60,ttl:4,v:[[[N,'Boots again. Good, he\'s walking.']],[[N,'He\'s blamed the cat. There is always a cat.']]]},
 detected:{p:5,cool:30,ttl:3,v:[[[N,'They\'ve seen you! Out of the light!']],[[N,'That shouting is about you. Get round a corner!']],[[N,'Off the stairs, Tako! Into a yard!']]]},
 loud:{p:3,once:1,ttl:5,v:[[[N,'So much for whispering.']]]},
 lost:{p:4,cool:35,ttl:6,v:[[[N,'They\'ve lost you. It\'s a good quarter for that.']],[[N,'They\'re going back to their places. You find one too.']]]},
 grenade:{p:3,cool:90,ttl:4,v:[[[N,'My windows! They were the only straight thing in this house.']]]},
 manyKills:{p:3,once:1,ttl:6,v:[[[N,'Tako. That\'s enough, if it can be enough.']]]},
 officerDown:{p:4,ttl:10,v:[[[N,'The Captain has gone off the air.'],[T,'Yes.'],[N,'He had nearly got the beans right. And he heard everything they did here, and wrote it down very neatly.']]]},
 lowHealth:{p:5,cool:45,ttl:3,v:[[[N,'You\'re hurt. Sit on a step and tie it up.']],[[N,'I can hear it in your breath. Bandage. Now.']]]},
 alarmCutFirst:{p:4,v:[[[T,'One alarm box cut.'],[N,'Two more. They have learned to count since the baths.']]]},
 alarmCutAll:{p:4,v:[[[T,'Last box.'],[N,'Then nobody is coming up those stairs but the milk.']]]},
 alarm:{p:5,v:[[[N,'The alarm! They will come up from the lower street, and along the ridge. Do not be between them.']]]},
 reinforcements:{p:5,cool:20,v:[[[N,'Boots on the lower street. Many. Go up, or go round.']],[[N,'More of them, and out of breath already.']]]},
 intelAll:{p:3,ttl:20,v:[[[N,'All their papers. I will correct the recipe and send it back.']]]},
 nagRoof:{p:1,cool:60,v:[[[N,'Up the stairs, then the upper street, then the lane on the right. There is a ladder behind the long house.']],[[N,'If you are tired, stop at the bell tower. Everybody does.']]]},
 nagScout:{p:1,cool:60,v:[[[N,'Tag three of them, and I can tell you when they move.']],[[N,'It\'s a fine roof. Zaira\'s brother proposed on it. She said no, but she liked the roof.']]]},
 nagPower:{p:1,cool:60,v:[[[N,'The yard east of Saint George\'s. If you can hear yourself think, you are not close enough.']],[[N,'Count the light. It goes round, it has no imagination.']]]},
 nagRadios:{p:1,cool:60,v:[[[N,'The radios, Tako. The lane, the 144 Steps, the viewpoint.']],[[N,'If one of them is playing dance music, that is Mrs. Lali\'s.']]]},
 nagOut:{p:1,cool:45,v:[[[N,'The cable, the roofs, the foot of the stairs. Down is easier, they say. Not with knees.']],[[N,'It\'s getting light. Come home.']]]}};
export const PLACES=[
 {id:'bell',x:-478,z:-90,r:13,v:[[N,'That\'s the Betlemi bell tower. They asked us not to ring it. So we are all very punctual at not ringing it.']]},
 {id:'fire',x:-436,z:-88,r:9,v:[[T,'The fire temple. Older than the street.'],[N,'Older than arguing about the street. Leave it in peace.']]},
 {id:'george',x:-347,z:-70,r:13,v:[[N,'Saint George\'s of Kldisubani. My cousin was married there. Twice. Go quietly past.']]},
 {id:'steps',x:-272,z:-46,r:13,v:[[T,'A hundred and forty-four steps.'],[N,'A hundred and forty-three. One was stolen.']]},
 {id:'ridge',x:-376,z:5,r:18,v:[[T,'I can see the whole city from here.'],[N,'Is my kitchen light on? Turn round. Is it?']]}];
export const PA=[
 'This is the listening post. Would the lady with the recipe please repeat the quantity of walnuts.',
 'Residents are reminded that radios may be collected on presentation of a receipt, after a review. There is no date for the review.',
 'To the person making animals in the searchlight: thank you. That is enough for tonight.',
 'The generator is loud. We are aware that the generator is loud.',
 'Please do not count the steps aloud at night. It is being written down as a code.'];
export const PA_ALARM='This is Captain Sedov. All posts to the generator yard. Residents, stay in your kitchens. Away from the windows, please.';
export const TALK=[
 {id:'steps144',n:2,l:[[0,'A hundred and forty-four. I counted.'],[1,'I got a hundred and forty-three.'],[0,'Did you count the first one?'],[1,'Is the first one a step, or is it the street?'],[0,'Don\'t start that. The last pair argued until sunrise.']]},
 {id:'listening',n:2,l:[[0,'What do they talk about, all night?'],[1,'Food. Who is ill. Who is pretending to be ill.'],[0,'And us?'],[1,'We come up. Between the weather and the bins.'],[0,'What do they say?'],[1,'That we look thin.']]},
 {id:'third',n:2,l:[[0,'The old man on the third floor wouldn\'t let go of his radio. So I helped him down the stairs.'],[1,'He is seventy.'],[0,'He was slow. Is that going in your log?'],[1,'No.'],[0,'So what did you see?'],[1,'Nothing. I was looking at the light.']]},
 {id:'window',n:2,l:[[0,'That one opens her window again, I\'ll put a stone through it. And then I\'ll go up.'],[1,'She has a child up there.'],[0,'Then the child will learn something. You have a problem with that?'],[1,'It\'s cold. That\'s all I said. It\'s cold.']]},
 {id:'door',n:2,l:[[0,'The heavy one put his boot through a radio last night. In front of the children.'],[1,'It was on the list. He was collecting it.'],[0,'He laughed.'],[1,'What did you do?'],[0,'I gave them a receipt.']]},
 {id:'noise',n:2,l:[[0,'What was on line four? You went white.'],[1,'Noise.'],[0,'What sort of noise?'],[1,'Somebody reading a confession. Then he reads it again. Then again.'],[0,'Tell the Captain.'],[1,'The Captain taught me to write "noise".']]},
 {id:'toaster',n:2,l:[[0,'The woman came about her toaster again.'],[1,'Give it back, then.'],[0,'It\'s on the inventory. I\'d have to take it off the inventory.'],[1,'And?'],[0,'And then there would be a gap where a toaster was.']]},
 {id:'home',n:2,l:[[0,'When it gets light you can see the whole river from up there.'],[1,'You like it here.'],[0,'I like looking at it. I think it would like me more if I bought a ticket.']]},
 {id:'cold',n:1,l:[[0,'Two weeks. Bring a light jacket.'],[0,'Light jacket. Three years.']]},
 {id:'song',n:1,l:[[0,'What is that song? The one from the third window.'],[0,'Da da, dum... no.'],[0,'Every night she stops before the end.']]}];
export const RANKS={S:['Exchange operator','Nobody heard you, and somebody up there was listening for a living.'],A:['Good connection','Clean work. The radios were warm when they got home.'],B:['Crossed line','The radios are back, and everybody has a story about the noise.'],C:['Wrong number','It worked. The whole hill was on the line.']};
