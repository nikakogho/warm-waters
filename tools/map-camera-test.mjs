import test from 'node:test';
import assert from 'node:assert/strict';
import {mapCamera} from '../src/ui/map-camera.js';

function fixture(full=true){
 const listeners={},captures=new Set(),clicks=[],hovers=[];
 const canvas={style:{},addEventListener(type,fn){listeners[type]=fn},
  getBoundingClientRect:()=>({left:91,top:57,width:1130,height:1000}),
  setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),
  releasePointerCapture:id=>captures.delete(id)};
 const sheet={view:full?{x:-1050,z:-1070,w:2650,h:2720}:{x:-190,z:-200,w:700,h:780}};
 let changed=0;
 const camera=mapCamera(canvas,{change(){changed++},hover:(...args)=>hovers.push(args),click:(...args)=>clicks.push(args)});
 const frame=(opts={})=>camera.frame({sheet,w:565,h:500,...opts});
 const fire=(type,x,y,extra={})=>{
  const e={button:0,pointerId:1,clientX:91+2*x,clientY:57+2*y,deltaY:-100,
   preventDefault(){this.blocked=true},stopPropagation(){this.stopped=true},...extra};
  listeners[type](e);return e
 };
 return {camera,sheet,frame,fire,clicks,hovers,captures,canvas,get changed(){return changed}}
}
function close(a,b){assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)}
for(const full of [true,false]){
 test((full?'Full':'Compact')+' wheel keeps the cursor over its world point and consumes gameplay scroll',()=>{
  const {frame,fire,camera}=fixture(full),start=frame();
  for(const [x,y] of [[497,45],[130,340],[215,137]]){
   const old=frame(),a=old.world(x,y),e=fire('wheel',x,y);
   const after=frame(),b=after.project(a.x,a.z);
   assert.ok(e.blocked&&e.stopped&&after.k>old.k);
   close(x,b.x);close(y,b.y);assert.ok(after.scale*after.k<125)
  }
  camera.zoom(9999);const peak=frame();assert.ok(peak.detail);close(peak.k,500/68);
  camera.zoom(.00001);const back=frame();
  close(back.k,start.k);close(back.view.x,start.view.x);close(back.view.z,start.view.z)
 })
}
test('pointer capture supports pan outside, cancels out-and-back clicks and never changes a pin',()=>{
 const {frame,fire,camera,clicks,captures,hovers,canvas}=fixture();
 frame();camera.zoom(4);const at=frame().world(190,190);
 fire('pointerdown',190,190);assert.ok(captures.has(1));
 fire('pointermove',250,270);const q=frame().project(at.x,at.z);
 close(q.x,250);close(q.y,270);assert.equal(canvas.style.cursor,'grabbing');
 fire('pointermove',1100,1600);
 const far=frame();assert.ok(Math.abs(far.view.x+1050)<1325&&Math.abs(far.view.z+1070)<1360);
 fire('pointerup',190,190);assert.equal(captures.size,0);assert.equal(clicks.length,0);
 fire('pointermove',76,131);assert.deepEqual(hovers.at(-1),[76,131]);
 fire('pointerdown',76,131);fire('pointerup',78,130);assert.deepEqual(clicks,[[78,130]]);
 fire('pointerdown',90,110);fire('pointercancel',90,110);fire('pointerup',90,110);
 assert.equal(clicks.length,1)
});
test('keyboard focus follows a moving subject until panned, then resets only on a new subject or mode',()=>{
 const {frame,fire,camera}=fixture(),opts={focus:1,token:'tram',center:{x:-500,z:-530}};
 const a=frame(opts);close(a.k,Math.min(565/258,500/235));opts.center.x+=6;
 close(frame(opts).view.x,-494);camera.zoom(1.2);opts.center.x+=11;
 close(frame(opts).view.x,-494);opts.token='bus';close(frame(opts).view.x,-483);
 camera.zoom(2);camera.home();close(frame(opts).k,a.k);
 const player={focus:2,center:{x:-90,z:-200}};
 close(frame(player).view.x,-90);camera.zoom(2);close(frame({mode:'control'}).view.x,-1050);
 fire('pointerdown',35,70);camera.disable();
 assert.ok(!fire('wheel',26,56).blocked);fire('pointerup',35,70);
 close(frame().view.z,-1070)
});
test('resizing preserves a manual view, pointer IDs do not cross and cancelled gestures release capture',()=>{
 const {camera,frame,fire,clicks,captures}=fixture();
 frame();fire('wheel',305,300,{deltaMode:1,deltaY:-3});const a=frame();
 const b=frame({w:1130,h:1000});
 close(a.k*2,b.k);close(a.view.x,b.view.x);close(a.view.z,b.view.z);
 fire('pointerdown',180,100);fire('pointerup',180,100,{pointerId:2});
 assert.equal(captures.size,1);camera.reset();
 assert.equal(captures.size,0);assert.deepEqual(clicks,[])
});

test('explicit reconfirmation of the same row re-centres after manual zoom',()=>{
 const {camera,frame}=fixture();
 const opts={focus:1,token:'tray',center:{x:-906,z:-299},reframe:1};
 const start=frame(opts);camera.zoom(2);
 close(frame(opts).k,start.k*2);
 opts.reframe++;close(frame(opts).k,start.k)
});
