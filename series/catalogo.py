"""Baixa do TVmaze (CC BY-SA) o catálogo que acompanha a versão do Claude. Uso: catalogo.py PASTA [QUANTAS]
Pode ser interrompido e retomado: cada série fica em PASTA/bruto/ID.json."""
import json,sys,time,pathlib,urllib.request,urllib.error,concurrent.futures as cf,threading
P=pathlib.Path(sys.argv[1]);Q=int(sys.argv[2]) if len(sys.argv)>2 else 2200
B=P/'bruto';B.mkdir(parents=True,exist_ok=True);trava=threading.Lock();vez=[0.0]
def pega(c):
    for i in range(8):
        with trava:
            t=max(time.time(),vez[0]);vez[0]=t+.52      # limite do TVmaze: 20 pedidos a cada 10 s
        time.sleep(max(0,t-time.time()))
        try:
            with urllib.request.urlopen(urllib.request.Request('https://api.tvmaze.com/'+c,headers={'User-Agent':'maratona-catalogo/1.0'}),timeout=30) as r:return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code==404:return None
            time.sleep(5*(i+1))
        except Exception:time.sleep(3*(i+1))
    raise SystemExit('TVmaze não respondeu: '+c)
ix=P/'indice.json'
if not ix.exists():
    todas=[];n=0
    with cf.ThreadPoolExecutor(6) as ex:
        while True:
            l=list(ex.map(lambda p:pega(f'shows?page={p}'),range(n,n+12)));todas+=[s for x in l if x for s in x];n+=12
            print('índice',n,len(todas),flush=True)
            if None in l:break
    ix.write_text(json.dumps(todas))
todas=json.loads(ix.read_text())
pais=lambda s:((s.get('network') or s.get('webChannel') or {}).get('country') or {}).get('code')
ruim={'News','Talk Show','Sports','Panel Show','Game Show','Award Show'}
peso=lambda s:-(s.get('weight') or 0)
geral=sorted((s for s in todas if s['type'] not in ruim),key=lambda s:(peso(s),-(s['rating']['average'] or 0)))
ids=list(dict.fromkeys([s['id'] for s in geral[:Q]]+[s['id'] for s in sorted(geral,key=peso) if pais(s)=='BR' or s['language']=='Portuguese'][:200]+[s['id'] for s in geral if s['rating']['average'] and (s.get('weight') or 0)>=80 and s['language'] in('English','Portuguese','Spanish','Korean','Japanese','French','German','Italian','Turkish','Danish','Swedish','Norwegian')]))
(P/'ids.json').write_text(json.dumps(ids));falta=[i for i in ids if not(B/f'{i}.json').exists()];print('séries',len(ids),'faltam',len(falta),'peso mínimo',geral[Q-1]['weight'],flush=True)
def uma(i):
    s=pega(f'shows/{i}?embed[]=episodes&embed[]=akas')
    if s:(B/f'{i}.json').write_text(json.dumps(s))
with cf.ThreadPoolExecutor(6) as ex:
    for n,_ in enumerate(ex.map(uma,falta),1):
        if n%100==0:print(n,'de',len(falta),flush=True)
print('fim',flush=True)
