import {checkpointUI} from './checkpoint-ui.js';

// The city clock is continuous, including travel and waits. Save receipts by
// day and soldier ID because vehicle crews can restore after the first tick.
const words=['Apricot','Lantern','Copper','Swallow','Walnut','Balcony','Ribbon','Thimble','Quince','Cedar','Marble','Sparrow','Chestnut'];
const validId=id=>typeof id==='string'&&id.length>0&&id.length<160;
const living=e=>e?.yielded&&e.health>0&&!e.prisonerKilled&&!e.released;
export function installDailyAnswer(g,ui=checkpointUI(g)){
 const {city,bus}=g;
 const date=()=>Math.floor(city.weather.time/24);
 let day=date(),known=false,session=null,result=null;
 const sources=new Set();
 const word=()=>words[(day*7+3)%words.length];
 function finish(value){
  result=value;
  if(session){session=null;ui.question(null)}
 }
 function sync(){
  const today=date();
  if(today===day)return;
  day=today;known=false;sources.clear();
  if(session||result==='correct')finish('cancelled')
 }
 function read(){
  sync();
  return {day,known,answer:known?word():null}
 }
 function learn({enemy:e}){
  sync();
  if(known||!living(e)||!e.tied||!sources.has(e.id))return;
  known=true;sources.clear();
  g.ui.toast('Checkpoint · '+word()+' until midnight · Esc to review','good');
  city.requestSave?.()
 }
 bus.on('enemy:surrender',({enemy:e})=>{
  sync();
  if(!known&&living(e)&&validId(e.id))sources.add(e.id)
 });
 bus.on('enemy:tied',learn);
 for(const event of ['enemy:released','enemy:killed','enemy:freed','enemy:slip']){
  bus.on(event,({enemy})=>sources.delete(enemy?.id))
 }
 function start(){
  sync();
  if(session)return false;
  result=null;
  const options=[known?3:1,5,9].map(i=>words[(day*7+i)%words.length]);
  const shift=Math.floor(Math.random()*3);
  options.push(...options.splice(0,shift),'Leave');
  const current=session={title:known?'Checkpoint · Today’s answer?':'No code · False answers alert guards',options,known:read().answer,
   select(index){
    sync();
    if(current!==session)return;
    if(index===3||index===-1)finish('cancelled');
    else if(Number.isInteger(index)&&index>=0&&index<3)finish(known&&options[index]===word()?'correct':'wrong')
   }};
  return true
 }
 return {ui,read,start,get result(){sync();return result},cancel(){finish(null)},
  update(){sync();if(session)ui.question(session)},
  snapshot(){sync();return {day,known,sources:[...sources]}},
  restore(s){
   finish(null);day=date();known=false;sources.clear();
   if(s?.day!==day)return;
   known=s.known===true;
   if(!known&&Array.isArray(s.sources))for(const id of s.sources)if(validId(id))sources.add(id)
  }}
}
