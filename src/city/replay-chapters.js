import {Vector3} from 'three';
import {landing} from './doorsteps.js';
import {trips} from './trips.js';
import {replaySummit} from './replay-summit.js';

const operations={cups:'kitchen',vera:'shelter',rustaveli:'avenue',mast:'mast'};

// Spawn on the public pavement, facing the working doorway. The actual
// crossing or boarding must run the live start, including its force lock.
function approach(g,id){
 if(id==='mast'||id==='rustaveli')return replaySummit(g,id);
 const gate=landing(g.world.uptown,id),[x,z]=gate.at(0,2.5);
 return {x,y:g.world.groundAt(x,z)+.08,z,yaw:gate.yaw}
}

export function startChapterReplay(g,id,difficulty){
 const ch=g.city.chapters,u=g.world.uptown;
 if(g.mission.id!=='stairs'||!u?.survey||!Object.hasOwn(operations,id)||
    !ch?.[operations[id]]||!u.chapters?.[id])return false;
 const pose=approach(g,id);
 if(!pose||![pose.x,pose.y,pose.z,pose.yaw].every(Number.isFinite))return false;
 // Same survivor mask as checkpoint.resume. No kills, scripted wins, or
 // rewards. Street patrols and the real chapter garrisons spawn normally.
 const m=g.world.markers,spawns=m.enemySpawns;
 m.enemySpawns=[];
 try{if(!g.startMission(difficulty,{skipIntro:true}))return false}
 finally{m.enemySpawns=spawns}
 const p=g.player;
 p.teleport(new Vector3(pose.x,pose.y,pose.z),pose.yaw);
 p.pitch=pose.pitch??0;
 g.weapons.holstered=true;
 for(const alarm of m.alarms){
  g.world.setAlarmDisabled(alarm.id);
  g.bus.emitTo('ai','alarm:disabled',{id:alarm.id})
 }
 g.story.enterRoaming();
 const index=trips.findIndex(t=>t.id===id);
 ch.restore({done:trips.slice(0,index).map(t=>t.id)});
 return ch.nextId===id
}
