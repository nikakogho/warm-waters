// What guards say to a stranger on army ground and to a man in a stolen uniform: see city/trespass.js. id = kind + number; en: subtitle.
// The questions (word, officer, platoon, errand) are the wordings of city/uniform.js. Every kind has the same three men where it can, so that a guard keeps one voice;
// an officer has his own lines. Nobody can tell who the stranger is: no line may give away "he" or "she" (the player is a woman).
export const TRESPASS={
 shout1:{who:'soldier4',en:'Stop! Army post. Turn round and go home.',say:'Стой! Военный пост. Разворачивайся и домой.',dir:'shouted'},
 shout2:{who:'soldier2',en:'Hey! Civilians are not allowed here. Out!',say:'Эй! Гражданским сюда нельзя. На выход!',dir:'shouted'},
 shout3:{who:'young',en:'You! Wrong gate. Go back the way you came.',say:'Эй, вы! Не те ворота. Идите обратно, откуда пришли.',dir:'calling out, polite'},
 shout4:{who:'officer',en:'Stop! Army post. Turn round and go home.',say:'Стойте! Военный пост. Разворачивайтесь и домой.',dir:'shouted'},
 again1:{who:'soldier4',en:'You were told. Out.',say:'Сказано же было. На выход.',dir:'tired'},
 again2:{who:'young',en:'You again? Out. Now.',say:'Опять вы? Уходите. Сейчас же.',dir:'worried'},
 again3:{who:'officer',en:'You were told. Out.',say:'Вам было сказано. На выход.',dir:'cold'},
 aim1:{who:'soldier4',en:'Stop! One more step and I shoot!',say:'Стой! Ещё шаг, и я стреляю!',dir:'shouted'},
 aim2:{who:'soldier2',en:'Hands where I can see them! Out!',say:'Руки, чтобы я видел! На выход!',dir:'shouted'},
 aim3:{who:'young',en:'Last warning! Back!',say:'Последнее предупреждение! Назад!',dir:'shouted, scared'},
 aim4:{who:'officer',en:'Last warning! Back!',say:'Последнее предупреждение! Назад!',dir:'shouted'},
 leave1:{who:'soldier4',en:'And do not come back.',say:'И больше сюда не приходи.',dir:'gruff'},
 leave2:{who:'soldier2',en:'That way. Keep walking.',say:'Вон туда. Иди, не останавливайся.',dir:'calm'},
 leave3:{who:'young',en:'Go home, please. Just go home.',say:'Идите домой, пожалуйста. Просто идите домой.',dir:'relieved, kind'},
 leave4:{who:'officer',en:'And do not come back.',say:'И больше не возвращайтесь.',dir:'cold'},
 pass1:{who:'young',en:'All right. Go through.',say:'Ладно. Проходи.',dir:'friendly'},
 pass2:{who:'soldier4',en:'Fine. Mind the step.',say:'Добро. Осторожно, ступенька.',dir:'kind'},
 pass3:{who:'soldier4',en:'Go on. And do up that collar.',say:'Давай, иди. И воротник застегни.',dir:'amused'},
 pass4:{who:'officer',en:'Go on. And do up that collar.',say:'Идите. И воротник застегните.',dir:'dry'},
 wrong1:{who:'soldier4',en:'What did you say?',say:'Чего? Повтори-ка.',dir:'suspicious'},
 wrong2:{who:'young',en:'That is not what I was told. Once more.',say:'Мне другое говорили. Ещё раз.',dir:'unsure'},
 wrong3:{who:'officer',en:'That is not what I was told. Once more.',say:'Мне докладывали другое. Ещё раз.',dir:'cold'},
 spy1:{who:'soldier4',en:'That is not one of ours! Hands up!',say:'Это не из наших! Руки вверх!',dir:'shouted'},
 spy2:{who:'young',en:'Whose uniform is that? Do not move!',say:'Чья это форма? Не двигаться!',dir:'shouted, scared'},
 spy3:{who:'officer',en:'Whose uniform is that? Do not move!',say:'Чья это на вас форма? Не двигаться!',dir:'shouted'},
 // questions at the gate
 word1:{who:'soldier4',en:'Halt. Password.',say:'Стой. Пароль.',dir:'bored'},
 word2:{who:'young',en:'Password. Quickly.',say:'Пароль. Быстрее.',dir:'nervous'},
 word3:{who:'officer',en:'Password. Quickly.',say:'Пароль. Быстро.',dir:'curt'},
 officer1:{who:'soldier4',en:'Who is officer of the watch?',say:'Кто сегодня дежурный офицер?',dir:'bored'},
 officer2:{who:'young',en:'Who sent you here?',say:'Кто тебя сюда прислал?',dir:'curious'},
 officer3:{who:'officer',en:'Who sent you here?',say:'Кто вас сюда направил?',dir:'curt'},
 platoon1:{who:'soldier4',en:'Which platoon?',say:'Какой взвод?',dir:'bored'},
 platoon2:{who:'young',en:'Who are you with?',say:'Ты из какого подразделения?',dir:'curious'},
 platoon3:{who:'officer',en:'Which platoon?',say:'Какой взвод?',dir:'curt'},
 errand1:{who:'soldier4',en:'What do you want here?',say:'Чего тебе здесь надо?',dir:'tired'},
 errand2:{who:'young',en:'And your business?',say:'А по какому делу?',dir:'curious'},
 errand3:{who:'officer',en:'What do you want here?',say:'Что вам здесь нужно?',dir:'curt'}};
const L=Object.entries(TRESPASS).map(([id,l])=>[id.replace(/\d+$/,''),l]);
// A line of this kind for this man: in the voice he had before if there is one, never an officer's words from a private or the other way round. `en`: this wording if his voice has it.
export function trespassLine(kind,{officer=false,who=null,en=null}={},rnd=Math.random){
 const own=L.filter(([k,l])=>k===kind&&(l.who==='officer')===officer).map(q=>q[1]),same=own.filter(l=>l.who===who),pool=same.length?same:own,said=pool.filter(l=>l.en===en),a=said.length?said:pool;
 return a[Math.floor(rnd()*a.length)]
}
