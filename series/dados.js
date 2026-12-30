/* Dados: banco no aparelho (IndexedDB), catálogos (TMDB, TVmaze, Wikidata) */
'use strict';
const banco=(()=>{
  let base;const abre=()=>base||=new Promise((ok,no)=>{const r=indexedDB.open('maratona',1);
    r.onupgradeneeded=()=>['series','filmes','config'].forEach(s=>r.result.createObjectStore(s));
    r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const tx=async(s,modo,f)=>{const d=await abre();return new Promise((ok,no)=>{const t=d.transaction(s,modo),r=f(t.objectStore(s));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
  return{
    tudo:s=>tx(s,'readonly',o=>o.getAll()),
    le:k=>tx('config','readonly',o=>o.get(k)),
    grava:(s,k,v)=>tx(s,'readwrite',o=>{o.put(v,k)}),
    apaga:(s,k)=>tx(s,'readwrite',o=>{o.delete(k)}),
    async troca(series,filmes){const d=await abre();return new Promise((ok,no)=>{const t=d.transaction(['series','filmes'],'readwrite');
      for(const[s,l]of[['series',series],['filmes',filmes]]){const o=t.objectStore(s);o.clear();l.forEach(x=>o.put(x,x.id))}
      t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error)})}
  };
})();

let chave='';                       // chave do TMDB digitada pela pessoa; só fica no aparelho
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const fila={};                      // o TVmaze aceita cerca de 20 pedidos a cada 10 s
async function pega(url,op={}){
  const h=new URL(url).host,passo=h==='api.tvmaze.com'?520:60;
  for(let i=0;;i++){
    const agora=Date.now(),vez=Math.max(agora,fila[h]||0);fila[h]=vez+passo;if(vez>agora)await espera(vez-agora);
    let r;try{r=await fetch(url,{...op,signal:AbortSignal.timeout(20000)})}catch{throw Error(navigator.onLine?'O catálogo não respondeu. Tente de novo.':'Sem internet agora.')}
    if(r.status===429&&i<3){await espera(4000*(i+1));continue}
    if(r.status===404)return null;
    if(r.status===401)throw Error('O TMDB recusou a chave. Confira em Perfil.');
    if(!r.ok)throw Error('O catálogo está com problema (erro '+r.status+').');
    return r.json();
  }
}
const texto=h=>h?new DOMParser().parseFromString(h.replace(/<\/p>\s*<p>|<br\s*\/?>/g,'\n'),'text/html').body.textContent.trim():'';
const norma=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\(\d{4}\)|\([a-z]{2}\)/g,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const semVazio=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined&&v!==null&&v!==''));

/* ---------- TVmaze: séries, sem chave ---------- */
const maze={
  url:c=>'https://api.tvmaze.com/'+c,
  resumo:s=>({id:'t'+s.id,nome:s.name,ano:(s.premiered||'').slice(0,4),cartaz:s.image?.medium||'',sinopse:texto(s.summary)}),
  async busca(q){return(await pega(maze.url('search/shows?q='+encodeURIComponent(q)))||[]).map(x=>maze.resumo(x.show))},
  async serie(id){const s=await pega(maze.url(`shows/${id.slice(1)}?embed=episodes`));if(!s)throw Error('Série não encontrada no TVmaze.');
    return{...maze.resumo(s),capa:s.image?.original||'',generos:s.genres||[],fim:s.status==='Ended',canal:s.webChannel?.name||s.network?.name||'',
      tvdb:s.externals?.thetvdb||0,imdb:s.externals?.imdb||'',link:s.url,
      eps:(s._embedded?.episodes||[]).filter(e=>e.season>0&&e.number).map(e=>semVazio({s:e.season,n:e.number,nome:e.name,at:e.airstamp,d:e.airdate,min:e.runtime||s.averageRuntime,img:e.image?.medium,sin:texto(e.summary)}))}}
};

/* ---------- TMDB: séries e filmes em português, com chave gratuita ---------- */
const img=(p,t)=>p?`https://image.tmdb.org/t/p/${t}${p}`:'';
const tmdb={
  api(c,p={}){const v4=chave.startsWith('eyJ'),u=new URL('https://api.themoviedb.org/3/'+c);
    for(const[k,v]of Object.entries({language:'pt-BR',...p,...(v4?{}:{api_key:chave})}))u.searchParams.set(k,v);
    return pega(u.href,v4?{headers:{Authorization:'Bearer '+chave}}:{})},
  resumo:(x,t)=>({id:(t==='tv'?'d':'m')+x.id,nome:x.name||x.title,ano:(x.first_air_date||x.release_date||'').slice(0,4),cartaz:img(x.poster_path,'w342'),sinopse:x.overview||''}),
  async busca(q,t,ano){const p={query:q};if(ano)p.year=ano;return((await tmdb.api('search/'+t,p))?.results||[]).map(x=>tmdb.resumo(x,t))},
  async alta(t){return((await tmdb.api(`trending/${t}/week`))?.results||[]).map(x=>tmdb.resumo(x,t))},
  onde:x=>(x['watch/providers']?.results?.BR?.flatrate||[]).map(p=>p.provider_name),
  async serie(id){const n=id.slice(1),x=await tmdb.api('tv/'+n,{append_to_response:'external_ids,watch/providers'});if(!x)throw Error('Série não encontrada no TMDB.');
    const ts=(x.seasons||[]).map(s=>s.season_number).filter(s=>s>0),eps=[],med=x.episode_run_time?.[0]||x.last_episode_to_air?.runtime||0;
    for(let i=0;i<ts.length;i+=20){const l=ts.slice(i,i+20),r=await tmdb.api('tv/'+n,{append_to_response:l.map(s=>'season/'+s).join()});
      for(const s of l)for(const e of r?.['season/'+s]?.episodes||[])eps.push(semVazio({s,n:e.episode_number,nome:e.name,d:e.air_date,min:e.runtime||med,img:img(e.still_path,'w500'),sin:e.overview}))}
    return{...tmdb.resumo(x,'tv'),capa:img(x.backdrop_path,'w1280'),generos:(x.genres||[]).map(g=>g.name),fim:['Ended','Canceled'].includes(x.status),canal:x.networks?.[0]?.name||'',onde:tmdb.onde(x),
      tvdb:x.external_ids?.tvdb_id||0,imdb:x.external_ids?.imdb_id||'',link:'https://www.themoviedb.org/tv/'+n,eps}},
  async filme(id){const n=id.slice(1),x=await tmdb.api('movie/'+n,{append_to_response:'release_dates,watch/providers'});if(!x)throw Error('Filme não encontrado no TMDB.');
    const br=x.release_dates?.results?.find(r=>r.iso_3166_1==='BR')?.release_dates||[],d=(br.find(r=>r.type===3)||br.find(r=>r.type===4))?.release_date?.slice(0,10)||x.release_date||'';
    return{...tmdb.resumo(x,'movie'),d,min:x.runtime||0,capa:img(x.backdrop_path,'w1280'),generos:(x.genres||[]).map(g=>g.name),onde:tmdb.onde(x),imdb:x.imdb_id||'',link:'https://www.themoviedb.org/movie/'+n,ok:1}},
  async porTvdb(n){const x=await tmdb.api('find/'+encodeURIComponent(n),{external_source:'tvdb_id'});return x?.tv_results?.[0]&&tmdb.resumo(x.tv_results[0],'tv')}
};

/* ---------- Wikidata: filmes, sem chave e quase sempre sem cartaz ---------- */
const wiki={
  api:p=>pega('https://www.wikidata.org/w/api.php?'+new URLSearchParams({format:'json',origin:'*',...p})),
  async busca(q){
    const tipos=['Q11424','Q24869','Q202866','Q29168811','Q506240'].map(x=>'P31='+x).join('|');
    const r=await wiki.api({action:'query',list:'search',srlimit:20,srsearch:`${q.replace(/[":|]/g,' ')} haswbstatement:${tipos}`}),ids=(r?.query?.search||[]).map(x=>x.title);
    if(!ids.length)return[];
    const e=(await wiki.api({action:'wbgetentities',ids:ids.join('|'),props:'labels|descriptions|claims',languages:'pt-br|pt|en|mul'}))?.entities||{};
    return ids.map(i=>e[i]).filter(Boolean).map(x=>{
      const um=l=>(l?.['pt-br']||l?.pt||l?.en||l?.mul)?.value||'',c=p=>(x.claims?.[p]||[]).map(k=>k.mainsnak?.datavalue?.value).filter(Boolean);
      const ds=c('P577').filter(v=>v.precision>=9).map(v=>v.time.slice(1,11)).sort(),d=ds[0]||'',dur=c('P2047')[0],mult={Q7727:1,Q25235:60,Q11574:1/60}[dur?.unit?.split('/').pop()]||0,tm=c('P4947')[0];
      return{id:tm?'m'+tm:'w'+x.id,nome:um(x.labels),ano:d.slice(0,4),d:/-00/.test(d)?'':d,cartaz:'',sinopse:um(x.descriptions),min:Math.round((+dur?.amount||0)*mult),imdb:c('P345')[0]||'',link:'https://www.wikidata.org/wiki/'+x.id}
    }).filter(x=>x.nome)}
};

/* ---------- escolha do catálogo ---------- */
const catalogo={
  series:q=>chave?tmdb.busca(q,'tv'):maze.busca(q),
  filmes:(q,ano)=>chave?tmdb.busca(q,'movie',ano):wiki.busca(q),
  serie:id=>id[0]==='d'?(chave?tmdb.serie(id):Promise.reject(Error('Esta série precisa da chave do TMDB. Coloque em Perfil.'))):maze.serie(id)
};
