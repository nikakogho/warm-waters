// Everything written for "Two Cups" (missions/cups.js). Spoken lines: voices/cups.js; the two watched scenes take theirs from there. Formats: data.js.
import {CUPS} from './voices/cups.js';
const at=(at,id,seconds,via='radio')=>({at,seconds,speaker:CUPS[id].who==='belsky'?'Major Belsky':'Nanuli',via,text:CUPS[id].en,voice:id}),form='The form is signed. Nobody checks the box.',major='The Major is pleased. The form is complete.';
export const FORM=form,MAJOR=major;
export const cups={
 mission:{name:'Two Cups',place:'Nanuli\'s house, Tbilisi',time:'23:40',brief:'Late evening. Nanuli calls Tako home for tea.',routes:['Over the roofs and down the ladder','Up on the terrace, round the gallery, to the kitchen door']},
 intro:[ // 56 s
  {id:'cupsRing',seconds:17.5,shot:'Night. Nanuli\'s kitchen. The exchange set on the table; a line she does not know rings. She answers and says nothing.',card:'Nanuli\'s kitchen.',lines:[at(5.6,'b1',5),at(11.4,'b2',5.6)]},
  {id:'cupsNews',seconds:14.5,shot:'Her face. Behind her the door; something is pushed under it.',lines:[at(.4,'b3',6.6)]},
  {id:'cupsPhoto',seconds:10.5,shot:'A photograph on the floor: Vakho, thin, with today\'s paper, by a wall with a green stripe.',lines:[at(1,'b4',4),at(5.6,'b5',4.2)]},
  {id:'cupsForm',seconds:15,shot:'She has the photograph in her hand. The line closes.',lines:[at(.5,'b6',4),at(5.4,'n0',2.4,'live'),at(8.4,'b7',4.4)]}],
 outro:[{id:'cupsBack',seconds:5.5,shot:'Tako looks back once: a lit window at the top of the house, somebody standing in it.',lines:[]},
  {id:'cupsKeeps',seconds:12,shot:'The kitchen. The knife on the table, handle towards her, two cups, both full. The set rings, Belsky\'s line. She watches it. She does not pick it up.',lines:[]}],
 barks:{suspicious:['Тихо. (Quiet.)'],search:['На галерее смотри! (Check the gallery!)','За бельём! (Behind the washing!)','Она в доме. (She\'s in the house.)'],
  combat:['Вон она! (There she is!)','Брось. Брось, говорю. (Drop it. Drop it, I said.)','Не стрелять! Своего заденешь! (Hold fire! You\'ll hit him!)'],reload:['Перезаряжаюсь! (Reloading!)'],
  manDown:['Подними автомат, тряпка! (Pick up that rifle, you rag!)','Санитара! (Medic!)'],hurt:['Не стреляй. Не стреляй, всё. (Don\'t shoot. Don\'t. That\'s it.)','У меня мать в Туле. (My mother\'s in Tula.)','Я не на смене! (I\'m off shift!)'],allClear:['Никого. (Nobody.)']},
 notes:[],deathLines:[major],civilianFail:['You hurt a neighbour. There is no version of this where that is all right.'],
 loadingTips:['[F] is for close quarters: a rifle in your face, a wrist, a man who has not seen you.','Washing on a line hides you if you crouch behind it.','A lamp can be unscrewed, or shot. In the dark they need longer to see you.']};
export const RANKS={S:['Two cups','Nobody will ask you what happened in the kitchen.'],A:['Down the stairs','Out of the house, on your own feet.'],B:['Over the yard','Out of the house. It was loud.'],C:['Out','You got out.']};
