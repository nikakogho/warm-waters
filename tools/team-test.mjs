import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';

test('linked checkouts share updates, keep ticket ownership and accept only merged work',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ww-team-'));
 const main=path.join(tmp,'main'),other=path.join(tmp,'vehicles');
 const run=(cwd,exe,...a)=>execFileSync(exe,a,{cwd,stdio:'pipe',encoding:'utf8',windowsHide:true});
 const git=(...args)=>run(main,'git',...args);
 const team=(cwd,...args)=>run(cwd,process.execPath,'tools/team.mjs',...args);
 try{
  for(const f of ['docs/hq/backlog.json','tools/team.mjs']){
   const to=path.join(main,f);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(f,to)
  }
  git('init','-b','main');git('config','user.name','Test');git('config','user.email','test@invalid.example');
  git('config','commit.gpgsign','false');git('add','.');git('commit','-m','base');
  git('worktree','add','-b','claude/vehicles',other);
  const id='VEH-001';
  assert.throws(()=>team(main,'claim',id,'wrong lane'));
  team(other,'claim',id,'starting');team(main,'note',id,'coupling');
  assert.match(team(other,'inbox'),/coupling/);
  fs.writeFileSync(path.join(other,'part'),'1');git('-C',other,'add','part');
  assert.throws(()=>team(other,'submit',id,'dirty'));
  git('-C',other,'commit','-m','new part');team(other,'submit',id,'ready');
  assert.match(team(main,'briefing'),/new part/);
  assert.throws(()=>team(main,'accept',id,'premature'));
  git('merge','--ff-only','claude/vehicles');team(main,'accept',id,'verified');
  assert.match(team(other,'history',id),/verified/)
 }finally{
  assert.equal(path.dirname(tmp),os.tmpdir());assert.ok(path.basename(tmp).startsWith('ww-team-'));
  fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3})
 }
});
