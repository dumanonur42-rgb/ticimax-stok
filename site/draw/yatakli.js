/* Yataklı rulman (UCP, UCF, UCFL, UCFC, UCT, KFL, KP ...) ölçülü teknik çizim modülü.
   Ekrana yazılan her sayı ürünün sayfasından (ctx.specs / ctx.onyazi) ya da ürünün kendi
   fotoğrafındaki ölçü tablosundan okunup site/draw/data/yatakli.json'a yazılmış değerden (ctx.data) gelir.
   Gerekli ölçü yoksa draw() null döner. */
(function(){
var C='#16203a',VW=460,VH=250,ID,DIM,HA1,HA2;
function r1(v){return Math.round(v*10)/10}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function norm(s){return String(s||'').replace(/[ıİi]/g,'I').replace(/[şŞ]/g,'S').replace(/[ğĞ]/g,'G').replace(/[üÜ]/g,'U').replace(/[öÖ]/g,'O').replace(/[çÇ]/g,'C').toUpperCase()}
var SER='UCPX|UCFX|UCTX|UCFCX|UCPA|UCPH|UCFL|UCFC|UCC|UCFA|UCFB|UCHA|UCFS|UCP|UCF|UCT|UKFL|UKFC|UKP|UKF|UKT|SSKFL|SSKP|KFL|KP|SNH|SNL|SN|USFD|PSFT|PSF|MCS|SBPFL|SBPFT|SBPF|SBPP|PFL|PP|UC|UK';
var SRE=new RegExp('(?:^|[^A-Z])('+SER+')\\s*-?\\s*(\\d{2,4})(?![0-9])');
function sv(list,re){for(var i=0;i<(list||[]).length;i++)if(re.test(norm(list[i].l)))return list[i].v;return null}
function spec(ctx,re){return sv(ctx.specs,re)||sv(ctx.onyazi,re)}
function series(ctx){
  var s=spec(ctx,/^SERI$/),n=spec(ctx,/^NUMARA$/);
  if(s){s=norm(s).replace(/[^A-Z]/g,'');if(new RegExp('^('+SER+')$').test(s)&&n&&/^\d{2,4}$/.test(String(n).trim()))return {s:s,n:String(n).trim()}}
  var m=SRE.exec(norm(ctx.title))||SRE.exec(norm(ctx.path).replace(/[-_\/]/g,' '));
  return m?{s:m[1],n:m[2]}:null;
}
function isFam(ctx){
  var t=norm(ctx.title),cr=norm((ctx.crumbs||[]).join(' | ')),dd=(ctx&&ctx.data)||{};
  if(dd.C>0&&!(dd.H>0)&&!(dd.L>0))return false;
  if(/V[ -]?YATAK|MANYETIK|LINEER|KAPLIN|KECE|KONIK|IGNELI|EKSENEL|ZINCIR|BURC|SEGMAN|MANSON|INSERTI|\bEGF\d/.test(t))return false;
  return /YATAKLI RULMAN|RULMAN YATAG/.test(t+' | '+cr);
}
var TIP={UCC:'cart',CART:'cart',HANG:'hang',PFL:'pfl',FB:'fb',KF:'fsq',UCP:'pil',KP:'pil',SSKP:'pil',UCPA:'pil',UCPH:'pil',UKP:'pil',UCF:'fsq',UCFS:'fsq',UKF:'fsq',UCFL:'fov',KFL:'fov',SSKFL:'fov',UKFL:'fov',UCFC:'frd',UKFC:'frd',UCT:'tak',UKT:'tak',PSFTX:'psftx',MSTS:'msts',SBPFL:'pfl',SBPFT:'pfl',SBPF:'pfl',SBPP:'pil'};
/* her alt tip için gerekli ölçüler (yoksa çizim yok) */
var REQ={CART:['d','L','A','B'],HANG:['d','L','H','H1','A','B'],FB:['d','H','W','J','V','V1','A','B'],PFL:['d','H','J','A','B'],PSFTX:['d','L','J','V','W','U','A','N','N1','B1'],MSTS:['D','H','L','J','A','N'],KF:['d','L','J'],UCP:['d','H','H2','L','J','A','N','B'],UCPA:['d','H','H2','L','J','A','B'],UCPH:['d','H','H2','L','J','A','B'],KP:['d','H','L','J'],UCF:['d','L','J','A','B'],UCFS:['d','L','J','H3','B'],UCFL:['d','H','L','J','A','B'],KFL:['d','H','J','L'],UCFC:['d','L','J','H3','B'],UCT:['d','A','H','H2','L','L1','N','B']};
var LBL={
 KF:{d:'Mil Çapı (d)',L:'Flanş Kenarı (L)',J:'Cıvata Aralığı (J)'},
 UCP:{d:'Mil Çapı (d)',H:'Merkez Yüksekliği (H)',H2:'Toplam Yükseklik (H2)',L:'Taban Uzunluğu (L)',J:'Cıvata Aralığı (J)',A:'Taban Genişliği (A)',N:'Cıvata Deliği (N)',B:'İç Bilezik Genişliği (B)',S:'Vida - Bilezik Ucu (S)'},
 KP:{d:'Mil Çapı (d)',H:'Merkez Yüksekliği (H)',H2:'Toplam Yükseklik (H2)',L:'Taban Uzunluğu (L)',J:'Cıvata Aralığı (J)'},
 UCF:{d:'Mil Çapı (d)',L:'Flanş Kenarı (L)',J:'Cıvata Aralığı (J)',A:'Gövde Genişliği (A)',B:'İç Bilezik Genişliği (B)',M:'Cıvata',S:'Vida - Bilezik Ucu (S)'},
 UCFL:{d:'Mil Çapı (d)',H:'Flanş Boyu (H)',L:'Flanş Genişliği (L)',J:'Cıvata Aralığı (J)',A:'Gövde Genişliği (A)',B:'İç Bilezik Genişliği (B)',M:'Cıvata',S:'Vida - Bilezik Ucu (S)'},
 KFL:{d:'Mil Çapı (d)',H:'Flanş Boyu (H)',L:'Flanş Genişliği (L)',J:'Cıvata Aralığı (J)',M:'Cıvata'},
 UCFC:{d:'Mil Çapı (d)',L:'Flanş Dış Çapı (L)',J:'Cıvata Dairesi (J)',H3:'Pilot Çapı (H3)',B:'İç Bilezik Genişliği (B)',M:'Cıvata',S:'Vida - Bilezik Ucu (S)'},
 UCT:{d:'Mil Çapı (d)',H:'Gövde Yüksekliği (H)',L:'Toplam Uzunluk (L)',L1:'Kızak Ucu - Merkez (L1)',H2:'Kızak Yüksekliği (H2)',N:'Gergi Deliği (N)',A:'Gövde Genişliği (A)',B:'İç Bilezik Genişliği (B)',S:'Vida - Bilezik Ucu (S)'},
 CART:{d:'Mil Çapı (d)',L:'Kartuş Dış Çapı (L)',A:'Gövde Genişliği (A)',A1:'Omuz Genişliği (A1)',A2:'Toplam Genişlik (A2)',B:'İç Bilezik Genişliği (B)',S:'Vida - Bilezik Ucu (S)'},
 HANG:{d:'Mil Çapı (d)',L:'Gövde Dış Çapı (L)',H:'Toplam Yükseklik (H)',H1:'Merkez - Üst (H1)',A:'Gövde Genişliği (A)',A1:'Flanş Genişliği (A1)',B:'İç Bilezik Genişliği (B)',S:'Vida - Bilezik Ucu (S)'},
 FB:{d:'Mil Çapı (d)',H:'Toplam Yükseklik (H)',W:'Gövde Genişliği (W)',J:'Üst Bağlantı Delikleri Arası (J)',V:'Rulman Merkezi - Üst Delik (V)',V1:'Üst - Alt Delik Mesafesi (V1)',N:'Bağlantı Deliği (N)',A:'Toplam Derinlik (A)',A1:'Gövde Derinliği (A1)',B:'İç Bilezik Genişliği (B)',S:'Vida - Bilezik Ucu (S)'},
 PFL:{d:'Mil Çapı (d)',H:'Flanş Ölçüsü (H)',H2:'Minimum Gövde Açıklığı (H2)',J:'Delik Bölüm Dairesi (J)',N:'Bağlantı Deliği (N)',A:'Toplam Derinlik (A)',A1:'Sac Kalınlığı (A1)',B:'İç Bilezik Genişliği (B)',S:'Vida - Bilezik Ucu (S)'},
 MSTS:{D:'Rulman Yuva Çapı (D)',H:'Flanş Boyu (H)',L:'Flanş Genişliği (L)',J:'Bağlantı Delikleri Arası (J)',N:'Bağlantı Deliği (N)',A:'Kavis Derinliği (A)',A1:'Sac Kalınlığı (A1)'},
 PSFTX:{d:'Mil Çapı (d)',L:'Toplam Uzunluk (L)',J:'Bağlantı Delikleri Arası (J)',V:'Omuz Çapı (V)',W:'Gövde Genişliği (W)',U:'Toplam Ünite Derinliği (U)',A:'Gövde Derinliği (A)',A1:'Flanş Kalınlığı (A1)',N:'Bağlantı Deliği (N)',N1:'Ayar Yuvası Uzunluğu (N1)',N2:'Ayar Yuvası Genişliği (N2)',B1:'Kilit Bilezikli Toplam Genişlik (B1)'}
};
LBL.UCPA=LBL.UCP;LBL.UCPH=LBL.UCP;LBL.SBPP=LBL.UCP;LBL.SBPFL=LBL.PFL;LBL.SBPFT=LBL.PFL;LBL.SBPF=LBL.PFL;LBL.UCFS=Object.assign({},LBL.UCF,{H3:'Pilot Çapı (H3)'});
/* seri kodu tanınmayan RHP yatakları: ölçüler ürün açıklamasındaki katalog tablosunda harfle yazılı (L, H, J, H2, A1);
   harflerin anlamı tipe göre değişir, tip ürün adından okunur */
var PG=[[/PILLOW BLOCK YATAKLI RULMAN/,'KP'],[/IKI DELIKLI FLANSLI YATAKLI RULMAN/,'KFL'],[/DORT DELIKLI FLANSLI YATAKLI RULMAN/,'KF']];
var PK={KP:{H:/^H$/,H2:/^H2$/,L:/^L$/,J:/^J$/},KFL:{H:/^H$/,L:/^L$/,J:/^J$/,T:/^A1$/},KF:{L:/^L$/,J:/^J$/,T:/^A1$/}};
/* INA / FAG gövdeli üniteler: ölçüler sayfada adı ve harfiyle yazılı */
var SK={KP:{H:/^Merkez Yüksekliği \(H\)$/,H2:/^Toplam Yükseklik \(H2\)$/,L:/^(Taban Uzunluğu|Boy) \(L\)$/,J:/^Cıvata Aralığı \(J\)$/},KFL:{H:/^Flanş Boyu \(H\)$/,L:/^Flanş Genişliği \(L\)$/,J:/^(Cıvata Aralığı|Delik Bölüm Dairesi) \(J\)$/,T:/^Flanş Kalınlığı \(A1\)$/},KF:{L:/^Flanş Kenarı \(L\)$/,J:/^Cıvata Aralığı \(J\)$/,T:/^Flanş Kalınlığı \(A1\)$/}};
function sch(ctx){return /^(INA|FAG) /.test(norm(ctx.title))}
function pgrp(ctx){var t=norm(ctx.title);if(sch(ctx)){if(/ AYAKLI YATAKLI RULMAN/.test(t))return 'KP';if(/ FLANSLI YATAKLI RULMAN/.test(t))return one(ctx.specs,SK.KF.L)!=null?'KF':one(ctx.specs,SK.KFL.H)!=null?'KFL':null;return null}if(!/^RHP /.test(t))return null;for(var i=0;i<PG.length;i++)if(PG[i][0].test(t))return PG[i][1];return null}
function one(list,re){var r=null,n=0;(list||[]).forEach(function(x){if(re.test(String(x.l).replace(/\s+/g,' ').replace(/^ | $/g,''))){n++;r=x.v}});return n===1?r:null}
function mm(v){var m=/^(\d+(?:[.,]\d+)?) ?mm$/.exec(String(v).replace(/\s+/g,' ').replace(/^ | $/g,''));return m?parseFloat(m[1].replace(',','.')):NaN}
/* mil çapı: "35 mm" ya da inç kesri ("1-1/4 inç" = 31,75 mm, birim çevirisi) */
function shaft(v){v=String(v).replace(/\s+/g,' ').replace(/^ | $/g,'');var a=mm(v);if(a>0)return a;
  var m=/^(?:(\d+)[- ])?(\d+)\/(\d+) ?(?:inc|inç|")$/i.exec(v);if(m)return Math.round(((+m[1]||0)+m[2]/m[3])*25.4*1000)/1000;
  m=/^(\d+(?:[.,]\d+)?) ?(?:inc|inç|")$/i.exec(v);return m?Math.round(parseFloat(m[1].replace(',','.'))*25.4*1000)/1000:NaN}
function pdims(ctx,g){var D={},k,v,q=(sch(ctx)?SK:PK)[g];
  for(k in q){v=one(ctx.specs,q[k]);if(v==null)continue;v=mm(v);if(!(v>0))return null;D[k]=v}
  v=spec(ctx,/^MIL CAPI( \(D\))?$/);if(v==null)return null;D.d=shaft(v);
  if((g==='KFL'||g==='KF')&&!(D.T>0))return null;
  if(D.T)D.A2=D.T*.6;
  for(var i=0;i<REQ[g].length;i++)if(!(D[REQ[g][i]]>0))return null;
  if(g==='KP'&&!(D.L>D.J&&D.H>D.d/2&&(!D.H2||D.H2>D.H+D.d/2)))return null;
  if(g==='KFL'&&!(D.H>D.J&&D.H>D.L&&D.L>D.d))return null;
  if(g==='KF'&&!(D.L>D.J&&D.J*1.4143>D.d*1.2))return null;
  return D}
function grp(ctx){var s=series(ctx),g=s?s.s:null,t=norm(ctx.title),dt=ctx.data||{};
  if(!g){
    if(/\b(RMEO|RMEY|RME|PMEY|PME|TME)\s*[-]?\d/.test(t))g='UCFC';
    else if(dt.n===3||/\b(RATR|RATRY|GRA|GRRY|RAY|RRY)\s*[-]?\d/.test(t))g='PFL';
    else if(/\b(SLC|MSC)\s*[-]?\d/.test(t))g='CART';
    else if(/\bSCHB?\s*[-]?\d/.test(t))g='HANG';
    else if(/\bSLF[ETL]\s*[-]?\d/.test(t))g='PFL';
    else if(/\bRA\s*[-]?\d/.test(t))g='UCFC';
    else if(/\bFLAN\d{2}-MST/.test(t))g='MSTS';
    else if(/GERGI|TAKE.?UP/.test(t))g='UCT';
    else if(/FLANSLI|FLANSLU|FLANGE/.test(t)){
      if(dt.Z>0||dt.H3>0||dt.n===4||/KARTUS|YUVARLIK/.test(t))g='UCFC';
      else if(/UCGEN|TRIANGLE/.test(t))g='PFL';
      else if(/IKI DELIKLI|OVAL|SA[cC]/.test(t)||dt.n===2||(dt.H>0&&dt.L>0&&dt.H>dt.L*1.35))g='UCFL';
      else g='UCF';
    }
    else if(/AYAKLI|PILLOW BLOCK|YATAKLI RULMAN/.test(t))g='UCP';
  }
  if(g==='UKP'||g==='UCPX')g='UCP';else if(g==='UKF'||g==='UCFX')g='UCF';else if(g==='UCFB')g='FB';else if(g==='UCHA')g='HANG';else if(g==='UKFL'||g==='UCFA')g='UCFL';else if(g==='UKFC'||g==='UCFCX')g='UCFC';else if(g==='UCC')g='CART';else if(g==='UKT'||g==='UCTX')g='UCT';else if(g==='SSKP')g='KP';else if(g==='SBPP'||g==='PP')g='UCP';else if(g==='SSKFL')g='KFL';else if(g==='PSFT')g=/^INA /.test(t)?'PSFTX':'UCFL';else if(g==='USFD')g='UCFL';else if(g==='PSF')g='UCF';else if(g==='MCS')g='CART';else if(g==='SBPFL')g='UCFL';else if(g==='SBPFT'||g==='SBPF')g='PFL';
  return g&&REQ[g]?g:null}
/* ölçüleri topla: data (fotoğraf tablosu) + sayfa özelliği "Mil Çapı"; çelişki varsa çizim yok */
function dims(ctx,g){
  var D={},src=ctx.data||{},k,num=ctx.num||function(v){return parseFloat(String(v).replace(',','.'))};
  var se=series(ctx),all=window.YDRAW_DATA||{},base=null;
  if(se){var want='/'+(se.s=='KF'?'kf':se.s.toLowerCase())+'-'+se.n+'-';
    for(var dk in all)if(dk.indexOf(want)===0){base=all[dk];break}
  }
  for(k in src)if(typeof src[k]==='number'&&isFinite(src[k])&&src[k]>0)D[k]=src[k];
  if(base)for(k in base)if(D[k]==null&&typeof base[k]==='number'&&isFinite(base[k])&&base[k]>0)D[k]=base[k];
  var md=spec(ctx,/^MIL CAPI|^IC CAP/);if(md!=null){var v=shaft(md);if(!(v>0))v=num(md);if(isFinite(v)&&v>0){if(D.d!=null&&Math.abs(D.d-v)>.01)return null;D.d=v}}
  /* açıklama/teknik tablodaki harfli katalog ölçüleri */
  var LM={L:/^(L|TABAN UZUNLUGU|FLANS KENARI)$/,H:/^(H|MERKEZ YUKSEKLIGI|FLANS BOYU)$/,H1:/^H1$/,H2:/^(H2|TOPLAM YUKSEKLIK)$/,H3:/^H3$/,J:/^(J|CIVATA ARALIGI|DELIK BOLUM DAIRESI)$/,A:/^(A|TABAN GENISLIGI)$/,A1:/^A1$/,A2:/^A2$/,B:/^B$/,S:/^(S|s)$/,N:/^N$/,L1:/^L1$/};
  (ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(x){var lab=norm(String(x.l||'').replace(/\s*\([^)]*\)\s*/g,'').replace(/\s+/g,' ').replace(/^ | $/g,''));for(var kk in LM)if(LM[kk].test(lab)){var vv=num(x.v);if(isFinite(vv)&&vv>0&&D[kk]==null)D[kk]=vv}});
  if(g==='CART'){if(!(D.L>0)&&D.H>0){D.L=D.H}}
 if(g==='PFL'&&!(D.H>0)&&D.H2>0){D.H=D.H2}
  if(g==='UCFS'){if(!(D.A>0)&&D.A5>0)D.A=D.A5}
  if(g==='UCFC'){if(!(D.L>0)&&D.H>0)D.L=D.H;if(!(D.H3>0)&&D.Z>0)D.H3=D.Z;if(!(D.B>0)&&D.B1>0){D.B=D.B1;D._BB1=1}}
  if(g==='PFL'){if(!(D.A>0)&&D.U>0)D.A=D.U;if(!(D.A1>0)&&D.S>0)D.A1=D.S;if(!(D.B>0)&&D.B1>0)D.B=D.B1;if(!(D.B>0)&&D.U>0){D.B=D.U;D._BU=1}}
  D._x={};for(k in D)if(typeof D[k]==='number')D._x[k]=1;
  /* eksik ölçüler yalnız gövde oranı için kullanılır; ölçü çizgisine yazılmaz */
  if(g==='UCP'||g==='UCPA'||g==='UCPH'||g==='KP'){if(!(D.H2>0))D.H2=D.H*1.85;if(!(D.J>0))D.J=D.L*.72;if(!(D.N>0))D.N=D.L*.08;if(!(D.A>0))D.A=D.H*1.12;if(!(D.B>0))D.B=D.A*.95}
  else if(g==='UCF'||g==='KF'){if(!(D.J>0))D.J=D.L*.73;if(!(D.A>0))D.A=D.L*.28;if(!(D.B>0))D.B=D.A*1.5}
  else if(g==='UCFL'||g==='KFL'){if(!(D.J>0))D.J=D.H*.76;if(!(D.A>0))D.A=D.L*.38;if(!(D.B>0))D.B=D.A*1.35}
  else if(g==='UCFC'){if(!(D.J>0))D.J=D.L*.75;if(!(D.H3>0))D.H3=D.L*.55;if(!(D.B>0))D.B=D.L*.25}
  else if(g==='UCT'){if(!(D.H2>0))D.H2=D.H*.55;if(!(D.L1>0))D.L1=D.L*.65;if(!(D.N>0))D.N=D.H*.2;if(!(D.A>0))D.A=D.H*.35;if(!(D.B>0))D.B=D.A*1.05}
  else if(g==='CART'){if(!(D.A2>0))D.A2=Math.max(D.A,D.A1||0,D.B);if(!(D.A1>0))D.A1=D.A;if(!(D.A2>0))D.A2=D.A}
  else if(g==='HANG'){if(!(D.A1>0))D.A1=D.A*.55}
  else if(g==='PFL'){if(!(D.N>0))D.N=D.H*.1;if(!(D.A1>0))D.A1=D.A*.4;if(!(D.H2>0))D.H2=0}
  var MIN={CART:['d','L','A','B'],HANG:['d','L','H','H1','A','B'],FB:['d','H','W','J','V','V1','A','B'],PFL:['d','H','J','A','B'],UCP:['d','H','L'],UCPA:['d','H','L'],UCPH:['d','H','L'],KP:['d','H','L'],UCF:['d','L'],KF:['d','L'],UCFL:['d','H','L'],KFL:['d','H','L'],UCFC:['d','L'],UCT:['d','H','L']},q=MIN[g]||REQ[g];
  for(var i=0;i<q.length;i++)if(!(D[q[i]]>0))return null;
  return D;
}
/* ---- çizim yardımcıları ---- */
function a(v){return r1(v)}
function ln(x1,y1,x2,y2,w,ex){return '<line x1="'+a(x1)+'" y1="'+a(y1)+'" x2="'+a(x2)+'" y2="'+a(y2)+'" stroke="'+C+'" stroke-width="'+(w||1.4)+'"'+(ex||'')+'/>'}
function pa(d,fill,w,ex){return '<path d="'+d+'" fill="'+(fill||'none')+'" stroke="'+C+'" stroke-width="'+(w||1.5)+'" stroke-linejoin="round"'+(ex||'')+'/>'}
function ci(x,y,r,fill,w,ex){return '<circle cx="'+a(x)+'" cy="'+a(y)+'" r="'+a(Math.max(r,.5))+'" fill="'+(fill||'none')+'" stroke="'+C+'" stroke-width="'+(w||1.4)+'"'+(ex||'')+'/>'}
function cl(x1,y1,x2,y2){return ln(x1,y1,x2,y2,.6,' stroke-dasharray="12 3 2 3" opacity=".75"')}
function hid(x1,y1,x2,y2){return ln(x1,y1,x2,y2,.8,' stroke-dasharray="4 2.5" opacity=".8"')}
function P(){var s='',i,v;for(i=0;i<arguments.length;i++){v=arguments[i];s+=(typeof v==='number')?a(v)+' ':v+' '}return s}
function tx(x,y,t,anc,rot){return '<text x="'+a(x)+'" y="'+a(y)+'" fill="'+DIM+'" font-size="12" font-weight="700" font-family="inherit" text-anchor="'+(anc||'middle')+'" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round"'+(rot?' transform="rotate(-90 '+a(x)+' '+a(y)+')"':'')+'>'+t+'</text>'}
function ttl(x,y,t){return '<text x="'+a(x)+'" y="'+a(y)+'" fill="'+DIM+'" font-size="10" font-family="inherit" letter-spacing="1.5" text-anchor="middle" opacity=".75">'+t+'</text>'}
function ex(x1,y1,x2,y2){return '<line x1="'+a(x1)+'" y1="'+a(y1)+'" x2="'+a(x2)+'" y2="'+a(y2)+'" stroke="'+DIM+'" stroke-width=".6" opacity=".6"/>'}
function tw(t){return String(t).replace(/<[^>]+>/g,'').length*7}
function arr(x1,y1,x2,y2){return '<line x1="'+a(x1)+'" y1="'+a(y1)+'" x2="'+a(x2)+'" y2="'+a(y2)+'" stroke="'+DIM+'" stroke-width="1" marker-start="url(#'+ID+'a)" marker-end="url(#'+ID+'a)"/>'}
function arr1(x1,y1,x2,y2){return '<line x1="'+a(x1)+'" y1="'+a(y1)+'" x2="'+a(x2)+'" y2="'+a(y2)+'" stroke="'+DIM+'" stroke-width="1" marker-end="url(#'+ID+'a)"/>'}
function G(k,s){return '<g class="hl" data-k="'+k+'">'+s+'</g>'}
/* yatay ölçü: x1..x2, y'de; e1/e2 = uzatma çizgilerinin başladığı y (null: yok) */
function dH(k,x1,x2,y,lab,e1,e2,below){
  var s='',w=x2-x1,t=tw(lab);
  if(e1!=null)s+=ex(x1,e1,x1,y+(y>e1?3:-3));if(e2!=null)s+=ex(x2,e2,x2,y+(y>e2?3:-3));
  if(w<16){s+=arr1(x1-11,y,x1,y)+arr1(x2+11,y,x2,y)+ex(x1-11,y,x2+11,y)}else s+=arr(x1,y,x2,y);
  if(w>=t+8)s+=tx((x1+x2)/2,below?y+13:y-4,lab);else s+=tx(x2+(w<16?14:5),y+4,lab,'start');
  return G(k,s);
}
/* dikey ölçü: y1..y2, x'te; side -1: yazı solda, 1: sağda */
function dV(k,x,y1,y2,lab,side,e1,e2){
  var s='',h=Math.abs(y2-y1),t=tw(lab),ym=(y1+y2)/2;
  if(e1!=null)s+=ex(e1,y1,x+(x>e1?3:-3),y1);if(e2!=null)s+=ex(e2,y2,x+(x>e2?3:-3),y2);
  if(h<16){var yt=Math.min(y1,y2),yb=Math.max(y1,y2);s+=arr1(x,yt-11,x,yt)+arr1(x,yb+11,x,yb)+ex(x,yt-11,x,yb+11)}else s+=arr(x,y1,x,y2);
  if(h>=t+8)s+=tx(side<0?x-4:x+13,ym,lab,'middle',1);else s+=tx(side<0?x-5:x+5,ym+4,lab,side<0?'end':'start');
  return G(k,s);
}
/* kılavuz çizgili not */
function ldr(k,x1,y1,x2,y2,lab,dir){var x3=x2+dir*8;return G(k,arr1(x2,y2,x1,y1)+'<line x1="'+a(x2)+'" y1="'+a(y2)+'" x2="'+a(x3)+'" y2="'+a(y2)+'" stroke="'+DIM+'" stroke-width="1"/>'+tx(x3+dir*3,y2+4,lab,dir>0?'start':'end'))}
function defs(){return '<defs><pattern id="'+ID+'h1" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#9aa6bd" stroke-width="1.1"/></pattern><pattern id="'+ID+'h2" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="3.6" stroke="#9aa6bd" stroke-width=".9"/></pattern><marker id="'+ID+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,1.2 L10,5 L0,8.8z" fill="'+DIM+'"/></marker></defs>'}
function svg(body){return '<svg viewBox="0 0 '+VW+' '+Math.round(VH)+'" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg" font-family="inherit">'+defs()+body+'</svg>'}
/* yataklı rulman insert'i: küre dış çap ölçüde verilmez -> oran (çizim şekli, yazılmaz) */
function geo(dmm,Bmm,lim,s){var Do=Math.min(Math.max(dmm+30,dmm*1.72),lim);return {r:dmm/2*s,R:Do/2*s,B:Bmm*s}}
/* ön görünüşte rulman: gövde ağzı + bilezikler + mil deliği */
function insF(x,y,g){var sp=g.R-g.r,rr1=g.r+sp*.3,rr2=g.r+sp*.64,ro=g.R*.93;
  return ci(x,y,ro,'#fff',1.3)+ci(x,y,rr2,'none',1)+ci(x,y,(rr1+rr2)/2,'none',.6,' opacity=".55"')+ci(x,y,rr1,'none',1.3)+ci(x,y,g.r,'#fff',1.6)
   +ci(x+(rr1+g.r)/2*.7071,y-(rr1+g.r)/2*.7071,Math.max(1.4,(rr1-g.r)*.22),'none',.9)}
/* kesitte rulman insert (eksen yatay, y=cy): dış bilezik gövde yüzüne (xh1) dayalı küresel yuvada,
   sıkma vidası yüzün hemen dışında, iç bilezik sağ ucu vidadan Sp uzakta (tablodaki yan görünüş gibi) */
function insS(xh1,cy,g,Sp){
  var sp=g.R-g.r,ra=g.r+sp*.3,rb=g.r+sp*.64,sw=Math.min(Math.max(g.B*.08,3),6),xsc=xh1+sw/2+.6,x1=xsc+Sp,x0=x1-g.B,
    hm=Math.sqrt(Math.max(1,g.R*g.R-Math.pow(rb+(g.R-rb)*.4,2))),h=Math.min(g.B*.31,(xh1-x0)*.45,hm),xb=xh1-h,yE=Math.sqrt(g.R*g.R-h*h),s='';
  [-1,1].forEach(function(k){
    var or=P('M',xb-h,cy+k*rb,'L',xb-h,cy+k*yE,'A',g.R,g.R,0,0,k<0?1:0,xb+h,cy+k*yE,'L',xb+h,cy+k*rb,'Z'),
      bz=P('M',xb-h,cy+k*ra,'L',xb+h,cy+k*ra,'L',xb+h,cy+k*rb,'L',xb-h,cy+k*rb,'Z'),
      ir=P('M',x0,cy+k*g.r,'L',x1,cy+k*g.r,'L',x1,cy+k*ra,'L',x0,cy+k*ra,'Z');
    s+=pa(bz,'#fff',.01)+pa(or,'#fff',.01)+pa(or,HA2,1.3)+pa(ir,'#fff',.01)+pa(ir,HA2,1.3);
    s+=ci(xb,cy+k*(ra+rb)/2,(rb-ra)/2*.9,'#fff',1.2);
    s+=ln(xb-h+1.3,cy+k*ra,xb-h+1.3,cy+k*rb,1.2)+ln(xb+h-1.3,cy+k*ra,xb+h-1.3,cy+k*rb,1.2);
  });
  var yt=cy-ra-sw*.45,q=ra-g.r;
  s+=pa(P('M',xsc-sw/2,yt,'L',xsc+sw/2,yt,'L',xsc+sw/2,cy-g.r,'L',xsc-sw/2,cy-g.r,'Z'),'#fff',1.1)+ln(xsc-sw/2,cy-ra+q*.33,xsc+sw/2,cy-ra+q*.33,.6)+ln(xsc-sw/2,cy-ra+q*.66,xsc+sw/2,cy-ra+q*.66,.6);
  return {s:s,x0:x0,x1:x1,xb:xb,h:h,ra:ra,xsc:xsc,yt:yt};
}
/* kesit üstü: B (iç bilezik) ve S (vida ekseni - iç bilezik ucu) */
function bsD(I,cy,top,D,k,useS){var o=dH('B',I.x0,I.x1,top-28,f(D.B),cy-I.ra,cy-I.ra);k.B=1;
  if(useS){o+=dH('S',I.xsc,I.x1,top-12,f(D.S),I.yt,null);k.S=1}return o}
var FCX=138,SCX=372;
function nip(x,y){return pa(P('M',x-2,y,'L',x-2,y-3,'L',x-3.5,y-3,'L',x-3.5,y-7,'L',x+3.5,y-7,'L',x+3.5,y-3,'L',x+2,y-3,'L',x+2,y),'#fff',1.1)+ci(x,y-8.6,1.8,'#fff',1)}
function tang(cx,cy,R,px,py){var dx=px-cx,dy=py-cy,q=Math.sqrt(dx*dx+dy*dy),ph=Math.atan2(dy,dx),b=Math.acos(Math.min(1,R/q)),t=ph-b;return {x:cx+R*Math.cos(t),y:cy+R*Math.sin(t),t:t}}
function axes(x0,x1,y,xc,y0,y1){return cl(x0,y,x1,y)+(xc!=null?cl(xc,y0,xc,y1):'')}
/* ---- ayaklı yatak (UCP / KP) ---- */
function pil(g,D){
  var K=g==='KP',H=D.H,L=D.L,J=D.J,Rh=D.H2?D.H2-H:H*.85,tb=H*(K?.36:.4),hd=(D.N||((D.M||L*.08)+1)),
    A=D.A||Rh*1.3,Bm=K?Rh*1.15:D.B,Wh=Math.min(Bm,A*.8),Sm=K?Bm*.3:(D.S||Bm*.3),
    x1m=Sm+1.5,lm=Math.min(x1m-Bm,-Wh/2-A/2),rm=Math.max(x1m,-Wh/2+A/2),
    s=Math.min(200/L,142/(H+Rh),132/(rm-lm)),yb=Math.max(154,72+(H+Rh)*s);VH=yb+46;
  var gI=geo(D.d,Bm,Rh*1.62,s),yc=yb-H*s,R=Rh*s,cx=FCX,xl=cx-L*s/2,xr=cx+L*s/2,bt=yb-tb*s,re=Math.min(tb*s*.45,6),wb=Math.max((J-1.7*hd)/2*s,Math.sqrt(Math.max(0,R*R-(bt-yc)*(bt-yc)))+R*.25),
    T=tang(cx,yc,R,cx+wb,bt),top=yc-R,o='',k={};
  /* ön görünüş */
  var big=(Math.PI-2*T.t)>Math.PI?1:0;
  o+=pa(P('M',xl+re,yb,'L',xr-re,yb,'Q',xr,yb,xr,yb-re,'L',xr,bt+re,'Q',xr,bt,xr-re,bt,'L',cx+wb,bt,'L',T.x,T.y,'A',R,R,'0',big,'0',2*cx-T.x,T.y,'L',cx-wb,bt,'L',xl+re,bt,'Q',xl,bt,xl,bt+re,'L',xl,yb-re,'Q',xl,yb,xl+re,yb,'Z'),'#fff',1.6);
  o+=ci(cx,yc,R*.9,'none',.7,' opacity=".6"')+insF(cx,yc,gI)+nip(cx,top);
  [-1,1].forEach(function(q){var hx=cx+q*J/2*s,hw=hd/2*s;o+=hid(hx-hw,bt,hx-hw,yb)+hid(hx+hw,bt,hx+hw,yb)+cl(hx,bt-6,hx,yb+5)});
  o+=axes(xl-16,cx+R+8,yc,cx,top-12,yb+6);
  /* kesit A-A */
  var xh1=286+(132-(rm-lm)*s)/2-lm*s,xh0=xh1-Wh*s,xm=(xh0+xh1)/2,ba=A/2*s,I=insS(xh1,yc,gI,Sm*s),cr=Math.min(5,Wh*s*.15);
  o+=pa(P('M',xh0+cr,top,'L',xh1-cr,top,'Q',xh1,top,xh1,top+cr,'L',xh1,bt,'L',xm+ba,bt,'L',xm+ba,yb,'L',xm-ba,yb,'L',xm-ba,bt,'L',xh0,bt,'L',xh0,top+cr,'Q',xh0,top,xh0+cr,top,'Z'),HA1,1.6);
  o+=I.s+nip(I.xb,top)+axes(Math.min(I.x0,xm-ba)-8,I.x1+8,yc,I.xb,top-12,yb+6);
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  /* ölçüler */
  if(D._x.J){o+=dH('J',cx-J/2*s,cx+J/2*s,yb+17,f(J),yb+5,yb+5);k.J=1}
  if(D._x.L){o+=dH('L',xl,xr,yb+35,f(L),yb,yb);k.L=1}
  if(D._x.H){o+=dV('H',xl-12,yb,yc,f(H),-1,xl,null);k.H=1}
  if(K&&D.H2&&D._x.H2){o+=dV('H2',xr+12,yb,top,f(D.H2),1,xr,cx);k.H2=1}
  if(!K){if(D._x.H2){o+=dV('H2',xr+12,yb,top,f(D.H2),1,xr,cx);k.H2=1}
    if(D.N&&D._x.N){var nx=cx+J/2*s;o+=dH('N',nx-hd/2*s,nx+hd/2*s,bt-7,f(D.N),bt,bt);k.N=1}
    if(D._x.A){o+=dH('A',xm-ba,xm+ba,yb+17,f(A),yb,yb);k.A=1}
    if(D._x.B)o+=bsD(I,yc,top,D,k,!!D.S);}
  o+=dV('d',I.x1+13,yc-gI.r,yc+gI.r,f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}
/* ---- germe yatağı (UCT) ---- */
function tak(g,D){
  var H=D.H,L=D.L,L1=D.L1,Wt=2*(L-L1),Sm=D.S||D.B*.3,x1m=Sm+1.5,lm=Math.min(x1m-D.B,-D.A),s=Math.min(205/L,150/H,132/(x1m-lm));
  VH=Math.max(200,H*s+110);var cy=64+H/2*s+(VH-110-H*s)/2,yb=cy+H/2*s,top=cy-H/2*s,cx=FCX+(L1-L/2)*s,xa=cx-L1*s,xbL=cx-Wt/2*s,xbR=cx+Wt/2*s,h2=D.H2/2*s,n=D.N/2*s,rc=Math.min(8,Wt*s*.08),o='',k={};
  var gI=geo(D.d,D.B,Math.min(H,Wt)*.72,s);
  o+=pa(P('M',xbL+2,cy-h2,'L',xa+2,cy-h2,'L',xa,cy-h2+2,'L',xa,cy+h2-2,'L',xa+2,cy+h2,'L',xbL+2,cy+h2),'#fff',1.6);
  o+=hid(xa,cy-n,xbL-2,cy-n)+hid(xa,cy+n,xbL-2,cy+n);
  o+=pa(P('M',xbL+rc,top,'L',xbR-rc,top,'Q',xbR,top,xbR,top+rc,'L',xbR,yb-rc,'Q',xbR,yb,xbR-rc,yb,'L',xbL+rc,yb,'Q',xbL,yb,xbL,yb-rc,'L',xbL,top+rc,'Q',xbL,top,xbL+rc,top,'Z'),'#fff',1.6);
  o+=ln(xbL+4,top+7,xbR-4,top+7,.8)+ln(xbL+4,yb-7,xbR-4,yb-7,.8);
  o+=insF(cx,cy,gI)+nip(cx,top)+axes(xa-8,xbR+8,cy,cx,top-12,yb+6);
  var hx1=286+(132-(x1m-lm)*s)/2-lm*s,hx0=hx1-D.A*s,I=insS(hx1,cy,gI,Sm*s),q=rc*.6;
  o+=pa(P('M',hx0+q,top,'L',hx1-q,top,'Q',hx1,top,hx1,top+q,'L',hx1,yb-q,'Q',hx1,yb,hx1-q,yb,'L',hx0+q,yb,'Q',hx0,yb,hx0,yb-q,'L',hx0,top+q,'Q',hx0,top,hx0+q,top,'Z'),HA1,1.6);
  o+=I.s+nip(I.xb,top)+axes(Math.min(I.x0,hx0)-8,I.x1+8,cy,I.xb,top-12,yb+6);
  o+=ttl(FCX,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.L1){o+=dH('L1',xa,cx,yb+17,f(L1),cy+h2,yb+6);k.L1=1}
  if(D._x.L){o+=dH('L',xa,xbR,yb+35,f(L),cy+h2,yb);k.L=1}
  if(D._x.H2){o+=dV('H2',xa-12,cy-h2,cy+h2,f(D.H2),-1,xa,xa);k.H2=1}
  if(D._x.N){o+=dV('N',(xa+xbL)/2,cy-n,cy+n,f(D.N),-1,null,null);k.N=1}
  if(D._x.H){o+=dV('H',xbR+12,top,yb,f(H),1,xbR,xbR);k.H=1}
  if(D._x.A){o+=dH('A',hx0,hx1,yb+17,f(D.A),yb,yb);k.A=1}
  if(D._x.B)o+=bsD(I,cy,top,D,k,!!D.S);
  o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}
/* ---- flanş kesiti (ortak gövde profili, ölçüleri tipe göre) ---- */
function flS(cy,xh1,F,gI,s,Sp){
  var t=F.t*s,Aw=F.Aw*s,Lp=F.Lp*s,Rb=F.Rb*s,p=(F.p||0)*s,rp=(F.rp||0)*s,xf=xh1-Aw,o='';
  o+=pa(P('M',xf,cy-Lp,'L',xf+t,cy-Lp,'L',xf+t,cy-Rb,'L',xh1,cy-Rb,'L',xh1,cy+Rb,'L',xf+t,cy+Rb,'L',xf+t,cy+Lp,'L',xf,cy+Lp)+(p?P('L',xf,cy+rp,'L',xf-p,cy+rp,'L',xf-p,cy-rp,'L',xf,cy-rp):'')+'Z',HA1,1.6);
  var I=insS(xh1,cy,gI,Sp);
  o+=I.s+axes(Math.min(I.x0,xf-p)-8,I.x1+8,cy,I.xb,cy-Rb-8,cy+Rb+8);
  return {o:o,I:I,xf:xf,Aw:Aw,Lp:Lp,Rb:Rb,p:p,rp:rp};
}
function bolt(D,n){return D.M?n+' × M'+f(D.M):null}
/* ---- 4 delikli kare flanş (UCF) ---- */
function fsq(g,D){
  var L=D.L,J=D.J,hr=((D.M||L*.1)+1.5)/2,Rb=Math.min(.4*L,J*.7071-hr-.03*L),K=g==='KF',SP=g==='UCFS',Aw=K?(D.A2||L*.22):D.A,Bi=K?Aw*1.25:D.B,F={t:Aw*(K?.45:.2),Aw:Aw,Lp:L/2,Rb:Rb,p:SP?(D.A3||0):0,rp:SP?D.H3/2:0};
  var Sm=D.S||Bi*.3,x1m=Sm+1.5,lm=Math.min(x1m-Bi,-Aw),s=Math.min(167/L,132/(x1m-lm));VH=Math.max(200,L*s+93);var cy=64+L/2*s+(VH-93-L*s)/2,cx=FCX,h=L/2*s,rc=L*.14*s,j=J/2*s,o='',k={};
  var gI=geo(D.d,Bi,1.7*Rb,s);
  o+=pa(P('M',cx-h+rc,cy-h,'L',cx+h-rc,cy-h,'Q',cx+h,cy-h,cx+h,cy-h+rc,'L',cx+h,cy+h-rc,'Q',cx+h,cy+h,cx+h-rc,cy+h,'L',cx-h+rc,cy+h,'Q',cx-h,cy+h,cx-h,cy+h-rc,'L',cx-h,cy-h+rc,'Q',cx-h,cy-h,cx-h+rc,cy-h,'Z'),'#fff',1.6);
  o+=ci(cx,cy,Rb*s,'none',1.2)+ci(cx,cy,Rb*s+2.5,'none',.6,' opacity=".6"');
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){var x=cx+q[0]*j,y=cy+q[1]*j;o+=ci(x,y,hr*s,'#fff',1.3)+cl(x-hr*s-4,y,x+hr*s+4,y)+cl(x,y-hr*s-4,x,y+hr*s+4)});
  o+=insF(cx,cy,gI)+axes(cx-h-8,cx+h+8,cy,cx,cy-h-8,cy+h+8);
  var S=flS(cy,286+(132-(x1m-lm)*s)/2-lm*s,F,gI,s,Sm*s),I=S.I,xf=S.xf;o+=S.o;
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.L){o+=dH('L',cx-h,cx+h,cy-h-13,f(L),cy-h+rc,cy-h+rc);k.L=1}
  if(D._x.J){o+=dH('J',cx-j,cx+j,cy+h+15,f(J),cy+j+hr*s+1,cy+j+hr*s+1);k.J=1}
  var bl=bolt(D,4);if(bl){o+=ldr('M',cx+j+hr*s*.71,cy-j-hr*s*.71,cx+h+8,cy-j-15,bl,1);k.M=1;k.Mv=bl}
  if(SP&&D._x.H3){o+=dV('H3',xf-S.p-12,cy-S.rp,cy+S.rp,'ø'+f(D.H3),-1,xf-S.p,xf-S.p);k.H3=1}
  if(!K){if(D._x.A){o+=dH('A',xf,xf+Aw*s,cy+h+15,f(Aw),cy+h,cy+S.Rb);k.A=1}
  if(D._x.B)o+=bsD(I,cy,cy-h,D,k,!!D.S)}
  o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}
/* ---- 2 delikli oval flanş (UCFL, KFL) ---- */
function fov(g,D){
  var K=g==='KFL',H=D.H,L=D.L,J=D.J,hr=((D.M||L*.1)+(K?1:1.5))/2,Rc=L/2,rl=(H-J)/2,Rb=Rc*(K?.84:.8),
    Aw=K?(D.A2||D.B*.45):D.A,F={t:Aw*(K?.45:.2),Aw:Aw,Lp:L/2,Rb:Rb};
  var Bi=K?Aw*1.7:D.B,Sm=(!K&&D.S)||Bi*.3,x1m=Sm+1.5,lm=Math.min(x1m-Bi,-Aw),s=Math.min(200/H,157/L,132/(x1m-lm));VH=Math.max(200,L*s+103);var cy=64+L/2*s+(VH-103-L*s)/2,cx=FCX,o='',k={};
  var gI=geo(D.d,Bi,1.7*Rb,s),R=Rc*s,r=rl*s,j=J/2*s,c=Math.min(.999,(Rc-rl)/(J/2)),al=Math.acos(c),ca=Math.cos(al),sa=Math.sin(al);
  o+=pa(P('M',cx+R*ca,cy-R*sa,'L',cx+j+r*ca,cy-r*sa,'A',r,r,'0 0 1',cx+j+r*ca,cy+r*sa,'L',cx+R*ca,cy+R*sa,'A',R,R,'0 0 1',cx-R*ca,cy+R*sa,'L',cx-j-r*ca,cy+r*sa,'A',r,r,'0 0 1',cx-j-r*ca,cy-r*sa,'L',cx-R*ca,cy-R*sa,'A',R,R,'0 0 1',cx+R*ca,cy-R*sa,'Z'),'#fff',1.6);
  o+=ci(cx,cy,Rb*s,'none',1.2)+ci(cx,cy,Rb*s+2.5,'none',.6,' opacity=".6"');
  [-1,1].forEach(function(q){var x=cx+q*j;o+=ci(x,cy,hr*s,'#fff',1.3)+cl(x,cy-hr*s-5,x,cy+hr*s+5)});
  o+=insF(cx,cy,gI)+axes(cx-j-r-8,cx+j+r+8,cy,cx,cy-R-8,cy+R+8);
  var S=flS(cy,286+(132-(x1m-lm)*s)/2-lm*s,F,gI,s,Sm*s),I=S.I,xf=S.xf,yb=cy+R;o+=S.o;
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.J){o+=dH('J',cx-j,cx+j,yb+15,f(J),cy+hr*s+1,cy+hr*s+1);k.J=1}
  if(D._x.H){o+=dH('H',cx-j-r,cx+j+r,yb+33,f(H),cy,cy);k.H=1}
  if(D._x.L){o+=dV('L',cx-j-r-12,cy-R,cy+R,f(L),-1,cx,cx);k.L=1}
  var bl=bolt(D,2);if(bl){o+=ldr('M',cx+j+hr*s*.71,cy-hr*s*.71,cx+j+r*.5+6,cy-r-14,bl,1);k.M=1;k.Mv=bl}
  if(!K){if(D._x.A){o+=dH('A',xf,xf+Aw*s,yb+15,f(Aw),yb,cy+S.Rb);k.A=1}
    if(D._x.B)o+=bsD(I,cy,cy-R,D,k,!!D.S)}
  o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}
/* ---- yuvarlak pilotlu flanş (UCFC) ---- */
function frd(g,D){
  var L=D.L,J=D.J,hr=((D.M||L*.1)+1.5)/2,Rb=Math.min(J/2-hr-.03*L,.4*L),Aw=D.A1||L*.2,rp=D.H3/2,F={t:Aw*.25,Aw:Aw,Lp:L/2,Rb:Rb,p:Aw*.14,rp:rp};
  var Sm=D.S||D.B*.3,x1m=Sm+1.5,lm=Math.min(x1m-D.B,-Aw*1.14),s=Math.min(167/L,108/(x1m-lm));VH=Math.max(200,L*s+93);var cy=64+L/2*s+(VH-93-L*s)/2,cx=FCX,h=L/2*s,j=J/2*s,o='',k={},q7=.7071;
  var gI=geo(D.d,D.B,1.7*Math.min(Rb,rp),s);
  o+=ci(cx,cy,h,'#fff',1.6)+ci(cx,cy,Rb*s,'none',1.2)+ci(cx,cy,Rb*s+2.5,'none',.6,' opacity=".6"')+ci(cx,cy,j,'none',.6,' stroke-dasharray="12 3 2 3" opacity=".75"');
  [[1,-1],[1,1],[-1,1],[-1,-1]].forEach(function(z){var x=cx+z[0]*j*q7,y=cy+z[1]*j*q7;o+=ci(x,y,hr*s,'#fff',1.3)});
  o+=insF(cx,cy,gI)+axes(cx-h-8,cx+h+8,cy,cx,cy-h-8,cy+h+8);
  var S=flS(cy,310+(108-(x1m-lm)*s)/2-lm*s,F,gI,s,Sm*s),I=S.I,xf=S.xf;o+=S.o;
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.L){o+=dH('L',cx-h,cx+h,cy-h-13,'ø'+f(L),cy,cy);k.L=1}
  var rk=h+12;if(D._x.J){o+=G('J',arr(cx-j*q7,cy+j*q7,cx+j*q7,cy-j*q7)+'<line x1="'+a(cx+j*q7)+'" y1="'+a(cy-j*q7)+'" x2="'+a(cx+rk*q7)+'" y2="'+a(cy-rk*q7)+'" stroke="'+DIM+'" stroke-width="1"/><line x1="'+a(cx+rk*q7)+'" y1="'+a(cy-rk*q7)+'" x2="'+a(cx+rk*q7+8)+'" y2="'+a(cy-rk*q7)+'" stroke="'+DIM+'" stroke-width="1"/>'+tx(cx+rk*q7+11,cy-rk*q7+4,'ø'+f(J),'start'));k.J=1}
  var bl=bolt(D,4);if(bl){o+=ldr('M',cx-j*q7-hr*s*q7,cy-j*q7-hr*s*q7,cx-rk*q7,cy-rk*q7,bl,-1);k.M=1;k.Mv=bl}
  if(D._x.H3){o+=dV('H3',xf-S.p-12,cy-S.rp,cy+S.rp,'ø'+f(D.H3),-1,xf-S.p,xf-S.p);k.H3=1}
  if(D._x.B)o+=bsD(I,cy,cy-h,D,k,!!D.S);
  o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,'ø'+f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}

/* ---- kartuş yatak (SLC / MSC): ön daire + eksenel kesit ---- */
function cart(g,D){
  var L=D.L,A=D.A,A1=D.A1||A,A2=D.A2||Math.max(A,A1,D.B),s=Math.min(166/L,116/A2),cy=126,cx=126,R=L/2*s,yb=cy+R,x0=272,x1=x0+A2*s;VH=232;
  var gI=geo(D.d,D.B,R*1.7,s),o='',k={},rr=Math.min(8,A2*s*.12);
  o+=ci(cx,cy,R,'#fff',1.6)+ci(cx,cy,R*.88,'none',.8,' opacity=".65"')+insF(cx,cy,gI)+axes(cx-R-8,cx+R+8,cy,cx,cy-R-8,cy+R+8);
  o+=pa(P('M',x0+rr,cy-R,'L',x1-rr,cy-R,'Q',x1,cy-R,x1,cy-R+rr,'L',x1,cy+R-rr,'Q',x1,cy+R,x1-rr,cy+R,'L',x0+rr,cy+R,'Q',x0,cy+R,x0,cy+R-rr,'L',x0,cy-R+rr,'Q',x0,cy-R,x0+rr,cy-R,'Z'),HA1,1.5);
  var I=insS(x1-1,cy,gI,(D.S||D.B*.3)*s);o+=I.s+axes(Math.min(I.x0,x0)-8,I.x1+8,cy,x0,cy-R-8,cy+R+8);
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.L){o+=dV('L',cx-R-13,cy-R,cy+R,'ø'+f(L),-1,cx-R,cx-R);k.L=1}
  if(D._x.A2){o+=dH('A2',x0,x1,yb+15,f(A2),cy+R,cy+R);k.A2=1}
  if(D._x.A){o+=dH('A',x0,x0+A*s,yb+34,f(A),cy+R,cy+R);k.A=1}
  if(D._x.A1){o+=dH('A1',x1-A1*s,x1,cy-R-12,f(A1),cy-R,cy-R);k.A1=1}
  if(D._x.B)o+=bsD(I,cy,cy-R,D,k,!!D.S);
  o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}
