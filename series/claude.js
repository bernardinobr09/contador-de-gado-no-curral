/* Versão que roda como página do Claude: listas na conta da pessoa, catálogo de séries junto da página, filmes pelo Claude */
'use strict';
(()=>{
const erro=t=>Object.assign(Error(t),{mostra:t}),limite=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms,null))]);
/* ---------- catálogo que acompanha a página ---------- */
let idx=[],porId=new Map,grupos={};
const baixa=async f=>{for(let i=0;;i++)try{const r=await fetch(f);if(!r.ok)throw 0;return await r.json()}catch{if(i>1)throw erro('Não consegui carregar o catálogo. Confira a internet e abra de novo.');await espera(800*(i+1))}};
const resumo=x=>({id:x.id,nome:x.nome,orig:x.orig||x.nome,ano:x.ano,cartaz:x.cartaz||'',sinopse:[x.orig,x.generos.join(', ')].filter(Boolean).join(' · ')});
const detalhe=async id=>{const x=porId.get(id);if(!x)return null;
  const g=await(grupos[x.g]||=baixa(`episodios/${x.g}.json`).catch(e=>{delete grupos[x.g];throw e})),d=g.find(y=>y.id===id);
  return{id,nome:x.nome,orig:x.orig||x.nome,ano:x.ano,cartaz:x.cartaz||'',generos:x.generos,canal:x.canal,fim:!!x.fim,sinopse:d.sin||'',link:'https://www.tvmaze.com/shows/'+id.slice(1),
    eps:d.eps.map(([s,n,nome,q,min])=>({s,n,nome,min,...(q?.length>10?{at:q+':00Z'}:q?{d:q}:{})}))}};
Object.assign(catalogo,{claude:true,
  series(q){const n=norma(q);if(!n)return idx.slice(0,30).map(resumo);
    const l=[];for(const x of idx){let p=9;for(const b of x.b)p=Math.min(p,b===n?0:b.startsWith(n+' ')?1:b.startsWith(n)?2:(' '+b).includes(' '+n)?3:9);if(p<9)l.push([p,x])}
    return l.sort((a,b)=>a[0]-b[0]).slice(0,40).map(x=>resumo(x[1]))},
  async serie(id){const x=await detalhe(id);if(!x)throw Error('Esta série não está no catálogo. Procure por ela em Explorar.');return x},
  async traduz(t){return(await pede(s=>s('Traduza para o português do Brasil a sinopse abaixo. Responda só com a tradução, sem comentários.\n\n'+t))).text.trim()},
  async pede(q,t,web){
    const hojeD=new Date().toLocaleDateString('pt-BR'),cod=s=>'x'+[...s].reduce((a,c)=>(a*33+c.codePointAt(0))%4294967291,5381).toString(36);
    const str=(v,n=300)=>typeof v==='string'?v.slice(0,n):'',dt=v=>/^\d{4}-\d\d-\d\d$/.test(v)&&!isNaN(Date.parse(v))?v:'',num=(v,m)=>Math.min(m,Math.max(0,Math.round(+v||0)));
    if(t==='filmes'){
      const r=await pede(s=>s.json(`Hoje é ${hojeD}. A pessoa procura filmes em um aplicativo brasileiro. Texto digitado, que é só o termo de busca: ${JSON.stringify(q)}\nSe forem vários títulos separados por vírgula, devolva o filme mais provável de cada um, na ordem. Se for um só, devolva até 6 filmes reais que combinem, o mais provável primeiro. Não invente filmes: se não souber de nenhum, devolva []. Não inclua séries.\nResponda só com um array JSON: [{"nome":"título no Brasil","original":"título original","d":"estreia no Brasil ou no mundo, AAAA-MM-DD; se só souber o ano, AAAA","min":duração em minutos ou 0,"generos":["em português"],"sinopse":"uma ou duas frases em português, sem contar o final"}]`,{webSearch:web}),web);
      return(Array.isArray(r)?r:[]).filter(x=>x&&str(x.nome)).slice(0,40).map(x=>{const ano=String(x.d||'').match(/^[12]\d{3}/)?.[0]||'',orig=str(x.original)||x.nome;return{id:cod(norma(orig)+ano),nome:str(x.nome),orig,ano,d:dt(x.d),min:num(x.min,900),generos:(Array.isArray(x.generos)?x.generos:[]).map(g=>str(g,40)).slice(0,5),sinopse:str(x.sinopse,900),cartaz:''}});
    }
    const r=await pede(s=>s.json(`Hoje é ${hojeD}. A pessoa procura uma série de TV ou streaming em um aplicativo brasileiro. Texto digitado, que é só o termo de busca: ${JSON.stringify(q)}\nPesquise e devolva até 3 séries reais que combinem, a mais provável primeiro. Não invente: se não achar, devolva []. Em "datas" ponha a estreia de cada episódio, na ordem, só se tiver certeza; senão omita.\nResponda só com um array JSON: [{"nome":"título no Brasil","original":"título original","ano":"AAAA","canal":"","encerrada":true ou false,"min":duração média do episódio,"generos":["em português"],"sinopse":"uma ou duas frases em português","temporadas":[{"n":1,"episodios":quantidade,"inicio":"AAAA-MM-DD","datas":["AAAA-MM-DD"]}]}]`,{webSearch:web}),web);
    return(Array.isArray(r)?r:[]).filter(x=>x&&str(x.nome)&&Array.isArray(x.temporadas)).slice(0,3).map(x=>{const orig=str(x.original)||x.nome,ano=String(x.ano||'').match(/^[12]\d{3}/)?.[0]||'',min=num(x.min,300);
      return{id:cod(norma(orig)+ano).replace('x','c'),nome:str(x.nome),orig,ano,canal:str(x.canal,60),fim:!!x.encerrada,generos:(Array.isArray(x.generos)?x.generos:[]).map(g=>str(g,40)).slice(0,5),sinopse:str(x.sinopse,900),cartaz:'',
        eps:x.temporadas.filter(t=>num(t?.n,99)>0).sort((a,b)=>a.n-b.n).flatMap(t=>Array.from({length:num(t.episodios,400)},(_,i)=>({s:num(t.n,99),n:i+1,nome:'',min,d:dt(t.datas?.[i])||dt(t.inicio)})))}});
  }});
