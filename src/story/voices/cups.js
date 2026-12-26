// Every spoken line of "Two Cups". en: the subtitle. say: what is spoken. dir: a note for the voice.
export const CUPS={
 // the call
 b1:{who:'belsky',en:'Nanuli Irakliyevna? Don\'t hang up. But then, you never do.',say:'Нанули Ираклиевна? Не вешайте трубку. Впрочем, вы никогда не вешаете.',dir:'courteous, reading'},
 b2:{who:'belsky',en:'I have good news. I so rarely get to give any, forgive me, I\'m quite nervous.',say:'У меня хорошая новость. Мне так редко приходится их сообщать, что я, простите, волнуюсь.',dir:'courteous, a little shy'},
 b3:{who:'belsky',en:'Two years ago you were issued a box. We shall need it back. It was issued in error.',say:'Два года назад вам выдали коробку. Её придётся вернуть. Её выдали по ошибке.',dir:'courteous, reading'},
 b4:{who:'belsky',en:'He coughs. But he works. You brought him up well.',say:'Кашляет. Но работает. Вы его хорошо воспитали.',dir:'warm, polite'},
 b5:{who:'belsky',en:'A son for a plumber. I think you come out ahead.',say:'Сын за водопроводчицу. По-моему, вы в выигрыше.',dir:'mild, reasonable'},
 b6:{who:'belsky',en:'The form is filled in. It lacks only a signature.',say:'Форма заполнена. Не хватает только подписи.',dir:'reading'},
 b7:{who:'belsky',en:'And I tried your beans. You are right about the garlic.',say:'А фасоль вашу я приготовил. Насчёт чеснока вы правы.',dir:'pleased, closing the file'},
 n0:{who:'nanuli',en:'...Has he eaten?',say:'...ნაჭამია?',dir:'barely a voice'},
 // home
 call:{who:'nanuli',en:'Tako. Come home. I have made tea.',say:'თაკო. მოდი სახლში. ჩაი დავადგი.',dir:'even, short'},
 sit:{who:'nanuli',en:'Sit down. It\'s getting cold.',say:'დაჯექი. ცივდება.',dir:'even, short'},
 truck:{who:'tako',en:'That\'s a truck.',say:'სატვირთოა.',dir:'quiet, listening'},
 baker:{who:'nanuli',en:'It\'s the baker.',say:'მეპურეა.',dir:'too quick'},
 midnight:{who:'tako',en:'At midnight.',say:'შუაღამისას.',dir:'flat'},
 alive:{who:'nanuli',en:'He\'s alive, Tako.',say:'ცოცხალია, თაკო.',dir:'very quiet'},
 who:{who:'tako',en:'Who is?',say:'ვინ?',dir:'quiet'},
 box:{who:'nanuli',en:'They gave me a box. It was light. I knew it was light.',say:'ყუთი მომცეს. მსუბუქი იყო. ვიცოდი, რომ მსუბუქი იყო.',dir:'slow, to herself'},
 many:{who:'tako',en:'Nanuli. How many are downstairs?',say:'ნანული. ქვემოთ რამდენი არიან?',dir:'very calm'},
 // the knife
 son:{who:'nanuli',en:'He is my son!',say:'ჩემი შვილია!',dir:'out of breath, breaking'},
 otar:{who:'nanuli',en:'You would do it. For Otar you would do it.',say:'შენც ასე იზამდი. ოთარისთვის იზამდი.',dir:'out of breath, pleading'},
 yes:{who:'tako',en:'Yes.',say:'კი.',dir:'quiet, out of breath'},
 // the house
 surrounded:{who:'sergeant',en:'The house is surrounded. Come out, you can finish your tea later.',say:'Дом окружён. Выходите, чай допьёте потом.',dir:'loudhailer, bored'},
 taken:{who:'sergeant',en:'Take her alive! Alive!',say:'Живой брать! Живой!',dir:'shouting'},
 forget:{who:'sergeant',en:'Forget alive!',say:'Отставить живой!',dir:'shouting, angry'},
 forget2:{who:'soldier',en:'Forget alive!',say:'Отставить живой!',dir:'shouting, frightened'},
 dontShoot:{who:'soldier2',en:'Don\'t shoot. Don\'t. That\'s it.',say:'Не стреляй. Не стреляй, всё.',dir:'hurt, frightened'},
 tula:{who:'young',en:'My mother\'s in Tula.',say:'У меня мать в Туле.',dir:'hurt, frightened'},
 drop:{who:'soldier3',en:'Drop it. Drop it, I said.',say:'Брось. Брось, говорю.',dir:'low, tense'},
 rag:{who:'soldier4',en:'Pick up that rifle, you rag!',say:'Подними автомат, тряпка!',dir:'shouting'},
 give:{who:'soldier',en:'Give it! Give it!',say:'Отдай! Отдай!',dir:'struggling'},
 hold:{who:'soldier4',en:'Hold fire! You\'ll hit him!',say:'Не стрелять! Своего заденешь!',dir:'shouting'},
 knife:{who:'soldier2',en:'Ah! A knife! She has a knife!',say:'А! Нож! У неё нож!',dir:'cry of pain'},
 shift:{who:'young',en:'I\'m off shift!',say:'Я не на смене!',dir:'panicking'}};
// the same recordings when they come up as shouts in the fight, where the subtitle shows both languages
export const CUPS_SHOUTS=Object.fromEntries(['drop','hold','rag','dontShoot','tula','shift'].map(k=>[k,{...CUPS[k],en:`${CUPS[k].say} (${CUPS[k].en})`}]));
