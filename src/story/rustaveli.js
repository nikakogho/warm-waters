// After Lamp Nine, at the old dispatch point on Rustaveli. The checkpoints are fictional.
// A technical tie to the campaign: radios taken here once passed through the Stairs.
import {vera} from './vera.js';
export const text={
 mission:{name:'Last Dispatch',place:'Rustaveli Avenue, Tbilisi',time:'17:45',
  brief:'The brigade has begun tracing people who heard the broadcast from Vera. Two copies of the dispatch list are still on Rustaveli. Take both and the radio that sends the names. Return to the Metro before the next shift.',
  routeTitle:'Three ways in',
  routes:[
   'Take the service lane behind the long house. Look for a blue phone.',
   'Cross Republic Square under cover of the book stalls.',
   'Follow the avenue between patrols. Cross behind the second convoy vehicle.'
  ]},
 intelTargets:{carbon:'Take the list in Republic Square',dispatch:'Take the list at dispatch'},
 intro:[
  {id:'avenue',anchor:'at:road',seconds:8,card:'Rustaveli Avenue. An hour after the broadcast.',dolly:[8,-3,5],fov:[48,42],
   lines:[{at:1,seconds:5.8,speaker:'Tako',via:'vo',text:'All along the avenue, the same song came out of the windows. A bit late, some of them.'}]},
  {id:'manifest',anchor:'at:tents',seconds:7,card:'LAST DISPATCH',dolly:[4,-1,-3],fov:[50,40],
   lines:[{at:.6,seconds:5.9,speaker:'Tako',via:'vo',text:'They sent a man down the street with a pencil. He wrote down which windows.'}]}
 ],
 outro:[
  {id:'home',anchor:'at:depart',seconds:9,dolly:[-3,1,-2],fov:[45,50],
   lines:[{at:.3,seconds:4.6,speaker:'Tako',via:'vo',text:'I went back to the first house on the list. There was a light in the kitchen.'},{at:5,seconds:3.8,speaker:'Tako',via:'vo',text:'I knocked. They made me finish the verse.'}]}
 ],
 barks:{...vera.barks,idle:['There used to be a bookstall here.','How many flats can there be in one house?','They changed the route. Ask the driver.']},
 notes:[
  {id:'carbon',title:'Blue carbon, upper sheet',author:'Duty clerk, First Republic Square',
   body:'Ref. BLUE FOUR. For a countersignature, call the runner from a blue field phone.\n\nUnit 4, singers or radio in the kitchen. Unit 6, possible. Unit 8, man in undershirt, saw observer and shut window.\n\nUnit 10, see reverse.\n\nOn the reverse, a child has drawn a tram with eleven wheels.',remark:'Unit ten is the stairwell. Even that was singing.'},
  {id:'dispatch',title:'Duplicate dispatch',author:'Transport office, 4th "Granit" Brigade',
   body:'Take the names by radio at the turn of the shift. In case of interference send the second copy by road.\n\nDriver, please sign here.\n\nAcross the bottom, in block letters: I DRIVE THE CAR. I WILL NOT SIGN FOR THE PEOPLE.',remark:'Somebody crossed out his name so hard the paper tore.'}
 ],
 deathLines:['The driver gets the duplicate.','Someone shuts another window.','The last bus goes empty to the depot.'],
 civilianFail:vera.civilianFail,
 loadingTips:['The convoy turns at each end of the avenue. Cross behind the second vehicle.','Follow the narrow lane behind the long house to bypass the patrol.','The book stalls break the line of sight across the square.']
};
const line=s=>({p:4,v:[[['Tako',s]]]});
export const radio={
 start:line('Two copies. One in the square, one at dispatch. Then I need their radio.'),
 intelDone:line('Both copies. And not one of these people knows they were on a list.'),
 outbound:line('Back to the Metro. The stairs are just beyond the bend.'),
 detected:line('They saw me. Keep moving.'), restart:line('The road is clear just after the second car.')
};
