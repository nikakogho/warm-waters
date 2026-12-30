import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';

const root=join(import.meta.dirname,'..');
const prefix='src/weapons/tex/';
const files=JSON.parse(readFileSync(join(root,'package.json'))).build.files;
const omitted=files.filter(f=>f.startsWith('!'+prefix)).map(f=>f.slice(1));
test('only the 21 audited offline weapon images are excluded',()=>{
 const named=['cloth.jpg','cloth_n.jpg','steel.png','steel_n.jpg','walnut.jpg','walnut_m.png','walnut_n.jpg',
  'flash.png','holes.png','holes_n.png','khevsur.png','khevsur_n.png',
  ...['explosion','fire','puff'].flatMap(k=>['a','b','c'].map(i=>k+'_'+i+'.png'))];
 assert.deepEqual(omitted.slice().sort(),named.map(n=>prefix+n).sort());
 assert.equal(omitted.reduce((sum,n)=>sum+statSync(join(root,n)).size,0),35894106);
});
test('surface a new runtime reference before omitting weapon textures',()=>{
 const names=omitted.map(n=>n.slice(prefix.length));
 for(const file of ['index.html',...['desktop','src','lib'].flatMap(d=>readdirSync(join(root,d),{recursive:true})
   .filter(f=>/\.(?:[mc]?js|json|html|css|glsl)$/.test(f)).map(f=>join(d,f)))]){
  const text=readFileSync(join(root,file),'utf8').toLowerCase();
  assert.ok(!text.includes(prefix)&&!names.some(name=>text.includes(name)),file+' references an excluded weapon map');
 }
});
