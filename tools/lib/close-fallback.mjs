// Playwright launches Electron through a shell on Windows. Killing only the
// shell leaves the game running. Bind to the exact child at launch, never
// look up a process by name or accept a PID from a file or command line.
import {execFileSync} from 'node:child_process';
import path from 'node:path';

export function closeFallback(child,{platform=process.platform,systemRoot=process.env.SystemRoot,run=execFileSync}={}){
 const pid=child?.pid;
 return ()=>{
  if(!Number.isSafeInteger(pid)||pid<=1||pid===process.pid||pid===process.ppid||
     child.pid!==pid||child.exitCode!==null||child.signalCode!==null||child.killed)return false;
  try{
   if(platform!=='win32')return child.kill();
   // Signal 0 checks the held ChildProcess handle rather than probing by
   // PID. No yielding between this check and the synchronous tree cleanup.
   if(!systemRoot||!path.win32.isAbsolute(systemRoot))return false;
   const tool=path.win32.join(systemRoot,'System32','taskkill.exe');
   if(!child.kill(0))return false;
   run(tool,['/PID',String(pid),'/T','/F'],{windowsHide:true,stdio:'ignore',timeout:4000});
   return true
  }catch{return false}
 }
}