/* ---- askı tipi yatak (SCH / SCHB) ---- */
function hang(g,D){
  var L=D.L,H=D.H,H1=D.H1,A=D.A,A1=D.A1||A*.55,s=Math.min(145/H,150/L,112/A),R=L/2*s,yb=178,cy=yb-R,ytop=yb-H*s,cx=128;VH=224;
  var gI=geo(D.d,D.B,R*1.7,s),o='',k={},nw=Math.max(8,R*.34),nh=(H1-L/2)*s,bt=cy-R;
  o+=pa(P('M',cx-nw,ytop,'L',cx+nw,ytop,'L',cx+nw*.72,bt+4,'Q',cx,bt-4,cx-nw*.72,bt+4,'Z'),'#fff',1.5);
  o+=ci(cx,cy,R,'#fff',1.6)+ci(cx,cy,R*.88,'none',.8,' opacity=".65"')+insF(cx,cy,gI);
  for(var zi=0;zi<4;zi++)o+=ln(cx-nw,ytop+4+zi*4,cx+nw,ytop+1+zi*4,.7);
  o+=axes(cx-R-8,cx+R+8,cy,cx,ytop-8,yb+8);
  var x1=292+A*s,x0=292,rr=Math.min(7,A*s*.12);o+=pa(P('M',x0+rr,cy-R,'L',x1-rr,cy-R,'Q',x1,cy-R,x1,cy-R+rr,'L',x1,cy+R-rr,'Q',x1,cy+R,x1-rr,cy+R,'L',x0+rr,cy+R,'Q',x0,cy+R,x0,cy+R-rr,'L',x0,cy-R+rr,'Q',x0,cy-R,x0+rr,cy-R,'Z'),HA1,1.5);
  var I=insS(x1-1,cy,gI,(D.S||D.B*.3)*s);o+=I.s+axes(Math.min(I.x0,x0)-8,I.x1+8,cy,x0,cy-R-8,cy+R+8);
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.H){o+=dV('H',cx-R-14,yb,ytop,f(H),-1,cx-R,cx+nw);k.H=1}
  if(D._x.H1){o+=dV('H1',cx+R+14,cy,ytop,f(H1),1,cx+R,cx+nw);k.H1=1}
  if(D._x.L){o+=dV('L',cx-R-32,cy-R,cy+R,'ø'+f(L),-1,cx-R,cx-R);k.L=1}
  if(D._x.A){o+=dH('A',x0,x1,yb+16,f(A),cy+R,cy+R);k.A=1}
  if(D._x.A1){o+=dH('A1',x1-A1*s,x1,cy-R-12,f(A1),cy-R,cy-R);k.A1=1}
  if(D._x.B)o+=bsD(I,cy,cy-R,D,k,!!D.S);
  o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}
