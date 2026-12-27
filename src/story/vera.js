// Written text of mission "Lamp Nine" (missions/vera.js). What is spoken stands in voices/vera.js; the scenes are played by veraplay.js.
// June, after the night at Nanuli's. Nobody talks to Tako on the radio in this one: what she wants is on a scrap of paper, in pencil.
import {VERA as V} from './voices/vera.js';
export const vera={
 mission:{name:'Lamp Nine',place:'Vera Park, Tbilisi',time:'16:10',
  brief:'Under the park behind the philharmonic lies a shelter that German prisoners dug and everybody forgot. The brigade has the park closed, for the lawns. Somebody down there has been blinking a lamp. Go and see who.',
  routes:['Behind the bar while the two guards are at the far end','Through the guards','Blind the cameras first: the cable box, or the man in the hut']},
 intro:[
  {id:'verapark',anchor:'at:park',seconds:7,shot:'A park in June from above the trees. Nobody in it. Someone in uniform walks along a path, a long way off.',card:'Vera Park. Closed for the lawns.',dolly:[8,-2,3],fov:[50,45],lines:[]},
  {id:'veraswings',anchor:'at:swings',seconds:6,shot:'The playground. The swings hang straight down.',card:'LAMP NINE',dolly:[1.2,.1,-.6],fov:[46,42],lines:[]}],
 // three looks at the city while the tape plays: silent
 watch1:[{id:'verasquare',seconds:4.6,lines:[]}],watch2:[{id:'verastair',seconds:4.4,lines:[]}],watch3:[{id:'verakitchen',seconds:5.2,lines:[]}],
 outro:[
  {id:'veraquiet',anchor:'at:park',seconds:7,shot:'The park again. The loudspeaker on its pole has nothing more to say.',card:'ჩემი ხატია სამშობლო',dolly:[-4,2,-2],fov:[45,48],lines:[]},
  {id:'verastreet',seconds:11,shot:'A street. A boy mending a bicycle, humming it, badly. Across the road a soldier hears it, and looks at the river.',
   lines:[{at:1.2,seconds:4.2,speaker:'A boy',via:'live',text:'(hums the anthem, badly)'}]}],
 barks:{idle:[V.idle1.en,V.idle2.en,V.idle3.en],suspicious:[V.sus1.en,V.sus2.en],search:[V.sea1.en,V.sea2.en],combat:[V.com1.en,V.com2.en],reload:[V.rel1.en],manDown:[V.down1.en,V.down2.en],allClear:[V.clear1.en],reinforcements:[V.more1.en],radio:[V.radio1.en]},
 // markers.intel in this order
 notes:[
  {id:'lawns',title:'Order No. 155: Lawns',author:'Park commandant',body:'The park is closed so that the lawns may recover. Personnel keep to the paths.\n\nPersonnel are not to ask what the lawns are recovering from.'},
  {id:'soup',title:'Complaint',author:'Lower level, second shift',body:'The soup has been the same soup since April. We do not mean the same recipe.\n\nWe ask for bread that was baked in this country. There is a bakery three hundred metres above us. We can smell it when the hatch is open.'},
  {id:'drill',title:'Drill plan, 1978',author:'Civil defence, district',body:'On the signal, 400 citizens go down in 11 minutes. Children first, by classes. Each takes water for one day.\n\nPencilled underneath: "We tried it. Forty minutes, and nobody would leave Mrs. Keti\'s dog."'},
  {id:'jars',title:'Battery room, log',author:'Shelter engineer',body:'One hundred and ten jars. Eleven still hold.\n\nThe lower switch cuts everything: lamps, cameras, loudspeakers. The generator does not care. It only wants somebody to listen to it.\n\nLast line, another hand: "Do not top them up with tea again."'},
  {id:'dig',title:'Pencil on a cement bag',author:'',body:'Room 19 to room 94, fourteen metres. The long way round is a hundred and fifty, and they always start at the far end.\n\nWe bolted it from our side. If you can read this, you came the right way. Follow the arrows.'}],
 deathLines:['A lamp blinks in a room with nobody in it.','The swings hang straight down.','Two cups stay on a table.','The park is closed. It says so on the gate.'],
 civilianFail:['He had put his hands down. There is no version of this where that is all right.','That was somebody\'s lineman.'],
 loadingTips:['The man in the hut watches what the cameras see. Without him they are only cameras.','The two guards stop at both ends of their round, always for the same time.','The lock behind the bar is old. The box is as high as you are when you crouch.','A torch shows you the room, and shows the room you.','Below, a loud shot travels a long way. So does a steel door.']};
