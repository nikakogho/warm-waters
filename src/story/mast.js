import {vera} from './vera.js';
export const text={
 mission:{name:'One More Turn',place:'Mtatsminda Park, Tbilisi',time:'18:20',
 brief:'The radio from Rustaveli is missing its partner. The other set sits on the tower’s seventy-metre balcony. Take it to the man who still runs the big wheel.',
 routes:['Across the service yard','Behind the truck and up the south ladder','Fly from the striped rail or take the cable']},
 intro:[
  {id:'shift',anchor:'at:wheel',seconds:8,dolly:[-4,1,3],fov:[54,46],card:'Mtatsminda Park.',
   lines:[{at:.5,seconds:6.7,speaker:'Tako',via:'vo',text:'He runs the wheel once every evening. The inspector gets a ticket for every empty seat.'}]},
  {id:'mast',anchor:'at:tower',seconds:8,dolly:[-8,9,-5],card:'ONE MORE TURN',
   lines:[{at:.5,seconds:6.5,speaker:'Tako',via:'vo',text:'He heard the dispatch room on his radio. If we bring him the other set, he can answer.'}]}
 ],
 outro:[{id:'turn',anchor:'at:wheel',seconds:11,dolly:[-14,5,-5],
 lines:[{at:.4,seconds:4.2,speaker:'Tako',via:'vo',text:'He told the man at dispatch the wheel was full.'},
 {at:5.3,seconds:5.1,speaker:'Tako',via:'vo',text:'A long pause. Then a small voice asked if he could save two seats for Sunday.'}]}],
 barks:{...vera.barks,idle:['The ride is closed. We know.','Two more turns and we go home.','Can you see your building from here?']},notes:[],
 deathLines:['One seat goes round empty.','The park gates shut for the night.','All the way up here you can hear the traffic.'],civilianFail:vera.civilianFail,
 loadingTips:['Face the yellow rails and press E. Hold W to climb.','After the radio, hold E at the striped west rail to fly. Open the parachute with Space. The cable is beside you.','Clear a way back under the wheel, or circle through the trees.']
};
const line=s=>({p:4,v:[[['Tako',s]]]});
export const radio={
 start:line('South side. Three ladders with yellow rails. I can see the first one.'),
 base:line('The next ladder is round to the right.'),east:line('The third one is across the back. Keep the mast on your left.'),
 west:line('The radio is up there on the west side.'),relay:line('Got it. The cable goes towards the wheel.'),
 detected:line('They’ve seen me.'),restart:line('I’ll try the south ladder again.')
};
