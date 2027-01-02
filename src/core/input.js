// Action-based input. Systems read actions, never raw keys. Touch UI / tests inject with set(), tap(), look().
const KEYS={KeyW:'forward',KeyS:'back',KeyA:'left',KeyD:'right',ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',
 Space:'jump',ShiftLeft:'sprint',KeyC:'crouch',ControlLeft:'crouch',KeyE:'interact',KeyF:'melee',KeyR:'reload',KeyT:'throwRock',KeyG:'grenade',KeyH:'heal',KeyB:'binoculars',KeyX:'place',KeyZ:'detonate',KeyL:'torch',KeyV:'skis',KeyN:'radio',Digit5:'slot5',
 Digit6:'lure',Digit7:'reserveKit',Digit8:'lookout',Digit9:'smokeBolt',
 KeyY:'order',KeyU:'releasePrisoner',KeyI:'suppressor',KeyK:'uniform',Digit0:'holster',Digit1:'slot1',Digit2:'slot2',Digit3:'slot3',Digit4:'slot4',KeyQ:'nextWeapon',KeyM:'map',KeyJ:'basePulse',KeyO:'thermal',Tab:'objectives',Enter:'skip',Escape:'pause',KeyP:'pause'};
export class Input{
 constructor(canvas){this.canvas=canvas;this.held=new Set();this.edge=new Set();this.up=new Set();this.dx=0;this.dy=0;this.wheel=0;this.move={x:0,y:0};this.locked=false;this.enabled=true;this.usingTouch=false;
  this.mapped=false;this.mapExit=false;this.restoreLock=false;this.recapture=false;
  addEventListener('keydown',e=>{const a=this.mapped&&e.code==='Escape'?'map':KEYS[e.code];if(!a)return;if(e.code==='Tab'||e.code==='Space')e.preventDefault();if(!e.repeat)this.set(a,true)});
  addEventListener('keyup',e=>{const a=KEYS[e.code];if(a)this.set(a,false)});
  addEventListener('blur',()=>this.clear());
  canvas.addEventListener('mousedown',e=>{
   if(this.usingTouch||this.mapped||this.edge.has('map'))return;
   // If the browser declined to restore lock, the first click is for
   // recapture only. It must never discharge or raise the weapon.
   if(this.recapture){this.recapture=false;if(!this.mapExit)this.lock();return}
   this.set(['fire','middle','aim'][e.button],true);if(!this.locked)this.lock()
  });
  addEventListener('mouseup',e=>this.set(['fire','middle','aim'][e.button],false));
  addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{if(!this.mapExit&&(this.locked||(this.fallback&&e.buttons)))this.look(e.movementX,e.movementY)});
  addEventListener('wheel',e=>{if(!this.mapped)this.wheel+=Math.sign(e.deltaY)},{passive:true});
  document.addEventListener('pointerlockchange',()=>{
   const was=this.locked;this.locked=document.pointerLockElement===canvas;
   if(this.locked){
    this.fallback=this.recapture=false;
    // A pending request may resolve after the player opened the map.
    if(this.mapped)this.releaseMapCursor();
    return
   }
   if(this.mapExit){
    this.mapExit=false;
    if(this.restoreLock&&!this.mapped&&this.enabled)this.lock();
   }else if(was&&!this.mapped)this.onUnlock?.()
  });
  document.addEventListener('pointerlockerror',()=>{this.fallback=true})}
 releaseMapCursor(){
  this.restoreLock=true;this.mapExit=true;this.unlock()
 }
 mapMode(open,relock=true){
  if(this.mapped===open)return;
  this.mapped=open;
  this.clear();this.endFrame();
  if(open){
   this.restoreLock=this.mapExit||this.recapture;
   if(document.pointerLockElement===this.canvas)this.releaseMapCursor();
   return
  }
  this.recapture=this.restoreLock=this.restoreLock&&relock&&this.enabled&&!this.usingTouch;
  // The unlock event can arrive after a quick M-M. Defer recapture so
  // it cannot be mistaken for an Escape from normal play.
  if(this.restoreLock&&!this.mapExit)this.lock()
 }
 lock(){if(this.usingTouch||this.mapped)return;try{const p=this.canvas.requestPointerLock();p?.catch?.(()=>{this.fallback=true})}catch{this.fallback=true}}
 unlock(){if(document.pointerLockElement)document.exitPointerLock()}
 set(a,on){
  if(!on){if(this.held.delete(a))this.up.add(a);return}
  if(this.held.has(a)||this.mapped&&a!=='map'&&a!=='pause')return;
  this.tap(a);this.held.add(a)
 }
 tap(a){
  if(this.mapped&&a!=='map'&&a!=='pause')return;
  // Weapon logic runs before the HUD toggles the map. Discard clicks
  // already in this frame's queue without synthesising a trigger release.
  if(a==='map'){
   for(const button of ['fire','middle','aim']){
    this.held.delete(button);this.edge.delete(button);this.up.delete(button)
   }
   this.wheel=0
  }
  this.edge.add(a)
 }
 look(dx,dy){if(!this.mapped){this.dx+=dx;this.dy+=dy}}
 down(a){return this.enabled&&this.held.has(a)}
 pressed(a){return this.enabled&&this.edge.has(a)}   // true for the one frame it went down
 released(a){return this.enabled&&this.up.has(a)}
 axis(){if(!this.enabled||this.mapped)return{x:0,y:0};let x=this.move.x+(this.held.has('right')-this.held.has('left')),y=this.move.y+(this.held.has('forward')-this.held.has('back'));const l=Math.hypot(x,y);return l>1?{x:x/l,y:y/l}:{x,y}}
 clear(){this.held.clear();this.edge.clear();this.up.clear();this.move.x=this.move.y=0}
 endFrame(){this.edge.clear();this.up.clear();this.dx=this.dy=0;this.wheel=0}}