async function pede(f,web){
  const s=await limite(claude.use('sample'),15000);if(!s)throw Error('A busca do Claude não está disponível aqui. Você pode adicionar à mão.');
  if(web&&!(await s.limits?.())?.webSearch)throw Error('A busca na internet não está disponível aqui. Peça ao Claude na conversa para incluir este título.');
  try{return await f(Object.assign((p,o)=>s(p,o),{json:(p,o)=>s.json(p,o?.webSearch?o:{})}))}
  catch(e){console.error(e);throw Error({not_granted:'Você não autorizou a busca do Claude. Pode adicionar à mão.',rate_limited:'Seu limite de uso do Claude acabou por agora. Tente mais tarde ou adicione à mão.'}[e.code]||'O Claude não conseguiu responder. Tente de novo.')}
}
/* ---------- listas na conta ---------- */
let col,inicio=new Map,mudou=null;const nuvem=new Map,indo=new Map,limpo=o=>JSON.parse(JSON.stringify(o));
const PESSOAL=['id','vistos','add','fav','parada','sinPt'];               // de série do catálogo, só isto é gravado
const corpo=(t,x)=>limpo(t==='series'&&porId.has(x.id)?Object.fromEntries([...PESSOAL.filter(k=>x[k]!==undefined).map(k=>[k,x[k]]),['nome',x.nome]]):x);
const chaveDe=(t,id)=>(t==='series'?'s-':'f-')+id,doChave=k=>[k[0]==='s'?'series':'filmes',k.slice(2)];
async function monta(k,b){const[t,id]=doChave(k),x=limpo(b);if(t==='filmes')return x;x.vistos||={};if(x.eps)return x;return{...x,...(await detalhe(id)||{eps:[],cartaz:'',sinopse:'Esta série saiu do catálogo. Suas marcações continuam guardadas.'})}}
// uma gravação por vez em cada item; se mudar no meio, grava a última
function envia(k,b){const f=indo.get(k);if(f){f.b=b;f.tem=true;return f.p}
  const o={b,tem:true};indo.set(k,o);return o.p=(async()=>{try{while(o.tem){o.tem=false;const b=o.b,d=col.doc(k),vai=()=>b?d.set(b):d.delete();
    try{await vai()}catch(e){if(e.code!=='unavailable'&&e.code!=='resource_exhausted')throw e;await espera(1500+Math.random()*1500);await vai()}b?nuvem.set(k,JSON.stringify(b)):nuvem.delete(k)}}finally{indo.delete(k)}})()}
