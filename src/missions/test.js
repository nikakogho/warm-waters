// Hidden: proves that a second mission is only data (player/tests/missions.js). Same map, never offered to players. Not a design for mission 2.
export default{id:'test',hidden:true,title:'Test mission',map:'abanotubani',people:['rifleman','officer','belsky','man','otar','luka','gia','gela','nanuli','zaira','maro','tako'],
 spawn:{at:[-45,56],look:[-43,24]},exit:[-43,30],
 enemies:[
  {id:'t1',type:'rifleman',at:[-13.5,37],look:[-10,20],patrol:[[-13.4,29.8]]},
  {id:'t2',type:'rifleman',at:[2.5,78],look:[6,100]},
  {id:'t3',type:'heavy',at:'roofA',look:[-14,10],patrol:['roofB']}],
 alarms:['alarmSouth'],ammo:[[-49.3,63.5]],barrels:[{id:'t-fuel',at:[-9.8,33]}],papers:[{id:'t-paper',at:[-45.6,32]}],
 loadout:{weapons:['crossbow','pistol'],throwables:{grenade:1,molotov:0},medkits:1,rocks:2,mines:0},
 objectives:[
  {id:'clear',type:'clear',text:'Clear the test',at:'flag',save:'cleared'},
  {id:'leave',type:'reach',text:'Walk to the exit',at:'exit',r:5}],
 side:{alarms:'Cut the test alarm',intel:'Find the test paper'},
 goals:[{id:'ghost',name:'Unseen',text:'Finish without being detected.'}],
 text:{mission:{name:'Test mission',place:'Nowhere',time:'12:00',brief:'For the tests.'},notes:[{id:'t-note',title:'Test paper',body:'Nothing.',remark:'Nothing.'}],deathLines:['Test line.']}};
