import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {strict as assert} from 'node:assert';
import test from 'node:test';

test('private GPU queue records success and failure without storing probe arguments',async t=>{
 const {rmSync}=await import('node:fs');
 const dir=mkdtempSync(join(tmpdir(),'ww-queue-unit-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const run=(...args)=>spawnSync(process.execPath,['tools/gpu.mjs',...args],{
  env:{...process.env,TEMP:dir,TMP:dir,TMPDIR:dir,WW_PACKAGED:'1'},timeout:10000,encoding:'utf8'
 });
 const file=join(dir,'probe.mjs');
 writeFileSync(file,"process.exitCode=Number(process.argv[2])");
 assert.equal(run(file,'0','omit-me').status,0);
 assert.equal(run(file,'4','omit-me').status,4);
 const log=run('recent').stdout;
 assert.match(log,/probe.mjs packaged pass/);assert.match(log,/probe.mjs packaged failed/);
 assert.doesNotMatch(readFileSync(join(dir,'ww-gpu-queue','recent.json'),'utf8'),/omit-me/);
 assert.equal(run('list').stdout.trim(),'GPU lock: free')
});

test('a packaged probe records a replaced build at execution time',async t=>{
 const {rmSync,mkdirSync}=await import('node:fs');
 const dir=mkdtempSync(join(tmpdir(),'ww-version-unit-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 mkdirSync(join(dir,'dist','Warm Water'),{recursive:true});
 writeFileSync(join(dir,'dist','Warm Water','version.txt'),'123abcd 2026-12-30');
 writeFileSync(join(dir,'probe.mjs'),"import fs from 'node:fs';fs.writeFileSync('dist/Warm Water/version.txt','f00d345 2026-12-30')");
 const run=arg=>spawnSync(process.execPath,[join(import.meta.dirname,'gpu.mjs'),arg],{
  cwd:dir,env:{...process.env,TEMP:dir,TMP:dir,TMPDIR:dir,WW_PACKAGED:'1'},timeout:10000,encoding:'utf8'
 });
 assert.equal(run('probe.mjs').status,0);
 assert.match(run('recent').stdout,/@123abcd -> f00d345/)
});
