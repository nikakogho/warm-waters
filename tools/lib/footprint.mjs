// Count logical bytes before swapping builds. No live file contents or saves needed.
import {readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';

export function footprint(dir){
 const sizes={runtime:0,game:0,materials:0,props:0,baked:0,otherAssets:0};
 let total=0;
 function walk(folder,prefix){
  for(const e of readdirSync(folder,{withFileTypes:true})){
   const file=join(folder,e.name),key=prefix+e.name;
   if(e.isDirectory())walk(file,key+'/');
   else if(e.isFile()){
    const n=statSync(file).size;
    const m=/^resources\/app\/assets\/(?:(materials|props|baked)\/)?/.exec(key);
    const group=m?m[1]||'otherAssets':key.startsWith('resources/app/')?'game':'runtime';
    sizes[group]+=n;total+=n
   }
  }
 }
 walk(dir,'');
 return {total,...sizes}
}
export function sizeReport(now,old){
 const mib=n=>(n/1048576).toFixed(2);
 const delta=n=>(n>0?'+':'')+mib(n);
 return 'Package MiB · '+Object.entries(now).map(([key,n])=>
  key+' '+mib(n)+(old&&Math.abs(n-old[key])>=5243?' ('+delta(n-old[key])+')':'')
 ).join(' · ')
}
