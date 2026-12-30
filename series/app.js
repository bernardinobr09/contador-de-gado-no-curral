/* Telas do Maratona */
'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const S=new Map,F=new Map,previa=new Map;      // séries, filmes, fichas abertas sem seguir
const DIA=864e5,iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,hoje=()=>iso(new Date);
const pl=(n,um,mais)=>n.toLocaleString('pt-BR')+' '+(n===1?um:mais);
const IC={tv:'<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8M8 2l4 4 4-4"/>',filme:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16M16 4v16M3 9h5M3 15h5M16 9h5M16 15h5"/>',lupa:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',eu:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',ok:'<path d="m5 13 4 4L19 7"/>',seta:'<path d="m9 5 7 7-7 7"/>',volta:'<path d="m15 5-7 7 7 7"/>',mais:'<path d="M12 5v14M5 12h14"/>',est:'<path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.8z"/>',cor:'<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>'};
const ic=(n,t=24)=>`<svg viewBox="0 0 24 24" width="${t}" height="${t}" aria-hidden="true">${IC[n]}</svg>`;

/* ---------- regras ---------- */
const ch=e=>e.s+'-'+e.n,cod=e=>`T${String(e.s).padStart(2,'0')} E${String(e.n).padStart(2,'0')}`;
const diaDe=e=>e.at?iso(new Date(e.at)):e.d||'';
const saiu=e=>e.at?Date.parse(e.at)<=Date.now():!!e.d&&e.d<=hoje();
const vistosDe=s=>s.eps.filter(e=>s.vistos[ch(e)]);
const faltam=s=>s.eps.filter(e=>saiu(e)&&!s.vistos[ch(e)]);
const ultima=s=>Object.values(s.vistos).reduce((m,v)=>v.t>m?v.t:m,'');
function proximo(s){ // o primeiro não visto depois do último visto; se não houver, o que ficou para trás
  const f=faltam(s);if(!f.length)return null;let u=-1;s.eps.forEach((e,i)=>{if(s.vistos[ch(e)])u=i});
  return f.find(e=>s.eps.indexOf(e)>u)||f[0]}
const faltaDias=d=>Math.round((new Date(d+'T12:00')-new Date(hoje()+'T12:00'))/DIA);
function dataBr(d,sem){if(!d)return'sem data';const n=faltaDias(d);if(n===0)return'Hoje';if(n===1)return'Amanhã';if(n===-1)return'Ontem';
  return new Date(d+'T12:00').toLocaleDateString('pt-BR',{day:'numeric',month:sem?'long':'short',...(sem?{weekday:'long'}:{}),...(d.slice(0,4)!==hoje().slice(0,4)?{year:'numeric'}:{})})}
const tempo=m=>{const d=Math.floor(m/1440),h=Math.floor(m%1440/60);return d?`${d}d ${h}h`:h?`${h}h ${Math.round(m%60)}min`:`${Math.round(m)}min`};
const minSeries=()=>[...S.values()].reduce((t,s)=>t+vistosDe(s).reduce((a,e)=>a+(e.min||0)*(s.vistos[ch(e)].c||1),0),0);

/* ---------- gravação ---------- */
const falhou=e=>{console.error(e);aviso('Não consegui salvar no aparelho. Faça um backup em Perfil.')};
const guarda=(m,x)=>{(m===S?S:F).set(x.id,x);return banco.grava(m===S?'series':'filmes',x.id,x).catch(falhou)};
const remove=(m,id)=>{const x=m.get(id);m.delete(id);if(x)previa.set(id,x);return banco.apaga(m===S?'series':'filmes',id).catch(falhou)};
const mesma=x=>S.get(x.id)||[...S.values()].find(s=>x.tvdb&&s.tvdb===x.tvdb||x.imdb&&s.imdb===x.imdb);
async function fichaSerie(id){if(S.has(id))return S.get(id);if(previa.has(id))return previa.get(id);
  const x={...await catalogo.serie(id),vistos:{},upd:Date.now()},j=mesma(x);if(j)return j;previa.set(id,x);return x}
async function fichaFilme(id){if(F.has(id))return F.get(id);const p=previa.get(id);if(p&&(p.ok||id[0]!=='m'||!chave))return p;
  const x=id[0]==='m'&&chave?await tmdb.filme(id):p;if(!x)throw Error('Abra este filme pela busca.');previa.set(id,x);return x}
async function segue(id){const s=await fichaSerie(id);if(!S.has(s.id)||s.parada){delete s.parada;s.add||=new Date().toISOString();await guarda(S,s)}return s}
async function poeFilme(id,visto){const f=await fichaFilme(id);f.add||=new Date().toISOString();if(visto!==undefined)f.visto=visto;await guarda(F,f);return f}

/* ---------- peças ---------- */
const hue=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))%360,7);
const folha=c=>{const m=/^p(\d+):(\d+)$/.exec(c||'');return m?`<b class="sp" style="background-image:url(cartazes/${m[1]}.webp);background-position:${m[2]%6*20}% ${Math.floor(m[2]/6)*20}%"></b>`:''};
const cartaz=(x,p,href)=>`<${href?`a href="${href}"`:'span'} class="pt" style="--h:${hue(x.nome)};--p:${p||0}%"><span>${esc(x.nome)}</span>${/^https:/.test(x.cartaz||'')?`<img src="${esc(x.cartaz)}" alt="" loading="lazy" onerror="this.remove()">`:folha(x.cartaz)}${p!==undefined?'<i></i>':''}</${href?'a':'span'}>`;
const vista=(on,a,i,rot)=>`<button class="ck" data-a="${a}" data-i="${esc(i)}" data-k="${a+esc(i)}" aria-pressed="${!!on}" aria-label="${esc(rot)}">${ic('ok')}</button>`;
const estrelas=(n,a)=>`<div class="es" role="group" aria-label="Nota">${[1,2,3,4,5].map(i=>`<button type="button" data-a="${a}" data-n="${i}" data-k="${a+i}" class="${i<=n?'on':''}" aria-pressed="${i===n}" aria-label="${pl(i,'estrela','estrelas')}">${ic('est')}</button>`).join('')}</div>`;
const vazio=(t,p,b='')=>`<div class="box"><h3>${t}</h3><p>${p}</p>${b}</div>`;
const progresso=s=>{const t=s.eps.filter(e=>saiu(e)||s.vistos[ch(e)]).length,v=vistosDe(s).length;return{t,v,p:t?Math.round(v/t*100):0}};
const grade=(l,f)=>`<div class="gr">${l.map(f).join('')}</div>`;
const gSerie=s=>{const p=progresso(s);return`<figure>${cartaz(s,p.p,'#s-'+s.id)}<figcaption>${esc(s.nome)}<small>${p.v} de ${p.t}</small></figcaption></figure>`};
const gFilme=f=>`<figure>${cartaz(f,undefined,'#f-'+f.id)}<figcaption>${esc(f.nome)}<small>${f.visto?(f.nota?f.nota+' de 5 estrelas':'Visto'):f.d&&f.d>hoje()?dataBr(f.d):esc(f.ano||'')}</small></figcaption></figure>`;

