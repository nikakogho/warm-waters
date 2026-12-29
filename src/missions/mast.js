import {text,radio} from '../story/mast.js';
const guard=(id,at,look,patrol,type='rifleman')=>({id,at,look,patrol,type});
export default {
 remember:({rustaveli:r})=>!r?null:r.seen?'They’re still giving out my description on the dispatch set. They got the coat right.':'They’re calling dispatch for their list. They haven’t worked out where it went yet.',
 id:'mast',map:'mast',title:'One More Turn',ka:'კიდევ ერთი წრე',
 people:['rifleman','officer','tako'],spawn:{at:[65,89],look:[3,10]},exit:[-316,26],
 enemies:[
  guard('path',[30,51],[10,23],[[20,45],[36,47]]),
  guard('truck',[7,50],[19,43],[[1,57],[18,57]]),
  guard('stairs',[19,34],[41,59],[[34,33],[33,25]]),
  guard('north',[-18,-12],[-12,5],[[-13,-23],[-24,-21]]),
  guard('gate',[16,20],[12,29],[[19,25],[15,27]]),
  guard('watch',[26,19],[12,12],null,'officer'),
  guard('loading',[-17,18],[-9,26],[[-23,29],[-26,3]]),
  guard('tower',[-7,6],[8,13],[[-12,7],[-9,-7]],'heavy'),
  guard('switch',[9,-4],[13,14],[[12,-14],[13,3]]),
  guard('fair',[-256,22],[-270,31],[[-260,31],[-260,17]]),
  guard('ticket',[-286,16],[-255,17],null,'officer'),
  guard('fence',[-276,31],[-300,33],[[-284,40],[-291,32]]),
  guard('box',[-303,22],[-291,24],[[-309,19],[-299,27]],'heavy'),
  guard('tram',[-315,46],[-300,27],[[-309,44],[-319,43]]),
  guard('treeline',[-277,4],[-252,4],[[-265,-7],[-289,-3]])
 ],
 reinforcements:{kinds:['rifleman','rifleman','heavy','rifleman'],rally:[9,12],from:[{at:[-45,13],look:[1,2]},{at:[-43,14],look:[2,1]},{at:[38,6],look:[2,2]}]},
 alarms:['yard','gate'],ammo:[[54,79],[17,20],[-235,14],[-254,34]],medkits:[[56,78],[5,4,70],[-230,12],[-289,16]],
 barrels:[{id:'service',at:[26,26]},{id:'ticket-oil',at:[-261,18]}],
 radios:[{id:'relay',at:[-4.9,-.5,70]}],
 loadout:{weapons:['crossbow','ak','pistol'],throwables:{grenade:2,molotov:1},mines:1},
 objectives:[
  {id:'base',type:'reach',at:[3,9.75,0],r:4,text:'Find the yellow ladder on the south face',say:'base',save:'base'},
  {id:'east',type:'reach',at:[8.75,-3,23],rise:22.7,r:3.2,text:'At 23 m, follow the east rail to the next ladder',say:'east',save:'east'},
  {id:'west',type:'reach',at:[-7.75,-3,46],rise:45.7,r:3.2,text:'At 46 m, cross the north side to the west ladder',say:'west',save:'west'},
  {id:'radios',type:'radios',at:[-4.9,-.5,70],text:'Take the relay radio from the 70 m balcony',say:'relay',save:'relay'},
  {id:'out',type:'reach',at:'exit',r:5,text:'Meet the operator under the wheel · Wingsuit or cable at the west rail'}
 ],
 side:{undetected:'Never be seen',alarms:'Cut both alarms'},
 goals:[{id:'ghost',name:'Above suspicion',text:'Leave unseen.'},{id:'noAlarm',name:'Night shift',text:'Finish without an alarm.'},
 {id:'harmless',name:'Passenger',text:'Defeat nobody.'},{id:'fast',name:'Last car',text:'Reach the wheel in six minutes.',under:360},{id:'partisan',name:'Ridgeline',text:'Finish on Partisan.'}],
 text,radio,talk:[],places:[],ranks:{S:['Still turning','Nobody saw you come down.'],A:['Clear reception','All the way into town.'],B:['Up on the hill','One more turn.'],C:['Last car','You made it back.']},won:['One more turn','კიდევ ერთი წრე']
};


