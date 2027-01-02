import {createFlight} from './flight.js';
import {torches} from '../world/torch.js';
// Player system. See docs/CONTRACT.md for the interface; internals are split by concern.
import {createMovement} from './movement.js';import {createView} from './view.js';import {createStealth} from './stealth.js';import {createHealth} from './health.js';
import {createCombat} from './combat.js';import {createGadgets} from './gadgets.js';import {createInteract} from './interact.js';import {createLoot} from './loot.js';import {createHands} from './hands.js';import {createTraps} from './traps.js';import {createCarry} from './carry.js';
export function create(ctx){const{THREE}=ctx;
 const P={pos:new THREE.Vector3(),vel:new THREE.Vector3(),yaw:0,pitch:0,health:100,maxHealth:100,height:1.78,crouched:false,noise:0,visibility:1,hidden:false,alive:true,medkits:2,maxMedkits:4,rocks:5,tagged:[],
  // extras (docs/BOARD.md)
  mode:'walk',sprinting:false,sliding:false,grounded:false,speed:0,surface:'stone',bobPhase:0,bobAmp:0,lean:0,binoculars:false,binocZoom:2.5,tagProgress:0,tagTarget:null,healing:0,lowHealth:false,blocked:false,rockAim:false,interactProgress:0,
  carrying:null,loadK:1,stoop:0, // the enemy on the shoulder, speed factor, bending down 0..1
  stepOffset:0,landDip:0,mantleT:0,tdT:0,shoveT:0,slash:0,grip:null,throwT:0,cam:null,rockLanding:new THREE.Vector3(),
  get zoom(){return P.binoculars?P.binocZoom:1},get oneHand(){return P.mode==='zip'&&P.alive&&!P.binoculars},get handsBusy(){return P.binoculars||(P.mode!=='walk'&&P.mode!=='zip'&&!P.ski?.gunOut)||P.healing>0||P.rockAim||P.throwT>0||P.shoveT>0||P.placing||!!P.carrying||!P.alive}};
 const move=createMovement(ctx,P),view=createView(ctx,P,move),stealth=createStealth(ctx,P,move);
 const health=createHealth(ctx,P,view),combat=createCombat(ctx,P,move,view),gadgets=createGadgets(ctx,P,move,view),interact=createInteract(ctx,P,move,combat),loot=createLoot(ctx,P),carry=createCarry(ctx,P,move,view),hands=createHands(ctx,P),traps=createTraps(ctx,P,view);
 P.eye=()=>view.eye(new THREE.Vector3());P.addRecoil=(p,y=0)=>view.recoil(p,y);P.stopSprint=()=>move.stopSprint();P.teleport=(p,yaw)=>{P.flight.reset();move.teleport(p);if(yaw!=null)P.yaw=yaw};P._={move,view,stealth,health,combat,gadgets,interact,loot,carry,hands,traps};
 P.flight=createFlight(ctx,P);
 const ownTorch=!ctx.torch&&ctx.scene&&ctx.physics&&ctx.input?torches(ctx):null;
 if(ownTorch){ownTorch.ownedByPlayer=true;ctx.torch=ownTorch}
 P.reset=()=>{P.flight.reset();ownTorch?.reset();const s=ctx.world.markers.playerSpawn;P.pos.copy(s.pos);P.vel.set(0,0,0);P.yaw=s.yaw||0;P.pitch=-.08;P.blocked=false;P.cam=null;P.speed=0;P.landDip=0;P.mantleT=0;P.lean=0;carry.reset();move.reset();health.reset();stealth.reset();gadgets.reset();combat.reset();interact.reset();loot.reset();traps.reset();hands.reset();view.reset();P.ski?.reset()};
 P.update=dt=>{const st=ctx.state;
  if(st==='dead'){if(dt>0)view.dead(dt);hands.root.visible=false;return}
  if(st!=='playing'){hands.root.visible=st==='paused'&&hands.root.visible;return}
  if(dt<=0)return;dt=Math.min(dt,.05);
  // Tracked vehicles own movement and place the camera after the hull moves.
  if(P.tankSeat){view.look(dt);health.update(dt);return}
  carry.before();view.look(dt);P.ski?.before(dt);move.update(dt);combat.update(dt);if(ctx.state!=='playing')return;gadgets.update(dt);interact.update(dt);loot.update(dt);traps.update(dt);health.update(dt);stealth.update(dt);view.update(dt);carry.update(dt);hands.update(dt);
  if(ownTorch&&ctx.torch===ownTorch){ownTorch.update(dt);ownTorch.lateUpdate(dt)}};
 ctx.bus.on('state',({state})=>{if(state==='outro'||state==='complete'||state==='dead'||state==='menu'){P.flight.reset();hands.root.visible=false;ctx.ui?.prompt?.(null);if(P.binoculars)P.dropBinoculars()}});
 return P}
