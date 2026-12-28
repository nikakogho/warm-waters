// on() remembers which system was loading at the time (main.js sets owner), so emitTo() can bring one system up to date without the others reacting.
export class Bus{constructor(){this.m=new Map();this.owner=null;this.own=new WeakMap()}
 report(owner,t,e){const msg=['bus',owner||'listener',t,String(e?.stack||e)].join(' ');console.error(msg);this.onError?.(msg)}
 on(t,f){if(this.owner)this.own.set(f,this.owner);(this.m.get(t)||this.m.set(t,new Set()).get(t)).add(f);return()=>this.m.get(t).delete(f)}
 emitTo(owner,t,d={}){for(const f of [...(this.m.get(t)||[])])if(this.own.get(f)===owner)try{f(d)}catch(e){this.report(owner,t,e)}}
 emit(t,d={}){for(const f of [...(this.m.get(t)||[])])try{f(d)}catch(e){this.report(this.own.get(f),t,e)}
  for(const f of [...(this.m.get('*')||[])])try{f(t,d)}catch(e){this.report(this.own.get(f),t,e)}}}
