import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {cityDepth} from '../src/cine/city-depth.js';

test('city depth transfer keeps HDR colour intact and avoids the previous High reflection image',()=>{
 const source={width:1280,height:720,depthTexture:new THREE.DepthTexture(1280,720)};
 const comp=new THREE.WebGLRenderTarget(1280,720);
 const transfer=cityDepth(comp),far={near:4,far:16000},cam={near:.05,far:1500};
 const draws=[],R={shadowMap:{autoUpdate:true},setRenderTarget(rt){this.rt=rt},
  render({material:m}){
   draws.push({rt:this.rt,source:m.uniforms.src.value,nf:m.uniforms.nf.value.toArray(),m});
   assert.notEqual(this.rt.texture,m.uniforms.src.value)
  }};
 for(const high of [false,true]){
  draws.length=0;
  transfer(R,source,far,cam,high);
  assert.equal(R.shadowMap.autoUpdate,true);
  assert.equal(draws.length,2);
  const [a,b]=draws;
  assert.equal(a.source,source.depthTexture);
  assert.deepEqual(a.nf,[4,16000]);assert.deepEqual(b.nf,[.05,1500]);
  assert.equal(b.rt,source);assert.equal(b.source,a.rt.texture);
  assert.equal(b.m.depthWrite,true);assert.equal(b.m.colorWrite,false);
  assert.equal(b.m.depthFunc,THREE.AlwaysDepth);
  if(high){
   assert.notEqual(a.rt,comp);
   assert.equal(a.rt.texture.format,THREE.RedFormat);
   assert.equal(a.rt.width,1280);assert.equal(a.rt.height,720)
  }else assert.equal(a.rt,comp)
 }
 transfer.release()
});
