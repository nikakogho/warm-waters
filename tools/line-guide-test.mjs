import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldGuide} from '../src/ui/guide.js';

class El{
 children=[];
 setAttribute(k,v){this[k]=v}
 append(child){this.children.push(child)}
}
globalThis.document={createElement:()=>new El()};
const topics=fieldGuide().children;
function page(topic){
 const el=topics.find(e=>e['data-topic']===topic);
 const [,strip,body]=el.children;
 assert.equal(strip.children.length,3);
 for(const frame of strip.children){
  assert.match(frame.children[0].innerHTML,/^<svg /);
  assert.doesNotMatch(frame.children[0].innerHTML,/undefined/);
 }
 return {body:body.children[0],labels:strip.children.map(f=>f.children.slice(1).map(c=>c.children[0]))}
}

test('Metro guide separates the passenger trip, return key and optional access door',()=>{
 const {body,labels}=page('metro');
 assert.match(body,/Streets & travel.*centre car.*R leaves before boarding.*Full-scale.*Track access/);
 assert.deepEqual(labels,[['Hold E','Enter'],['E','Ride'],['Hold E','Track door']]);
});
test('line guide identifies the two job starts and crossing signals without relying on colour',()=>{
 const {body,labels}=page('line');
 assert.match(body,/Story & jobs.*Rustaveli.*west.*Liberty Square.*east.*The Count Is Wrong.*Hold Still/);
 assert.match(body,/yellow.*red X.*ramp.*green bar.*hold E.*return/);
 assert.deepEqual(labels.slice(1),[['Red X','Train coming'],['Green bar','Cross']]);
});
