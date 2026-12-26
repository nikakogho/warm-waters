// Every spoken line of the mission "Lamp Nine" (missions/vera.js). say: what is spoken, nothing else; dir: acting note. script: docs/missions/two-cups-and-vera-script.md, 6 and 8.
export const VERA={
 // the call
 call1:{who:'nanuli',en:'...Tako.',say:'...თაკო.',dir:'quiet, holding back'},
 call2:{who:'nanuli',en:'Have you eaten?',say:'გიჭამია?',dir:'small, careful, ashamed'},
 // the plan by the ladder
 here1:{who:'tako',en:'You are here.',say:'აქ ხართ.',dir:'reading aloud, dry'},
 here2:{who:'tako',en:'Apparently.',say:'როგორც ჩანს.',dir:'to herself, tired humour'},
 // two soldiers by the classroom
 smoke1:{who:'soldier2',en:'Don\'t smoke in there.',say:'Там не кури.',dir:'low, flat'},
 smoke2:{who:'soldier3',en:'Why?',say:'Почему?',dir:'young, puzzled'},
 smoke3:{who:'soldier2',en:'Just don\'t.',say:'Просто не кури.',dir:'quiet, final'},
 // the cell
 garlic:{who:'tako',en:'Garlic.',say:'ნიორი.',dir:'reading the last word, almost a smile'},
 gia1:{who:'gia',en:'You\'re late.',say:'დააგვიანე.',dir:'quiet, no reproach'},
 gia2:{who:'tako',en:'When?',say:'როდის?',dir:'fast, low'},
 gia3:{who:'gia',en:'Thursday. Nine went dark, then they came for him.',say:'ხუთშაბათს. მეცხრე ჩაქრა, მერე მას მოაკითხეს.',dir:'tired, exact'},
 gia4:{who:'gia',en:'He said if a woman comes, tell her it was only his coat in the box.',say:'თქვა, ქალი თუ მოვა, უთხარი, ყუთში მარტო ჩემი პალტო იყოო.',dir:'repeating a message word for word'},
 gia5:{who:'tako',en:'What woman?',say:'რომელი ქალი?',dir:'she knows already'},
 gia6:{who:'gia',en:'He said she\'d be cross about the garlic.',say:'ნიორზე გაბრაზდებაო, ასე თქვა.',dir:'the ghost of a smile'},
 // the listener
 vetrov:{who:'vetrov',en:'I only recorded.',say:'Я только записывал.',dir:'hollow, not asking for anything'},
 // the anthem, in order
 a1:{who:'soldier',en:'What is that?',say:'Это что?',dir:'puzzled, on the radio'},
 a2:{who:'soldier4',en:'Who put that on? Is that our station?',say:'Кто включил? Это наша станция?',dir:'puzzled, on the radio'},
 a3:{who:'officer',en:'Switch it off. Switch it off now!',say:'Выключите. Немедленно выключите!',dir:'cold, then furious, on the telephone'},
 a4:{who:'young',en:'It won\'t switch off! It\'s on every line!',say:'Не выключается! Идёт по всем линиям!',dir:'panicking, on the radio'},
 a5:{who:'loud',en:'Lower level! Everyone down!',say:'Нижний уровень! Все вниз!',dir:'shouting while running'},
 a6:{who:'soldier2',en:'Cut the wire!',say:'Режь провод!',dir:'shouting outside'},
 a7:{who:'soldier3',en:'Which? There are a hundred!',say:'Какой? Их тут сто!',dir:'shouting back, helpless'},
 a8:{who:'officer',name:'High officer',en:'The whole street is standing. They are just standing there.',say:'Вся улица стоит. Они просто стоят.',dir:'slow, does not understand, on the radio'},
 a9:{who:'sergeant',en:'Second and third platoon, to the park. Move!',say:'Второй и третий взвод, к парку. Живо!',dir:'clipped orders, on the radio'},
 a10:{who:'loud',en:'Open up!',say:'Открывай!',dir:'shouting at a door'},
 a11:{who:'loud',en:'Break it down!',say:'Ломай!',dir:'shouting at a door'},
 a12:{who:'young',en:'It\'s beautiful.',say:'Красиво.',dir:'very quiet, forgets where he is'},
 a13:{who:'loud',en:'Silence!',say:'Молчать!',dir:'barking, frightened himself'},
 // soldiers of the park
 idle1:{who:'soldier',en:'Closed for the lawns. Who mows them?',say:'Закрыто ради газонов. А кто их стрижёт?',dir:'bored'},
 idle2:{who:'soldier2',en:'It smells of cut grass. Like at home.',say:'Травой пахнет. Как дома.',dir:'soft, to himself'},
 idle3:{who:'soldier3',en:'Three years. They said two weeks.',say:'Три года. Говорили, две недели.',dir:'dry'},
 sus1:{who:'soldier',en:'Hold on. Who is there?',say:'Стой. Кто там?',dir:'wary, low'},
 sus2:{who:'soldier4',en:'Did you hear that?',say:'Ты слышал?',dir:'wary, low'},
 sea1:{who:'soldier2',en:'Check the bushes!',say:'Проверь кусты!',dir:'calling across'},
 sea2:{who:'soldier3',en:'Somebody is here. Look round.',say:'Здесь кто-то есть. Осмотреться.',dir:'tense'},
 com1:{who:'loud',en:'Contact!',say:'Контакт!',dir:'shouting'},
 com2:{who:'soldier4',en:'Take cover!',say:'В укрытие!',dir:'shouting'},
 rel1:{who:'soldier',en:'Reloading!',say:'Перезаряжаюсь!',dir:'shouting'},
 down1:{who:'young',en:'He\'s down! Help him!',say:'Он упал! Помогите ему!',dir:'shocked, shouting'},
 down2:{who:'soldier2',en:'Medic!',say:'Санитара!',dir:'shouting'},
 clear1:{who:'soldier',en:'Nobody. Back we go.',say:'Никого. Возвращаемся.',dir:'relieved, tired'},
 more1:{who:'sergeant',en:'Alarm! Everyone to the park!',say:'Тревога! Все к парку!',dir:'shouting'},
 radio1:{who:'soldier4',en:'Take a look at the box behind the bar.',say:'Глянь там, у будки за баром.',dir:'casual, into a radio'}};
// when, as a share of the recording, and how each line of the anthem is heard
export const DURING=[[.08,'a1','radio'],[.14,'a2','radio'],[.21,'a3','phone'],[.27,'a4','radio'],[.36,'a5','corridor'],[.45,'a6','outside'],[.475,'a7','outside'],[.54,'a8','radio'],[.60,'a9','radio'],[.68,'a10','door'],[.74,'a11','door'],[.80,'a12','door'],[.82,'a13','door']];
