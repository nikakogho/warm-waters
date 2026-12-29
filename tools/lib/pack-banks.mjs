import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';

export function packBank(raw){
 const zipped=gzipSync(raw,{level:1});
 if(zipped.length+8>=raw.length||raw.length>256*1024*1024)return raw;
 const header=Buffer.alloc(8);
 header.write('WWZ1');header.writeUInt32LE(raw.length,4);
 return Buffer.concat([header,zipped])
}
export function packBanks(dir){
 if(!fs.existsSync(dir))return 0;
 let savings=0;
 for(const name of fs.readdirSync(dir)){
  if(!/^(nav|tiles)-[a-f0-9]{64}\.bin$/.test(name))continue;
  const file=path.join(dir,name),raw=fs.readFileSync(file),packed=packBank(raw);
  if(raw!==packed){fs.writeFileSync(file,packed);savings+=raw.length-packed.length}
 }
 return savings
}
