import {activityBlock} from './activity-access.js';

// A player can reach through an open gate to a nearby prompt. Check each
// end only for the start of an optional visit, never the return or exit.
export function civilianBlock(g,pos){
 return activityBlock(g,pos)||activityBlock(g,g.player.pos)
}
export function civilianStart(g,item){
 return {...item,
  enabled(){
   if(!item.enabled())return false;
   this.deny=civilianBlock(g,item.pos)||item.deny||null;
   return true
  },
  onUse(){
   const reason=civilianBlock(g,item.pos);
   if(reason){g.ui.toast(reason,'warn');return}
   return item.onUse()
  }
 }
}
