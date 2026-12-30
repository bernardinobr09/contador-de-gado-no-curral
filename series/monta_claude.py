"""Monta a pasta da página do Claude a partir do que catalogo.py baixou. Uso: monta_claude.py BRUTO SAIDA"""
import json,sys,re,html,shutil,pathlib,datetime,io,urllib.request,concurrent.futures as cf
from PIL import Image
E,O=map(pathlib.Path,sys.argv[1:3]);A=pathlib.Path(__file__).parent
G=dict(zip('Drama Comedy Action Adventure Fantasy Crime Mystery Thriller Romance Horror Science-Fiction Family Children Anime Supernatural Espionage War Western Medical Legal History Music Sports Nature Travel Food DIY Adult'.split(),'Drama|Comédia|Ação|Aventura|Fantasia|Crime|Mistério|Suspense|Romance|Terror|Ficção científica|Família|Infantil|Anime|Sobrenatural|Espionagem|Guerra|Faroeste|Medicina|Jurídico|História|Música|Esportes|Natureza|Viagem|Culinária|Faça você mesmo|Adulto'.split('|')))
shutil.rmtree(O,ignore_errors=True)
for d in('episodios','cartazes'):(O/d).mkdir(parents=True)
shutil.copy(A/'claude.html',O/'index.html')
for f in('estilo.css','dados.js','claude.js','app.js'):shutil.copy(A/f,O)
for x in('latin-400','latin-600','latin-700','condensed-latin-700'):shutil.copy(A.parent/'src/assets'/f'barlow-{x}-normal.woff2',O)
linhas=lambda l:'[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in l)+'\n]\n'
ss=[json.loads(p.read_text()) for i in json.loads((E/'ids.json').read_text()) if(p:=E/f'bruto/{i}.json').exists()]
ss=[s for s in ss if any(e['number'] and e['season']>0 for e in s['_embedded']['episodes'])];ss.sort(key=lambda s:-(s['weight'] or 0))
(E/'img').mkdir(exist_ok=True)
def foto(s):
    p=E/f"img/{s['id']}.webp"
    if p.exists() or not s['image']:return
    for _ in range(3):
        try:
            b=urllib.request.urlopen(s['image']['medium'].replace('http:','https:'),timeout=30).read()
            Image.open(io.BytesIO(b)).convert('RGB').resize((140,206),Image.LANCZOS).save(p,quality=90);return
        except Exception as e:x=e
    print('sem cartaz',s['name'],x)
with cf.ThreadPoolExecutor(8) as ex:list(ex.map(foto,ss))
ix=[];det=[]
for n,s in enumerate(ss):
    ak=s['_embedded'].get('akas') or [];de=lambda c:[a['name'] for a in ak if a['country'] and a['country']['code']==c]
    br=de('BR');nome=br[0] if br else s['name'];r=dict(id=f"t{s['id']}",nome=nome,ano=(s['premiered'] or '')[:4],generos=[G.get(g,g) for g in s['genres']],canal=((s['webChannel'] or s['network'] or {}).get('name') or ''))
    if nome!=s['name']:r['orig']=s['name']
    if tb:=[x for x in dict.fromkeys(br[1:]+de('PT')+[a['name'] for a in ak if not a['country']]) if x not in(nome,s['name']) and re.search('[A-Za-z]',x)]:r['tb']=tb[:4]
    if s['status']=='Ended':r['fim']=1
    if(E/f"img/{s['id']}.webp").exists():r['cartaz']=f'p{n//36}:{n%36}'
    ix.append(r)
    sin=html.unescape(re.sub('<[^>]+>','',re.sub(r'</p>\s*<p>|<br ?/?>','\n',s['summary'] or ''))).strip()
    eps=[]
    for e in s['_embedded']['episodes']:
        if not e['number'] or e['season']<1:continue
        q=datetime.datetime.fromisoformat(e['airstamp']).astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M') if e['airstamp'] else e['airdate'] or ''
        eps.append([e['season'],e['number'],'' if re.fullmatch(r'Episode \d+|TBA',e['name'] or '') else e['name'],q,e['runtime'] or s['averageRuntime'] or 0])
    det.append(dict(id=r['id'],sin=sin,eps=eps))
(O/'catalogo.json').write_text(linhas(ix))
for i in range(0,len(det),75):(O/f'episodios/{i//75}.json').write_text(linhas(det[i:i+75]))
for i in range(0,len(ss),36):
    f=Image.new('RGB',(840,1236),'#333')
    for j,s in enumerate(ss[i:i+36]):
        if(p:=E/f"img/{s['id']}.webp").exists():f.paste(Image.open(p),(j%6*140,j//6*206))
    f.save(O/f'cartazes/{i//36}.webp',quality=66,method=5)
(O/'versao.json').write_text(json.dumps({'em':datetime.date.fromtimestamp((E/'ids.json').stat().st_mtime).strftime('%d/%m/%Y')}))
fs=[p for p in O.rglob('*') if p.is_file()];print(len(ss),'séries',len(fs),'arquivos',sum(p.stat().st_size for p in fs)//1000,'kB; com nome BR',sum('orig' in x for x in ix),'episódios',sum(len(d['eps']) for d in det))
