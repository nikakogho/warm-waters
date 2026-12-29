import './lib/manual-only.mjs';
import {Bank,bake} from '../src/audio/bank.js';
import {keyForBank,decodeBank} from '../src/audio/bank-cache.js';
import {SR} from '../src/audio/dsp.js';
import {readFileSync,mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
const start=performance.now(),key=await keyForBank(url=>readFileSync(url,'utf8'));
const records=[],chunks=[],bank=new Bank();
for(const [name,i] of bank.queue){
 const b=bake(name,i),h=Buffer.alloc(16);
 h.writeDoubleLE(b.gain);h.writeUInt32LE(b.ch.length,8);h.writeUInt32LE(b.ch[0].length,12);
 chunks.push(h,...b.ch.map(c=>Buffer.from(c.buffer,c.byteOffset,c.byteLength)));
 records.push(b);
}
const time=performance.now()-start,bytes=Buffer.concat(chunks);
let cursor=0;
const roundtrip=decodeBank(bytes,bank.queue,SR,opts=>{
 const b=records[cursor++];
 assert.equal(opts.numberOfChannels,b.ch.length);
 assert.equal(opts.length,b.ch[0].length);
 return {copyToChannel(a,i){assert.deepEqual(a,b.ch[i])}};
});
bank.queue.forEach(([n,i],k)=>assert.equal(roundtrip.get(n)[i].gain,records[k].gain));
const dst=new URL('../assets/baked/',import.meta.url),file=new URL(key+'.bin',dst),temp=new URL(key+'.tmp-'+process.pid,dst);
mkdirSync(dst,{recursive:true});
writeFileSync(temp,Buffer.concat([createHash('sha256').update(bytes).digest(),bytes]));
renameSync(temp,file);
console.log(records.length,'verified sound variants,',bytes.length,'bytes,',Math.round(time),'ms unbuffered generation');
