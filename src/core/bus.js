export class Bus{constructor(){this.m=new Map()}
 on(t,f){(this.m.get(t)||this.m.set(t,new Set()).get(t)).add(f);return()=>this.m.get(t).delete(f)}
 emit(t,d={}){for(const f of [...(this.m.get(t)||[])])try{f(d)}catch(e){console.error('bus',t,e)}
  for(const f of [...(this.m.get('*')||[])])try{f(t,d)}catch(e){console.error(e)}}}
