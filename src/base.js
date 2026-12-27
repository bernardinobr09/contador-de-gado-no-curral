/* Versão instalada: troca o banco do Claude pelo IndexedDB do aparelho */
window.LOCAL=true;
(()=>{
const abre=new Promise((ok,no)=>{const r=indexedDB.open('rebanho',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const grava=async(k,v)=>{const d=await abre;return new Promise((ok,no)=>{const t=d.transaction('d','readwrite'),s=t.objectStore('d');v===null?s.delete(k):s.put(v,k);t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no({code:t.error?.name==='QuotaExceededError'?'quota_exceeded':'unavailable'})})};
const le=async c=>{const d=await abre;return new Promise((ok,no)=>{const s=d.transaction('d').objectStore('d'),f=IDBKeyRange.bound(c+'/',c+'0',false,true),a=s.getAllKeys(f),b=s.getAll(f);b.onsuccess=()=>ok(a.result.map((k,i)=>({id:k.slice(c.length+1),data:()=>b.result[i]})));b.onerror=()=>no(b.error)})};
const db={collection:c=>({doc:i=>({set:v=>grava(c+'/'+i,v),delete:()=>grava(c+'/'+i,null)}),onSnapshot:(f,e)=>{le(c).then(docs=>f({docs,empty:!docs.length,metadata:{fromCache:false}}),e)}})};
const downloads={async save({filename,data}){
  const f=new File([data],filename,{type:filename.endsWith('.csv')?'text/csv':'application/json'});
  if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return{status:'saved'}}catch(e){if(e.name==='AbortError')throw{code:'declined'}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);return{status:'saved'}}};
window.claude={use:async n=>n==='db'?(await abre,db):n==='downloads'?downloads:null};
navigator.storage?.persist?.().catch(()=>{});
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,inst=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
const pronto=t=>{const e=document.getElementById('off');if(e)e.textContent=t};
if(navigator.serviceWorker?.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{const b=document.createElement('div');b.className='al';b.style.margin='8px 16px';b.innerHTML='<div>Versão nova pronta.</div><button>Atualizar</button>';b.querySelector('button').onclick=()=>location.reload();document.getElementById('top').after(b)},{once:true});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>pronto('Pronto para usar sem internet.')).catch(()=>pronto('Ainda não baixou tudo. Abra de novo com sinal.'));
/* No Safari os dados ficam separados do ícone: não deixa lançar antes de instalar */
if(ios&&!inst){const g=document.createElement('div');g.style.cssText='position:fixed;inset:0;z-index:99;background:var(--bg);padding:max(28px,env(safe-area-inset-top)) 22px 28px;overflow:auto;font-size:18px';
g.innerHTML='<img src="icon-180.png" width="96" height="96" alt="" style="border-radius:22px"><h1 style="margin:16px 0 8px">Instale no seu iPhone</h1><p>Faça uma vez, com sinal. Depois o app abre sem internet.</p><ol style="padding-left:22px;line-height:1.7"><li>No Safari, toque em <b>Compartilhar</b> (quadrado com seta para cima).</li><li>Toque em <b>Adicionar à Tela de Início</b> e depois em <b>Adicionar</b>.</li><li>Ainda com sinal, abra pelo ícone do boi e espere aparecer <b>Pronto para usar sem internet</b>.</li></ol><p>Use sempre pelo ícone. É nele que os dados ficam.</p>';document.body.append(g)}
else if(!localStorage.getItem('reb:visto')){const b=document.createElement('div');b.className='al';b.style.cssText='margin:8px 16px';b.innerHTML='<div id="off" role="status">Baixando para usar sem internet. Fique com sinal…</div><button>OK</button>';b.querySelector('button').onclick=()=>{try{localStorage.setItem('reb:visto','1')}catch{}b.remove()};document.getElementById('top').after(b)}
})();
