// Both titles live on the dealership visit. Only the Goblin needs delivery.
// The blue coupé stays on its original chassis, with all damage intact.
const counter={id:'showroom',ka:'ავტოსალონი · 38',label:'Sales desk',name:'Delivery 38',color:'#28526b'};
const goblin='title.showroom-goblin';

export function showroomSale(g,site,s,cars){
 function offers(){
  const wallet=g.city.progression;
  const demo=cars.demo;
  const stock=demo?.id!=='showroom-demo'?'Unavailable':demo.wreck||demo.burning?'Damaged':
   !(demo.body.speed<.5)?'In use':'';
  const owned=s.sale?.goblin===true;
  const kerb=owned?'':!cars.goblinAvailable?.()||!cars.goblinReady||!cars.deliverGoblin?'Unavailable':
   cars.goblinReady()?'':'Clear the kerb';
  function row(key,label,owned,base,detail,reason){
   const price=owned?0:wallet.has('bargain')?Math.round(base*.85):base;
   const why=owned?'Owned':g.vehicles.mine?'In use':g.city.occupation?.wanted?'Pursued':
    reason||(wallet.cash<price?'Short ₾'+(price-wallet.cash):'');
   return {key,name:owned?label:'Buy · '+label,price,why,
    detail:owned?'Permanent title issued':'Permanent title · '+detail}
  }
  return [
   row('title.showroom-demo','Blue coupé',s.sold,420,'Collect the blue car beside the desk',stock),
   row(goblin,'V12 Goblin',owned,1800,'Turn left outside, past the fleet shutter',kerb)
  ]
 }
 function trade(_,id){
  if(g.state!=='shopping')return false;
  const quote=offers().find(o=>o.key===id),wallet=g.city.progression;
  if(!quote||quote.why||!wallet.spend(quote.price))return false;
  if(id===goblin){
   (s.sale??={}).goblin=true;
   if(cars.deliverGoblin()===false){
    s.sale.goblin=false;
    wallet.credit(quote.price);
    return false
   }
  }else s.sold=true;
  g.bus.emit('city:trade',{shop:counter.id,item:id,price:quote.price});
  g.city.requestSave();
  return true
 }
 function open(){
  if(g.state!=='playing'||g.city.shops.open)return false;
  if(!g.canTravel()||g.city.occupation?.wanted){
   g.ui.toast('Lose your pursuers before trading','warn');return false
  }
  return g.city.shops.openCounter(counter,{offers,trade})
 }
 return {open,update(){},restore(){}}
}
