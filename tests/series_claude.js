// Versão do Claude com db e sample simulados. Uso: node tests/series_claude.js PASTA_MONTADA
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),T=fs.mkdtempSync(require('os').tmpdir()+'/marc-');
let ruim=0;const c=(n,a,b)=>{const ok=String(a)===String(b);if(!ok)ruim++;console.log(ok?'ok   ':'FALHA',n,ok?'':`veio ${a}, esperava ${b}`)};
const falso=()=>{ // guarda em localStorage para sobreviver à recarga
  const K='falso',le=()=>JSON.parse(localStorage[K]||'{}');let ouv=[];const tira=o=>Object.freeze(JSON.parse(JSON.stringify(o)));
  const foto=()=>({docs:Object.entries(le()).map(([id,b])=>({id,data:()=>tira(b),metadata:{hasPendingWrites:false}})),metadata:{fromCache:false,hasPendingWrites:false}});
  const poe=(id,b)=>{const o=le();if(b)o[id]=b;else delete o[id];localStorage[K]=JSON.stringify(o);setTimeout(()=>ouv.forEach(f=>f(foto())))};window.__poe=poe;window.__le=le;window.__gravou=0;window.__pedidos=[];
  const col={doc:id=>({set:async b=>{window.__gravou++;await new Promise(r=>setTimeout(r,30));poe(id,b)},delete:async()=>poe(id,null)}),onSnapshot(f){ouv.push(f);f({docs:[],metadata:{fromCache:true}});setTimeout(()=>f(foto()),100)}};
  const sample=async p=>({text:'Sinopse traduzida.'});sample.limits=async()=>({webSearch:true});sample.json=async(p,o)=>{window.__pedidos.push(o||{});if(window.__erro)throw{code:window.__erro};
    return p.includes('procura filmes')?[{nome:'Cidade de Deus',original:'Cidade de Deus',d:'2002-08-30',min:130,generos:['Crime'],sinopse:'<img src=x onerror="window.XSS=1">'},{nome:'Central do Brasil',original:'Central do Brasil',d:'1998',min:110}]:[{nome:'Série Rara',original:'Rara',ano:'2020',min:40,temporadas:[{n:1,episodios:3,inicio:'2020-01-01'},{n:2,episodios:99999,inicio:'x'}]}]};
  window.claude={use:async n=>({db:{collection:()=>col},user:{id:async()=>'u1'},sample,downloads:{save:async f=>{window.__arq=f}}}[n]??null)}};
(async()=>{const sv=spawn('python3',['-m','http.server','8126','--directory',process.argv[2]],{stdio:'ignore'});await new Promise(r=>setTimeout(r,800));const b=await chromium.launch(),O='http://localhost:8126/';
let p;try{const x=await b.newContext({viewport:{width:390,height:844},locale:'pt-BR',timezoneId:'America/Sao_Paulo'});x.setDefaultTimeout(6000);await x.addInitScript(falso);p=await x.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('requestfailed',r=>er.push(r.url()));p.on('response',r=>r.status()>399&&er.push(r.url()));
  const q=(m=250)=>p.waitForTimeout(m),t=s=>p.textContent(s),foto=n=>p.screenshot({path:`${T}/${n}.png`});
  await p.goto(O);await p.click('text=Procurar séries');await p.waitForSelector('text=Mais populares');await q(500);await foto('popular');
  await p.fill('#q','breaking bad');await q(700);c('acha',(await t('#res .li b:not(.sp)')),'Breaking Bad');await p.click('#res .ck');await p.click('#toast button');await q(600);
  c('grava só o pessoal',await p.evaluate(()=>{const d=Object.values(__le())[0];return Object.keys(d).sort().join()}),'add,id,nome,vistos');
  await p.click('#res .li .tx');await p.waitForSelector('details');c('tudo visto',/62 de 62/.test(await t('#m')),true);await p.click('text=Traduzir sinopse');await p.waitForSelector('text=Sinopse traduzida');await foto('serie');
  await p.reload();await p.waitForSelector('text=Sinopse traduzida');c('continua depois de recarregar',/62 de 62/.test(await t('#m')),true);
  await p.evaluate(()=>{const o=__le(),k=Object.keys(o)[0];delete o[k].vistos['5-16'];__poe(k,o[k])});await q(500);c('mudança de outro aparelho',/61 de 62/.test(await t('#m')),true);
  const g=await p.evaluate(()=>__gravou);await q(500);c('não regrava sozinho',await p.evaluate(()=>__gravou),g);
  await p.goto(O+'#explorar');await p.click('.seg >> text=Filmes');await p.fill('#q','cidade de deus, central do brasil');await q(600);c('não gasta sem pedir',await p.evaluate(()=>__pedidos.length),0);
  await p.click('#res [data-a=pede]');await p.waitForSelector('text=Central do Brasil');await p.locator('#res .ck').nth(1).click();await p.click('#toast button');await q();await p.locator('#res .tx').first().click();await q();c('sem HTML do Claude',await p.evaluate(()=>window.XSS),undefined);await p.click('text=Quero ver');await q();
  await p.goto(O+'#filmes');await q();c('filmes',await p.locator('.gr figure').count(),2);await foto('filmes');
  await p.goto(O+'#explorar');await p.click('.seg >> text=Séries');await p.fill('#q','serie rara xyz');await q(600);await p.evaluate(()=>window.__erro='rate_limited');await p.click('#res [data-a=pede]');await p.waitForSelector('text=limite de uso');await p.evaluate(()=>window.__erro='');await p.click('text=Tentar de novo');await p.waitForSelector('text=Série Rara');c('usou a internet',await p.evaluate(()=>__pedidos.at(-1).webSearch),true);
  await p.click('#res .ck');await q();await p.reload();await p.goto(O+'#series');await p.waitForSelector('text=Série Rara');c('duas séries',await p.locator('.li').count(),2);await foto('assistir');
  await p.goto(O+'#perfil');await q();await p.click('text=Salvar backup');await q();fs.writeFileSync(T+'/b.json',await p.evaluate(()=>__arq.data));
  await p.evaluate(()=>{localStorage.clear()});await p.reload();await p.waitForSelector('text=Restaurar');await p.setInputFiles('#bk',T+'/b.json');await q(600);await p.reload();await p.waitForSelector('text=Minhas séries');c('backup',(await p.locator('.st .num').allTextContents()).slice(1).join(),'61,1h 50min,1');await foto('perfil');
  for(const w of[320,390,1100])for(const h of['series','breve','filmes','explorar','perfil','s-t169']){await p.setViewportSize({width:w,height:800});await p.goto(O+'#'+h);await q(150);const e=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(e>0)c(`largura ${w} ${h}`,e,0)}
  c('erros',er.join(';'),'');
}catch(e){ruim++;console.log('FALHA',e.message.slice(0,300),(await p?.textContent('#m').catch(()=>''))?.slice(0,300))}
await b.close();sv.kill();console.log(ruim?ruim+' falha(s)':'tudo certo',T);process.exit(ruim?1:0)})();
