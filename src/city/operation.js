import {tripLaunch,departureURL} from './trips.js';

// The current maps bind their textures, physics, mission scripts and local
// coordinates at module evaluation. Keep those globals in ONE disposable child
// realm. The city and all of its entities remain resident throughout the trip.
function park(g,on){
 // Texture data stays in CPU memory. Three uploads it again on first use.
 // Give the inactive composer small history buffers, especially at 4K.
 if(!g.cine?.post||!g.renderer?.setSize)return;
 g.renderer.setSize(on?64:innerWidth,on?64:innerHeight,false);
 g.cine.post.resize();
 if(on){
  const u=g.world.materials?.shared;
  for(const key of ['uC','uD','uF'])u?.[key]?.value?.dispose?.()
 }
}

export function createStage(g,returned){
 if(typeof document==='undefined'||!g.renderer||new URLSearchParams(location.search).has('coldTrips'))return null;
 let slot=null,active=false,disabled=false;
 function release(){
  const old=slot;
  if(!old)return;
  slot=null;
  clearTimeout(old.guard);
  const child=old.frame.contentWindow?.__game;
  try{
   child?.audio?.close?.();
   child?.renderer?.dispose?.();
   child?.renderer?.forceContextLoss?.()
  }catch(e){console.warn('Chapter teardown',e)}
  finally{old.frame.remove()}
 }
 function failed(old,reason){
  if(slot!==old)return;
  disabled=true;
  console.warn('Chapter stage unavailable',reason);
  if(active){
   // The departure receipt was committed first. A cold launch can recover it.
   location.replace(departureURL(location.href,old.id,g.difficultyId))
  }else release()
 }
 function reveal(){
  if(!active||!slot?.start)return;
  const s=slot;
  try{
   const trip=tripLaunch(s.url.search,localStorage);
   if(!trip||trip.trip!==s.id)throw Error('Missing chapter receipt');
   clearTimeout(s.guard);
   const win=s.frame.contentWindow;
   s.frame.inert=false;
   win.focus();
   s.start(trip);
   s.frame.dataset.active='yes';
   g.bus.emit('city:entered',{id:s.id,wait:performance.now()-s.at})
  }catch(e){failed(s,e)}
 }
 function prepare(id){
  if(slot?.id===id)return;
  release();
  const url=departureURL(location.href,id,g.difficultyId);
  url.searchParams.set('stage','1');
  const frame=document.createElement('iframe');
  frame.id='operation';frame.title='Campaign operation';frame.inert=true;
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:10000;visibility:hidden;background:#14100e';
  frame.src=url.href;
  const s=slot={id,url,frame,start:null};
  s.guard=setTimeout(()=>failed(s,'Timeout'),120000);
  document.body.append(frame)
 }
 function enter(id){
  if(disabled||active)return false;
  prepare(id);
  active=true;
  slot.at=performance.now();
  g.journal?.depart?.();
  g.audio?.dormant?.(true);
  g.input.clear();g.input.unlock();
  slot.frame.style.visibility='visible';
  try{park(g,true);reveal()}catch(e){failed(slot,e)}
  return true
 }
 function bind(win,id){
  const s=slot;
  if(!s||win!==s.frame.contentWindow||id!==s.id)return;
  // Share decoded source images only. Textures belong to each renderer,
  // including dispose events and the GPU packing pass.
  const images=new Map();
  for(const k of g.mats?.slots||[]){
   const spec=g.mats.manifest.materials[k],layer=g.mats.get(k);
   for(const key of ['albedo','normal','orm','height']){
    if(layer[key]?.image)images.set(spec[key],layer[key].image)
   }
  }
  return {
   images,settings:g.settings,bank:g.audio?.bank,
   ready(start){
    if(s!==slot)return;
    clearTimeout(s.guard);
    s.start=start;reveal()
   },
   fail:e=>failed(s,e),
   leave(data){
    if(s!==slot||!active||data.chapters?.away||data.mission!==g.mission.id)return false;
    const child=win.__game;
    Object.assign(g.settings,child.settings);
    child.journal?.depart?.();
    child.input.unlock();
    // Let the child's event handler unwind before disposing its WebGL context.
    queueMicrotask(()=>{
     if(s!==slot)return;
     release();
     try{
      returned(data);
      g.journal?.arrive?.();
      g.bus.emit('settings',g.settings);
      park(g,false);
      g.audio?.dormant?.(false);
      g.input.clear();g.input.endFrame();
      g.city.reloading=false;active=false;
      window.focus();
      if(g.state==='playing')g.input.lock();
      g.bus.emit('city:returned',{id:s.id})
     }catch(e){
      // The child already committed the return receipt. Resume at that
      // position after a renderer error, never reopen the operation.
      console.warn('Restoring saved city',e);
      const url=new URL(location.href);
      url.searchParams.set('mission',data.mission);
      url.searchParams.set('auto','1');
      location.replace(url)
     }
    });
    return true
   }
  }
 }
 // Nothing is loaded before he goes in. The child shares this page's only
 // thread, so preparing it while he walked past a gate stopped the game for
 // up to 8 s at a time (docs/changes/first-arrival.md).
 return {bind,enter,get active(){return active},get prepared(){return slot?.start?slot.id:null}}
}
