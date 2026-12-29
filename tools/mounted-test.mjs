import test from 'node:test';
import assert from 'node:assert/strict';
import {cycle,freshGun,armed,saveGun,restoreGun} from '../src/vehicles/mounted.js';
import {fresh,saveEngine,restoreEngine} from '../src/vehicles/engine.js';
import {MOUNT} from '../src/vehicles/tune.js';
import {variants} from '../src/vehicles/transport.js';
test('rate of fire does not depend on the frame rate',()=>{
 const n=h=>{const m=freshGun();let s=0;for(let t=0;t<2-1e-9;t+=h)s+=cycle(m,h,true);return s};
 const a=n(1/144),b=n(1/30);assert.ok(Math.abs(a-b)<=1,a+' '+b);assert.ok(Math.abs(a-2/MOUNT.rate)<2)
});
test('it overheats in a long burst, not in short ones, and recovers',()=>{
 const m=freshGun();let t=0;while(!m.jam&&t<9){cycle(m,1/60,true);t+=1/60}
 assert.ok(t>2.5&&t<6,t);assert.equal(cycle(m,1/60,true),0);
 for(t=0;m.jam&&t<9;t+=1/60)cycle(m,1/60,true);assert.ok(t>1.5&&t<5,t);
 const q=freshGun();for(let i=0;i<8;i++){for(let k=0;k<36;k++)cycle(q,1/60,true);for(let k=0;k<60;k++)cycle(q,1/60,false)}assert.ok(!q.jam)
});
test('the belt ends and is saved with the engine',()=>{
 const car=()=>{const k={body:{power:1},mount:freshGun()};fresh(k);return k},k=car();
 assert.equal(saveEngine(k),null);k.mount.belt=7;
 const v=JSON.parse(JSON.stringify(saveEngine(k))),r=car();restoreEngine(r,v);assert.equal(r.mount.belt,7);assert.equal(r.engine,1);
 r.mount.belt=0;assert.equal(cycle(r.mount,1,true),0);restoreGun(r,-4);assert.equal(r.mount.belt,MOUNT.belt);
 const plain={body:{power:1},mount:null};fresh(plain);assert.equal(saveGun(plain),undefined);assert.equal(saveEngine(plain),null)
});
test('only the green scout carries one',()=>{assert.ok(armed('green'));for(const p of ['sand','courier',...Object.keys(variants)])assert.ok(!armed(p))});
