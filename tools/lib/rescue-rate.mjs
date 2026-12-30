import {verifySession} from './city-checks.mjs';

// Keep the per-run contract separate from the patrol timing measurement.
// A late alarm is still an exposure even when both objectives succeeded.
export function classify(r){
 const issues=verifySession('rescue',r);
 const first=r.events.find(([,k])=>k==='ai:sighting'||k==='alarm:triggered');
 const alarm=r.events.find(([,k])=>k==='alarm:triggered');
 const dead=r.end.hp<=0;
 if(r.stone&&!dead&&!(r.impact?.length===3&&r.impact.every(Number.isFinite)))issues.push('No stone impact recorded');
 const structural=issues.filter(x=>x!=='Quiet route exposed'&&
  !(dead&&(/^(Stopped:|Missing |No live finish)/.test(x))));
 return {impact:r.impact??null,quiet:!issues.length,exposed:!!first,dead,alarm:!!alarm,
  objectives:r.events.some(([,k,t])=>k==='captive:freed'&&t==='c2')&&
    r.events.some(([,k,t])=>k==='alarm:disabled'&&t==='alarmNorth'),
  first:first?.[2]??null,seconds:first?.[0]??null,hp:r.end.hp,issues,structural}
}
export function rate(hits,n){
 if(!n)return 'unmeasured';
 const z=1.96,p=hits/n,d=1+z*z/n;
 const mid=(p+z*z/(2*n))/d,span=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
 const pct=x=>Math.round(100*x)+'%';
 return hits+'/'+n+' ('+pct(p)+', 95% interval '+pct(mid-span)+' to '+pct(mid+span)+')'
}
export function summary(rows){
 const valid=rows.filter(row=>!row.error&&!row.structural.length);
 const count=key=>valid.filter(r=>r[key]).length;
 return {attempts:rows.length,invalid:rows.length-valid.length,
  ...Object.fromEntries(['quiet','exposed','dead','alarm','objectives'].map(k=>[k,rate(count(k),valid.length)]))}
}
