/* Contas puras: formatos de coordenada e dados de GPS dentro do JPEG */
const GEO=(()=>{
const dec=p=>p.lat.toFixed(6)+', '+p.lon.toFixed(6);

function gms1(v,pos,neg){
  let s=Math.round(Math.abs(v)*36000); // décimos de segundo, para nunca aparecer 60"
  const g=Math.floor(s/36000);s-=g*36000;const m=Math.floor(s/600);s-=m*600;
  return `${g}°${String(m).padStart(2,'0')}'${(s/10).toFixed(1).padStart(4,'0').replace('.',',')}" ${v<0?neg:pos}`;
}
const gms=p=>gms1(p.lat,'N','S')+', '+gms1(p.lon,'L','O');

/* UTM no elipsoide WGS84 (diferença para SIRGAS 2000 é menor que o erro do GPS do celular) */
function utm({lat,lon}){
  if(Math.abs(lat)>80)return null;
  const a=6378137,f=1/298.257223563,e2=f*(2-f),ep=e2/(1-e2),k0=.9996,r=Math.PI/180;
  const zona=Math.min(60,Math.floor((lon+180)/6)+1),fi=lat*r,s=Math.sin(fi),c=Math.cos(fi),t=Math.tan(fi)**2;
  const n=a/Math.sqrt(1-e2*s*s),C=ep*c*c,A=c*(lon-(zona*6-183))*r;
  const M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*fi-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*fi)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*fi)-35*e2**3/3072*Math.sin(6*fi));
  const leste=k0*n*(A+(1-t+C)*A**3/6+(5-18*t+t*t+72*C-58*ep)*A**5/120)+500000;
  const norte=k0*(M+n*Math.tan(fi)*(A*A/2+(5-t+9*C+4*C*C)*A**4/24+(61-58*t+t*t+600*C-330*ep)*A**6/720))+(lat<0?1e7:0);
  return{zona,sul:lat<0,leste,norte};
}
const txUtm=p=>{const u=utm(p);return u?`UTM ${u.zona}${u.sul?'S':'N'} E ${Math.round(u.leste)} m, N ${Math.round(u.norte)} m`:''};

function metros(a,b){const r=Math.PI/180,x=(b.lon-a.lon)*r*Math.cos((a.lat+b.lat)/2*r),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371000}

/* EXIF: o canvas não grava, então o bloco é montado aqui e posto logo após o início do JPEG */
const p2=n=>String(n).padStart(2,'0');
function exif(q,p){
  const d=new Date(q),fz=-d.getTimezoneOffset(),loc=`${d.getFullYear()}:${p2(d.getMonth()+1)}:${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
  const T=(tag,s)=>({tag,t:2,n:s.length+1,b:[...s].map(c=>c.charCodeAt(0)).concat(0)}),u32=v=>[v>>>24&255,v>>>16&255,v>>>8&255,v&255];
  const Q=(tag,l)=>({tag,t:5,n:l.length,b:l.flatMap(([a,b])=>[...u32(a),...u32(b)])}),B=(tag,l)=>({tag,t:1,n:l.length,b:l}),P=tag=>({tag,t:4,n:1,b:u32(0)});
  const ang=v=>{let s=Math.round(Math.abs(v)*36e6);const g=Math.floor(s/36e6);s-=g*36e6;const m=Math.floor(s/6e5);s-=m*6e5;return[[g,1],[m,1],[s,1e4]]};
  const i0=[T(0x132,loc),P(0x8769)],ie=[T(0x9003,loc),T(0x9011,`${fz<0?'-':'+'}${p2(Math.floor(Math.abs(fz)/60))}:${p2(Math.abs(fz)%60)}`)];let ig=null;
  if(p){
    const g=new Date(p.q);
    ig=[B(0,[2,3,0,0]),T(1,p.lat<0?'S':'N'),Q(2,ang(p.lat)),T(3,p.lon<0?'W':'E'),Q(4,ang(p.lon))];
    if(p.alt!=null)ig.push(B(5,[p.alt<0?1:0]),Q(6,[[Math.round(Math.abs(p.alt)*100),100]]));
    ig.push(Q(7,[[g.getUTCHours(),1],[g.getUTCMinutes(),1],[g.getUTCSeconds(),1]]),T(0x12,'WGS-84'),T(0x1d,`${g.getUTCFullYear()}:${p2(g.getUTCMonth()+1)}:${p2(g.getUTCDate())}`),Q(0x1f,[[Math.round(p.prec*100),100]]));
    i0.push(P(0x8825));
  }
  const tam=i=>2+i.length*12+4+i.reduce((s,e)=>s+(e.b.length>4?e.b.length+e.b.length%2:0),0);
  const oe=8+tam(i0),og=oe+tam(ie);i0[1].b=u32(oe);if(ig)i0[2].b=u32(og);
  const ifd=(i,o)=>{const c=[i.length>>8,i.length&255],x=[];let y=o+2+i.length*12+4;
    for(const e of i){c.push(e.tag>>8,e.tag&255,0,e.t,...u32(e.n));if(e.b.length>4){c.push(...u32(y+x.length));x.push(...e.b);if(e.b.length%2)x.push(0)}else c.push(...e.b,...Array(4-e.b.length).fill(0))}
    return[...c,0,0,0,0,...x]};
  const tiff=[0x4d,0x4d,0,42,0,0,0,8,...ifd(i0,8),...ifd(ie,oe),...(ig?ifd(ig,og):[])],n=tiff.length+8;
  return new Uint8Array([0xff,0xe1,n>>8,n&255,0x45,0x78,0x69,0x66,0,0,...tiff]);
}
const comExif=(jpg,q,p)=>new Blob([jpg.slice(0,2),exif(q,p),jpg.slice(2)],{type:'image/jpeg'});
return{dec,gms,utm,txUtm,metros,comExif};
})();
