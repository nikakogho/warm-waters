import fs from 'node:fs';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
// Use the verified original GLB entirely in memory. Only shrink its embedded
// PNGs to protect VRAM. Accessors and scene transforms are left untouched.
export async function coupeReference(path){
 const src=fs.readFileSync(path);
 assert.equal(createHash('sha256').update(src).digest('hex'),'a5edc284d09f27e9a8eb5d9f137cccc798f903bc19b91a461833c339df20277c');
 const end=20+src.readUInt32LE(12),j=JSON.parse(src.subarray(20,end)),bin=src.subarray(end+8);
 const start=j.bufferViews[j.images[0].bufferView].byteOffset;
 const chunks=[bin.subarray(0,start)];let size=start;
 for(const image of j.images){
  const v=j.bufferViews[image.bufferView],b=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);
  const png=await sharp(b).resize(512,512,{fit:'inside',withoutEnlargement:true}).png().toBuffer();
  const pad=(-png.length)&3;
  v.byteOffset=size;v.byteLength=png.length;size+=png.length+pad;
  chunks.push(png,Buffer.alloc(pad))
 }
 j.buffers[0].byteLength=size;
 const json=Buffer.from(JSON.stringify(j)),length=(json.length+3)&~3;
 const hdr=Buffer.alloc(20+length+8,32);
 src.copy(hdr,0,0,20);hdr.writeUInt32LE(hdr.length+size,8);hdr.writeUInt32LE(length,12);
 json.copy(hdr,20);hdr.writeUInt32LE(size,20+length);hdr.writeUInt32LE(0x004e4942,24+length);
 return Buffer.concat([hdr,...chunks]).toString('base64')
}