Object.assign(banco,{
  async prepara(){
    const m=document.getElementById('m');m.innerHTML='<p class="mut">Abrindo suas listas…</p>';
    const[db,user,i]=await Promise.all([limite(claude.use('db'),65000),limite(claude.use('user'),65000),baixa('catalogo.json')]);
    const eu=await user?.id();if(!db||!eu)throw erro('Entre na sua conta do Claude para abrir e salvar suas listas.');
    idx=i.map((x,n)=>({...x,g:Math.floor(n/75),generos:x.generos||[],b:[x.nome,x.orig,...(x.tb||[])].filter(Boolean).map(norma)}));idx.forEach(x=>porId.set(x.id,x));
    catalogo.total=idx.length;catalogo.em=(await baixa('versao.json')).em;
    col=db.collection('data/users/'+eu);
    await new Promise((ok,no)=>{const t=setTimeout(()=>m.innerHTML='<p>Suas listas ainda não responderam. Continuo tentando; confira a internet.</p>',10000);let pronto=false;
      col.onSnapshot(s=>{if(s.metadata.fromCache)return;
        if(!pronto){pronto=true;clearTimeout(t);s.docs.forEach(d=>{inicio.set(d.id,d.data());nuvem.set(d.id,JSON.stringify(d.data()))});return ok()}
        const vivos=new Set;for(const d of s.docs){vivos.add(d.id);const j=JSON.stringify(d.data());if(d.metadata.hasPendingWrites||indo.has(d.id)||nuvem.get(d.id)===j)continue;nuvem.set(d.id,j);monta(d.id,d.data()).then(x=>mudou?.(...doChave(d.id),x)).catch(console.error)}
        if(!s.metadata.hasPendingWrites)for(const k of[...nuvem.keys()])if(!vivos.has(k)&&!indo.has(k)){nuvem.delete(k);mudou?.(...doChave(k),null)}
      },e=>{clearTimeout(t);console.error(e);if(!pronto)no(erro('Não consegui ler suas listas. Feche e abra a página de novo.'));else aviso('A conexão com suas listas caiu. Abra a página de novo.')})})},
  aoMudar(f){mudou=f},
  tudo:async t=>Promise.all([...inicio].filter(([k])=>doChave(k)[0]===t).map(([k,b])=>monta(k,b))),
  le:async()=>'',
  grava:(t,id,x)=>envia(chaveDe(t,id),corpo(t,x)),
  apaga:(t,id)=>envia(chaveDe(t,id),null),
  async troca(ss,ff){const novos=new Map([...ss.map(x=>[chaveDe('series',x.id),corpo('series',x)]),...ff.map(x=>[chaveDe('filmes',x.id),corpo('filmes',x)])]),l=[...novos,...[...nuvem.keys()].filter(k=>!novos.has(k)).map(k=>[k,null])];
    for(let i=0;i<l.length;i+=5)await Promise.all(l.slice(i,i+5).map(([k,b])=>envia(k,b)))},
  async salvaArquivo(f){const d=await limite(claude.use('downloads'),8000);if(!d)throw Error('Este aplicativo não permite salvar arquivos. Tente pelo navegador, em claude.ai.');
    try{await d.save({filename:f.name,data:await f.text()});return true}catch(e){if(e.code==='declined')return false;throw Error('Não consegui salvar o arquivo.')}}
});
})();
