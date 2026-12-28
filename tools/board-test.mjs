import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {promisify} from 'node:util';
import {post,read} from './board.mjs';

function scratch(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-boards-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 return dir
}

test('parallel posts from multiple processes stay separate and page in order',async t=>{
 const dir=scratch(t),source=new URL('./board.mjs',import.meta.url).href;
 const code="import {post} from "+JSON.stringify(source)+";post(process.argv[1],'gameplay','same','ready',process.argv[2])";
 await Promise.all(Array.from({length:6},(_,i)=>promisify(execFile)(process.execPath,['--input-type=module','-e',code,dir,'item'+i])));
 const files=fs.readdirSync(path.join(dir,'gameplay'));
 assert.equal(files.length,6);
 assert.ok(files.every(f=>f.endsWith('-same.md')));
 const lines=read(dir,'gameplay').split('\n');
 assert.equal(lines.length,6);
 assert.deepEqual(lines.map(l=>l.slice(-5)).sort(),['item0','item1','item2','item3','item4','item5']);
 assert.deepEqual(read(dir,'all','',2).split('\n').slice(0,2),lines.slice(-2));
 const cursor=lines[0].split(' ')[0];
 assert.deepEqual(read(dir,'all',cursor,2).split('\n').slice(0,2),lines.slice(1,3));
 assert.equal(read(dir,'geography'),'No updates.');
 assert.equal(read(dir,'all',lines.at(-1).split(' ')[0]),'No updates.')
});

test('asset, campaign and QA cards retain topic boundaries in a shared checkout',t=>{
 const dir=scratch(t);
 for(const topic of ['assets','campaign','qa'])post(dir,topic,'review','ready','Check '+topic);
 assert.equal(read(dir).split('\n').length,3);
 for(const topic of ['assets','campaign','qa']){
  const line=read(dir,topic);
  assert.ok(line.endsWith(topic+' review/ready  Check '+topic));
  assert.ok(read(dir).includes(line))
 }
});

test('reject unsafe paths and empty updates, leave unfinished files unread',t=>{
 const dir=scratch(t);
 for(const args of [['..','agent','change','hello'],['gameplay','../agent','change','hello'],['gameplay','agent','change',' '],['gameplay','agent','change','a'.repeat(561)]])
  assert.throws(()=>post(dir,...args));
 const file=post(dir,'performance','test','resolved','GPU\n\ncheck');
 fs.writeFileSync(file+'.tmp','unfinished');
 assert.match(read(dir),/test\/resolved  GPU check$/);
 assert.throws(()=>read(dir,'all','bad cursor'));
 assert.throws(()=>read(dir,'all','',0))
});