/* ---- UCFB üç delikli döküm askı/flanş ünitesi ---- */
function fb(g,D){
 var H=D.H,W=D.W,J=D.J,V=D.V,V1=D.V1,A=D.A,A1=D.A1||A*.72,Nn=D.N||9,s=Math.min(150/H,112/W),R=W/2*s,cx=126,cy=72,jx=J/2*s,y1=cy+V*s,y2=y1+V1*s,nr=Math.max(3,Nn/2*s);VH=232;
 var gI=geo(D.d,D.B,R*1.45,s),o='',k={},bot=cy+(V+V1+Nn*.9)*s;
 o+=pa(P('M',cx-R*.92,cy+R*.3,'L',cx-jx-8,y1+5,'L',cx-R*.42,bot-4,'Q',cx,bot+7,cx+R*.42,bot-4,'L',cx+jx+8,y1+5,'L',cx+R*.92,cy+R*.3,'Z'),'#fff',1.6);
 o+=ci(cx,cy,R,'#fff',1.7)+ci(cx,cy,R*.84,'none',.8,' opacity=".65"')+insF(cx,cy,gI);
 [[cx-jx,y1],[cx+jx,y1],[cx,y2]].forEach(function(q){o+=ci(q[0],q[1],nr,'#fff',1.2)+cl(q[0]-nr-5,q[1],q[0]+nr+5,q[1])+cl(q[0],q[1]-nr-5,q[0],q[1]+nr+5)});
 o+=axes(cx-R-8,cx+R+8,cy,cx,cy-R-8,bot+8);
 var xp=292,x1=xp+A*s,tp=Math.max(2,A1*s);o+=pa(P('M',xp,cy-R,'L',xp+tp,cy-R,'L',xp+tp,cy-R*.72,'L',x1,cy-R*.72,'L',x1,cy+R*.72,'L',xp+tp,cy+R*.72,'L',xp+tp,cy+R,'L',xp,cy+R,'Z'),HA1,1.5);
 var I=insS(x1-1,cy,gI,(D.S||D.B*.3)*s);o+=I.s+axes(Math.min(I.x0,xp)-8,I.x1+8,cy,xp,cy-R-8,cy+R+8);
 o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
 if(D._x.H){o+=dV('H',cx-R-15,cy-R,bot,f(H),-1,cx-R,cx-R);k.H=1}
 if(D._x.W){o+=dH('W',cx-R,cx+R,cy-R-13,'ø'+f(W),cy-R,cy-R);k.W=1}
 if(D._x.J){o+=dH('J',cx-jx,cx+jx,y1+nr+14,f(J),y1,y1);k.J=1}
 if(D._x.V){o+=dV('V',cx+R+13,cy,y1,f(V),1,cx,cx-jx);k.V=1}
 if(D._x.V1){o+=dV('V1',cx+R+31,y1,y2,f(V1),1,cx-jx,cx);k.V1=1}
 if(D._x.N){o+=ldr('N',cx,y2,cx-R*.5,bot+14,'ø'+f(Nn),-1);k.N=1}
 if(D._x.A){o+=dH('A',xp,x1,cy+R+15,f(A),cy+R,cy+R*.72);k.A=1}
 if(D._x.A1){o+=dH('A1',xp,xp+tp,cy-R-12,f(A1),cy-R,cy-R);k.A1=1}
 if(D._x.B)o+=bsD(I,cy,cy-R,D,k,!!D.S);
 o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,f(D.d),1,I.x1,I.x1);k.d=1;
 return {o:o,k:k};
}

