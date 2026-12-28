// Mission registry. A mission is one data file (format: docs/CONTRACT.md, "How to add a mission"); the systems read the current one from ctx.mission.
import {campaign} from '../story/data.js';import baths from './baths.js';import stairs from './stairs.js';import winter from './winter.js';import cups from './cups.js';import vera from './vera.js';import rustaveli from './rustaveli.js';import mast from './mast.js';import test from './test.js';
export const missions=[baths,stairs,winter,cups,vera,rustaveli,mast,test],FIRST=baths;
export const missionOf=m=>missions.find(q=>q===m||q.id===m)||null;
export const visible=()=>missions.filter(m=>!m.hidden);            // what players may choose from
const NONE={intro:[],outro:[],barks:{},notes:[],deathLines:[''],civilianFail:[''],loadingTips:[]},texts=new Map();
// Everything written for a mission on top of the shared title, hero and cast: this is ctx.story.data.
export const textOf=m=>{let t=texts.get(m);if(!t)texts.set(m,t={...campaign,...NONE,mission:{name:m.title},...m.text});return t};
// Starting gear, after every system has reset to its defaults. Anything a mission leaves out keeps that default.
export function equip(ctx){const L=ctx.mission?.loadout,W=ctx.weapons,P=ctx.player;if(!L||!W?.isReal||!P?.isReal)return;
 if(L.weapons){for(const id of L.weapons)if(!W.owns(id))W.give(id);for(let i=W.slots.length-1;i>=0;i--)if(!L.weapons.includes(W.slots[i].id))W.slots.splice(i,1);W.select(L.weapons[0])}
 for(const k in L.throwables||{})if(k in W.throwables)W.throwables[k]=L.throwables[k];for(const k of['medkits','rocks','mines'])if(k in L)P[k]=L[k]}
