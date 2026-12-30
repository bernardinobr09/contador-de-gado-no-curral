"""Monta dist/offline (app instalável) e dist/claude (página do Claude)."""
import hashlib,json,re,pathlib,shutil
d=pathlib.Path(__file__).parent;o=d/'dist/offline';c=d/'dist/claude';d=d/'src'
shutil.rmtree(o.parent,ignore_errors=True)
for x in(o,c):x.mkdir(parents=True)
for f in(d/'assets').iterdir():shutil.copy(f,o)
h=(d/'head.html').read_text()
(c/'index.html').write_text(h+(d/'app.js').read_text()+'</script></body></html>\n')
h=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]+>','<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Rebanho"><meta name="robots" content="noindex"><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#151a15" media="(prefers-color-scheme: dark)">',h)
ff=''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url({f}-latin-{w}-normal.woff2) format('woff2');font-display:swap}}\n" for n,f,ws in[('Barlow','barlow',(400,500,600,700)),('Barlow Condensed','barlow-condensed',(600,700))] for w in ws)
h=h.replace('<style>','<style>\n'+ff,1)
(o/'index.html').write_text(h+(d/'base.js').read_text()+'</script>\n<script>\n'+(d/'app.js').read_text()+'</script></body></html>\n')
(o/'manifest.webmanifest').write_text(json.dumps({'name':'Gestão do Rebanho','short_name':'Rebanho','lang':'pt-BR','start_url':'./','scope':'./','display':'standalone','background_color':'#ffffff','theme_color':'#ffffff','icons':[{'src':f'icon-{s}.png','sizes':f'{s}x{s}','type':'image/png'} for s in(192,512)]},ensure_ascii=False))
fs=sorted(f.name for f in o.iterdir() if f.name not in('sw.js','.nojekyll','OFL.txt'))
v=hashlib.sha256(b''.join((o/f).read_bytes() for f in fs)).hexdigest()[:10]
def sw(pasta,nome,fora=''):
    """Grava o service worker da pasta; endereços que começam com `fora` ficam por conta de outro app."""
    fs=sorted(f.name for f in pasta.iterdir() if f.is_file() and f.name not in('sw.js','.nojekyll','OFL.txt'))
    v=hashlib.sha256(b''.join((pasta/f).read_bytes() for f in fs)).hexdigest()[:10]
    pula=f"if(e.request.url.startsWith(new URL('{fora}',registration.scope).href))return;" if fora else ''
    (pasta/'sw.js').write_text(f"""const V='{nome}-{v}',F={json.dumps(['./']+[f for f in fs if f!='index.html'])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{{cache:'reload'}})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('{nome}-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;{pula}
  e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==='navigate'?'./':e.request,{{ignoreSearch:true}})).then(r=>r||fetch(e.request)))}});
""")
    print(nome,v,fs)
sw(o,'rebanho','series')
# Maratona: app de séries e filmes, publicado em /series/
m=o/'series';m.mkdir();ms=d.parent/'series'
for f in [*(ms/x for x in('index.html','estilo.css','dados.js','app.js')),*(ms/'assets').iterdir(),*(d/'assets'/f'barlow-{x}-normal.woff2' for x in('latin-400','latin-600','latin-700','condensed-latin-700')),d/'assets'/'OFL.txt']:shutil.copy(f,m)
(m/'manifest.webmanifest').write_text(json.dumps({'name':'Maratona','short_name':'Maratona','lang':'pt-BR','id':'./','start_url':'./','scope':'./','display':'standalone','background_color':'#15171c','theme_color':'#15171c','icons':[{'src':f'icon-{s}.png','sizes':f'{s}x{s}','type':'image/png','purpose':p} for s in(192,512) for p in('any','maskable')]},ensure_ascii=False))
sw(m,'maratona')
(o/'.nojekyll').write_text('')
