import assert from 'node:assert/strict';
import {testWalkupMotor} from './sadarbazo-motor.mjs';

// Continue past the stoop to a public pavement, so an isolated patch of
// walkable ground at a door cannot be mistaken for city access.
export function testStreetApproach(u,ph,s,navWhere){
 const path=[s.path[1],s.path[0]];
 const add=(x,z)=>{
  const start=path.at(-1),dx=x-start.x,dz=z-start.z;
  const n=Math.ceil(Math.hypot(dx,dz)/.45);
  for(let i=1;i<=n;i++){
   const a=start.x+dx*i/n,b=start.z+dz*i/n,y=u.ground(a,b);
   assert.ok(Number.isFinite(y)&&navWhere(a,b),s.id+' missing pavement at '+[a,b]);
   if(i===n||i%10===0)path.push(start.clone().set(a,y,b))
  }
 };
 if(u.survey){
  // Main avenue kerb at 10m. The narrower lanes include 5.5m in u.distance.
  // Take the unobstructed left side of the Liberty approach.
  const across=s.id===28011?-1:0;
  let reach=3;
  for(;reach<16;reach+=.25){
   const p=s.at(across,reach);
   if(u.distance(p.x,p.z)<=12.5)break
  }
  assert.ok(reach<16,s.id+' no nearby pavement');
  const p=s.at(across,reach);
  add(p.x,p.z)
 }else if(s.x===-235){
  // The back doors of these terraces open down side alleys off the cross streets.
  add(-238,s.z);add(-238,s.z< -300?-367:-232)
 }else add(s.x< -260?-300:-210,s.z);
 testWalkupMotor(ph,{path});
 return path.at(-1)
}
