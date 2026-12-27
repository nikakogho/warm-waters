// Mission 3, "The Second Winter": Gudauri in April, a lift up and a kilometre of snow down. Written text: story/winter.js, spoken lines: story/voices/winter.js, what happens beyond the usual objectives: src/winter/script.js.
import {winter as text,RADIO,PLACES,PA,PA_ALARM,TALK,RANKS} from '../story/winter.js';
export default{id:'winter',title:'The Second Winter',ka:'მეორე ზამთარი',map:'winter',people:['rifleman','officer','lieutenant','ostrovoy','lyutov','vazha','man','otar','luka','gia','gela','nanuli','zaira','maro','eteri','tako'],noClear:true,unseenUntil:'key',        // noClear: an empty post ends nothing here
 // ---- placements: [x,z] in metres
 spawn:{at:[71.4,0],look:[40,-4]},exit:[-302,161],
 enemies:[
  {id:'yard',type:'rifleman',at:[40,-3.5],look:[10,0],patrol:[[10,2],[32,42]]},
  {id:'terrace',type:'rifleman',at:[41,29],look:[10,34],patrol:[[24,32]]},
  {id:'stove',type:'rifleman',at:[-25.6,18.6],look:[-4,34],patrol:[[-16,40]]},
  {id:'track1',type:'rifleman',at:[14,-268],look:[17,-330],patrol:[[24,-388]]},
  {id:'track2',type:'rifleman',at:[17,-270],look:[17,-330],patrol:[[21,-385]]},
  {id:'mast',type:'sniper',at:'tower',look:[14,-420]},
  {id:'topPiste',type:'rifleman',at:[56,-560],look:[70,-530],patrol:[[42,-553]],loot:{weapon:'smg',n:45}},
  {id:'topDoor',type:'rifleman',at:[41,-584],look:[50,-570],patrol:[[42,-592]]},
  {id:'topHut',type:'rifleman',at:[57.4,-575.6],look:[40,-570]},
  {id:'topTalk',type:'rifleman',at:[55.4,-574],look:[57.4,-575.6]},
  {id:'lieutenant',type:'officer',at:[52,-583],look:[57,-576],patrol:[[48,-575]]},
  {id:'gasHeavy',type:'heavy',at:[-23.6,-224.4],look:[0,-228],loot:{weapon:'ak',n:60}},
  {id:'gasWalk',type:'rifleman',at:[-10,-219],look:[10,-240],patrol:[[-46,-215]]},
  {id:'gasBack',type:'rifleman',at:[-25,-242],look:[-10,-250],patrol:[[-42,-243]]}],
 reinforcements:{kinds:['rifleman','rifleman','rifleman','heavy','rifleman','rifleman'],
  from:[{at:[88,72],look:[40,40]},{at:[-44,68],look:[0,40]},{at:[92,-560],look:[40,-570]},{at:[-10,-604],look:[30,-580]},{at:[30,-262],look:[-10,-230]},{at:[-62,-252],look:[-30,-230]}]},
 alarms:['flareBase','flareTop','flareGas'],
 ammo:[[31,-579],[-21,-238]],medkits:[[-29,11.6],[62,-582],[-43.4,-227.2]],barrels:[{id:'fuelBase',at:[34,58]},{id:'fuelTop',at:[68,-572]}],
 papers:[{id:'order',at:[-17.4,-240]},{id:'log',at:[27,-589.4]},{id:'list',at:[38,33]},{id:'confession',at:[33.4,-589.6]},{id:'lines',at:[60.8,-579.4]},{id:'lomov',at:[-32.4,15.2]}],
 radios:[{id:'brigade',at:[58.6,-581.8]}],
 loadout:{weapons:['pistol'],throwables:{grenade:0,molotov:0},medkits:1,rocks:5,mines:0},
 // ---- the mission itself. use, ride, boss: src/winter/script.js says when they are done
 objectives:[
  {id:'out',type:'reach',text:'Reach the lift without a fuss',at:[-3,41],r:5.5,say:'reachLift',nag:'nagLift',save:'lift'},
  {id:'ride',type:'ride',text:'Take the skis and ride the lift up',at:[3,38],say:'top',nag:'nagLift',save:'top'},
  {id:'key',type:'use',text:'Pull the firing key',at:[30,-591.4],nag:'nagKey',save:'key'},
  {id:'valve',type:'use',text:'Ski to the gas house and shut the valves',at:[-27.6,-233],say:'valve',nag:'nagValve',save:'valve'},
  {id:'gela',type:'use',text:'Find the second driver',at:[-52,-207],nag:'nagGela'},
  {id:'gallery',type:'use',text:'Carry him down to the gallery, ahead of the snow',at:[-289,176],nag:'nagGallery'},
  {id:'lyutov',type:'boss',text:'Stop Colonel Lyutov'},
  {id:'dig',type:'use',text:'Dig out the door',at:[-301.8,161]}],
 side:{undetected:'Stay undetected until the key is out',radios:'Take the brigade\'s radio from the mast hut',intel:'Collect the winter post\'s papers'},
 goals:[{id:'ghost',name:'Fresh snow',text:'Take the firing key without being detected.'},{id:'noAlarm',name:'Quiet mountain',text:'Finish with no alarm sounded.'},{id:'oneMan',name:'One man',text:'Finish with nobody dead but the Colonel.'},{id:'noFall',name:'On both feet',text:'Reach the gallery without a fall.'},{id:'fast',name:'Better than forty-first',text:'Finish in under 16 minutes.',under:16*60},{id:'partisan',name:'The hard way',text:'Finish on Partisan.'}],
 // ---- words
 text,radio:RADIO,places:PLACES,talk:TALK,ranks:RANKS,pa:{speaker:'Captain Ostrovoy',by:'none',lines:PA,alarm:PA_ALARM,during:['reach','ride','use']},won:['Nine people out','ცხრა ადამიანი გადარჩა']};
