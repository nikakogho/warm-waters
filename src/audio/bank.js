import {readBake,measure} from '../core/baked.js';
import {keyForBank,decodeBank} from './bank-cache.js';
// Bakes recipes to AudioBuffers. No AudioContext needed, so it can run while the game loads.
import {SOUNDS} from './registry.js';
import './recipes-weapons.js';import './recipes-body.js';import './recipes-ui.js';import './recipes-ambience.js';import './recipes-bunker.js';
import {SR,rng,loudness,peak} from './dsp.js';
const hash=s=>{let h=7;for(const c of s)h=Math.imul(h,31)+c.charCodeAt(0)|0;return h>>>0};
export function bake(name,i){const s=SOUNDS.get(name),out=s.make(rng(hash(name)+i*977+1),i),ch=Array.isArray(out)?out:[out],L=loudness(ch,s.win);
 return{ch,gain:10**((s.db-L)/20),loud:L,peak:Math.max(...ch.map(peak)),sec:ch[0].length/SR}}
export class Bank{
 constructor(){this.data=new Map();this.queue=[];const later=[];for(const s of SOUNDS.values())for(let i=0;i<s.variants;i++)(s.early||!i?this.queue:later).push([s.name,i]);this.queue.push(...later);this.total=this.queue.length}
 one([name,i]){const list=this.data.get(name)||this.data.set(name,[]).get(name);if(list[i])return;const b=bake(name,i),a=new AudioBuffer({length:b.ch[0].length,numberOfChannels:b.ch.length,sampleRate:SR});b.ch.forEach((c,k)=>a.copyToChannel(c,k));list[i]={buffer:a,gain:b.gain}}
 pump(ms){const t=performance.now();while(this.queue.length&&performance.now()-t<ms)this.one(this.queue.shift());return !this.queue.length}
 all(slice=24){return this.loading??=this.fill(slice)}
 async fill(slice){
  const t=performance.now();let key;
  if(globalThis.location?.protocol==='app:')try{
   key=await keyForBank(async url=>(await fetch(url)).text());
   const bytes=await readBake(key);
   if(bytes){
    this.data=decodeBank(bytes,this.queue,SR,o=>new AudioBuffer(o));
    this.queue.length=0;
    measure('sfx',t,key,true);
    return;
   }
  }catch(e){console.warn('Sound cache ignored',e)}
  while(!this.pump(slice))await new Promise(r=>setTimeout(r));
  measure('sfx',t,key,false);
 }
 // Random variant without immediate repeats; bakes on demand if the queue has not reached it.
 get(name,rnd=Math.random,index){let l=this.data.get(name);if(!l||!l.length){if(!SOUNDS.has(name))return null;this.one([name,index||0]);l=this.data.get(name)}
  if(index!==undefined)return l[index]||(this.one([name,index]),l[index]);const n=l.length;let i=n>1?rnd()*n|0:0;if(n>1&&i===l.last)i=(i+1)%n;l.last=i;return l[i]||l.find(Boolean)}}
