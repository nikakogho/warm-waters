// Mission "Two Cups": Nanuli's kitchen, at night. Written text: story/cups.js. The house: world/cups.js. What happens in it, step by step: story/cups-play.js (stages of type "event" end when it says so).
import {cups as text,RANKS} from '../story/cups.js';
export default{id:'cups',title:'Two Cups',ka:'ორი ჭიქა',map:'cups',people:['rifleman','officer','lieutenant','nanuli','tako'],
 loadout:{weapons:['ak','pistol'],throwables:{grenade:1,molotov:0},mines:0},
 objectives:[{id:'home',type:'event',text:'Go home to Nanuli: over the roofs, down the ladder'},{id:'table',type:'event',text:'Sit down with her'},{id:'knife',type:'event',text:'Take the knife from her. Do not hurt her'},{id:'arms',type:'event',text:'Pick up your guns'},{id:'away',type:'event',text:'Get out of the house: the passage to the street'}],
 side:{},
 goals:[{id:'takedowns',name:'With bare hands',text:'Defeat every soldier you fight by hand.'},{id:'everyone',name:'Nobody left to report',text:'Defeat all ten soldiers.'},{id:'fast',name:'Before the tea is cold',text:'Finish in under 7 minutes.',under:7*60},{id:'partisan',name:'The hard way',text:'Finish on Partisan.'}],
 text,ranks:RANKS,won:['Two cups','ორი ჭიქა']};
