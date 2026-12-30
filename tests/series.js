// Maratona com catálogos simulados. Antes: python3 build.py
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),path=require('path');
const T=fs.mkdtempSync(require('os').tmpdir()+'/mar-'),O='http://localhost:8124/x/',cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
fs.mkdirSync(T+'/www');fs.symlinkSync(path.join(__dirname,'../dist/offline'),T+'/www/x');
let P,ruim=0;const c=(n,a,b)=>{const ok=String(a)===String(b);if(!ok)ruim++;console.log(ok?'ok   ':'FALHA',n,ok?'':`veio ${a}, esperava ${b}`)};
const dia=n=>new Date(Date.now()+n*864e5).toISOString();
const ep=(id,s,n,d,x={})=>({id,season:s,number:n,name:`Ep ${s}x${n}`,airdate:dia(d).slice(0,10),airstamp:dia(d),runtime:60,summary:'<p>Resumo &amp; <b>fim</b><img src=x onerror="window.XSS=1"></p>',...x});
const show={id:1,name:'Farol <Sul>',status:'Running',premiered:'2024-01-01',genres:['Drama'],network:{name:'Canal'},externals:{thetvdb:55},summary:'<p>Um farol.</p>',url:'https://www.tvmaze.com/shows/1',
  _embedded:{episodes:[ep(1,1,1,-400),ep(2,1,2,-393),ep(3,1,3,-386),ep(4,2,1,-10),ep(5,2,2,-2),ep(6,2,3,5)]}};
