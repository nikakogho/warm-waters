import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Texture,TextureLoader,Scene} from 'three';
import {B} from '../src/actors/bones.js';
import sharp from 'sharp';
import {outfitFor} from '../src/actors/wardrobe.js';

function uniforms(mat){
 const shader={uniforms:{},fragmentShader:'#include <common>\n#include <map_fragment>'};
 mat.onBeforeCompile(shader);
 return Object.fromEntries(Object.entries(shader.uniforms).map(([k,v])=>[k,v.value]))
}
test('generic clothing identity is independent of spawn order; story characters keep signature looks',()=>{
 assert.equal(outfitFor('named_otar',{outfit:2}),null);
 assert.equal(outfitFor('rifleman0',{outfit:3}),null);
 const first=outfitFor('civilian0',{id:'resident-n0'});
 assert.equal(first,outfitFor('civilian0',{id:'resident-n0'}));
 assert.notEqual(first,outfitFor('civilian0',{id:'resident-n1'}))
});

test('all 60 outfits share actor geometry, texture objects and skin and hair treatment',async t=>{
 globalThis.location={search:'?city=1&mission=baths'};
 globalThis.document={createElement:()=>({getContext:()=>({})})};
 t.mock.method(globalThis,'fetch',async path=>new Response(await readFile(path)));
 const textures=[];
 t.mock.method(TextureLoader.prototype,'loadAsync',async path=>{
  const texture=new Texture();texture.name=path;textures.push(texture);return texture
 });
 const {bindScans}=await import('../src/actors/cloth.js');
 bindScans(null,8);
 const {create}=await import('../src/actors/index.js');
 const actors=await create({scene:new Scene(),world:{MAP:{city:true}}}),loaded=textures.length;
 assert.ok(loaded>0);
 for(let variant=0;variant<6;variant++){
  const a=actors.spawn('civilian',{variant,outfit:0});
  const [kit,body,...extras]=a.mesh.material,base=uniforms(body),colors=new Set();
  const geos=[0,1,2].map(lod=>a.geo(lod));
  assert.ok(base.uMask?.name);
  const {data,info}=await sharp(base.uMask.name).raw().toBuffer({resolveWithObject:true});
  for(const geo of geos){
   const {position,uv}=geo.attributes,idx=geo.index;
   const group=geo.groups.find(q=>q.materialIndex===1);
   let cloth=0,face=0,skin=0,mark=0,hand=0,dyeHand=0;
   for(let j=group.start;j<group.start+group.count;j++){
    const i=idx.getX(j),x=Math.floor(uv.getX(i)*info.width),y=Math.floor((1-uv.getY(i))*info.height);
    const n=(x+y*info.width)*info.channels;
    const dye=data[n]+(base.uLegs.w?data[n+1]:0);
    const bone=geo.attributes.skinIndex.getX(i);
    if((bone>=B.handR&&bone<=B.thR||bone>=B.handL&&bone<=B.thL)&&position.getY(i)<.84){
     hand++;if(dye>0)dyeHand++
    }
    if(dye>210)cloth++;
    if(dye===0)skin++;
    if(position.getY(i)>1.58&&x>info.width/2){face++;if(dye>0)mark++}
   }
   assert.ok(cloth>500&&skin>100&&hand>100,'sample actual scanned clothing and hands');
   assert.equal(dyeHand,0,'no finger or palm tint on '+a.key);
   // Only civilian2 combines a head and top in one material. The others
   // keep their heads in completely separate, unchanged material groups.
   if(variant===2)assert.ok(face>500);
   assert.equal(mark,0,'no face tint on '+a.key)
  }
  for(let i=0;i<10;i++){
   a.setOutfit(i);assert.equal(a.outfit,i);
   const [fixed,m,...other]=a.mesh.material,u=uniforms(m);
   assert.equal(fixed,kit);assert.equal(m.map,body.map);assert.equal(m.normalMap,body.normalMap);
   assert.equal(u.uMask,base.uMask);assert.deepEqual(u.uHair,base.uHair);assert.deepEqual(u.uSkin,base.uSkin);
   other.forEach((part,j)=>assert.equal(part,extras[j]));
   geos.forEach((q,j)=>assert.equal(q,a.geo(j)));
   colors.add(u.uTop.toArray().join(','))
  }
  assert.equal(colors.size,10);
  a.setOutfit(0);assert.equal(a.mesh.material[1],body);
  const b=actors.spawn('civilian',{variant,outfit:5});
  geos.forEach((q,j)=>assert.equal(q,b.geo(j)));
  assert.equal(b.outfit,5);b.dispose();a.dispose()
 }
 const named=actors.spawn('civilian',{look:'otar',id:'ride-otar',outfit:5});
 const before=named.mesh.material;named.setOutfit(9);
 assert.equal(named.outfit,null);assert.equal(named.mesh.material,before);named.dispose();
 assert.equal(textures.length,loaded)
});
