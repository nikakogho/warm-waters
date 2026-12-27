// Mission 2, "The Stairs": Sololaki in the last dark hour, three weeks after the baths. Written text: story/stairs.js.
import {stairs as text,RADIO,PLACES,PA,PA_ALARM,TALK,RANKS} from '../story/stairs.js';
export default{id:'stairs',title:'The Stairs',ka:'კიბე',map:'sololaki',people:['rifleman','officer','sedov','man','otar','luka','gia','gela','nanuli','zaira','maro','tako'],
 // ---- placements: [x,z] in metres, [x,z,height] or the name of a spot of the map
 spawn:{at:[-464,-131.5],look:[-457,-119]},exit:[-452,-128.5],
 enemies:[
  {id:'stairs1',type:'rifleman',at:[-455.5,-89.4],look:[-457,-120],patrol:[[-457.4,-107]]},
  {id:'upper',type:'rifleman',at:[-454,-79],look:[-454,-92],patrol:[[-455.5,-70]]},
  {id:'fireLane',type:'rifleman',at:[-425.5,-87.5],look:[-400,-105],patrol:[[-416.6,-66],[-441,-90]],loot:{weapon:'smg',n:45}},
  {id:'truck',type:'rifleman',at:[-395.4,-85.4],look:[-393,-110],patrol:[[-393.6,-75]]},
  {id:'street1',type:'rifleman',at:[-417.5,-118.5],look:[-450,-128],patrol:[[-382,-116],[-398,-111.6]]},
  {id:'eastHeavy',type:'heavy',at:[-293,-91],look:[-260,-88],patrol:[[-262,-88]],loot:{weapon:'shotgun',n:10}},
  {id:'generator',type:'rifleman',at:[-312.6,-84.6],look:[-326,-90]},
  {id:'yard',type:'rifleman',at:[-324.5,-79],look:[-330,-60],patrol:[[-329,-64],[-320,-90.6]],loot:{weapon:'shotgun',n:8}},
  {id:'steps',type:'rifleman',at:[-282.4,-50],look:[-270,-66],patrol:[[-271,-63]]},
  {id:'backPath',type:'rifleman',at:[-372,-48.6],look:[-400,-50],patrol:[[-404.6,-53]]},
  {id:'sniper',type:'sniper',at:'tower',look:[-370,-90]},
  {id:'captain',type:'officer',as:'sedov',at:[-332.6,-22.8],look:[-345,-45],patrol:[[-326.4,-16],[-318.6,-19]]},
  {id:'postHeavy',type:'heavy',at:[-331,-14.6],look:[-350,-20],patrol:[[-331.6,-21]]},
  {id:'ridge',type:'rifleman',at:[-350,2.6],look:[-376,5],patrol:[[-306,1.6]],loot:{weapon:'smg',n:45}}],
 reinforcements:{kinds:['rifleman','rifleman','heavy','rifleman','rifleman','rifleman','rifleman'],rally:'generator',
  from:[{at:[-247,-117],look:[-270,-125]},{at:[-250,-121.5],look:[-270,-125]},{at:[-420,24.5],look:[-380,10]},{at:[-428,-154],look:[-428,-125]},{at:[-256,-87],look:[-290,-91]}]},
 alarms:['alarmStairs','alarmYard','alarmPost'],
 ammo:[[-443.6,-88.2],[-389.6,-75],[-374,-67.5],[-333.5,-65],[-272.4,-29.6]],medkits:[[-447.5,-102.5],[-362.6,-89],[-297.5,-45.4],[-315.5,-11.6],[-404,-86.6]],
 barrels:[{id:'fuelGen',at:[-306.4,-80.6]},{id:'fuelTruck',at:[-390.2,-94.6]},{id:'fuelStreet',at:[-370.6,-115.6]},{id:'fuelPost',at:[-334,-12]}],
 papers:[{id:'orders',at:[-439.4,-92.4]},{id:'inventory',at:[-398.6,-83]},{id:'transcript',at:[-281.6,-46]},{id:'letter',at:[-336.6,-59.6]},{id:'zipline',at:[-343.4,8]}], // text.notes, in this order
 radios:[{id:'kitchen',at:[-389.6,-84.4]},{id:'school',at:[-287.4,-49.4]},{id:'exchange',at:[-319.6,-11.4]}],
 loadout:{weapons:['crossbow','pistol','ak'],throwables:{grenade:2,molotov:1},mines:2},
 // ---- the mission itself
 objectives:[
  {id:'roof',type:'reach',text:'Get up on the long roof',at:[-377,-70],r:9,say:'onRoof',nag:'nagRoof',save:'roof',rise:44},
  {id:'scout',type:'tag',text:'Look the post over and tag soldiers',count:3,leave:34,say:['scouted','scoutSkipped'],nag:'nagScout',save:'scout'},
  {id:'power',type:'power',text:'Cut the generator',at:'generator',nag:'nagPower',save:'power'},
  {id:'radios',type:'radios',text:'Take back the radios',nag:'nagRadios',save:'radios'},
  {id:'out',type:'reach',text:'Get out: the cable, the roofs, the foot of the stairs',at:'exit',r:7,nag:'nagOut'}],
 side:{undetected:'Stay undetected',alarms:'Cut the alarm boxes',intel:'Collect the post\'s papers'},
 goals:[
  {id:'ghost',name:'Part of the furniture',text:'Finish without being detected.'},
  {id:'noAlarm',name:'Let them sleep',text:'Finish with no alarm sounded.'},
  {id:'harmless',name:'Nobody hurt',text:'Finish without defeating a single soldier.'},
  {id:'papers',name:'Read everything',text:'Find all the papers.'},
  {id:'fast',name:'Before the bread',text:'Finish in under 9 minutes.',under:9*60},
  {id:'partisan',name:'The hard way',text:'Finish on Partisan.'}],
 // ---- words
 text,radio:RADIO,places:PLACES,talk:TALK,ranks:RANKS,pa:{speaker:'Captain Sedov',by:'officer',lines:PA,alarm:PA_ALARM,during:['reach','power']},won:['The lines are open','ხაზი თავისუფალია']};