let quedas=0;const js=(r,b)=>r.fulfill({status:200,headers:cors,contentType:'application/json',body:JSON.stringify(b)});
async function rotas(x){
  await x.route('https://api.tvmaze.com/**',r=>{const u=r.request().url();
    if(u.includes('search/shows')){if(quedas-->0)return r.fulfill({status:500,headers:cors,body:''});return js(r,u.includes('nada')?[]:[{show}])}
    return js(r,show)});
  await x.route('https://www.wikidata.org/**',r=>js(r,r.request().url().includes('list=search')?{query:{search:[{title:'Q9'}]}}:{entities:{Q9:{id:'Q9',labels:{pt:{value:'O Mar'}},descriptions:{pt:{value:'filme de 1999'}},claims:{P577:[{mainsnak:{datavalue:{value:{time:'+1999-03-31T00:00:00Z',precision:11}}}}],P2047:[{mainsnak:{datavalue:{value:{amount:'+136',unit:'http://www.wikidata.org/entity/Q7727'}}}}],P4947:[{mainsnak:{datavalue:{value:'603'}}}]}}}}));
  await x.route('https://api.themoviedb.org/**',r=>{const u=new URL(r.request().url()),q=u.pathname.slice(2);
    if(u.searchParams.get('api_key')!=='boa')return r.fulfill({status:401,headers:cors,body:'{}'});
    if(q==='/configuration')return js(r,{ok:1});
    if(q.startsWith('/movie/'))return js(r,{id:603,title:'O Mar (BR)',overview:'Sinopse.',runtime:136,release_date:'1999-03-31',genres:[],release_dates:{results:[{iso_3166_1:'BR',release_dates:[{type:3,release_date:'1999-05-21T00:00:00Z'}]}]},'watch/providers':{results:{BR:{flatrate:[{provider_name:'Streaming X'}]}}}});
    if(q.startsWith('/find/'))return js(r,{tv_results:[{id:77,name:'Farol do Sul'}]});
    if(q==='/tv/77')return js(r,u.searchParams.get('append_to_response').startsWith('season')?{id:77,'season/1':{episodes:[1,2,3].map(n=>({episode_number:n,name:'Parte '+n,air_date:'2024-01-0'+n,runtime:50}))},'season/2':{episodes:[1,2,3].map(n=>({episode_number:n,name:'Volta '+n,air_date:n<3?'2025-01-0'+n:'2099-01-01',runtime:50}))}}:{id:77,name:'Farol do Sul',seasons:[{season_number:0},{season_number:1},{season_number:2}],genres:[],external_ids:{tvdb_id:55}});
    return js(r,{results:[]})});
}
(async()=>{
  const sv=spawn('python3',['-m','http.server','8124','--directory',T+'/www'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,900));
  const b=await chromium.launch(),er=[];
  try{
    const x=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',locale:'pt-BR',timezoneId:'America/Sao_Paulo'});await rotas(x);
    x.setDefaultTimeout(5000);const p=await x.newPage();P=p;p.on('pageerror',e=>er.push(e.message));const foto=n=>p.screenshot({path:`${T}/${n}.png`}),t=s=>p.textContent(s),q=ms=>p.waitForTimeout(ms||200);
    await p.goto(O+'series/');await p.click('text=Procurar séries');quedas=1;await p.fill('#q','farol');await p.waitForSelector('text=A busca falhou');await p.click('text=Tentar de novo');
    await p.waitForSelector('#res .li');await foto('busca');await p.click('#res .ck');await p.waitForSelector('#toast button:has-text("Já vi tudo")');
    await p.click('nav a:has-text("Séries")');c('próximo é o primeiro',await t('.li .num'),'T01 E01 +4 ');
    await p.click('.li .ck');await q();c('avançou',/T01 E02/.test(await t('.li .num')),true);await p.click('#toast button');await q();c('desfez',/T01 E01/.test(await t('.li .num')),true);
    await p.click('.li .pt');await p.waitForSelector('details');c('sem HTML do catálogo',await p.evaluate(()=>window.XSS),undefined);
    await p.locator('details').nth(1).locator('summary .tt').click();await p.click('[data-k="vet1|2-1"]');await p.click('text=Marcar todos até aqui');await q();c('anteriores',/4 de 5/.test(await t('#m')),true);await foto('serie');
    await p.goto(O+'series/#series');await q();c('faixa certa',await t('h2'),'Continuar assistindo');c('novo',await p.locator('.tg.n').count(),1);await foto('assistir');
    await p.click('.li .tx');c('sinopse limpa',await t('#dlg .pre'),'Resumo & fim');await p.click('[data-e=ve]');await q();c('em dia',/Tudo em dia/.test(await t('#m')),true);
    await p.click('text=Ver o que vem');await q();c('em breve',/T02 E03/.test(await t('.li')),true);await foto('breve');
    await p.goto(O+'series/#s/t1');await p.waitForSelector('details');await p.click('[data-k="e2-2"]');await p.click('[data-k=enota4]');await p.fill('#eobs','muito bom');await p.click('[data-e=fecha]');await q();c('nota',/4 de 5 estrelas/.test(await t('#m')),true);
    await p.click('[data-k=temp1]');await p.click('text=Desmarcar temporada');await q();c('temporada saiu',/2 de 5/.test(await t('#m')),true);await p.click('text=Já vi tudo');await q();c('já vi tudo',/5 de 5/.test(await t('#m')),true);
    await p.goto(O+'series/#explorar');await p.click('.seg >> text=Filmes');await p.fill('#q','mar');await p.waitForSelector('text=O Mar');await p.click('#res .ck');await p.click('#toast button:has-text("Já vi")');await q();
    await p.click('text=à mão');await p.waitForSelector('text=Já vi');await p.goto(O+'series/#filmes');await q();c('filmes',await p.locator('.gr figure').count(),2);await foto('filmes');
    await p.goto(O+'series/#perfil');await q();c('horas',(await p.locator('.st .num').allTextContents()).join('|'),'5h 0min|5|2h 16min|1');c('lote fora do mês',/1 episódio neste mês/.test(await t('#m')),true);await foto('perfil');
    await p.evaluate(()=>navigator.canShare=undefined);const[d]=await Promise.all([p.waitForEvent('download'),p.click('text=Salvar backup')]);await d.saveAs(T+'/b.json');
    await p.fill('#chave','ruim');await p.click('text=Ativar chave');await p.waitForSelector('text=recusou a chave');await p.fill('#chave','boa');await p.click('text=Ativar chave');await p.waitForSelector('text=Chave do TMDB ativa');await q(500);
    await p.goto(O+'series/#f/m603');await p.waitForSelector('text=Streaming X');c('filme em português',await t('h1'),'O Mar (BR)');
    await p.goto(O+'series/#s/t1');await p.click('text=Passar para português');await p.waitForSelector('text=Farol do Sul');c('marcas mantidas',/5 de 5/.test(await t('#m')),true);await p.reload();await p.waitForSelector('text=Farol do Sul');c('guardou depois de recarregar',/5 de 5/.test(await t('#m')),true);
    await p.click('text=Remover');await p.click('#dlg button:has-text("Remover")');await q();c('removida',/Comece pelas/.test(await t('#m')),true);
    await p.goto(O+'series/#perfil');await q();await p.setInputFiles('#bk',T+'/b.json');await p.click('text=Trocar pelo backup');await q(400);await p.reload();await q(400);c('backup voltou',(await p.locator('.st .num').allTextContents())[1],'5');
    for(const w of[320,390,1100])for(const h of['series','breve','filmes','explorar','perfil','s/t1']){await p.setViewportSize({width:w,height:800});await p.goto(O+'series/#'+h);await q(80);const e=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(e>0)c(`largura ${w} ${h}`,e,0)}
    await p.emulateMedia({colorScheme:'dark'});await p.goto(O+'series/#s/t1');await q();await foto('escuro');
    // instalado: os dois apps no mesmo endereço, sem internet
    const y=await b.newContext({locale:'pt-BR'}),z=await y.newPage();await z.goto(O);await z.evaluate(()=>navigator.serviceWorker.ready);await z.waitForTimeout(800);await z.reload();
    await z.goto(O+'series/');c('Rebanho não toma o lugar',await z.title(),'Maratona');await z.evaluate(()=>navigator.serviceWorker.ready);await z.waitForTimeout(800);sv.kill();await new Promise(r=>setTimeout(r,300));
    await z.reload();c('abre sem internet',await z.title(),'Maratona');await z.goto(O);c('Rebanho sem internet',await z.title(),'Gestão do Rebanho');
    c('erros de página',er.join(';'),'');
  }catch(e){ruim++;console.log('FALHA',e.message.slice(0,300),'\ntela:',(await P?.textContent('#m').catch(()=>''))?.slice(0,300))}finally{await b.close();sv.kill()}
  console.log(ruim?`${ruim} falha(s)`:'tudo certo','fotos em',T);process.exit(ruim?1:0)})();
