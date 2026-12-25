// When pointer lock is refused (sandboxed frames), core input only turns on drag. Add plain mouse-move look and edge turning
// so the left button stays free for shooting.
export function createLookAssist(ctx){const I=ctx.input;let x=0,y=0,inside=false;
 addEventListener('mousemove',e=>{x=e.clientX/innerWidth*2-1;y=e.clientY/innerHeight*2-1;inside=true;if(I.fallback&&!I.locked&&!e.buttons&&ctx.state==='playing')I.look(e.movementX,e.movementY)});
 document.addEventListener('mouseleave',()=>{inside=false});
 return{update(dt){if(!I.fallback||I.locked||!inside||ctx.state!=='playing')return;const k=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.8)/.2;I.look(k(x)*1100*dt,k(y)*450*dt)}}}
