// The showroom owns the demonstrator's title. The cars controller releases
// the same physical car on purchase without spawning or repairing anything.
const counter={id:'showroom',ka:'ავტოსალონი · 38',label:'Sales desk',name:'Delivery 38',color:'#28526b'};
const key='title.showroom-demo',listPrice=420;

export function showroomSale(g,site,s,cars){
 function offers(){
  const wallet=g.city.progression;
  const price=wallet.has('bargain')?Math.round(listPrice*.85):listPrice;
  const demo=cars.demo;
  const why=s.sold?'Owned':demo?.id!=='showroom-demo'?'Unavailable':demo.wreck||demo.burning?'Damaged':
   g.vehicles.mine||!(demo.body.speed<.5)?'In use':g.city.occupation?.wanted?'Pursued':
   wallet.cash<price?'Short ₾'+(price-wallet.cash):'';
  return [{key,name:s.sold?'Blue coupé':'Buy · Blue coupé',
   detail:s.sold?'Permanent title issued':'Permanent title · Collect the blue car beside the desk',
   price:s.sold?0:price,why}]
 }
 function trade(_,id){
  const [quote]=offers();
  if(g.state!=='shopping'||id!==key||quote.why||!g.city.progression.spend(quote.price))return false;
  s.sold=true;
  g.bus.emit('city:trade',{shop:counter.id,item:key,price:quote.price});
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
