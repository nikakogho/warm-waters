// Written story content. Structure notes: docs/STORY.md. Reactive radio lines and overheard conversations: lines.js.
// Cutscene shots: {id, anchor (suggested world cineAnchor), seconds, shot (direction), card?, lines:[{at, seconds, speaker, via, text}]}
// via: 'vo' (Tako's thoughts), 'radio', 'pa' (loudspeaker), 'live' (spoken in the scene).
export const SPEAKER={hero:'Tako',handler:'Nanuli',father:'Otar',student:'Luka',baker:'Zaira',officer:'Major Belsky',pa:'Loudspeaker',soldier:'Soldier'};
// campaign: true in every mission. baths: the texts of missions/baths.js.
export const campaign={
 title:{en:'WARM WATER',ka:'თბილი წყალი'},subtitle:'Abanotubani, Tbilisi',
 tagline:'They took the baths. We would like them back.',
 premise:'Three years ago Russia sent the 4th "Granit" Brigade, hired soldiers with their own banner, to Tbilisi for two weeks, to guard a railway. There is no railway in Abanotubani. There is hot water, and they have kept it.',
 hero:{name:'Tamar Gelashvili',short:'Tako',age:34,callsign:'Forty-One',role:'Pipe fitter, sulfur baths',
  bio:'Tako fixes the pipes under the bath quarter, as nobody else will. Before that she was a biathlete, once forty-first in the world. Her father Otar is a mekise, a bath scrubber, and taught her that everyone is the same size without a uniform.',
  motive:'Get her father out. Get the hot water back on. In that order, whatever he says.'},
 cast:[
  {id:'nanuli',name:'Nanuli',callsign:'Balcony',role:'Radio',age:71,bio:'Thirty years on the city telephone exchange, then fifteen on her balcony. She stopped listening to other people\'s calls when she retired. Mostly.'},
  {id:'otar',name:'Otar Gelashvili',role:'Captive',age:67,bio:'Mekise at the baths for forty years. Arrested for washing Major Belsky with cold water. Says it was an accident both times.'},
  {id:'luka',name:'Luka',role:'Captive',age:19,bio:'Conservatory student, second-year bassoon. Carried messages in the case until somebody asked him to play.'},
  {id:'zaira',name:'Zaira',role:'Captive',age:58,bio:'Baker from the next courtyard. Raised her prices for soldiers only, and put it on a sign.'},
  {id:'belsky',name:'Major Arkady Belsky',role:'Outpost commander',age:49,bio:'A tidy man who came to run a supply office and was given a neighbourhood. Polite, tired, and signs every detention order in his own good ink.'}]};
