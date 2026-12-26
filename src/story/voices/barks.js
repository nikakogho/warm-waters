// Short spoken lines outside the missions' own scripts. en: subtitle, say: what is spoken, dir: for the voice. Played with ctx.voice.say(line,{pos}); see ai/surrender.js.
export const BARKS={
 // a man gives up
 surrender1:{who:'soldier',en:"Don't shoot. Don't. That's it.",say:'Не стреляй. Не стреляй, всё.',dir:'out of breath, quiet, quick'},
 surrender2:{who:'young',en:"My mother's in Tula.",say:'У меня мать в Туле.',dir:'to himself, voice cracking'},
 surrender3:{who:'soldier2',en:"All right. All right. I've put it down.",say:'Ладно. Ладно. Положил.',dir:'slow, careful'},
 surrender4:{who:'soldier3',en:"That's enough. I'm done.",say:'Хватит. Я всё.',dir:'tired, flat'},
 surrender5:{who:'soldier4',en:'Hands. Look. Here are my hands.',say:'Руки. Смотри. Вот руки.',dir:'slow, showing them'},
 // the same, after he lost the struggle for his rifle
 robbed1:{who:'soldier2',en:'Take it. Just take it.',say:'Забирай. Забирай, и всё.',dir:'panting'},
 // to a friend who still holds a gun
 friend1:{who:'soldier',en:'Drop it. Drop it, I said.',say:'Брось. Брось, говорю.',dir:'low, pleading'},
 friend2:{who:'soldier3',en:"Put it down, Lyokha. It isn't worth it.",say:'Положи, Лёха. Не стоит оно того.',dir:'low, tired'},
 // a hostile superior sees it
 rebuke1:{who:'officer',en:'Pick up that rifle, you rag!',say:'Подними автомат, тряпка!',dir:'shouted, contempt'},
 rebuke2:{who:'officer',en:'Who told you to stop?',say:'Тебе кто разрешил?',dir:'shouted'},
 // while his hands are being tied
 tied1:{who:'young',en:'Not so tight. Please.',say:'Не туго только. Пожалуйста.',dir:'quiet'},
 tied2:{who:'soldier4',en:'Will somebody find me here?',say:'Меня тут найдут?',dir:'quiet, a real question'},
 // left alone too long: he slips away
 slip1:{who:'young',en:'She left. She left...',say:'Ушла. Ушла...',dir:'whispered to himself'},
 // a comrade cuts him loose
 freed1:{who:'soldier2',en:'Hold still. You alive?',say:'Не дёргайся. Живой?',dir:'close, worried, fast'},
 freed2:{who:'soldier3',en:'Who did this? Come on, get up.',say:'Кто тебя так? Давай, вставай.',dir:'close, fast'},
 // the player shot a man with his hands up. Once per mission, nothing more is said about it
 handsUp1:{who:'tako',en:'His hands were up.',say:'ხელები აწეული ჰქონდა.',dir:'very quiet, flat'}};
