# Placeholder voices (Piper, offline) for judging lines and timing. NOT for release: the Georgian voice's licence is unclear.
# Run with C:/Users/nikak/.cache/warm-water-voices/venv/Scripts/python.exe tools/voice-draft.py out-folder
import sys,wave,array,pathlib
from piper import PiperVoice,SynthesisConfig
M=pathlib.Path.home()/'.cache/warm-water-voices/models';R=22050
# voice, pace (higher = slower), pitch (lower = deeper)
WHO={'nanuli':('ka_GE-natia',1.2,.95),'tako':('ka_GE-natia',1.0,.88),'belsky':('ru_RU-dmitri',1.15,.95),'soldier':('ru_RU-denis',.9,1),'young':('ru_RU-denis',1.15,1.06)}
SCENES={'1-belsky':[('belsky','Добрый вечер. Майор Бельский. В ваших документах обнаружена ошибка. В вашу пользу.',1),('belsky','Ваш сын числится погибшим. Это неверно.',1.6),('belsky','Я могу вам его вернуть. Взамен мне нужен один человек. Женщина, которая чинит трубы.',1),('belsky','Форма заполнена. Не хватает только подписи.',1.5),('nanuli','ნაჭამია?',1),('belsky','Простите?',.5)],
'2-table':[('nanuli','დაჯექი. ცივდება.',1.8),('tako','სატვირთოა.',.7),('nanuli','მეპურეა.',1),('tako','შუაღამისას.',1.5),('nanuli','ცოცხალია, თაკო.',.8),('tako','ვინ?',1.2),('nanuli','ყუთი მომცეს. მსუბუქი იყო. ვიცოდი, რომ მსუბუქი იყო.',1.4),('tako','ნანული. ქვემოთ რამდენია?',1)],
'3-anthem-commotion':[('soldier','Это что?',.8),('soldier','Кто включил? Это наша станция?',.6),('belsky','Выключите. Немедленно выключите!',.4),('soldier','Не выключается! Идёт по всем линиям!',.6),('belsky','Вся улица стоит. Они просто стоят.',.8),('soldier','Открывай!',.8),('young','Красиво.',.5),('soldier','Молчать!',.5)]}
V={}
def say(who,text):
    m,pace,pitch=WHO[who];v=V.setdefault(m,None) or V.__setitem__(m,PiperVoice.load(M/f'{m}-medium.onnx')) or V[m]
    a=array.array('h')
    for c in v.synthesize(text,SynthesisConfig(length_scale=pace*pitch)):
        assert c.sample_rate==R;a.frombytes(c.audio_int16_bytes)
    n=int(len(a)/pitch);return array.array('h',(int(a[int(i*pitch)]+(a[min(int(i*pitch)+1,len(a)-1)]-a[int(i*pitch)])*(i*pitch%1)) for i in range(n)))
out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
for name,lines in SCENES.items():
    a=array.array('h',[0]*(R//2))
    for who,t,gap in lines:
        s=say(who,t);print(name,who,round(len(s)/R,2),'s peak',max(map(abs,s)));a+=s;a.extend([0]*int(R*gap))
    with wave.open(str(out/f'{name}.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(R);w.writeframes(a.tobytes())
