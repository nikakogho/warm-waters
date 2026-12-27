// Mission "Lamp Nine": Vera Park in the afternoon, the shelter below it, one tape. Text: story/vera.js; spoken lines: story/voices/vera.js; its scenes: story/veraplay.js.
// The men in the shelter, the cameras and the rounds of the two guards belong to the map (world/shelter.js, world/vera.js).
import {vera as text} from '../story/vera.js';import {veraplay} from '../story/veraplay.js';
export default{id:'vera',title:'Lamp Nine',ka:'მეცხრე ნათურა',map:'vera',people:['rifleman','officer','vetrov','man','otar','luka','gia','gela','boy','nanuli','zaira','maro','tako'],notes:true,script:veraplay, // notes: the orders are Tako's own, in pencil
 spawn:{at:[-60.2,-42.6],look:[0,19]},exit:[2.4,24],
 enemies:[
  {id:'walk1',type:'rifleman',at:[9.2,13.2],look:[-7,11]},{id:'walk2',type:'rifleman',at:[-100,-7],look:[-90,5]},
  {id:'monitor',type:'rifleman',at:[-95.8,-1.3],look:[-95.8,-3]},{id:'bar',type:'rifleman',at:[-18.9,20.6],look:[-22,20.4]},
  {id:'fountain1',type:'rifleman',at:[-62.6,100.4],look:[-71,103],patrol:[[-66,111.6],[-79.6,104]]},{id:'fountain2',type:'rifleman',at:[-61.4,102.4],look:[-71,103]},
  {id:'lookout',type:'rifleman',at:[85.4,-29.6],look:[104,-20],loot:{weapon:'smg',n:45}}],
 reinforcements:{kinds:['rifleman','rifleman','heavy','rifleman','rifleman','rifleman'],from:[{at:[71,-74],look:[60,-20]},{at:[-42,-99],look:[-45,-60]},{at:[-61,124],look:[-55,90]}]},
 alarms:['alarmHut'],
 ammo:[[-88.4,-11.6],[-9.1,16.9,0],[-23.2,21.5,0],[-3,56.2,0]],medkits:[[-20,24.2,24.85],[-63.6,45.2,0],[-32.4,70.6,0]],
 papers:[{id:'lawns',at:[-11,17.6,24.85]},{id:'soup',at:[-11.5,12,0]},{id:'drill',at:[-45.6,8.6,0]},{id:'jars',at:[-34.6,78.6,0]},{id:'dig',at:[-29.6,37.6,0]}],
 loadout:{weapons:['crossbow','pistol','smg'],throwables:{grenade:1,smoke:1},medkits:2},
 objectives:[
  {id:'in',type:'reach',text:'In behind the bar.',at:[2.2,19.2],r:14,drop:15,save:'ladder'},
  {id:'map',type:'job',text:'Find a map.',at:[-5.4,19.9,0],save:'map'},
  {id:'him',type:'job',text:'Find him.',save:'him'},
  {id:'tape',type:'job',text:'The announcer\'s room.'},
  {id:'anthem',type:'job',text:'Let it play.'}],
 side:{undetected:'Nobody sees me.',intel:'Read what they leave lying about.'},
 goals:[
  {id:'ghost',name:'Nobody saw a thing',text:'Finish without being detected.'},
  {id:'noAlarm',name:'Closed for the lawns',text:'Finish with no alarm sounded.'},
  {id:'harmless',name:'Like the cat',text:'Finish without defeating a single soldier.'},
  {id:'papers',name:'Read everything',text:'Find all the papers.'},
  {id:'fast',name:'Closing time',text:'Finish in under 15 minutes.',under:15*60},
  {id:'partisan',name:'The hard way',text:'Finish on Partisan.'}],
 text,radio:{},places:[],talk:[],
 ranks:{S:['Lamp nine','Nobody came up those stairs but a song.'],A:['Good hands','In, down, and on every line at once.'],B:['Loud and clear','They heard the anthem. They had heard you before it.'],C:['Cross of the lawns','It played to the end. That is what counts.']},won:['The tape ran to the end','ბოლომდე დაუკრა']};
