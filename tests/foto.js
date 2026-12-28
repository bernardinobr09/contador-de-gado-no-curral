const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs'),path=require('path');
const T=fs.mkdtempSync(require('os').tmpdir()+'/foto-'),O='http://localhost:8124/x/';let ruim=0;
const c=(n,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)ruim++;console.log(ok?'ok   ':'FALHA',n,a,ok?'':'esperado '+JSON.stringify(b))};
(async()=>{
fs.mkdirSync(T+'/www');fs.symlinkSync(path.join(__dirname,'../dist/offline'),T+'/www/x');
const sv=spawn('python3',['-m','http.server','8124','--directory',T+'/www'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,900));
const er=[],pedidos=[];let rede=true;
const x=await chromium.launchPersistentContext(T+'/prof',{viewport:{width:390,height:844},locale:'pt-BR',timezoneId:'America/Boa_Vista',permissions:['geolocation','camera'],geolocation:{latitude:2.8235,longitude:-60.675833,accuracy:6},args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
try{
await x.route('https://nominatim.openstreetmap.org/**',r=>{pedidos.push(r.request().url());return rede?r.fulfill({headers:{'access-control-allow-origin':'*'},json:{address:{road:'Estrada <b>Teste</b>',city:'Boa Vista',state:'Roraima','ISO3166-2-lvl4':'BR-RR'}}}):r.abort()});
let p=x.pages()[0];p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.accept());
const pronta=()=>p.waitForFunction(()=>v.videoWidth>0&&!disparo.disabled);
const tira=async t=>{await pronta();await p.click('#disparo');await p.waitForFunction(t=>!toast.hidden&&toast.textContent===t,t,{timeout:15000});await p.evaluate(()=>toast.hidden=true)};
// O app do rebanho instalado não pode tomar o lugar da página de foto
await p.goto(O+'#mais');await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.click('text=Foto com local');await pronta();
c('título',await p.title(),'Foto com Local');c('volta visível',await p.isVisible('#volta'),true);
c('coordenada',await p.textContent('#coord'),'2.823500, -60.675833');c('erro',await p.textContent('#prec'),'Erro de até 6 m');
await p.waitForFunction(()=>onde.textContent!=='');c('endereço',await p.textContent('#onde'),'Perto de Estrada <b>Teste</b>, Boa Vista - RR');
await p.screenshot({path:T+'/1-camera.png'});await tira('Foto guardada com o local');
await p.click('#abre');await p.click('#grade button');await p.fill('#nota','Curral da sede');
await p.waitForTimeout(500);await p.waitForFunction(()=>!envia.disabled);await p.screenshot({path:T+'/2-foto.png'});
c('mapa',await p.getAttribute('#mapa','href'),'https://www.google.com/maps/search/?api=1&query=2.823500%2C-60.675833');
await p.evaluate(()=>navigator.canShare=undefined);const[d]=await Promise.all([p.waitForEvent('download'),p.click('#envia')]);await d.saveAs(T+'/foto.jpg');
c('nome do arquivo',/^foto-\d{8}-\d{6}\.jpg$/.test(d.suggestedFilename()),true);
await p.click('text=‹ Fotos');await p.screenshot({path:T+'/3-lista.png'});c('nota guardada',/^Curral da sede/.test(await p.textContent('#grade span')),true);
// Sem endereço agora: a foto guarda as coordenadas e completa depois
rede=false;await x.setGeolocation({latitude:-15.5,longitude:-47.25,accuracy:1500});await p.click('text=‹ Câmera');await p.waitForFunction(()=>/-15.5/.test(coord.textContent));
c('aviso de baixa precisão',/Localização precisa/.test(await p.textContent('#prec')),true);c('endereço antigo sumiu',await p.textContent('#onde'),'');
await x.setGeolocation({latitude:-15.5,longitude:-47.25,accuracy:8});await p.waitForFunction(()=>/8 m/.test(prec.textContent));await tira('Foto guardada com o local');
rede=true;await p.reload();await p.waitForFunction(async()=>(await todas())[0].onde==='Estrada <b>Teste</b>, Boa Vista - RR',null,{timeout:15000,polling:300});c('endereço completado depois',1,1);
// Endereço desligado: nada sai do aparelho
await p.click('#abre');await p.uncheck('#rua');await p.waitForTimeout(300);const n=pedidos.length;await x.setGeolocation({latitude:-10,longitude:-50,accuracy:5});await p.click('text=‹ Câmera');await p.waitForFunction(()=>/-10/.test(coord.textContent));await tira('Foto guardada com o local');await p.waitForTimeout(3000);c('sem pedidos com endereço desligado',pedidos.length-n,0);
// Contas (UTM conferido com pyproj)
c('utm',await p.evaluate(()=>[[2.8235,-60.675833],[-15.5,-47.25],[-33.7,-53.4],[-7.15,-34.8]].map(([lat,lon])=>{const u=GEO.utm({lat,lon});return[u.zona,+u.leste.toFixed(2),+u.norte.toFixed(2)]})),JSON.parse(fs.readFileSync(__dirname+'/utm.json')));
c('gms arredonda',await p.evaluate(()=>GEO.gms({lat:-15.99999999,lon:-47.5})),`16°00'00,0" S, 47°30'00,0" O`);
// Servidor desligado
sv.kill();await p.close();p=await x.newPage();p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.accept());await p.goto(O+'foto/');await tira('Foto guardada com o local');c('fotos sem internet',await p.evaluate(async()=>(await todas()).length),4);
// Localização bloqueada
await x.clearPermissions();await x.grantPermissions(['camera']);await p.reload();await p.waitForFunction(()=>/bloqueada/.test(coord.textContent),null,{timeout:5000});await tira('Foto guardada SEM local: o GPS não respondeu');
await p.click('#abre');await p.click('#grade button');await p.waitForFunction(()=>!envia.disabled);await p.screenshot({path:T+'/4-semlocal.png'});c('sem mapa',await p.isVisible('#mapa'),false);
await p.click('#apaga');await p.waitForFunction(()=>grade.children.length===4);c('apagou',1,1);
}finally{await x.close();sv.kill()}
c('erros na página',er,[]);console.log('Imagens em',T);process.exit(ruim?1:0)})().catch(e=>{console.error(e);process.exit(1)});
