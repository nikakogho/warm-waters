import assert from 'node:assert/strict';
import test from 'node:test';
import {closeFallback} from './lib/close-fallback.mjs';

// No real ChildProcess or OS command. Model a handle whose owner has exited
// before Node has had a chance to update exitCode.
function fixture({platform='win32',live=true}={}){
 const calls=[],child={pid:Math.max(process.pid,process.ppid,1000)+1,exitCode:null,signalCode:null,
  kill(signal){calls.push(signal);return live}};
 const stop=closeFallback(child,{platform,systemRoot:'C:\\Windows',run:(...args)=>calls.push(args)});
 return {child,calls,stop}
}
test('tree cleanup is scoped to the original live launcher',()=>{
 const {child,calls,stop}=fixture();
 assert.equal(stop(),true);
 assert.equal(calls[0],0);
 const [exe,args,options]=calls[1];
 assert.match(exe,/\\System32\\taskkill\.exe$/i);
 assert.deepEqual(args,['/PID',String(child.pid),'/T','/F']);
 assert.ok(options.windowsHide&&options.timeout>0&&!options.shell);
});
test('no fallback on invalid, changed, signalled or closed handles',()=>{
 for(const changes of [{pid:0},{pid:process.pid},{pid:process.ppid},{pid:NaN},{pid:123},{exitCode:0},{signalCode:'SIGTERM'},{killed:true}]){
  const {child,calls,stop}=fixture();Object.assign(child,changes);
  assert.equal(stop(),false);assert.deepEqual(calls,[])
 }
 const {stop,calls}=fixture({live:false});
 assert.equal(stop(),false);assert.deepEqual(calls,[0]);
});
test('non-Windows sends the original child its normal termination signal',()=>{
 const {stop,calls}=fixture({platform:'linux'});
 assert.equal(stop(),true);assert.deepEqual(calls,[undefined]);
});
