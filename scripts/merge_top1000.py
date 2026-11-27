"""data/top1000.txt (tr|en|de) listesini data/words.json içine 'TOP' seviyesi olarak ekler.
Aynı İngilizce kelime zaten varsa atlar. Tekrar çalıştırılabilir (eski TOP kayıtlarını yeniler)."""
import json

# İngilizce karşılığa göre Almanca düzeltmeleri (bariz hatalar, isim/fiil/küçük harf düzeni)
DE = {
 'call':'anrufen','increase':'erhöhen','indeed':'tatsächlich','actually':'eigentlich','left':'verließ',
 'individual':'individuell','live':'lebendig','hit':'schlagen','consider':'erwägen','listen':'zuhören',
 'drop':'fallen lassen','if':'wenn','also':'auch','however':'jedoch','finally':'endlich','because':'weil',
 'but':'aber','here':'hier','all right':'in Ordnung','anyway':'trotzdem','fine':'fein','green':'grün',
 'blue':'blau','black':'schwarz','red':'rot','white':'weiß','happy':'glücklich','beautiful':'schön',
 'good':'gut','great':'großartig','private':'privat','professional':'professionell','maybe':'vielleicht',
 'perhaps':'vielleicht','now':'jetzt','sometimes':'manchmal','then':'dann','and':'und','no':'nein',
 'how':'wie','when':'wann','where':'wo','what':'was','why':'warum','yes':'ja','this':'dies','that':'das',
 'today':'heute','you':'du','we':'wir','me':'mich','they':'sie','he':'er','it':'es','her':'ihr','its':'sein',
 'whom':'wem','who':'wer','be':'sein','state':'Staat','plant':'Pflanze','board':'Brett','share':'teilen',
 'store':'Geschäft','act':'Handlung','TRUE':'wahr','wait':'warten','yourself':'dich selbst','sure':'sicher',
 'really':'wirklich','nice':'nett','well':'gut','get':'bekommen','issue':'Anliegen','form':'Form',
 'yelling':'rufen','stock':'Bestand','zoom':'zoomen','shake':'schütteln','base':'Basis','force':'Kraft',
 'charge':'laden','condition':'Bedingung','figure':'Zahl','sort':'Sorte','meeting':'Treffen',
 'operation':'Operation','power':'Macht','drug':'Droge','pick':'auswählen','threat':'Bedrohung',
 'interest':'Zinsen','attorney':'Anwalt','lawyer':'Anwalt','environment':'Umwelt','environmental':'umweltbezogen',
 'concern':'betreffen','relate':'sich beziehen','keep':'behalten','site':'Standort','stuff':'Zeug',
 'wonder':'sich wundern','serve':'servieren','cause':'verursachen','plan':'Plan','southern':'südlich',
 'western':'westlich','can':'können','single':'einzeln','worry':'sich sorgen','offer':'anbieten',
 'thank':'danken','stand':'stehen','set':'einstellen','matter':'Angelegenheit','view':'Ansicht',
 'statement':'Erklärung','order':'Bestellung','focus':'fokussieren','process':'Prozess','sound':'Klang',
 'same':'dasselbe','nothing':'nichts','my':'mein','seven':'sieben','there':'dort','to':'zu','okay':'okay',
 'right':'rechts','such':'solch','still':'trotzdem','yet':'noch','soon':'bald','once':'einmal','as':'als',
 'would':'würde','near':'nah','everybody':'alle','all':'alle','every':'jeder','each':'jede','any':'beliebig',
 'only':'nur','just':'nur','too':'zu','more':'mehr','most':'am meisten','quite':'ganz','very':'sehr',
 'much':'viel','many':'viele','lot':'viel','few':'wenige','less':'weniger','less':'weniger','other':'andere',
 'another':'ein anderer','both':'beide','either':'entweder','nor':'noch','not':'nicht','or':'oder',
 'with':'mit','without':'ohne','within':'innerhalb','through':'durch','throughout':'hindurch','during':'während',
 'while':'während','until':'bis','since':'seit','before':'vor','after':'nach','ago':'vor','again':'wieder',
 'back':'zurück','away':'weg','far':'weit','down':'runter','up':'hoch','out':'aus','off':'aus','on':'auf',
 'in':'in','into':'hinein','inside':'innen','outside':'draußen','above':'oben','under':'unter','upon':'auf',
 'onto':'auf','along':'entlang','across':'über','around':'um','about':'über','against':'gegen','among':'unter',
 'between':'zwischen','behind':'hinter','beyond':'darüber hinaus','despite':'trotz','although':'obwohl',
 'though':'obwohl','thus':'daher','so':'also','rather':'eher','whatever':'was auch immer','forward':'nach vorne',
 'ahead':'voraus','per':'pro','according':'nach','including':'einschließlich','toward':'zu',
 'recently':'kürzlich','ever':'je','never':'niemals','always':'immer','usually':'normalerweise',
 'often':'oft','already':'bereits','together':'zusammen','instead':'stattdessen','enough':'genug',
 'probably':'wahrscheinlich','certainly':'sicherlich','exactly':'genau','especially':'besonders',
 'particularly':'insbesondere','simply':'einfach','suddenly':'plötzlich','quickly':'schnell','nearly':'fast',
 'almost':'fast','clearly':'deutlich','afterwards':'danach','tonight':'heute Abend','yesterday':'gestern',
}
# İngilizceye göre Türkçe düzeltmeleri
TR = {'hit':'vurmak','would':'-erdi / -ecekti','his':'onun (erkek)','southern':'güneyli, güney',
      'zoology':'hayvan bilimi'}
EN = {'TRUE':'true'}

path='data/words.json'
words=[w for w in json.load(open(path)) if w.get('level')!='TOP']
seen={w['en'].lower() for w in words}
added=0; skipped=0
for line in open('data/top1000.txt',encoding='utf-8'):
    line=line.strip()
    if not line: continue
    tr,en,de=[x.strip() for x in line.split('|')]
    if tr[:1]=='I': tr='İ'+tr[1:]
    tr=TR.get(en,tr); de=DE.get(en,de); en=EN.get(en,en)
    # '(erkek' gibi eksik parantez
    if tr.count('(')>tr.count(')'): tr+=')'
    key=en.lower()
    if key in seen: skipped+=1; continue
    seen.add(key)
    words.append({'tr':tr,'en':en,'de':de,'level':'TOP'})
    added+=1
json.dump(words,open(path,'w'),ensure_ascii=False,indent=1)
print('eklenen',added,'atlanan (zaten vardı)',skipped,'toplam',len(words))
