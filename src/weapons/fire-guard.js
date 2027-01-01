// Safety runs before ammo, muzzle flash, noise or shot listeners. A held
// trigger stays interrupted even after sweeping past the person in the way.
export function friendlyName(c){
 const s=c.who||'civilian';
 return s[0].toUpperCase()+s.slice(1)
}

export function identify(g,o,d,range,burst=false){
 const hit=g.story?.raycastCivilian?.(o,d,range);
 if(!hit&&(!burst||!g.city?.secondKey?.people?.officer?.yielded&&!g.ai.enemies?.some(e=>e.yielded)))return null;
 const target=g.ai.raycast(o,d,hit?.distance??range);
 if(target&&!target.enemy.yielded)return null;
 if(target&&!burst)return null;
 const distance=target?.distance??hit?.distance;
 if(distance==null)return null;
 // Don't reveal someone behind masonry. A pane can break on this same
 // shot, so test the full sight line when the first obstruction is glass.
 const wall=g.physics.raycast(o,d,distance);
 if(wall&&(!wall.part||!g.physics.lineOfSight(o,d.clone().multiplyScalar(distance).add(o))))return null;
 return target?'Hands up':friendlyName(hit.civilian)+(hit.civilian.wounded?' · Wounded':'')
}

export function fireGuard(g){
 const o=new g.THREE.Vector3(),d=o.clone(),input=g.input;
 let wait=0,latch=false,label='',node,ring,ui;
 function show(text){
  if(text===label)return;
  label=text;
  if(!node){
   node=document.createElement('aside');
   node.id='hold-fire';
   node.style.cssText='position:absolute;left:50%;bottom:63%;transform:translateX(-50%);color:#d3fff3;background:#0a252eee;border-bottom:2px solid #72e1c2;padding:.36rem .72rem;font:600 1rem system-ui;white-space:nowrap;pointer-events:none';
   ring=document.createElement('span');
   ring.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:1.45rem;height:1.45rem;border:2px solid #72e1c2;border-radius:50%;box-shadow:0 0 2px black;pointer-events:none';
   const slash=document.createElement('i');
   slash.style.cssText='position:absolute;top:50%;height:2px;width:100%;background:#72e1c2;transform:translateY(-50%) rotate(-45deg);box-shadow:0 0 2px black';
   ring.append(slash);
   ui??=document.getElementById('ui')||document.body;
   ui.append(node,ring)
  }
  ring.hidden=node.hidden=!text;
  node.textContent=text
 }
 const reset=()=>{wait=0;latch=false;show('')};
 g.bus.on('state',({state})=>{if(state!=='playing')show('')});
 return {reset,
  update(dt,ready,trigger,range){
   const down=input.down('fire'),pressed=input.pressed('fire');
   if(!down||pressed)latch=false;
   if(!ready){show('');wait=0;return latch}
   ui??=document.getElementById('ui');
   if(ui?.classList.contains('map-open')){show('');latch=input.down('fire');return trigger}
   if(latch)return true;
   if(!trigger&&!g.story?.civilians?.length){show('');return false}
   // A fresh pull on a surrendered soldier remains a deliberate decision.
   // Scanning is throttled for the HUD only. Every trigger is checked.
   if(!trigger&&(wait-=dt)>0)return false;
   wait=.075;
   g.camera.getWorldPosition(o);g.camera.getWorldDirection(d);
   const name=identify(g,o,d,range,trigger&&down&&!pressed);
   if(name&&trigger){
    latch=down;
    g.bus.emit('weapon:held',{name});
    show('Hold fire · '+name+(down?' · Release trigger':''));
    return true
   }
   show(name?'Hold fire · '+name:'');
   return false
  }
 }
}
