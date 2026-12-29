// Plain desktop launch: reuse the actual menus, settings and save handling.
// No renderer, mission simulation, material library or collision data.
import * as THREE from 'three';
import {Bus} from './core/bus.js';
import {START,relaunch} from './core/launch.js';
import {createCheckpoints} from './story/checkpoint.js';
import {createResults} from './story/results.js';
import {data} from './story/data.js';
import {installTiles} from './ui/ornament.js';
import {loadSettings} from './ui/settings.js';
import {createScreens} from './ui/screens.js';

export async function showTitle(){
 const root=document.getElementById('ui'),backdrop=document.getElementById('view');
 const ctx=window.__game={
  titleOnly:true,state:'menu',errors:[],bus:new Bus(),THREE,mission:START,input:{},
  // No loaded mission map. Checkpoints use the normal off-map preview
  // validation here, then the selected map's full validation at resume.
  world:{map:'title',ambience:{update(){}}},story:{},recorder:window.desktop?.clips,
  settings:{sensitivity:1,fov:75,volume:.8,invertY:false,quality:'high',subtitles:true},
  startMission(difficulty,{mission,from,skipIntro}={}){
   if(!relaunch({mission:from?.mission||mission||START.id,difficulty,skipIntro,from})){
    const msg=document.createElement('p');
    msg.setAttribute('role','alert');msg.textContent='Could not open the mission. Check available storage and try again.';
    root.append(msg)
   }
  }
 };
 ctx.bus.onError=msg=>ctx.errors.push(msg);
 ctx.story.checkpoint=createCheckpoints(ctx,ctx.story);
 ctx.story.results=createResults(ctx);
 const store=loadSettings(ctx);
 backdrop.style.background='center / cover no-repeat url("assets/cine/title.jpg")';
 // The credits need the attribution list, not the textures it describes.
 const manifest=await fetch('assets/manifest.json').then(r=>r.json()).catch(()=>null);
 ctx.mats={manifest};
 installTiles();
 ctx.ui=createScreens(ctx,root,store,data);
 ctx.ui.show('menu');
 document.getElementById('boot').remove();
 ctx.ready=true;
 // The regular menu score, wind, city bed and button sounds. The lazy bank
 // synthesises only requested voices. No gameplay audio bake or render loop.
 try{
  const {create}=await import('./audio/index.js');
  const audio=ctx.audio=create(ctx,{lazy:true});
  audio.wake?.();
  const pulse=setInterval(()=>audio.update(0,.08),80);
  addEventListener('pagehide',()=>{clearInterval(pulse);audio.close()},{once:true})
 }catch(e){console.warn('Title audio unavailable',e)}
}