export const baths={
 mission:{name:'Warm Water',place:'Abanotubani, Tbilisi',time:'05:40',
  brief:'The garrison has shut the sulfur baths and is holding our neighbours beside them. Come down from the church, clear the quarter, and put our flag up in the bath square.',
  routes:['Down the stairs by the fortress wall','Through the lanes past the Juma Mosque','Along the stream in the Leghvtakhevi gorge']},

 intro:[ // 55 s
  {id:'river',anchor:'river',seconds:9,shot:'Dawn over the Mtkvari. Blue haze, Metekhi on its cliff, slow push toward the domes.',card:'Tbilisi. Third spring of the Russian occupation.',
   lines:[{at:1.5,seconds:7,speaker:'Tako',via:'vo',text:'A king lost his falcon in a hot spring here, and built a city on the spot. Tbilisi. It means warm.'}]},
  {id:'domes',anchor:'domes',seconds:9.5,shot:'Low across the brick domes, steam from the vents. A patrol walks between them.',
   lines:[{at:.4,seconds:4.8,speaker:'Tako',via:'vo',text:'Three years ago the Russians sent the Granit Brigade for two weeks, to guard the railway.'},
    {at:5.7,seconds:3.2,speaker:'Tako',via:'vo',text:'There is no railway in Abanotubani.'}]},
  {id:'loudspeaker',anchor:'square',seconds:10,shot:'Loudspeaker on a carved balcony. Major Belsky at the window above it, checking his watch. Below, his adjutant folds a towel.',
   lines:[{at:.5,seconds:5,speaker:'Major Belsky',via:'pa',text:'Good morning, residents. The baths remain closed to residents.'},
    {at:5.8,seconds:3.8,speaker:'Major Belsky',via:'pa',text:'Towels remain the property of the brigade.'}]},
  {id:'cage',anchor:'cage',seconds:9.5,shot:'Otar on an upturned bucket in the holding cage, back straight, sleeves still rolled up. One eye is swollen shut. A sergeant in a grey coat kicks the bars as he passes; two soldiers study the river.',
   lines:[{at:.4,seconds:4.4,speaker:'Tako',via:'vo',text:'My father scrubbed backs here for forty years. Last week they gave him the Major\'s.'},
    {at:5.2,seconds:3.6,speaker:'Tako',via:'vo',text:'He used cold water. Twice.'}]},
  {id:'church',anchor:'church',seconds:8,shot:'Narikala. Tako sits against the fortress wall outside the church, threading a magazine in. The radio crackles.',
   lines:[{at:.4,seconds:2.4,speaker:'Nanuli',via:'radio',text:'Tako. Child. Have you eaten?'},
    {at:3,seconds:2.4,speaker:'Tako',via:'live',text:'It\'s twenty to six, Nanuli.'},
    {at:5.6,seconds:2,speaker:'Nanuli',via:'radio',text:'So, no.'}]},
  {id:'overlook',anchor:'overlook',seconds:9,shot:'Over Tako\'s shoulder: the whole quarter below. She tucks a folded red and white cloth into her bag. Settle into her eyes.',card:'WARM WATER',
   lines:[{at:.3,seconds:3,speaker:'Tako',via:'live',text:'This flag is somebody\'s tablecloth.'},
    {at:3.5,seconds:5,speaker:'Nanuli',via:'radio',text:'Zaira\'s good one. The white is bath sheets. Hang it in the square, and don\'t get holes in it.'}]}],

 outro:[ // 39 s. Story raises the flag over the first 6 s.
  {id:'flag',anchor:'flag',seconds:8,shot:'The flag climbs the pole in the bath square and finds the wind. Low sun through the cloth.',
   lines:[{at:2.5,seconds:4.5,speaker:'Nanuli',via:'radio',text:'I see it. There is a wine stain in the corner. That\'s from 1998. Leave it.'}]},
  {id:'balconies',anchor:'balconies',seconds:8,shot:'Shutters open along the wooden balconies. Someone beats a carpet that is not dirty.',
   lines:[{at:.6,seconds:3.4,speaker:'Nanuli',via:'radio',text:'The whole street is on its balconies.'},
    {at:4.3,seconds:3,speaker:'Nanuli',via:'radio',text:'They were all asleep a minute ago, naturally.'}]},
  {id:'valve',anchor:'domes',seconds:8,shot:'Tako puts her weight on a wheel valve. A pipe knocks, then steam rolls up out of the domes.',
   lines:[{at:.5,seconds:3,speaker:'Tako',via:'live',text:'Try the tap.'},
    {at:4,seconds:3.5,speaker:'Nanuli',via:'radio',text:'It smells of eggs. Thank God.'}]},
  {id:'supra',anchor:'square',seconds:9,shot:'A door laid over two crates, bread, a jug, cups that do not match. Otar stands and lifts a glass.',
   lines:[{at:.5,seconds:3,speaker:'Nanuli',via:'radio',text:'Your father wants to make a toast.'},
    {at:3.7,seconds:1.8,speaker:'Tako',via:'live',text:'How long?'},
    {at:5.7,seconds:2.8,speaker:'Nanuli',via:'radio',text:'You should sit down.'}]},
  {id:'bridge',anchor:'river',seconds:6,shot:'Pull back over the river. On the far bank, headlights stop at the bridge. They do not cross. A car door opens and Belsky looks over.',card:'თბილი წყალი',
   lines:[{at:.6,seconds:4.6,speaker:'Tako',via:'vo',text:'They\'ll be back. They left all their towels.'}]}],

 // Shown (nearby, rate limited) when ai emits enemy:bark{enemy,kind}.
 barks:{
  idle:['Eggs. The whole place smells of eggs.','Whose turn is it on the kettle?','Somebody is on that balcony again.','My socks have been damp since April.','That cat is back. Don\'t feed it. Fine, feed it.','Two weeks, they said.','Who put a carpet over the checkpoint sign?'],
  suspicious:['Слышал? (Did you hear that?)','Hello? Is that the cat?','Там кто-то есть. (Something moved over there.)','If that is you, Senya, it isn\'t funny.','Тихо! Подожди. (Hold on. Quiet a second.)','Wait there. I\'ll take a look.'],
  search:['Проверь за куполами! (Check behind the domes.)','They didn\'t go far. Look in the doorways.','Ты — по лестнице. (You take the stairs.)','Look up. They like balconies here.','Somebody was standing right here.','Медленно. Сначала углы. (Slowly. Corners first.)'],
  combat:['Контакт! У стены! (Contact! By the wall!)','Вон там! Стреляют! (There, there! Shooting!)','Ложись! За стену! (Get down! Get behind the brick!)','Вижу! Не выпускай! (I see them, keep them there!)','Move left, I\'ve got you!','Don\'t stand in the open!'],
  reload:['Перезаряжаюсь! (Reloading!)','Пустой! Прикрой! (Empty! Cover me!)','Changing magazine!','Wait, wait, loading!'],
  manDown:['Он упал! Раненый! (He\'s down! Man down!)','Senya? Senya!','Его сняли! В укрытие! (They got him! Get in cover!)','Somebody help him!','We\'ve lost one by the wall!'],
  allClear:['Никого. По местам. (Nothing. Back to your posts.)','Must have been the cat.','Чисто. Мне надо присесть. (All clear. I need to sit down.)','Put it in the log as wind.','They\'re gone. Or they\'re very good.'],
  reinforcements:['Trucks are coming! Hold on!','Тревога! Помощь идёт! (That\'s the alarm! Help is on the way!)','Второе отделение, ко мне! (Second section, over here!)','Keep them busy, we\'ve got friends coming!'],
  // Sergeant Kruchin at the cage while all is calm, and the men near him just afterwards (story/cage.js)
  cage:['Встать! (On your feet!)','Молчать! (Silence!)','Look at the floor. Not at me.','Ask for water again. Go on. Ask.','Stand up when I walk past!'],
  lookAway:['I didn\'t see anything.','Not my post.','Давай отойдём. (Let\'s move along.)','Nice evening. Lovely river.']},

 // Assigned to world.markers.intel in order. remark = Tako's short reaction.
 notes:[
  {id:'towels',title:'Order No. 114: Towels',author:'Maj. A. Belsky',body:'It has come to my attention that brigade towels are appearing on residents\' washing lines. They are not to be shot at. They are to be collected, counted and signed for.\n\nWe are now short by sixty-one. I do not see how sixty-one towels leave a guarded building.',remark:'Sixty-one. Nanuli has been busy.'},
  {id:'otar',title:'Detention record: Gelashvili, O.',author:'Holding post, bath square',body:'Occupation: bath attendant. Offence: cold water, second occasion.\nThe detainee states that the pipe is old. He states that the Major is not.\n\nDay 4: made to stand until morning, by order of Sgt. Kruchin. Four men on duty. No remarks entered.\n\nProperty taken: one scrubbing mitt. The detainee asks for it daily.',remark:'He wants the mitt back. Of course he does.'},
  {id:'letter',title:'Unsent letter',author:'Private P. Lomov',body:'Mama, it is warm here and the food is good when we are allowed to buy it. The baker charges us triple. I think that is fair, but I don\'t say so.\n\nAn old man in the cage is teaching me backgammon through the bars. I owe him eleven cigarettes and I don\'t smoke.\n\nWhen the Sergeant comes I put the board away and look at my boots. Yesterday he took the old man\'s supper because he had won. Nobody said anything. I didn\'t either.\n\nWhen I come home I would like to be asked nothing for a while.',remark:'He should have gone home. Or opened his mouth.'},
  {id:'alarm',title:'Maintenance request, third copy',author:'Signals',body:'The alarm posts share one wire each. Cut the box and that post is dead. If either post sounds, the trucks come from the embankment, no matter who is asking or why.\n\nWe asked for a second wire in autumn. We were sent a poster about vigilance.',remark:'One wire each. I love a small budget.'},
  {id:'pipes',title:'Drawing of the bath pipes',author:'Unknown, in pencil',body:'Somebody has traced the hot main from the springs to the Major\'s private room and crossed out every other branch. In the margin, a different hand has written: "And the neighbours?"\n\nUnder it, in good ink: "Not a military matter."',remark:'One valve. Three years of cold water, and it\'s one valve.'},
  {id:'bassoon',title:'Search report: musical case',author:'Checkpoint, Abano Street',body:'Student stopped with long case. Case contained a bassoon. Student was asked to play. Student played for four minutes.\n\nDetained on suspicion. The sergeant wishes it noted that the suspicion was not about the playing, which was very sad and very nice.\n\nAdded by Sgt. Kruchin: asked again, without the bassoon. The student has signed.',remark:'Signed what?'}],

 deathLines:['Nanuli keeps the kettle on a while longer.','The water stays cold today.','Somebody on a balcony takes the washing in, slowly.','Forty-first in the world. Try for fortieth.','Otar moves one backgammon piece and waits.','The city has been burned down and rebuilt a good many times. Again, then.','Zaira will want to know about the tablecloth.','Belsky signs the report, blots it, and asks about lunch.'],
 civilianFail:['You hurt a neighbour. There is no version of this where that is all right.','That was one of ours. Nanuli has stopped talking.'],
 loadingTips:['Tag soldiers through the binoculars. You will see them through walls, which is how Nanuli has always lived.','Each alarm post runs on one wire. Cut the box before anyone reaches it.','Tall grass hides you if you crouch. It does not hide a rifle going off.','A thrown rock is the oldest trick in the city. It still works.','Three ways down: the wall stairs, the lanes, and the gorge. The gorge is the quiet one.','Two soldiers talking are two soldiers not looking. Listen first.','If they lose you, stay lost. They get tired of searching before you get tired of hiding.','The smell is sulfur. You stop noticing after about twenty years.','Free the captives whenever it is safe. They know when to keep their heads down.','The Juma Mosque is where everybody prays under one roof. Go around it quietly.']
};
export const data={...campaign,...baths};
export default data;