/* ---- sac üç delikli flanş (SLFE / SLFT ve benzeri) ---- */
function pfl(g,D){
  var H=D.H,J=D.J,A=D.A,A1=D.A1||A*.4,Nn=D.N||H*.1,s=Math.min(164/H,118/A),R=H/2*s,cx=128,cy=126,jr=J/2*s,nr=Nn/2*s;VH=232;
  var gI=geo(D.d,D.B,R*1.45,s),o='',k={},pts=[],angs=[-Math.PI/2,Math.PI/6,5*Math.PI/6];
  angs.forEach(function(an){pts.push([cx+R*Math.cos(an),cy+R*Math.sin(an),an])});
  var pd='M'+a(pts[0][0])+','+a(pts[0][1]);for(var pi=1;pi<3;pi++){var q0=pts[pi-1],q1=pts[pi],mx=(q0[0]+q1[0])/2,my=(q0[1]+q1[1])/2;pd+=' Q'+a(q0[0])+','+a(q0[1])+' '+a(mx)+','+a(my)}pd+=' Q'+a(pts[2][0])+','+a(pts[2][1])+' '+a((pts[2][0]+pts[0][0])/2)+','+a((pts[2][1]+pts[0][1])/2)+' Q'+a(pts[0][0])+','+a(pts[0][1])+' '+a(pts[0][0])+','+a(pts[0][1])+' Z';
  o+=pa(pd,'#fff',1.6)+ci(cx,cy,R*.72,'none',.8,' opacity=".6"');
  pts.forEach(function(q){var x=cx+jr*Math.cos(q[2]),y=cy+jr*Math.sin(q[2]);o+=ci(x,y,nr,'#fff',1.2)+cl(x-nr-4,y,x+nr+4,y)+cl(x,y-nr-4,x,y+nr+4)});
  o+=insF(cx,cy,gI)+axes(cx-R-8,cx+R+8,cy,cx,cy-R-8,cy+R+8);
  var xp=292,x1=xp+A*s,tp=Math.max(1.5,A1*s);o+=pa(P('M',xp,cy-R,'L',xp+tp,cy-R,'L',xp+tp,cy-R*.72,'L',x1,cy-R*.72,'L',x1,cy+R*.72,'L',xp+tp,cy+R*.72,'L',xp+tp,cy+R,'L',xp,cy+R,'Z'),HA1,1.5);
  var I=insS(x1-1,cy,gI,(D.S||D.B*.3)*s);o+=I.s+axes(Math.min(I.x0,xp)-8,I.x1+8,cy,xp,cy-R-8,cy+R+8);
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.H){o+=dV('H',cx-R-13,cy-R,cy+R,f(H),-1,cx-R,cx-R);k.H=1}
  if(D._x.J){var xj=cx+jr*.866,yj=cy+jr*.5;o+=ldr('J',xj,yj,cx+R+8,cy-R*.45,'ø'+f(J),1);k.J=1}
  if(D._x.N){o+=ldr('N',cx,cy-jr,cx-R*.55,cy-R-12,'ø'+f(Nn),-1);k.N=1}
  if(D._x.H2&&D.H2>0){o+=dV('H2',cx+R*.45,cy-D.H2/2*s,cy+D.H2/2*s,'ø'+f(D.H2),1,null,null);k.H2=1}
  if(D._x.A){o+=dH('A',xp,x1,cy+R+15,f(A),cy+R,cy+R*.72);k.A=1}
  if(D._x.A1){o+=dH('A1',xp,xp+tp,cy-R-12,f(A1),cy-R,cy-R);k.A1=1}
  if(D._x.B)o+=bsD(I,cy,cy-R,D,k,!!D.S);
  o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}

