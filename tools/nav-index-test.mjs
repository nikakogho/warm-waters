import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import {layouts,graphFilter,storeIndex} from './lib/nav-index.mjs';

const key=i=>'nav-'+i.toString(16).padStart(64,'0');
const graph=i=>key(i)+'.bin';
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-nav-test-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const all=Object.fromEntries(layouts.map((id,i)=>[id,key(i)]));
 for(let i=0;i<=layouts.length;i++)fs.writeFileSync(path.join(dir,graph(i)),'');
 return {dir,all}
}

test('index selects the nine current graphs and a fresh survey replaces only its own entry',t=>{
 const {dir,all}=fixture(t);
 assert.equal(layouts.length,9);
 storeIndex(dir,all);
 const keep=graphFilter(dir);
 assert.ok(layouts.every((id,i)=>keep(graph(i))));
 assert.equal(keep(graph(9)),false);
 assert.equal(keep('nav-index.json'),false);
 assert.equal(keep(graph(0)+'.tmp-389'),false);
 assert.ok(keep('sfx-example.bin')&&keep('tiles-example.bin'));
 storeIndex(dir,{survey:key(9)});
 const updated=graphFilter(dir);
 assert.ok(updated(graph(9))&&!updated(graph(8)));
 assert.ok(layouts.slice(0,8).every((id,i)=>updated(graph(i))))
});

test('missing, malformed or partial local indexes never discard graph candidates',t=>{
 const {dir,all}=fixture(t);
 const fallback=()=>assert.ok(graphFilter(dir)(graph(9)));
 fallback();
 fs.writeFileSync(path.join(dir,'nav-index.json'),'{');
 fallback();
 storeIndex(dir,{baths:key(0)});
 fallback();
 storeIndex(dir,{...all,winter:[key(2)]});
 fallback();
 storeIndex(dir,{...all,survey:key(11)});
 fallback();
 storeIndex(dir,{survey:null});
 fallback()
});
