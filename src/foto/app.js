const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem('foto:'+k);localStorage.setItem('foto:'+k,v)}catch{return null}};
let tt;function aviso(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,3500)}
const quando=q=>{const d=new Date(q),m=-d.getTimezoneOffset(),h=Math.abs(m)/60;return d.toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}).replace(',','')+` (GMT${m<0?'−':'+'}${String(h).replace('.',',')})`};
const inteiro=n=>Math.round(n).toLocaleString('pt-BR');

/* ---- fotos no aparelho: 'f' tem os dados e a miniatura, 'b' a imagem sem o carimbo ---- */
const banco=new Promise((ok,no)=>{const r=indexedDB.open('foto-local',1);r.onupgradeneeded=()=>{r.result.createObjectStore('f',{keyPath:'id'});r.result.createObjectStore('b')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(modo,f)=>{const d=await banco;return new Promise((ok,no)=>{const t=d.transaction(['f','b'],modo),r=f(t.objectStore('f'),t.objectStore('b'));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error)})};
const todas=async()=>(await tx('readonly',f=>f.getAll())).sort((a,b)=>b.q-a.q);
/* Relê antes de gravar: o endereço pode chegar enquanto a pessoa escreve a observação */
const altera=(id,m)=>tx('readwrite',f=>{const r=f.get(id);r.onsuccess=()=>{if(r.result)f.put({...r.result,...m})}});

/* ---- GPS ---- */
let pos=null,erroG=null,vigia=null;
const dePos=g=>({lat:g.coords.latitude,lon:g.coords.longitude,prec:g.coords.accuracy,alt:g.coords.altitude,q:Date.now()});
const optG={enableHighAccuracy:true,maximumAge:0,timeout:20000};
function ligaG(){
  if(!navigator.geolocation){erroG={code:2};return pintaG()}
  if(vigia!==null)navigator.geolocation.clearWatch(vigia);
  vigia=navigator.geolocation.watchPosition(g=>{pos=dePos(g);erroG=null;pintaG();buscaOnde()},e=>{erroG=e;if(e.code===1)pos=null;pintaG()},optG);
}
function pintaG(){
  const c=$('coord'),p=$('prec');
  if(!pos){
    c.textContent=erroG?.code===1?'Localização bloqueada':erroG?'Sem sinal de GPS':'Procurando o GPS…';p.className=erroG?'r':'';
    p.textContent=erroG?.code===1?'Libere a localização para este app nos ajustes do celular e abra de novo.':erroG?'Vá para um lugar aberto. A foto sai sem local enquanto isso.':'';$('onde').textContent='';return}
  c.textContent=GEO.dec(pos);const m=pos.prec;
  p.className=m<=10?'g':m<=30?'y':'r';
  p.textContent=`Erro de até ${inteiro(Math.max(1,m))} m`+(m>500?'. Ligue a "Localização precisa" nos ajustes do celular.':m>30?'. Espere um pouco para melhorar.':'');
  $('onde').textContent=ondeDe(pos)?'Perto de '+ondeDe(pos):'';
}
/* Na hora da foto: usa a leitura recente ou pede outra. Mais de 2 minutos sem GPS = sem local */
function posAgora(){
  if(pos&&Date.now()-pos.q<10000)return Promise.resolve({...pos});
  if(erroG?.code===1||!navigator.geolocation)return Promise.resolve(null);
  return new Promise(ok=>navigator.geolocation.getCurrentPosition(g=>{pos=dePos(g);erroG=null;pintaG();ok({...pos})},()=>ok(pos&&Date.now()-pos.q<120000?{...pos}:null),{...optG,timeout:8000}));
}

/* ---- endereço (OpenStreetMap, no máximo um pedido a cada 2 s) ---- */
let onde=null,ultimo=0,buscando=false;
const comRua=()=>ls('rua')!=='0';
const ondeDe=p=>comRua()&&onde&&GEO.metros(onde.p,p)<30?onde.t:null;
async function endereco(p){
  ultimo=Date.now();
  const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=pt-BR&lat=${p.lat.toFixed(6)}&lon=${p.lon.toFixed(6)}`,{signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error(r.status);
  const a=(await r.json()).address;if(!a)return'';
  const uf=a['ISO3166-2-lvl4']?.startsWith('BR-')?a['ISO3166-2-lvl4'].slice(3):a.state;
  const cid=a.city||a.town||a.municipality||a.village||a.county;
  return[[a.road,a.house_number].filter(Boolean).join(', '),a.farm||a.isolated_dwelling||a.hamlet||a.suburb||a.neighbourhood||(a.village!==cid?a.village:''),[cid,uf].filter(Boolean).join(' - ')].filter(Boolean).join(', ');
}
async function buscaOnde(){
  if(!comRua()||!navigator.onLine||buscando||!pos||ondeDe(pos)!==null||Date.now()-ultimo<2000||pos.prec>500)return;
  buscando=true;const p={...pos};
  try{onde={p,t:await endereco(p)};pintaG()}catch{ultimo=Date.now()+15000}finally{buscando=false}
}
/* Fotos tiradas sem internet ganham o endereço depois */
let completando=false;
async function completa(){
  if(completando||!comRua()||!navigator.onLine)return;completando=true;
  try{for(const f of await todas())if(f.p&&f.onde==null&&f.p.prec<=500){
    await new Promise(r=>setTimeout(r,2000));if(!comRua())break;
    const t=await endereco(f.p);await altera(f.id,{onde:t});if(atual?.id===f.id){atual.onde=t;await mostra()}
  }}catch{}finally{completando=false}
}

/* ---- câmera ---- */
let fluxo=null,abrindo=false;
async function ligaC(){
  if(abrindo||fluxo?.active)return;abrindo=true;$('semcam').hidden=true;
  try{
    fluxo=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:3840},height:{ideal:2160}}});
    if(document.hidden||$('cam').hidden)return desligaC();
    fluxo.getVideoTracks()[0].onended=()=>{desligaC();if(!document.hidden&&!$('cam').hidden)ligaC()};
    $('v').srcObject=fluxo;await $('v').play().catch(()=>{});
  }catch(e){desligaC();$('motivo').textContent=e.name==='NotAllowedError'?'A câmera está bloqueada. Libere nos ajustes do celular ou use a câmera normal.':'Não consegui abrir a câmera aqui.';$('semcam').hidden=false}
  finally{abrindo=false;$('disparo').disabled=!fluxo}
}
function desligaC(){fluxo?.getTracks().forEach(t=>t.stop());fluxo=null;$('v').srcObject=null}
const tela=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const jpg=(c,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('imagem')),'image/jpeg',q));
function reduz(img,w,h,max){const k=Math.min(1,max/Math.max(w,h)),c=tela(Math.round(w*k),Math.round(h*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c}

async function guarda(c,q,p){
  const id=q.toString(36)+Math.random().toString(36).slice(2,6),f={id,q,p,onde:p?ondeDe(p):null,nota:'',mini:reduz(c,c.width,c.height,360).toDataURL('image/jpeg',.75)},b=await jpg(c,.95);
  await tx('readwrite',(F,B)=>{F.put(f);B.put(b,id)});
  capa(f);aviso(p?'Foto guardada com o local':'Foto guardada SEM local: o GPS não respondeu');
  navigator.storage?.persist?.().catch(()=>{});completa();
}
let ocupado=false;
async function captura(f){
  if(ocupado)return;ocupado=true;$('disparo').disabled=true;
  try{await f()}catch(e){aviso(e?.name==='QuotaExceededError'?'Sem espaço no celular. Apague fotos antigas.':'Não consegui guardar a foto. Tente de novo.')}
  finally{ocupado=false;$('disparo').disabled=!fluxo}
}
$('disparo').onclick=()=>{const v=$('v');if(!fluxo||!v.videoWidth)return aviso('A câmera ainda está abrindo');captura(async()=>{
  const c=reduz(v,v.videoWidth,v.videoHeight,4000),q=Date.now();
  $('flash').classList.remove('on');void $('flash').offsetWidth;$('flash').classList.add('on');
  await guarda(c,q,await posAgora());
})};
$('nativa').onclick=()=>$('arq').click();
$('arq').onchange=e=>{const a=e.target.files[0];e.target.value='';if(a)captura(async()=>{
  const i=new Image();i.src=URL.createObjectURL(a);
  try{await i.decode();const q=a.lastModified||Date.now(),nova=Date.now()-q<300000; // foto antiga escolhida da galeria não recebe o local de agora
    await guarda(reduz(i,i.naturalWidth,i.naturalHeight,4000),q,nova?await posAgora():null)}finally{URL.revokeObjectURL(i.src)}
})};
$('tenta').onclick=ligaC;

/* ---- carimbo ---- */
function quebra(g,t,w){const r=[];let l='';for(const p of t.split(/\s+/)){const x=l?l+' '+p:p;if(l&&g.measureText(x).width>w){r.push(l);l=p}else l=x}if(l)r.push(l);return r}
async function carimba(f){
  const b=await tx('readonly',(F,B)=>B.get(f.id)),i=new Image();i.src=URL.createObjectURL(b);
  try{
    await Promise.all([i.decode(),...['500 20px Barlow','700 20px Barlow','700 20px "Barlow Condensed"'].map(x=>document.fonts.load(x).catch(()=>{}))]);
    const w=i.naturalWidth,h=i.naturalHeight,c=tela(w,h),g=c.getContext('2d'),u=Math.min(w,h*1.1)/100,m=3*u;g.drawImage(i,0,0);
    const ls=[],poe=(t,tam,fonte,cor='#fff')=>{g.font=`${fonte.replace('$',(tam*u).toFixed(1)+'px')}`;for(const l of quebra(g,t,w-2*m-1.5*u))ls.push({l,a:tam*u*1.28,font:g.font,cor})};
    const N='500 $ Barlow,sans-serif',F='700 $ Barlow,sans-serif';
    if(f.nota)poe(f.nota,4.4,F);
    if(f.p){
      poe(GEO.dec(f.p),7,'700 $ "Barlow Condensed",sans-serif','#ffd21f');
      if(f.onde)poe('Perto de '+f.onde,3.6,F);
      poe([GEO.gms(f.p),GEO.txUtm(f.p)].filter(Boolean).join(' · '),3.3,N);
      poe(`Erro de até ${inteiro(Math.max(1,f.p.prec))} m`+(f.p.alt!=null?` · Altitude aprox. ${inteiro(f.p.alt)} m`:'')+' · '+quando(f.q)+(f.onde?' · Endereço: © OpenStreetMap':''),3.3,N);
    }else{poe('Local não registrado: sem GPS',5,F,'#ff9a84');poe(quando(f.q),3.3,N)}
    const alt=ls.reduce((s,l)=>s+l.a,0)+2*m*.6;let y=h-alt;
    g.fillStyle='rgba(10,14,9,.68)';g.fillRect(0,y,w,alt);g.fillStyle='#ffd21f';g.fillRect(0,y,1.2*u,alt);
    y+=m*.6;g.textBaseline='middle';for(const l of ls){g.font=l.font;g.fillStyle=l.cor;g.fillText(l.l,m+1.2*u,y+l.a/2);y+=l.a}
    const d=new Date(f.q),z=n=>String(n).padStart(2,'0');
    return new File([GEO.comExif(await jpg(c,.92),f.q,f.p)],`foto-${d.getFullYear()}${z(d.getMonth()+1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`,{type:'image/jpeg'});
  }finally{URL.revokeObjectURL(i.src)}
}

/* ---- telas ---- */
let atual=null,arquivo=null,vez=0;
const capa=f=>{const b=$('abre');b.textContent='Fotos';if(f){const i=new Image();i.src=f.mini;i.alt='';b.replaceChildren(i)}};
async function lista(){
  const fs=await todas();$('vazia').hidden=!!fs.length;capa(fs[0]);
  $('grade').replaceChildren(...fs.map(f=>{const b=document.createElement('button'),i=new Image(),s=document.createElement('span');i.src=f.mini;i.alt='';s.textContent=(f.nota||f.onde||(f.p?GEO.dec(f.p):'Sem local'))+' · '+new Date(f.q).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});b.append(i,s);b.onclick=()=>{atual=f;location.hash='foto'};return b}));
}
/* O arquivo fica pronto antes do toque: o iPhone só abre o compartilhar logo após o toque */
async function mostra(){
  const f=atual,n=++vez;arquivo=null;$('envia').disabled=true;
  try{const a=await carimba(f);if(n!==vez)return;arquivo=a;URL.revokeObjectURL($('grande').src);$('grande').src=URL.createObjectURL(a);$('envia').disabled=false}catch{if(n===vez)aviso('Não consegui abrir esta foto')}
}
function rota(){
  let t={'#fotos':'lista','#foto':'uma'}[location.hash]||'cam';if(t==='uma'&&!atual)t='lista';
  for(const s of['cam','lista','uma'])$(s).hidden=s!==t;scrollTo(0,0);
  if(t==='cam'){ligaC();ligaG()}else{desligaC();if(vigia!==null){navigator.geolocation.clearWatch(vigia);vigia=null}}
  if(t!=='uma'){atual=null;vez++}
  if(t==='lista')lista();
  if(t==='uma'){$('grande').removeAttribute('src');$('nota').value=atual.nota;$('mapa').hidden=$('copia').hidden=!atual.p;if(atual.p)$('mapa').href=`https://www.google.com/maps/search/?api=1&query=${atual.p.lat.toFixed(6)}%2C${atual.p.lon.toFixed(6)}`;mostra()}
}
const ir=t=>location.hash={cam:'camera',lista:'fotos'}[t];
document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>ir(b.dataset.ir));
$('abre').onclick=()=>ir('lista');
let nt;$('nota').oninput=()=>{const f=atual;f.nota=$('nota').value.trim();altera(f.id,{nota:f.nota}).catch(()=>aviso('Não consegui guardar a observação'));$('envia').disabled=true;clearTimeout(nt);nt=setTimeout(()=>atual===f&&mostra(),400)};
$('envia').onclick=async()=>{
  const a=arquivo;if(!a)return;
  if(navigator.canShare?.({files:[a]}))try{return await navigator.share({files:[a]})}catch(e){if(e.name==='AbortError')return}
  const l=document.createElement('a');l.href=URL.createObjectURL(a);l.download=a.name;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(l.href),60000);aviso('Foto salva nos downloads');
};
$('copia').onclick=()=>navigator.clipboard.writeText(GEO.dec(atual.p)).then(()=>aviso('Coordenadas copiadas'),()=>aviso(GEO.dec(atual.p)));
$('apaga').onclick=async()=>{if(!confirm('Apagar esta foto do app? Não dá para desfazer.'))return;const id=atual.id;clearTimeout(nt);await tx('readwrite',(f,b)=>{f.delete(id);b.delete(id)});ir('lista')};
$('rua').checked=comRua();$('rua').onchange=e=>{ls('rua',e.target.checked?'1':'0');if(e.target.checked)completa()};
addEventListener('hashchange',rota);addEventListener('online',()=>{ultimo=0;buscaOnde();completa()});
document.addEventListener('visibilitychange',()=>{if($('cam').hidden)return;if(document.hidden){desligaC();if(vigia!==null){navigator.geolocation.clearWatch(vigia);vigia=null}}else{ligaC();ligaG()}});
if(new URLSearchParams(location.search).has('rebanho'))$('volta').hidden=false;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
todas().then(f=>capa(f[0])).catch(()=>aviso('Este navegador não deixa guardar fotos. Saia do modo anônimo.'));
rota();completa();