/* ---- INA PSFT gergi yatağı: ön görünüşte uzun gövde, bir yuvarlak delik ve bir ayar yuvası ---- */
function psftx(g,D){
  var L=D.L,J=D.J,V=D.V,W=D.W,Nn=D.N,N1=D.N1,N2=D.N2||Nn,U=D.U,A=D.A,A1=D.A1,B1=D.B1||D.B;
  var hh=Math.max(V,W),s=Math.min(184/L,142/hh),cx=128,cy=126,x0=cx-L*s/2,x1=cx+L*s/2,R=hh*s/2,j=J*s/2;VH=238;
  var gI=geo(D.d,B1,V*.8,s),o='',k={},hx1=cx-j,hx2=cx+j;
  o+=pa(P('M',x0+13,cy-R,'L',x1-13,cy-R*.72,'Q',x1,cy-R*.58,x1,cy,'L',x1,cy,'Q',x1,cy+R*.58,x1-13,cy+R*.72,'L',x0+13,cy+R,'Q',x0,cy+R,x0,cy+R-13,'L',x0,cy-R+13,'Q',x0,cy-R,x0+13,cy-R,'Z'),'#fff',1.6);
  o+=ci(cx,cy,V*s/2,'none',1.1)+ci(cx,cy,V*s/2+2,'none',.6,' opacity=".6"');
  var sw=Math.max(6,N1*s),sh=Math.max(4,N2*s);o+=pa(P('M',hx1-sw/2+sh/2,cy-sh/2,'L',hx1+sw/2-sh/2,cy-sh/2,'A',sh/2,sh/2,'0 0 1',hx1+sw/2-sh/2,cy+sh/2,'L',hx1-sw/2+sh/2,cy+sh/2,'A',sh/2,sh/2,'0 0 1',hx1-sw/2+sh/2,cy-sh/2,'Z'),'#fff',1.2);
  o+=ci(hx2,cy,Nn*s/2,'#fff',1.2)+cl(hx2-Nn*s/2-5,cy,hx2+Nn*s/2+5,cy)+cl(hx2,cy-Nn*s/2-5,hx2,cy+Nn*s/2+5);
  o+=insF(cx,cy,gI)+axes(x0-8,x1+8,cy,cx,cy-R-8,cy+R+8);
  var xp=292,xh=xp+A*s,xu=xp+U*s,tp=Math.max(2,A1*s),rr=Math.min(6,U*s*.14);
  o+=pa(P('M',xp,cy-R,'L',xh,cy-R,'L',xh,cy-R*.68,'L',xu,cy-R*.68,'L',xu,cy+R*.68,'L',xh,cy+R*.68,'L',xh,cy+R,'L',xp,cy+R,'Z'),HA1,1.5);
  o+=pa(P('M',xp,cy-R,'L',xp+tp,cy-R,'L',xp+tp,cy+R,'L',xp,cy+R,'Z'),'#fff',1.1);
  var I=insS(xu-1,cy,gI,(B1*.35)*s);o+=I.s+axes(Math.min(I.x0,xp)-8,I.x1+8,cy,xp,cy-R-8,cy+R+8);
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.L){o+=dH('L',x0,x1,cy+R+16,f(L),cy+R,cy+R);k.L=1}
  if(D._x.J){o+=dH('J',hx1,hx2,cy-R-13,f(J),cy,cy);k.J=1}
  if(D._x.V){o+=dV('V',x0-13,cy-V*s/2,cy+V*s/2,'ø'+f(V),-1,cx-V*s/2,cx-V*s/2);k.V=1}
  if(D._x.W){o+=dV('W',x1+13,cy-W*s/2,cy+W*s/2,f(W),1,x1,x1);k.W=1}
  if(D._x.N){o+=ldr('N',hx2,cy,x1-8,cy-R-14,'ø'+f(Nn),1);k.N=1}
  if(D._x.N1){o+=dH('N1',hx1-sw/2,hx1+sw/2,cy+R+34,f(N1),cy+sh/2,cy+sh/2);k.N1=1}
  if(D._x.N2){o+=dV('N2',hx1-sw/2-10,cy-sh/2,cy+sh/2,f(N2),-1,hx1-sw/2,hx1-sw/2);k.N2=1}
  if(D._x.U){o+=dH('U',xp,xu,cy+R+16,f(U),cy+R,cy+R);k.U=1}
  if(D._x.A){o+=dH('A',xp,xh,cy-R-13,f(A),cy-R,cy-R);k.A=1}
  if(D._x.A1){o+=dH('A1',xp,xp+tp,cy+R+34,f(A1),cy+R,cy+R);k.A1=1}
  if(D._x.B1){o+=dH('B1',I.x0,I.x1,cy+R+34,f(B1),cy+R,cy+R);k.B1=1}
  o+=dV('d',I.x1+13,cy-gI.r,cy+gI.r,'ø'+f(D.d),1,I.x1,I.x1);k.d=1;
  return {o:o,k:k};
}

