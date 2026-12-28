// Sources of the procedural sound effects, in the exact bank registration order.
import {hashParts} from '../core/baked.js';
export async function keyForBank(read){
 const files=['bank','bank-cache','dsp','registry','recipes-weapons','recipes-body','recipes-ui','recipes-ambience','recipes-bunker','scale'];
 const sources=await Promise.all(files.map(name=>read(new URL('./'+name+'.js',import.meta.url))));
 return 'sfx-'+await hashParts(...sources.map(s=>s.replaceAll('\r\n','\n')));
}
// Each record is [float64 gain, uint32 channels, uint32 frames, planar Float32 samples].
// DataView permits unaligned double access after an odd number of sample frames.
export function decodeBank(bytes,queue,rate,makeBuffer){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const data=new Map();let p=0;
 for(const [name,i] of queue){
  const gain=view.getFloat64(p,true),channels=view.getUint32(p+8,true),length=view.getUint32(p+12,true);
  p+=16;
  if(!Number.isFinite(gain)||channels<1||channels>2||!length||p+length*channels*4>bytes.length)throw Error('bad sound cache');
  const buffer=makeBuffer({length,numberOfChannels:channels,sampleRate:rate});
  for(let k=0;k<channels;k++){
   buffer.copyToChannel(new Float32Array(bytes.buffer,bytes.byteOffset+p,length),k);
   p+=4*length;
  }
  if(!data.has(name))data.set(name,[]);
  data.get(name)[i]={buffer,gain};
 }
 if(p!==bytes.length)throw Error('extra sound data');
 return data;
}
