const {chromium,webkit}=require('playwright'),{spawn}=require('child_process'),fs=require('fs');const T=require('fs').mkdtempSync(require('os').tmpdir()+'/reb-'),O='http://localhost:8123/x/';
(async()=>{fs.rmSync(T+'/prof',{recursive:true,force:true});fs.rmSync(T+'/www',{recursive:true,force:true});fs.mkdirSync(T+'/www');fs.symlinkSync(require('path').join(__dirname,'../dist/offline'),T+'/www/x');
const sv=spawn('python3',['-m','http.server','8123','--directory',T+'/www'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,900));
const er=[],c=(n,a,b)=>console.log(String(a)===String(b)?'ok ':'FALHA',n,a);const op=async()=>{const x=await chromium.launchPersistentContext(T+'/prof',{viewport:{width:390,height:844}});const p=x.pages()[0];p.on('pageerror',e=>er.push(e.message));return[x,p]};
let[x,p]=await op();try{await p.goto(O);await p.waitForFunction(()=>/Pronto/.test(document.getElementById('off')?.textContent),null,{timeout:8000});c('baixado',1,1);await p.screenshot({path:T+'/o1.png'});
await p.click('button:has-text("OK")');await p.click('main [data-f=fazenda]');await p.fill('#f-nome','Fazenda A');await p.click('#fok');await p.waitForTimeout(200);
await x.close();sv.kill();await new Promise(r=>setTimeout(r,300));
[x,p]=await op();await p.goto(O);await p.waitForTimeout(500);c('servidor desligado, abriu',await p.locator('.hero').count(),1);c('fazenda ficou',await p.locator('#ffaz option').count(),2);
c('fonte',await p.evaluate(()=>document.fonts.load('700 20px "Barlow Condensed"').then(f=>f.length)),1);
await p.goto(O+'#contar');await p.waitForTimeout(150);for(let i=0;i<4;i++)await p.click('[data-ct=geral]');await p.click('[data-a=ctSalva]');await p.click('#fok');await p.waitForTimeout(80);await p.click('#fok');await p.waitForTimeout(250);
await p.goto(O+'#curral');await p.waitForTimeout(100);await p.click('[data-tipo=pesagem]');await p.click('#fok');await p.waitForTimeout(150);
const t0=Date.now();await p.evaluate(()=>{const f=document.getElementById('fc');for(let i=0;i<400;i++){cb.value='B'+i;cp.value=200+i%90;f.requestSubmit()}});await p.waitForTimeout(700);console.log('400 pesagens ms',Date.now()-t0,await p.textContent('#sync'));
await x.close();[x,p]=await op();await p.goto(O);await p.waitForTimeout(500);c('total apos fechar',await p.textContent('.hero text >> nth=0'),4);console.log(await p.locator('.al').allTextContents());
await p.goto(O+'#curral');await p.waitForTimeout(150);c('pesagens ficaram',/400 cab/.test(await p.textContent('#m')),true);
await p.goto(O+'#mais');await p.waitForTimeout(100);c('sem Perguntar',await p.locator('text=Perguntar').count(),0);
await p.goto(O+'#ajustes');await p.waitForTimeout(100);await p.evaluate(()=>navigator.canShare=undefined);const[d]=await Promise.all([p.waitForEvent('download'),p.click('[data-t=backup]')]);await d.saveAs(T+'/bk.json');
await p.goto(O+'#hoje');await p.waitForTimeout(150);c('aviso backup some',/backup/.test(await p.textContent('#m')),false);
await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('rebanho');q.onsuccess=()=>{const t=q.result.transaction('d','readwrite');t.objectStore('d').clear();t.oncomplete=r}}));await p.goto(O+'#ajustes');await p.reload();await p.waitForTimeout(300);await p.setInputFiles('#rb',T+'/bk.json');await p.waitForTimeout(400);await p.reload();await p.goto(O+'#hoje');await p.waitForTimeout(400);c('restaurou',await p.textContent('.hero text >> nth=0'),4);
}finally{await x.close();sv.kill()}
const s2=spawn('python3',['-m','http.server','8123','--directory',T+'/www'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,700));const b=await chromium.launch(),q=await b.newPage({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605 Safari/604'});await q.goto(O);await q.waitForTimeout(400);await q.screenshot({path:T+'/o2.png'});await b.close();s2.kill();console.log('ERROS',er)})().catch(e=>{console.error(e);process.exit(1)})
