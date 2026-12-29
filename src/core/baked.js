/** Offline artefacts are optional. The renderer only reads them, the standalone
 * baker collects buffers through Playwright. Never put player data in these. */
const query=new URLSearchParams(globalThis.location?.search);
export const bake=query.get('bake')||'';
export const timings={};
export const output={};
export async function hashParts(...parts){
 const hash=async p=>new Uint8Array(await crypto.subtle.digest('SHA-256',ArrayBuffer.isView(p)?p:new TextEncoder().encode(JSON.stringify(p))));
 const tags=await Promise.all(parts.map(hash));
 const result=await hash(new Uint8Array(tags.flatMap(a=>[...a])));
 return [...result].map(b=>b.toString(16).padStart(2,'0')).join('');
}
// Packaged navigation and texture banks only. Decode in bounded chunks
// into one flat buffer. The existing integrity check covers the raw bytes.
export async function unpackBake(bytes){
 if(bytes.length<8||new DataView(bytes.buffer,bytes.byteOffset,4).getUint32(0)!==0x57575a31)return bytes;
 const n=new DataView(bytes.buffer,bytes.byteOffset+4,4).getUint32(0,true);
 if(n<32||n>256*1024*1024)throw Error('invalid bake length');
 let cursor=8,written=0;
 const out=new Uint8Array(n);
 const source=new ReadableStream({pull(c){
  if(cursor>=bytes.length){c.close();return}
  c.enqueue(bytes.subarray(cursor,cursor+65536));cursor+=65536
 }});
 const decoder=source.pipeThrough(new DecompressionStream('gzip')).getReader();
 try{
  for(;;){
   const {value,done}=await decoder.read();
   if(done)break;
   out.set(value,written);written+=value.length
  }
 }finally{decoder.releaseLock()}
 if(written!==n)throw Error('short bake');
 return out
}
export async function readBake(name){
 if(location.protocol!=='app:'||query.has('uncached'))return null;
 const r=await fetch('assets/baked/'+name+'.bin');
 if(!r.ok||r.status===204)return null;
 const bytes=await unpackBake(new Uint8Array(await r.arrayBuffer()));
 if(bytes.length<32)throw Error('truncated '+name);
 const body=bytes.subarray(32),tag=new Uint8Array(await crypto.subtle.digest('SHA-256',body));
 if(tag.some((v,i)=>v!==bytes[i]))throw Error('invalid '+name);
 return body;
}
export function measure(type,t0,key,hit){
 timings[type]={key,hit,ms:Math.round(performance.now()-t0)};
}
