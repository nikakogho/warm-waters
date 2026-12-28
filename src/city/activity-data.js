import {placeBoards} from './survey-sites.js';
// Street requests are finite, stable and independent of the two story garrisons.
// Coordinates are desired pedestrian stops. The live city snaps them to its walk grid.
const collect=(x,z,verb)=>({x,z,kind:'parcel',verb});
const cut=(x,z,verb)=>({x,z,kind:'cut',verb});
const watch=(x,z,verb)=>({x,z,kind:'watch',verb});
const gate=(x,z,verb)=>({x,z,kind:'gate',verb});
const job=(id,title,brief,stages,cash,xp,seconds=0)=>({id,title,brief,stages,cash,xp,seconds});
export const boards=[
 {district:'baths',label:'Baths',x:-116,z:24,yaw:-1.5,jobs:[
  job('laundry','Clean sheets','The night porter left a key in the laundry basket. Take it to the washhouse.',[
   collect(-91,28,'Lift the linen bundle'),collect(-45,13,'Leave the brass key')],34,100),
  job('lists','Guest register','The brigade lists every guest. Read both plate numbers through your binoculars.',[
   watch(-30,-22,'Read the first plate'),watch(-17,27,'Read the second plate')],48,140),
  job('boiler','No hot water','Two recording lines run to the boilers. Cut both. The relay will squeal.',[
   cut(-14,43,'Disconnect the listening line'),cut(-45,13,'Cut the washhouse circuit')],80,190),
  job('film','Wet negatives','The photographer in Betlemi has a darkroom. Get the film there before it fogs.',[
   collect(-138,-50,'Collect the exposed film'),collect(-346,-134,'Seal the darkroom tin')],100,210,155)
 ]},
 {district:'stairs',label:'Betlemi',x:-362,z:-106,yaw:.4,jobs:[
  job('evening','Evening edition','They took our press. We still have carbon paper. Pick up the copy and post it in two lanes.',[
   collect(-389,-86,'Take the carbon copies'),collect(-413,-86,'Post the first copy'),collect(-327,-87,'Post the second copy')],65,145),
  job('antenna','Wrong frequency','Use binoculars on the teal relay marker. Then snip the feed near the hill.',[
   watch(-343,-131,'Read the receiver number'),cut(-315,-91,'Disconnect its aerial')],75,180),
  job('bell','Quiet feet','The watchman is asleep. Carry this note past the garrison without shooting.',[
   collect(-413,-86,'Pick up the folded note'),collect(-315,-91,'Slide it into the postbox')],90,200),
  job('school','The school run','Show our couriers the old west road. Drive through all three turquoise gates.',[
   gate(-388,-156,'Drive up Betlemi'),gate(-405,-210,'Drive through the cutting'),gate(-335,-232,'Drive past the school')],105,220,95)
 ]},
 {district:'liberty',label:'Liberty Square',x:-311,z:-248,yaw:1.57,jobs:[
  job('time','Station clocks','Spot the time codes on two relay posts with binoculars. The last tram driver needs both.',[
   watch(-315,-272,'Read the west dial'),watch(-287,-313,'Read the east dial')],35,115),
  job('mail','Undelivered','Mail has been sitting in the sorting office for weeks. Two letters can go home today.',[
   collect(-334,-278,'Take the two envelopes'),collect(-267,-297,'Deliver to the cobbler'),collect(-373,-241,'Deliver to the teacher')],65,150),
  job('meters','Free current','Pull the taps diverting power from the square. Watch for the carrier.',[
   cut(-281,-267,'Unplug the east tap'),cut(-313,-343,'Disconnect the patrol feed')],80,190),
  job('ice','Cold chain','A clinic in Vera is running out of insulin. Walk, drive or ride the Metro.',[
   collect(-293,-268,'Collect the cold pack'),collect(-291,-506,'Fill the clinic fridge')],98,220,92)
 ]},
 {district:'rustaveli',label:'Rustaveli',x:-291,z:-447,yaw:-1.57,jobs:[
  job('seats','Empty seats','Read two occupation seals on the boulevard through binoculars.',[
   watch(-289,-390,'Read the theatre seal'),watch(-315,-433,'Read the archive seal')],55,125),
  job('seal','The seal maker','The print shop needs ink. Keep the delivery quiet and do not fire a shot.',[
   collect(-291,-471,'Pick up the ink'),collect(-348,-454,'Hand over the ink')],55,150),
  job('signal','Ghost signal','The regiment is monitoring the avenue. Cut its two signal boosters.',[
   cut(-291,-410,'Cut the opera feed'),cut(-313,-485,'Cut the park feed')],95,215),
  job('loop','Night bus','Trace the night bus circuit by car. Watch your speed at the camera.',[
   gate(-300,-345,'Pass the camera'),gate(-300,-313,'Reach the roundabout'),gate(-288,-286,'Keep east of the column'),gate(-300,-242,'Finish by the bakery')],110,235,112)
 ]},
 {district:'mast',label:'Mtatsminda',x:-446,z:-305,yaw:-1.57,jobs:[
  job('tickets','One last ride','Collect the old tickets and take them to the stall under the wheel.',[
   collect(-465,-249,'Collect a roll of tickets'),collect(-441,-227,'Restock the kiosk')],42,110),
  job('flares','Hill watch','The wardens marked two emergency caches. Confirm both through binoculars.',[
   watch(-465,-311,'Read the hill post'),watch(-441,-241,'Read the fairground post')],65,145),
  job('loud','A little peace','Knock out two loudspeakers on the mountain before the next announcement.',[
   cut(-465,-279,'Disconnect the mast speaker'),cut(-449,-231,'Unplug the fairground speaker')],82,180,75),
  job('descent','First descent','Take a vehicle down the mountain road and through Vera before the gates shut.',[
   gate(-456,-337,'Start down the hill'),gate(-456,-450,'Follow the switchback'),gate(-376,-463,'Pass the park'),gate(-304,-463,'Finish by Rustaveli')],125,250,120)
 ]}
];
export const boardsFor=u=>u?.survey?placeBoards(u.roads,boards):boards;
export const quietIds=new Set(['bell','seal']);