let tToast;function aviso(t,desfaz,rotulo='Desfazer'){const b=$('#toast');b.innerHTML=`<span style="padding:8px 8px 8px 0">${esc(t)}</span>${desfaz?`<button>${rotulo}</button>`:''}`;b.style.display='flex';
  if(desfaz)b.querySelector('button').onclick=()=>{b.style.display='none';desfaz()};clearTimeout(tToast);tToast=setTimeout(()=>b.style.display='none',desfaz?7000:4500)}
function pergunta(t,p,ops){return new Promise(ok=>{const d=$('#dlg');d.innerHTML=`<h2>${esc(t)}</h2><p>${esc(p)}</p><div class="ft">${ops.map((o,i)=>`<button type="button" data-op="${i}" class="${i?'':'pri'}">${esc(o)}</button>`).join('')}</div>`;
  let r=-1;d.onclick=e=>{const b=e.target.closest('[data-op]');if(b){r=+b.dataset.op;d.close()}else if(e.target===d)d.close()};d.onclose=()=>{d.onclick=d.onclose=null;ok(r)};d.showModal()})}

/* ---------- telas ---------- */
let aba='series',tipoBusca='series',termo='',achados=null,abertas=new Set,abertaDe='',vez=0;
const T={
  series(){
    const l=[...S.values()].filter(s=>!s.parada),n=l.map(s=>({s,e:proximo(s),u:ultima(s)})).filter(x=>x.e);
    n.forEach(x=>x.m=[x.u,x.e.at||x.e.d||''].sort().pop());
    const ord=a=>a.sort((a,b)=>a.m<b.m?1:-1),lim=new Date(Date.now()-30*DIA).toISOString();
    const li=({s,e})=>{const f=faltam(s).length-1,d=diaDe(e);return`<div class="li">${cartaz(s,undefined,'#s-'+s.id)}<button class="tx" data-a="ep" data-i="${esc(s.id+'|'+ch(e))}"><b>${esc(s.nome)}</b><span class="num">${cod(e)} ${f?`<span class="tg">+${f}</span>`:''} ${d&&faltaDias(d)>-7?'<span class="tg n">Novo</span>':''}</span><small>${esc(e.nome||'')}</small></button>${vista(0,'ve',s.id+'|'+ch(e),`Marcar ${s.nome} ${cod(e)} como visto`)}</div>`};
    const sec=(t,a)=>a.length?`<h2>${t}</h2>${a.map(li).join('')}`:'';
    return`<h1>Séries</h1>${seg('series')}`+(!l.length?boasVindas():!n.length?vazio('Tudo em dia','Você viu todos os episódios que já saíram.','<a class="bt" href="#breve">Ver o que vem por aí</a>'):
      sec('Continuar assistindo',ord(n.filter(x=>x.u&&x.m>=lim)))+sec('Faz tempo que você não vê',ord(n.filter(x=>x.u&&x.m<lim)))+sec('Ainda não começou',n.filter(x=>!x.u).sort((a,b)=>a.s.add<b.s.add?1:-1)))},
  breve(){
    const l=[];for(const s of S.values())if(!s.parada)for(const e of s.eps)if(diaDe(e)&&diaDe(e)>=hoje()&&!s.vistos[ch(e)])l.push({d:diaDe(e),x:s,e});
    for(const f of F.values())if(!f.visto&&f.d&&f.d>=hoje())l.push({d:f.d,x:f});
    l.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);let u='';
    return`<h1>Séries</h1>${seg('breve')}`+(l.length?l.slice(0,200).map(({d,x,e})=>{const c=d!==u?`<h2>${esc(dataBr(d,1))}</h2>`:'';u=d;const n=faltaDias(d);
      return c+`<div class="li">${cartaz(x,undefined,(e?'#s-':'#f-')+x.id)}<a class="tx" href="${(e?'#s-':'#f-')+x.id}"><b>${esc(x.nome)}</b><span class="num">${e?cod(e):'Estreia do filme'}</span><small>${esc(e?[e.nome,e.at&&new Date(e.at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}),x.canal].filter(Boolean).join(' · '):'')}</small></a>${n>1?`<span class="tg">${n} dias</span>`:''}</div>`}).join(''):vazio('Nenhuma estreia marcada','Quando sair a data de um episódio das suas séries, ele aparece aqui.'))},
  filmes(){
    const l=[...F.values()],q=l.filter(f=>!f.visto).sort((a,b)=>a.add<b.add?1:-1),v=l.filter(f=>f.visto).sort((a,b)=>a.visto<b.visto?1:-1);
    return'<h1>Filmes</h1>'+(l.length?`${q.length?`<h2>Quero ver <small>${q.length}</small></h2>${grade(q,gFilme)}`:''}${v.length?`<h2>Vistos <small>${v.length}</small></h2>${grade(v,gFilme)}`:''}`:vazio('Nenhum filme ainda','Procure um filme para guardar em "Quero ver" ou marcar como visto.','<button class="pri" data-a="irFilmes">Procurar filmes</button>'))},
  explorar(){setTimeout(resultados);
    return`<h1>Explorar</h1><div class="seg">${[['series','Séries'],['filmes','Filmes']].map(([k,t])=>`<button data-a="tipo" data-i="${k}" data-k="tipo${k}" aria-pressed="${k===tipoBusca}">${t}</button>`).join('')}</div><input id="q" type="search" enterkeyhint="search" autocomplete="off" aria-label="Procurar ${tipoBusca==='series'?'séries':'filmes'}" placeholder="${tipoBusca==='series'?'Nome da série':catalogo.claude?'Um filme, ou vários separados por vírgula':'Nome do filme'}" value="${esc(termo)}"><div id="res" aria-live="polite"></div>`},
  perfil(){
    const ss=[...S.values()],fv=[...F.values()].filter(f=>f.visto),ne=ss.reduce((t,s)=>t+vistosDe(s).length,0),mes=hoje().slice(0,7),em=ss.reduce((t,s)=>t+Object.values(s.vistos).filter(v=>v.t&&!v.lote&&iso(new Date(v.t)).startsWith(mes)).length,0);
    const fav=[...ss.filter(s=>s.fav).map(gSerie),...[...F.values()].filter(f=>f.fav).map(gFilme)],par=ss.filter(s=>s.parada),seg=ss.filter(s=>!s.parada).sort((a,b)=>a.nome.localeCompare(b.nome));
    return`<h1>Perfil</h1><div class="st"><div><span class="num">${tempo(minSeries())}</span>vendo séries</div><div><span class="num">${ne.toLocaleString('pt-BR')}</span>episódios vistos</div><div><span class="num">${tempo(fv.reduce((t,f)=>t+(f.min||0),0))}</span>vendo filmes</div><div><span class="num">${fv.length.toLocaleString('pt-BR')}</span>filmes vistos</div></div>${em?`<p class="mut">${pl(em,'episódio','episódios')} neste mês.</p>`:''}
    ${fav.length?`<h2>Favoritos</h2><div class="gr">${fav.join('')}</div>`:''}${seg.length?`<h2>Minhas séries <small>${seg.length}</small></h2>${grade(seg,gSerie)}`:''}${par.length?`<h2>Parei de ver</h2>${grade(par,gSerie)}`:''}
    <h2>${catalogo.claude?'Catálogo':'Catálogo em português'}</h2><div class="box">${catalogo.claude?`<p>${pl(catalogo.total,'série','séries')} com datas de episódios até onde o TVmaze sabia em ${esc(catalogo.em)}. Para atualizar as estreias, peça ao Claude na conversa em que este app foi feito.</p><p>Filmes, e séries fora da lista, são procurados pelo Claude e contam no limite de uso do seu plano.</p>`:chave?'<p>Chave do TMDB ativa. Buscas e sinopses vêm em português, com cartazes de filmes e onde assistir.</p><button data-a="tiraChave">Remover chave</button>':`<p>Sem chave, as séries vêm do TVmaze, em inglês, e os filmes aparecem sem cartaz. Com uma chave gratuita do TMDB, tudo vem em português.</p><ol style="padding-left:20px;line-height:1.7"><li>Crie uma conta em <a href="https://www.themoviedb.org/signup" target="_blank" rel="noopener">themoviedb.org</a>.</li><li>Abra <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener">Configurações &gt; API</a> e peça uma chave para uso pessoal.</li><li>Copie a chave e cole aqui.</li></ol><form id="fchave"><label for="chave">Chave da API do TMDB</label><input id="chave" autocomplete="off" autocapitalize="off" spellcheck="false" required><div class="ft"><button class="pri">Ativar chave</button></div></form>`}</div>
    <h2>Backup</h2><div class="box"><p>${catalogo.claude?'Suas listas ficam salvas na sua conta do Claude, junto com esta página, e só você vê. Se a página for apagada, elas vão junto.':'Suas listas ficam só neste aparelho.'} Guarde uma cópia de vez em quando.</p><div class="row"><button data-a="backup">Salvar backup</button><button data-a="restaura">Restaurar backup</button></div><input id="bk" type="file" hidden></div>
    ${catalogo.claude?'<p class="mut">Dados e cartazes de séries: <a href="https://www.tvmaze.com" target="_blank" rel="noopener">TVmaze</a> (CC BY-SA). Informações de filmes: respostas do Claude, que pode errar.</p>':`<p class="mut">Dados de séries: <a href="https://www.tvmaze.com" target="_blank" rel="noopener">TVmaze</a> (CC BY-SA). Filmes: <a href="https://www.wikidata.org" target="_blank" rel="noopener">Wikidata</a> e <a href="https://www.themoviedb.org" target="_blank" rel="noopener">TMDB</a>. Onde assistir: JustWatch. This product uses the TMDB API but is not endorsed or certified by TMDB.</p>`}`},
  s(s){
    const seguindo=S.has(s.id)&&!s.parada,p=progresso(s),ts=[...new Set(s.eps.map(e=>e.s))],px=proximo(s);
    if(abertaDe!==s.id){abertaDe=s.id;abertas=new Set([px?.s??ts.at(-1)])}
    return capa(s,[s.ano,s.canal,s.fim?'Encerrada':'Em exibição'])+
    `<div class="row" style="margin-top:16px">${seguindo?`<button data-a="fav" data-k="fav" aria-pressed="${!!s.fav}">${ic('cor',20)}${s.fav?'Favorita':'Favoritar'}</button><button data-a="para">Parar de ver</button>`:`<button class="pri" data-a="segue" data-i="${s.id}">${s.parada?'Voltar a ver':'Seguir série'}</button>`}${proximo(s)?'<button data-a="tudo">Já vi tudo</button>':''}${chave&&s.id[0]==='t'&&S.has(s.id)?'<button data-a="traduz">Passar para português</button>':''}${S.has(s.id)?'<button class="lnk dan" data-a="tiraS">Remover</button>':''}</div>
    ${p.t?`<div class="pg"><i style="width:${p.p}%"></i></div><small>${p.v} de ${pl(p.t,'episódio visto','episódios vistos')}</small>`:''}
    ${s.onde?.length?`<p><b>Onde assistir:</b> ${esc(s.onde.join(', '))}</p>`:''}<p class="pre">${esc(s.sinPt||s.sinopse)}</p>${catalogo.claude&&s.id[0]==='t'&&s.sinopse&&!s.sinPt?'<button class="lnk" data-a="sinopse">Traduzir sinopse</button>':''}${s.id[0]==='c'?'<p class="mut">Episódios encontrados pelo Claude na internet. Confira as datas.</p>':''}
    <h2>Episódios</h2>${ts.map(t=>{const l=s.eps.filter(e=>e.s===t),sa=l.filter(saiu),v=l.filter(e=>s.vistos[ch(e)]).length;
      return`<details data-t="${t}" ${abertas.has(t)?'open':''}><summary>${ic('seta')}<span class="tt"><h3>Temporada ${t}</h3><small>${v} de ${l.length}</small></span>${sa.length?vista(sa.every(e=>s.vistos[ch(e)]),'temp',t,`Marcar temporada ${t} inteira`):''}</summary>${l.map(e=>`<div class="li"><button class="tx ${saiu(e)?'':'fut'}" data-a="ep" data-i="${esc(s.id+'|'+ch(e))}" data-k="e${ch(e)}"><b>${e.n}. ${esc(e.nome||'Episódio '+e.n)}</b><small>${esc(dataBr(diaDe(e)))}${s.vistos[ch(e)]?.nota?' · '+s.vistos[ch(e)].nota+' de 5 estrelas':''}</small></button>${saiu(e)||s.vistos[ch(e)]?vista(s.vistos[ch(e)],'ve',s.id+'|'+ch(e),`${cod(e)} visto`):''}</div>`).join('')}</details>`}).join('')||'<p class="mut">O catálogo ainda não tem os episódios desta série.</p>'}
    ${link(s)}`},
  f(f){const tem=F.has(f.id);
    return capa(f,[f.ano,f.min?tempo(f.min):'',f.d&&f.d>hoje()?'Estreia: '+dataBr(f.d):''])+
    `<div class="row" style="margin-top:16px"><button class="${f.visto?'':'pri'}" data-a="fvisto" data-k="fvisto">${ic('ok',20)}${f.visto?'Desmarcar visto':'Já vi'}</button>${tem?`<button data-a="fav" data-k="fav" aria-pressed="${!!f.fav}">${ic('cor',20)}${f.fav?'Favorito':'Favoritar'}</button><button class="lnk dan" data-a="tiraF">Remover</button>`:'<button data-a="fquero">Quero ver</button>'}</div>
    ${f.visto?`<h2>Sua nota</h2>${estrelas(f.nota||0,'fnota')}<form id="ffilme"><label for="fdia">Dia em que viu</label><input id="fdia" type="date" max="${hoje()}" value="${f.visto==='?'?'':iso(new Date(f.visto))}"><label for="fobs">Anotação</label><textarea id="fobs">${esc(f.obs)}</textarea><div class="ft"><button>Salvar</button></div></form>`:''}
    ${f.onde?.length?`<p><b>Onde assistir:</b> ${esc(f.onde.join(', '))}</p>`:''}<p class="pre">${esc(f.sinopse)}</p>${link(f)}`}
};
const link=x=>/^https:/.test(x.link||'')?`<p><a class="mut" href="${esc(x.link)}" target="_blank" rel="noopener">Ficha completa no catálogo</a></p>`:'';
const capa=(x,l)=>`<div class="cap" style="--h:${hue(x.nome)}">${/^https:/.test(x.capa||'')?`<img src="${esc(x.capa)}" alt="" onerror="this.remove()">`:folha(x.cartaz)}<button class="volta" data-a="volta" aria-label="Voltar">${ic('volta')}</button></div><div class="cab">${cartaz(x)}<div><h1>${esc(x.nome)}</h1>${x.orig&&x.orig!==x.nome?`<small>${esc(x.orig)}</small><br>`:''}<small>${esc(l.filter(Boolean).join(' · '))}</small>${x.generos?.length?`<br><small>${esc(x.generos.join(', '))}</small>`:''}</div></div>`;
const seg=a=>`<div class="seg">${[['series','Assistir'],['breve','Em breve']].map(([k,t])=>`<a href="#${k}" ${k===a?'aria-current="page"':''}>${t}</a>`).join('')}</div>`;
const boasVindas=()=>vazio('Comece pelas suas séries','Procure uma série e toque em seguir. O próximo episódio dela passa a aparecer aqui. Se já terminou de ver, um toque em "Já vi tudo" marca todos os episódios.','<a class="bt pri" href="#explorar">Procurar séries</a>');
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,instalado=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
const instale=()=>!catalogo.claude&&ios&&!instalado?'<div class="box"><h3>Instale antes de começar</h3><p>No Safari, toque em Compartilhar e depois em Adicionar à Tela de Início. Abra sempre pelo ícone: no iPhone, o que você marca aqui no navegador não passa para o app instalado.</p></div>':'';

function rota(){const[r,...i]=location.hash.slice(1).split('-');return{r:T[r]?r:'series',i:i.join('-')}}
let atual=null,rotaAnt='';
async function tela(){
  const{r,i}=rota(),eu=++vez,h=location.hash,m=$('#m'),k=h===rotaAnt&&document.activeElement?.dataset?.k;
  aba=r==='s'||r==='breve'?'series':r==='f'?'filmes':r;
  $('#nav').innerHTML=[['series','Séries','tv'],['filmes','Filmes','filme'],['explorar','Explorar','lupa'],['perfil','Perfil','eu']].map(([a,t,c])=>`<a href="#${a}" ${a===aba?'aria-current="page"':''}>${ic(c)}${t}</a>`).join('');
  let html;
  if(r==='s'||r==='f'){
    const map=r==='s'?S:F;if(!map.has(i))m.innerHTML='<p class="mut">Abrindo…</p>';
    try{const x=await(r==='s'?fichaSerie(i):fichaFilme(i));if(eu!==vez)return;atual=x;html=T[r](x);
      if(r==='f'&&chave&&!x.ok&&x.id[0]==='m')atualizaFilme(x).then(()=>eu===vez&&tela()).catch(()=>{})}
    catch(e){if(eu!==vez)return;html=vazio('Não consegui abrir',esc(e.message),'<button data-a="denovo">Tentar de novo</button>')}
  }else html=(r==='perfil'?'':instale())+T[r]();
  m.innerHTML=html;document.title=(r==='s'||r==='f')&&atual?atual.nome+' · Maratona':'Maratona';
  if(h!==rotaAnt){rotaAnt=h;scrollTo(0,0)}else if(k)m.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({preventScroll:true});
}

/* ---------- busca ---------- */
let vezBusca=0,pedido='',pedidoAnt='';
async function resultados(){
  const q=termo.trim(),el=$('#res'),eu=++vezBusca,t=tipoBusca;if(!el)return;
  if(q.length<2&&!chave&&!(catalogo.claude&&t==='series')){el.innerHTML=`<p class="mut">${t==='series'?'Digite o nome da série, em português ou no original.':'Digite o nome do filme.'}</p>`;return}
  const id=t+'|'+(q.length<2?'':q);
  if(catalogo.claude&&t==='filmes'&&achados?.id!==id&&!pedido){el.innerHTML='<p><button class="pri" data-a="pede">Procurar</button></p>';return}
  if(pedido||achados?.id!==id){if(pedido||!achados||achados.id.split('|')[0]!==t)el.innerHTML=`<p class="mut">${pedido?'O Claude está procurando. Pode levar até um minuto…':'Procurando…'}</p>`;
    try{const p=pedidoAnt=pedido;pedido='';const l=p?await catalogo.pede(q,t,p==='web'):catalogo.claude?catalogo.series(q):q.length<2?await tmdb.alta(t==='series'?'tv':'movie'):await catalogo[t](q);if(eu!==vezBusca)return;achados={id,l,web:p==='web'}}
    catch(e){if(eu===vezBusca)el.innerHTML=vazio('A busca falhou',esc(e.message),'<button data-a="rebusca">Tentar de novo</button>');return}}
  for(const x of achados.l)if(t==='filmes'||x.eps)if(!previa.has(x.id)&&!S.has(x.id))previa.set(x.id,x.eps?{...x,vistos:{},upd:Date.now()}:x);
  el.innerHTML=(q.length<2?`<h2>${catalogo.claude?'Mais populares':'Em alta nesta semana'}</h2>`:'')+(achados.l.map(x=>{const tem=t==='series'?S.has(x.id)&&!S.get(x.id).parada:F.has(x.id),h=(t==='series'?'#s-':'#f-')+x.id;
    return`<div class="li">${cartaz(x,undefined,h)}<a class="tx" href="${h}"><b>${esc(x.nome)}</b><small>${esc(x.ano||'')}</small><small>${esc((x.sinopse||'').slice(0,90))}${x.sinopse?.length>90?'…':''}</small></a><button class="ck" data-a="poe" data-i="${x.id}" aria-pressed="${tem}" aria-label="${tem?'Na sua lista:':'Adicionar'} ${esc(x.nome)}">${ic(tem?'ok':'mais')}</button></div>`}).join('')||`<p>Nada encontrado para "${esc(q)}".</p>`)+(catalogo.claude&&q.length>1&&!achados.web?`<p><button data-a="pede" data-i="web">Não achou? Procurar na internet com o Claude</button></p>`:'')+(t==='filmes'&&q.length>1?`<p><button data-a="manual">Adicionar "${esc(q)}" à mão</button></p>`:'');
}
let tBusca;document.addEventListener('input',e=>{if(e.target.id==='q'){termo=e.target.value;clearTimeout(tBusca);tBusca=setTimeout(resultados,400)}});

/* ---------- ações ---------- */
async function marca(s,eps,desmarca){ // muda vários episódios de uma vez e permite desfazer
  if(!S.has(s.id)||s.parada)await segue(s.id);
  const antes={...s.vistos},t=new Date().toISOString();for(const e of eps)if(desmarca)delete s.vistos[ch(e)];else s.vistos[ch(e)]||=eps.length>1?{t,lote:1}:{t};
  guarda(S,s);tela();return()=>{s.vistos=antes;guarda(S,s);tela()}}
const acha=i=>{const[id,c]=i.split('|'),s=S.get(id)||previa.get(id);return{s,e:s?.eps.find(e=>ch(e)===c)}};
function ficha(s,e){
  const d=$('#dlg'),v=s.vistos[ch(e)];
  d.innerHTML=`${/^https:/.test(e.img||'')?`<img class="im" src="${esc(e.img)}" alt="" onerror="this.remove()">`:''}<small>${esc(s.nome)} · ${cod(e)}</small><h2>${esc(e.nome||'Episódio '+e.n)}</h2><small>${esc([dataBr(diaDe(e)),e.min?e.min+' min':''].filter(Boolean).join(' · '))}</small><p class="pre">${esc(e.sin||'Sem sinopse no catálogo.')}</p>
  ${v?`<label>Sua nota</label>${estrelas(v.nota||0,'enota')}<label for="eobs">Anotação</label><textarea id="eobs">${esc(v.obs)}</textarea><p class="mut">${v.t&&!v.lote?'Visto em '+new Date(v.t).toLocaleDateString('pt-BR'):'Visto'}${v.c>1?`, ${v.c} vezes`:''}.</p>`:''}
  <div class="ft">${v?'<button data-e="denovo">Vi de novo</button><button data-e="tira">Desmarcar</button><button class="pri" data-e="fecha">Salvar</button>':(saiu(e)?'<button class="pri" data-e="ve">Marcar como visto</button>':'')+'<button data-e="fecha">Fechar</button>'}</div>`;
  const salva=()=>{const o=$('#eobs');if(v&&s.vistos[ch(e)]&&o&&(v.obs||'')!==o.value.trim()){v.obs=o.value.trim();guarda(S,s)}};
  d.onclose=()=>{salva();d.onclick=d.onclose=null;tela()};
  d.onclick=x=>{const b=x.target.closest('button'),a=b?.dataset;if(x.target===d)return d.close();if(!b)return;
    if(a.a==='enota'){v.obs=$('#eobs').value.trim();v.nota=v.nota===+a.n?0:+a.n;guarda(S,s);ficha(s,e)}
    if(a.e==='denovo'){v.c=(v.c||1)+1;v.t=new Date().toISOString();delete v.lote;guarda(S,s);d.close();aviso('Contei mais uma vez.')}
    if(a.e==='tira'){d.close();marca(s,[e],1).then(u=>aviso('Desmarcado.',u))}
    if(a.e==='ve'){d.close();A.ve(s.id+'|'+ch(e))}
    if(a.e==='fecha')d.close()};
  if(!d.open)d.showModal();
}
const viTudo=async s=>{const l=faltam(s),u=await marca(s,l);aviso(`${s.nome}: ${pl(l.length,'episódio marcado','episódios marcados')}.`,u)};
const A={
  async ve(i){const{s,e}=acha(i);if(!e)return;if(s.vistos[ch(e)])return aviso('Desmarcado.',await marca(s,[e],1));
    const ant=s.eps.slice(0,s.eps.indexOf(e)).filter(x=>saiu(x)&&!s.vistos[ch(x)]);let l=[e];
    if(ant.length&&rota().r==='s'){const r=await pergunta('Marcar os anteriores também?',`${ant.length===1?'Há 1 episódio anterior':'Há '+ant.length+' episódios anteriores'} sem marcar.`,['Marcar todos até aqui','Só este']);if(r<0)return;if(!r)l=[...ant,e]}
    const u=await marca(s,l);aviso(l.length>1?pl(l.length,'episódio marcado.','episódios marcados.'):`${s.nome}: ${cod(e)} visto.`,u)},
  async temp(t){const s=atual,l=s.eps.filter(e=>e.s===+t&&saiu(e)),todos=l.every(e=>s.vistos[ch(e)]);
    if(todos&&await pergunta('Desmarcar a temporada?',`Os ${l.length} episódios voltam para "não vistos".`,['Desmarcar temporada','Cancelar']))return;
    const f=todos?l:l.filter(e=>!s.vistos[ch(e)]);aviso(`Temporada ${t} ${todos?'desmarcada':'marcada'}.`,await marca(s,f,todos))},
  async tudo(){await viTudo(atual)},
  ep(i){const{s,e}=acha(i);if(e)ficha(s,e)},
  async segue(i){await segue(i);aviso('Série adicionada.');tela()},
  async para(){atual.parada=true;await guarda(S,atual);aviso('Movida para "Parei de ver".',()=>{delete atual.parada;guarda(S,atual);tela()});tela()},
  async fav(){atual.fav=!atual.fav;await guarda(rota().r==='s'?S:F,atual);tela()},
  async tiraS(){const s=atual;if(await pergunta('Remover '+s.nome+'?','Os episódios marcados desta série também somem.',['Remover','Cancelar']))return;await remove(S,s.id);location.hash='series';aviso('Série removida.',()=>{guarda(S,s);tela()})},
  async tiraF(){const f=atual;await remove(F,f.id);location.hash='filmes';aviso('Filme removido.',()=>{guarda(F,f);tela()})},
  async traduz(){const s=atual,p=s.tvdb?await tmdb.porTvdb(s.tvdb):null,o=p||(await tmdb.busca(s.nome,'tv')).find(x=>norma(x.nome)===norma(s.nome));if(!o)return aviso('Não achei esta série no TMDB.');
    const n=await tmdb.serie(o.id),cs=new Set(n.eps.map(ch)),fora=Object.keys(s.vistos).filter(c=>!cs.has(c)).length;
    if(fora&&await pergunta('A numeração é diferente',`${pl(fora,'episódio marcado não existe','episódios marcados não existem')} na numeração do TMDB e deixaria${fora===1?'':'m'} de contar.`,['Passar mesmo assim','Cancelar']))return;
    const x={...s,...n,upd:Date.now()};await guarda(S,x);if(x.id!==s.id)await remove(S,s.id);previa.delete(s.id);location.replace('#s-'+x.id);aviso('Agora em português.')},
  async fquero(){await poeFilme(atual.id);aviso('Guardado em "Quero ver".');tela()},
  async fvisto(){const v=atual.visto?'':new Date().toISOString();await poeFilme(atual.id,v);aviso(v?'Filme visto.':'Voltou para "Quero ver".');tela()},
  async fnota(_,b){const n=+b.dataset.n;atual.nota=atual.nota===n?0:n;await guarda(F,atual);tela()},
  async poe(i,b){const x=tipoBusca==='series'?S.get(i):F.get(i);if(x&&!x.parada){location.hash=(tipoBusca==='series'?'s-':'f-')+i;return}
    b.disabled=true;try{if(tipoBusca==='series'){const s=await segue(i);aviso(s.nome+' na sua lista.',()=>viTudo(s),'Já vi tudo')}else{const f=await poeFilme(i);aviso(f.nome+' em "Quero ver".',async()=>{await poeFilme(f.id,new Date().toISOString());aviso(f.nome+' marcado como visto.');resultados()},'Já vi')}}finally{b.disabled=false}resultados()},
  async manual(){const id='x'+Date.now().toString(36),n=termo.trim();previa.set(id,{id,nome:n[0].toUpperCase()+n.slice(1),cartaz:'',sinopse:''});await poeFilme(id);location.hash='f-'+id},
  tipo(i){tipoBusca=i;tela()},irFilmes(){tipoBusca='filmes';location.hash='explorar'},async pede(m){pedido=m||'1';await resultados()},rebusca(){if(catalogo.claude)pedido=pedidoAnt;return resultados()},
  async sinopse(_,b){b.disabled=true;b.textContent='Traduzindo…';const s=atual;try{s.sinPt=await catalogo.traduz(s.sinopse);if(S.has(s.id))await guarda(S,s)}finally{tela()}},
  denovo:tela,
  volta(){history.length>1&&navegou?history.back():location.hash=aba},
  restaura(){$('#bk').click()},
  async tiraChave(){chave='';achados=null;await banco.apaga('config','tmdb');tela()},
  async backup(){const f=new File([JSON.stringify({app:'maratona',v:1,em:new Date().toISOString(),series:[...S.values()],filmes:[...F.values()]})],`maratona-${hoje()}.json`,{type:'application/json'});
    if(banco.salvaArquivo){if(await banco.salvaArquivo(f))aviso('Backup salvo.');return}
    if(navigator.canShare?.({files:[f]}))try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
};
let navegou=false;
document.addEventListener('click',async e=>{const b=e.target.closest('#m [data-a]');if(!b)return;if(b.closest('summary'))e.preventDefault();
  try{await A[b.dataset.a]?.(b.dataset.i,b)}catch(x){console.error(x);aviso(x.message||'Algo deu errado.')}});
document.addEventListener('toggle',e=>{const t=+e.target.dataset?.t;if(t)e.target.open?abertas.add(t):abertas.delete(t)},true);
document.addEventListener('submit',async e=>{e.preventDefault();const b=e.target.querySelector('button');
  if(e.target.id==='fchave'){const v=$('#chave').value.trim();b.disabled=true;chave=v;try{if(!await tmdb.api('configuration'))throw Error('O TMDB não reconheceu a chave.');await banco.grava('config','tmdb',v);achados=null;aviso('Chave ativada.');tela();atualiza()}catch(x){chave='';b.disabled=false;aviso(x.message)}}
  if(e.target.id==='ffilme'){const d=$('#fdia').value;if(d&&(atual.visto==='?'||iso(new Date(atual.visto))!==d))atual.visto=new Date(d+'T12:00').toISOString();atual.obs=$('#fobs').value.trim();await guarda(F,atual);aviso('Salvo.');tela()}
  if(e.target.id==='q')resultados()});
document.addEventListener('change',async e=>{const fs=[...(e.target.files||[])];if(!fs.length)return;
  if(e.target.id==='bk')try{const j=JSON.parse(await fs[0].text());if(j.app!=='maratona'||!Array.isArray(j.series)||!Array.isArray(j.filmes))throw 0;
      if((S.size||F.size)&&await pergunta('Trocar tudo pelo backup?',`O backup tem ${pl(j.series.length,'série','séries')} e ${pl(j.filmes.length,'filme','filmes')}. O que está no app agora será substituído.`,['Trocar pelo backup','Cancelar']))return;
      const idOk=x=>/^[a-z][\w]+$/i.test(x?.id),ss=j.series.filter(s=>idOk(s)&&Array.isArray(s.eps)&&s.vistos),ff=j.filmes.filter(idOk);
      await banco.troca(ss,ff);S.clear();F.clear();ss.forEach(s=>S.set(s.id,s));ff.forEach(f=>F.set(f.id,f));aviso('Backup restaurado.');tela()}
    catch{aviso('Este arquivo não é um backup do Maratona.')}
    finally{e.target.value=''}});

/* ---------- atualização do catálogo em segundo plano ---------- */
async function atualizaFilme(f){if(f.ok||!chave||f.id[0]!=='m')return;const n=await tmdb.filme(f.id);Object.assign(f,n);if(F.has(f.id))await guarda(F,f)}
let atualizando=false;
async function atualiza(){
  if(catalogo.claude||atualizando||!navigator.onLine)return;atualizando=true;let mudou=false;
  try{for(const s of [...S.values()].filter(s=>(s.id[0]==='t'||chave)&&!s.parada&&Date.now()-(s.upd||0)>(s.fim?14:1)*DIA).sort((a,b)=>(a.upd||0)-(b.upd||0))){
      const n=await catalogo.serie(s.id);if(!S.has(s.id))continue;if(!n.eps.length)delete n.eps;Object.assign(s,n,{upd:Date.now()});await guarda(S,s);mudou=true}
    for(const f of [...F.values()])if(chave&&!f.ok&&f.id[0]==='m'){await atualizaFilme(f);mudou=true}
  }catch(e){console.warn('atualização:',e.message)}
  atualizando=false;if(mudou&&!$('#dlg').open&&['series','breve','filmes'].includes(rota().r))tela();
}

addEventListener('hashchange',()=>{navegou=true;tela()});addEventListener('online',atualiza);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!$('#dlg').open&&['series','breve'].includes(rota().r))tela();atualiza()}});
(async()=>{
  try{await banco.prepara?.();const[ss,ff,k]=await Promise.all([banco.tudo('series'),banco.tudo('filmes'),banco.le('tmdb')]);ss.forEach(s=>S.set(s.id,s));ff.forEach(f=>F.set(f.id,f));chave=k||''}
  catch(e){console.error(e);$('#m').innerHTML=vazio('Não consegui abrir suas listas',e.mostra||'O navegador bloqueou o armazenamento. Saia do modo privado e abra de novo.');return}
  navigator.storage?.persist?.().catch(()=>{});tela();atualiza();
  banco.aoMudar?.((tipo,id,x)=>{const m=tipo==='series'?S:F;x?m.set(id,x):m.delete(id);if(!$('#dlg').open&&rota().r!=='explorar'&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName))tela()});
  if(!catalogo.claude&&'serviceWorker'in navigator){if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>aviso('Versão nova pronta. Feche e abra o app.'),{once:true});navigator.serviceWorker.register('sw.js').catch(()=>{})}
})();
