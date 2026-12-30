// Offline gate for the full, unprofiled 560–1240 m walking probe.
// A watchdog timeout, stuck fallback or incomplete walk cannot certify a fix.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function checkArrival(report){
 const issues=[];
 if(!Array.isArray(report?.errors)||report.errors.length)issues.push('Game errors or missing error report');
 if(!Array.isArray(report?.out)||report.out.length!==2)return [...issues,'Expected first and repeat walks'];
 for(const [i,pass] of ['first','again'].entries()){
  const r=report.out[i],fail=reason=>issues.push(pass+' · '+reason);
  if(r?.pass!==pass){fail('Missing walk');continue}
  if(r.reached!=='86/86')fail('Reached '+r.reached+' of the full route (expected 86/86)');
  if(!Number.isSafeInteger(r.frames)||r.frames<1||!Array.isArray(r.heavy)||!Number.isFinite(r.worst)||r.worst<=0){
   fail('Missing timing evidence');continue
  }
  if(r.heavy.some(x=>x.stuck))fail('Blocked waypoint or legacy recovery teleport');
  const peak=r.heavy.reduce((a,b)=>b.ms>a.ms?b:a,{ms:0});
  if(r.worst>40&&peak.ms!==r.worst)fail('Peak frame not accounted for');
  if(Math.max(peak.ms,r.worst)>=250)fail('Stall '+Math.max(peak.ms,r.worst)+' ms near '+peak.x+', '+peak.z+' (draw '+peak.draw+' ms)')
 }
 return issues
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=checkArrival(JSON.parse(readFileSync(process.argv[2],'utf8')));
 if(result.length){console.error(result.join('\n'));process.exitCode=1}
 else console.log('PASS · both walks completed without a 250 ms stall or recovery teleport')
}
