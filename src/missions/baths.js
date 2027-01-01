// Mission 1, "Warm Water": the bath quarter at dawn. Written text: story/data.js (baths) and story/lines.js.
import {baths as text} from '../story/data.js';import {RADIO,PLACES,PA,PA_ALARM,TALK,RANKS} from '../story/lines.js';
import {createCableCue} from '../story/cable-cue.js';
import {createBetlemiReminder} from '../story/betlemi-reminder.js';
export default{id:'baths',title:'Warm Water',ka:'თბილი წყალი',map:'abanotubani',people:['rifleman','officer','lieutenant','belsky','nco','kruchin','man','otar','luka','gia','gela','nanuli','zaira','maro','tako'],
 // ---- placements. at, look, patrol: [x,z] in metres or the name of a spot of the map (world/level.js); height comes from the ground
 spawn:{at:[-118.7,21.2],look:[-2,8]},exit:[-9.5,14],
 enemies:[
  {id:'north1',type:'rifleman',at:[-27.5,-31.5],look:[-12,-20],patrol:[[-27.5,-24.5]]},
  {id:'north2',type:'rifleman',at:'tower',look:[-18,-60]},
  {id:'east1',type:'rifleman',at:[33.5,-16],look:[60,6],patrol:[[41.5,-12],[23.5,-16]]},
  {id:'flagHeavy',type:'heavy',at:[-15.5,-9],look:[-16,-40]},
  {id:'officer',type:'officer',as:{towel:true},at:[-15.5,4],look:[-10,20],patrol:[[-14,16],[-15,-3]]},
  {id:'square1',type:'rifleman',at:[11.5,-18],look:[9,-14],patrol:[[-13,8],[-12.5,22]]},
  {id:'cageGuard',type:'rifleman',as:'kruchin',at:[-13.5,37],look:[-10,20],patrol:[[-13.4,29.8],[-13.5,43]]},
  {id:'southHeavy',type:'heavy',at:[-10.5,51],look:[6,70],patrol:[[3,52.5]]},
  {id:'sniper',type:'sniper',at:'sniper',look:[30,75]},   // the south street: the western grass behind the cages stays a quiet way in (docs/changes/baths-watch.md)
  {id:'roof',type:'rifleman',at:'roofA',look:[-14,10],patrol:['roofB']},
  {id:'street1',type:'rifleman',at:[-43,24],look:[-43,60],patrol:[[-43,4],[-47,52]]},
  {id:'street2',type:'rifleman',at:[-59,81],look:[-75,102],patrol:[[-73,100],[-53,65]]},
  {id:'chreli',type:'rifleman',at:[2.5,78],look:[6,100],patrol:[[-2,63],[14.5,103]]},
  {id:'east2',type:'rifleman',at:[33.5,20],look:[50,10],patrol:[[24.5,23],[39.5,14]]},
  {id:'parkGuard',type:'rifleman',at:[2.5,-37],look:[4,-60],patrol:[[3.5,-43],[-17,-46]]}],
 // who comes when an alarm sounds (how many and how fast: core/difficulty.js), and where they gather
 reinforcements:{kinds:['rifleman','rifleman','heavy','rifleman','rifleman','rifleman','rifleman'],rally:'flag',
  from:[{at:[-20,-86],look:[-18,-40]},{at:[-18.5,-82],look:[-18,-40]},{at:[112,45],look:[60,6]},{at:[108,42],look:[60,6]},{at:[-126,120.5],look:[-80,112]}]},
 alarms:['alarmNorth','alarmSouth'],captives:{c0:'otar',c1:'luka',c2:'zaira'}, // fixtures of the map by id
 ammo:[[-18.6,-1.5],[-8.2,41.5],'roofAmmo',[-49.3,63.5],[-120.5,24.5],[9,48.2]],medkits:[[-18.4,14.6],[5.8,60.5],[-45.6,32],[1,-24.8],[-96,149.6],[12.4,49.3]],
 barrels:[{id:'fuel0',at:[-11,-26]},{id:'fuel1',at:[-9.8,33]},{id:'fuel2',at:[24,-9.4]},{id:'fuel3',at:[-19.2,-51]},{id:'fuel4',at:[-8,57]}],
 papers:[{id:'map',at:[-16.9,6.4]},{id:'roster',at:'roofIntel'},{id:'letter',at:[-90,145.3]},{id:'orders',at:[-44.8,44.4]},{id:'ledger',at:[12.6,99.2]}], // text.notes, in this order
 // the first is in hand at the start; ammunition, throwables and gear are the defaults of weapons/defs.js and the player
 loadout:{weapons:['pistol','ak','carbine','crossbow']},
 // ---- the mission itself: objectives in order, then the optional ones
 objectives:[
  {id:'scout',type:'tag',text:'Scout the quarter and tag soldiers',count:3,leave:38,say:['scouted','scoutSkipped'],nag:'nagScout',save:'scout'},
  {id:'descend',type:'reach',text:'Get down to the baths',at:'flag',r:95,drop:20,foe:{r:24,drop:12},say:'arrive',nag:'nagDescend'},
  {id:'clear',type:'clear',text:'Clear the quarter',at:'flag',say:['clearedQuiet','clearedLoud'],nag:'nagClear',save:'cleared'},
  {id:'flag',type:'flag',text:'Raise the flag in the bath square',at:'flag',nag:'nagFlag'}],
 side:{undetected:'Stay undetected',alarms:'Cut the alarm boxes',captives:'Free captives at any time',intel:'Collect the garrison\'s papers'},
 goals:[
  {id:'ghost',name:'Nobody saw a thing',text:'Finish without being detected.'},
  {id:'noAlarm',name:'Quiet wires',text:'Finish with no alarm sounded.'},
  {id:'takedowns',name:'Up close',text:'Defeat every soldier with a takedown.'},
  {id:'everyone',name:'Everyone home',text:'Free all captives and find all papers.'},
  {id:'fast',name:'Before breakfast',text:'Finish in under 12 minutes.',under:12*60},
  {id:'partisan',name:'The hard way',text:'Finish on Partisan.'}],
 // ---- words
 // when to take the cable; and, once the quarter is free, the way to the meeting
 script(ctx,story){const cable=createCableCue(ctx,story,{landing:'north1',street:'street1'}),way=createBetlemiReminder(ctx,story);
  return{cable,way,reset(){cable.reset();way.reset()},get open(){return cable.open},update:dt=>cable.update(dt),roam:(dt,cue)=>way.update(dt,cue)}},
 text,radio:RADIO,places:PLACES,talk:TALK,ranks:RANKS,cage:{who:'cageGuard',seen:'cageSeen'},pa:{speaker:'Major Belsky',by:'officer',lines:PA,alarm:PA_ALARM},won:['Abanotubani is free','აბანოთუბანი თავისუფალია']};
