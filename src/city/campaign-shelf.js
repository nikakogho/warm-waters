// One campaign is kept aside when a new or restarted one takes its slot. The main menu offers it back.
// A further campaign on the shelf is never replaced by an earlier one, so two hasty new games cannot lose it either.
import {cityKey as KEY} from './trips.js';
export const SHELF=KEY+':kept';
const order=['baths','stairs'];
export function progress(s){
 if(!s?.checkpoint)return -1;
 const at=Math.max(0,order.indexOf(s.mission));
 return at*1e7+(s.checkpoint.story?.roaming?5e6:0)+Math.max(0,Math.min(4e6,Number(s.progression?.xp)||0))
}
const read=(store,key)=>{try{return JSON.parse(store.getItem(key))}catch{return null}};
export const kept=(store=globalThis.localStorage)=>{const s=read(store,SHELF);return progress(s)>0?s:null};
// before the slot is cleared or overwritten by something that does not go on from it
export function shelve(store=globalThis.localStorage){
 try{const s=read(store,KEY),n=progress(s);if(n<=0||n<progress(read(store,SHELF)))return false;store.setItem(SHELF,JSON.stringify(s));return true}catch{return false}
}
// the kept campaign returns; the one played last takes its place on the shelf
export function swap(store=globalThis.localStorage){
 const back=store.getItem(SHELF),now=store.getItem(KEY);if(!back||progress(read(store,SHELF))<=0)return null;
 store.setItem(KEY,back);if(now&&progress(read(store,KEY))>=0&&JSON.parse(now)?.checkpoint)store.setItem(SHELF,now);else store.removeItem(SHELF);
 return JSON.parse(back)
}