/* ---- INA FLAN..-MST sac yuva yarımı: rulmansız iki delikli oval gövde ---- */
function msts(g,D){
  var H=D.H,L=D.L,J=D.J,Dm=D.D,A=D.A,A1=D.A1||2,Nn=D.N,s=Math.min(176/H,142/L),cx=128,cy=126,R=L*s/2,rl=(H-J)/2*s,j=J*s/2,nr=Nn*s/2;VH=232;
  var o='',k={},c=Math.min(.999,(L/2-(H-J)/2)/(J/2)),al=Math.acos(c),ca=Math.cos(al),sa=Math.sin(al),r=rl;
  o+=pa(P('M',cx+R*ca,cy-R*sa,'L',cx+j+r*ca,cy-r*sa,'A',r,r,'0 0 1',cx+j+r*ca,cy+r*sa,'L',cx+R*ca,cy+R*sa,'A',R,R,'0 0 1',cx-R*ca,cy+R*sa,'L',cx-j-r*ca,cy+r*sa,'A',r,r,'0 0 1',cx-j-r*ca,cy-r*sa,'L',cx-R*ca,cy-R*sa,'A',R,R,'0 0 1',cx+R*ca,cy-R*sa,'Z'),HA1,1.6);
  o+=ci(cx,cy,Dm*s/2,'#fff',1.5)+ci(cx,cy,Dm*s/2+2.5,'none',.7,' opacity=".55"');
  [-1,1].forEach(function(q){var x=cx+q*j;o+=ci(x,cy,nr,'#fff',1.2)+cl(x-nr-4,cy,x+nr+4,cy)+cl(x,cy-nr-4,x,cy+nr+4)});
  o+=axes(cx-j-r-8,cx+j+r+8,cy,cx,cy-R-8,cy+R+8);
  var xp=292,x1=xp+A*s,tp=Math.max(1.6,A1*s),rr=Dm*s/2;
  o+=pa(P('M',xp,cy-R,'L',xp+tp,cy-R,'L',xp+tp,cy-rr,'L',x1,cy-rr*.82,'L',x1,cy+rr*.82,'L',xp+tp,cy+rr,'L',xp+tp,cy+R,'L',xp,cy+R,'Z'),'#fff',1.5);
  for(var zi=0;zi<5;zi++)o+=ln(x1-4-zi*4,cy-rr*.75+zi*2,x1+1-zi*4,cy+rr*.75-zi*2,.7);
  o+=axes(xp-8,x1+8,cy,xp,cy-R-8,cy+R+8);
  o+=ttl(cx,14,'ÖN GÖRÜNÜŞ')+ttl(SCX,14,'KESİT A-A');
  if(D._x.H){o+=dH('H',cx-j-r,cx+j+r,cy+R+16,f(H),cy,cy);k.H=1}
  if(D._x.L){o+=dV('L',cx-j-r-12,cy-R,cy+R,f(L),-1,cx,cx);k.L=1}
  if(D._x.J){o+=dH('J',cx-j,cx+j,cy-R-13,f(J),cy,cy);k.J=1}
  if(D._x.N){o+=ldr('N',cx+j,cy,cx+j+r*.4+7,cy-r-13,'ø'+f(Nn),1);k.N=1}
  if(D._x.D){o+=dV('D',cx+R+13,cy-Dm*s/2,cy+Dm*s/2,'ø'+f(Dm),1,cx+Dm*s/2,cx+Dm*s/2);k.D=1}
  if(D._x.A){o+=dH('A',xp,x1,cy+R+16,f(A),cy+R,cy+rr);k.A=1}
  if(D._x.A1){o+=dH('A1',xp,xp+tp,cy-R-13,f(A1),cy-R,cy-R);k.A1=1}
  return {o:o,k:k};
}

