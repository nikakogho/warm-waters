// Local packaging metadata. The game only reads content-addressed graphs.
// A full scan uses the renderer's own key calculation and verifies cache hits.
import fs from 'node:fs';
import path from 'node:path';

export const layouts=['baths','stairs','winter','cups','vera','rustaveli','mast','city','survey'];
const graph=key=>typeof key==='string'&&/^nav-[a-f0-9]{64}$/.test(key);
const filename='nav-index.json';
function read(dir){
 try{return JSON.parse(fs.readFileSync(path.join(dir,filename),'utf8'))||{}}
 catch{return {}}
}
export function storeIndex(dir,entries){
 const keys=read(dir),out={};
 for(const id of layouts){
  const key=Object.hasOwn(entries,id)?entries[id]:keys[id];
  if(graph(key))out[id]=key
 }
 const target=path.join(dir,filename),temp=target+'.tmp-'+process.pid;
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(temp,JSON.stringify(out,null,2)+'\n');
 fs.renameSync(temp,target)
}
export function graphFilter(dir){
 const keys=read(dir),names=new Set();
 const complete=layouts.every(id=>{
  const key=keys[id];
  if(!graph(key)||!fs.existsSync(path.join(dir,key+'.bin')))return false;
  names.add(key+'.bin');return true
 });
 // A fresh checkout, missing graph or interrupted bake keeps all candidates.
 return name=>name!==filename&&!name.includes('.tmp-')&&
  (!complete||!/^nav-[a-f0-9]{64}\.bin$/.test(name)||names.has(name))
}
