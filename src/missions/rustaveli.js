import {dispatchScript} from '../story/wrong-desk.js';
import {text,radio} from '../story/rustaveli.js';

const guard=(id,at,look,patrol,type='rifleman')=>({id,at,look,patrol,type});
export default {
 remember:({baths})=>baths?.freed?.includes('c2')?'Zaira left a message at the baths. Her sister lives in the long house. I’ll check her name first.':
  baths?.spared?.length?'One of the men who gave up at the baths drew this street for me. He got every doorway right.':null,
 id:'rustaveli',map:'rustaveli',script:dispatchScript,title:'Last Dispatch',ka:'ბოლო გზავნილი',
 people:['rifleman','officer','tako'],spawn:{at:[-139,-106],look:[-102,-80]},exit:[-139,-106],
 enemies:[
  guard('corner',[-92,-39],[-108,-10],[[-109,-26],[-81,-37]]),
  guard('gate',[-54,-111],[-30,-123],[[-35,-119],[-61,-110]]),
  guard('back',[-19,-84],[-15,-65],[[-13,-56],[0,-45]]),
  guard('crosswalk',[-2,-108],[-39,-114],[[27,-80],[14,-95]]),
  guard('books',[55,-81],[65,-72],[[76,-61],[41,-91]]),
  guard('sentry',[103,-74],[72,-38],[[95,-72],[82,-61]]),
  guard('squareOfficer',[107,-78],[104,-69],[[113,-81]],'officer'),
  guard('perimeter',[125,-85],[133,-64],[[131,-63],[102,-59]],'heavy'),
  guard('turn',[106,6],[89,23],[[93,-10],[74,-32]]),
  guard('dispatchGuard',[65,-8],[53,-7],[[59,-5],[54,-9]]),
  guard('truck',[74,-19],[76,-31],[[70,-25],[81,-34]]),
  guard('gunner',[42,3],[14,18],[[65,12]],'heavy'),
  guard('sniper',[43,-105],[111,-60],null,'sniper'),
  guard('driver-1',[29,21],[14,15]),guard('gunner-1',[27,19],[14,15]),
  guard('driver-2',[74,40],[69,37]),guard('gunner-2',[78,40],[69,37])
 ],
 reinforcements:{kinds:['rifleman','rifleman','heavy','rifleman','rifleman'],rally:[68,-8],
   from:[{at:[161,44],look:[123,10]},{at:[164,45],look:[125,9]},{at:[17,-139],look:[51,-108]},{at:[18,-142],look:[54,-103]}]},
 alarms:['square','dispatch'],
 ammo:[[-118,-89],[-58,-110],[95,-74],[49,-7]],medkits:[[-116,-86],[28,-52],[99,-75],[68,-12]],
 barrels:[{id:'oil',at:[113,-82]},{id:'garage',at:[75,-13]},{id:'tank',at:[-68,-105]}],
 papers:[{id:'carbon',at:[103,-79]},{id:'dispatch',at:[58,-9]}],radios:[{id:'set',at:[61,-9]}],
 loadout:{weapons:['crossbow','pistol','ak'],throwables:{grenade:2,molotov:1},mines:2},
 objectives:[
  {id:'intel',type:'intel',text:'Recover both dispatch lists',say:'intelDone',firstSave:'first list',save:'lists'},
  {id:'radios',type:'radios',at:[61,-9],text:'Take the dispatch radio',say:'outbound',save:'radio'},
  {id:'out',type:'reach',text:'Return to Rustaveli Metro',at:'exit',r:6}
 ],
 side:{undetected:'Stay out of sight',alarms:'Cut both alarms'},
 goals:[
  {id:'ghost',name:'Through the back',text:'Leave without being detected.'},
  {id:'noAlarm',name:'Two quiet boxes',text:'Finish with no alarm sounded.'},
  {id:'harmless',name:'A short walk',text:'Defeat nobody.'},
  {id:'fast',name:'Before the shift',text:'Finish in under 8 minutes.',under:480},
  {id:'partisan',name:'The hard way',text:'Finish on Partisan.'}
 ],
 text,radio,places:[],talk:[],
 ranks:{S:['No forwarding address','The list is gone. The next shift has no idea.'],A:['Both copies','A clean sheet for the next shift.'],B:['Radio silence','The names never went out.'],C:['Last dispatch','You got the list home.']},
 won:['The names are safe','სია შენთანაა']
};