var DR={cart:cart,hang:hang,fb:fb,pfl:pfl,psftx:psftx,msts:msts,pil:pil,tak:tak,fsq:fsq,fov:fov,frd:frd},ORD=['d','D','H','H2','L','L1','J','A','N','N1','N2','H3','H1','A1','A2','V','V1','W','U','B','B1','S','M'];
(window.YDRAW=window.YDRAW||{}).yatakli={
  match:function(ctx){return isFam(ctx)},
  draw:function(ctx,opt){
    if(!ctx||!isFam(ctx))return null;var g=grp(ctx),D=g?dims(ctx,g):null;if(!D){g=pgrp(ctx);if(!g)return null;D=pdims(ctx,g)}if(!D)return null;if(!D._x){D._x={};for(var dk in D)if(typeof D[dk]==='number')D._x[dk]=1}
    opt=opt||{};VH=250;ID=String(opt.id||'yt')+'-';DIM=opt.dim||'#0a2350';HA1='url(#'+ID+'h1)';HA2='url(#'+ID+'h2)';
    var r=DR[TIP[g]](g,D),keys=[],i,q;
    for(i=0;i<ORD.length;i++){q=ORD[i];if(r.k[q]){var qq=q,ll=LBL[g][q],vv=q==='M'?r.k.Mv:f(D[q])+' mm';if(q==='B'&&D._BU){qq='U';ll='Toplam Ünite Derinliği (U)';vv=f(D.U)+' mm'}else if(q==='B'&&D._BB1){qq='B1';ll='Kilit Bilezikli Toplam Genişlik (B1)';vv=f(D.B1)+' mm'}keys.push({k:qq,l:ll,v:vv})}}
    var out=svg(r.o);if(/NaN|undefined|Infinity/.test(out))return null;
    return {svg:out,keys:keys};
  }
};
})();
