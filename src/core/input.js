// Action-based input. Systems read actions, never raw keys. Touch UI / tests inject with set(), tap(), look().
const KEYS={KeyW:'forward',KeyS:'back',KeyA:'left',KeyD:'right',ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',
 Space:'jump',ShiftLeft:'sprint',KeyC:'crouch',ControlLeft:'crouch',KeyE:'interact',KeyF:'melee',KeyR:'reload',KeyT:'throwRock',KeyG:'grenade',KeyH:'heal',KeyB:'binoculars',KeyX:'place',KeyZ:'detonate',KeyL:'torch',KeyV:'skis',KeyN:'radio',Digit5:'slot5',
 Digit6:'lure',Digit7:'reserveKit',Digit8:'lookout',Digit9:'smokeBolt',
 KeyY:'order',KeyU:'releasePrisoner',KeyK:'uniform',Digit0:'holster',Digit1:'slot1',Digit2:'slot2',Digit3:'slot3',Digit4:'slot4',KeyQ:'nextWeapon',KeyM:'map',KeyJ:'basePulse',KeyO:'thermal',Tab:'objectives',Enter:'skip',Escape:'pause',KeyP:'pause'};
export class Input{
 constructor(canvas){this.canvas=canvas;this.held=new Set();this.edge=new Set();this.up=new Set();this.dx=0;this.dy=0;this.wheel=0;this.move={x:0,y:0};this.locked=false;this.enabled=true;this.usingTouch=false;
  addEventListener('keydown',e=>{const a=KEYS[e.code];if(!a)return;if(e.code==='Tab'||e.code==='Space')e.preventDefault();if(!e.repeat)this.set(a,true)});
  addEventListener('keyup',e=>{const a=KEYS[e.code];if(a)this.set(a,false)});
  addEventListener('blur',()=>this.clear());
  canvas.addEventListener('mousedown',e=>{if(this.usingTouch)return;this.set(['fire','middle','aim'][e.button],true);if(!this.locked)this.lock()});
  addEventListener('mouseup',e=>this.set(['fire','middle','aim'][e.button],false));
  addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('mousemove',e=>{if(this.locked||(this.fallback&&e.buttons)){this.look(e.movementX,e.movementY)}});
  addEventListener('wheel',e=>{this.wheel+=Math.sign(e.deltaY)},{passive:true});
  document.addEventListener('pointerlockchange',()=>{const was=this.locked;this.locked=document.pointerLockElement===canvas;if(this.locked)this.fallback=false;if(was&&!this.locked)this.onUnlock?.()});
  document.addEventListener('pointerlockerror',()=>{this.fallback=true})}
 lock(){if(this.usingTouch)return;try{const p=this.canvas.requestPointerLock();p?.catch?.(()=>{this.fallback=true})}catch{this.fallback=true}}
 unlock(){if(document.pointerLockElement)document.exitPointerLock()}
 set(a,on){if(on){if(!this.held.has(a))this.edge.add(a);this.held.add(a)}else if(this.held.delete(a))this.up.add(a)}
 tap(a){this.edge.add(a)}
 look(dx,dy){this.dx+=dx;this.dy+=dy}
 down(a){return this.enabled&&this.held.has(a)}
 pressed(a){return this.enabled&&this.edge.has(a)}   // true for the one frame it went down
 released(a){return this.enabled&&this.up.has(a)}
 axis(){if(!this.enabled)return{x:0,y:0};let x=this.move.x+(this.held.has('right')-this.held.has('left')),y=this.move.y+(this.held.has('forward')-this.held.has('back'));const l=Math.hypot(x,y);return l>1?{x:x/l,y:y/l}:{x,y}}
 clear(){this.held.clear();this.edge.clear();this.up.clear();this.move.x=this.move.y=0}
 endFrame(){this.edge.clear();this.up.clear();this.dx=this.dy=0;this.wheel=0}}
