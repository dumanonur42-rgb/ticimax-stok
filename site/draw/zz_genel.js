/* Genel aileler (başka modül eşleşmezse): halka kesitli parçalar (hidrolik/pnömatik keçe, yataklama halkası, pul, burç, iğne kafesi, iç bilezik),
   O-ring / X-ring ve V kayışları. Ekrana yazılan her sayı ürün sayfasındaki ölçülerden gelir; ölçü eksik ya da çelişkiliyse çizim yok. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s==null?'':s).replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/â/g,'a').replace(/\s+/g,' ').replace(/^ | $/g,'')}
function one(v,unit){var m=String(v).replace(/\s+/g,' ').replace(/^ | $/g,'').match(unit?/^(\d+(?:[.,]\d+)?) ?mm$/i:/^(\d+(?:[.,]\d+)?)$/);return m?parseFloat(m[1].replace(',','.')):NaN}
function f(n){return String(Math.round(n*1000)/1000).replace('.',',')}
function r1(n){return Math.round(n*10)/10}
/* etiket -> ölçü; aynı anahtar iki kaynakta farklıysa null */
function grab(ctx,map,nounit,strip){var o={},bad=false;(ctx.specs||[]).map(function(z){z.__sp=1;return z}).concat(ctx.onyazi||[]).forEach(function(s){var l=nz(s.l);if(strip)l=l.replace(/ ?\([^)]*\)/g,'').replace(/ (d|fw|ew|bc|c\/b|c|b|do|di|s3)$/,'');for(var k in map){if(map[k].test(l)){var n=one(s.v,!(nounit&&nounit[k])),du=null;if(!(n>0)&&k=='W'){var dw=String(s.v).replace(/\s+/g,'').match(/^\d+x(\d+(?:[.,]\d+)?)mm$/i);if(dw)n=parseFloat(dw[1].replace(',','.'))}if(!(n>0)&&k=='B'){du=String(s.v).replace(/\s+/g,'').match(/^(\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)mm$/i);if(du){n=Math.max(parseFloat(du[1].replace(',','.')),parseFloat(du[2].replace(',','.')))}}if(!(n>0)){if(o[k]==null)o[k]={bad:1};return}
  if(o[k]&&o[k].n!=null&&Math.abs(o[k].n-n)>1e-6){if(k=='B'){if(!o[k].t)o[k].t=f(o[k].n)+'/'+f(n);o[k].n=Math.max(o[k].n,n)}else if(o[k].sp&&!s.__sp)return;else bad=true}else if(!o[k]||o[k].bad)o[k]={n:n,t:du?du[1]+'/'+du[2]:null,l:String(s.l).replace(/\s+/g,' ').replace(/^ | $/g,''),v:String(s.v).replace(/\s+/g,' ').replace(/^ | $/g,''),sp:!!s.__sp};return}}});
 if(bad)return null;for(var k2 in o)if(o[k2].bad)delete o[k2];return o}
function txt(ctx){return nz((ctx.crumbs||[]).join(' | ')+' | '+(ctx.title||''))}
function kind(ctx){ctx=ctx||{};var a=txt(ctx),ti=nz(ctx.title),dd=ctx.data||{};
 if(dd.C>0&&dd.D>0&&dd.B>0&&!(dd.H>0)&&!(dd.L>0)&&(/^(rhp|nsk) /.test(ti)||/yatakli rulman|pillow block/.test(ti)))return 'insert';
 var c0=nz((ctx.crumbs||[])[0]),c1=nz((ctx.crumbs||[])[1]);
 if(/makine( denge)? ayagi/.test(ti)||(ctx.crumbs||[]).some(function(x){return nz(x)=='makine ayaklari'}))return 'elem';
 if((ctx.specs||[]).some(function(z){return nz(z.l)=='taban capi'})&&(ctx.specs||[]).some(function(z){return nz(z.l)=='dis olcusu'}))return 'elem';
 if(/bakalit|\btakoz\b|makine kulpu|\bkulp\b|\bkol\b|\btutamak\b/.test(ti))return 'elem';
 if(/matkap|matkabi|\bfreze\b/.test(ti))return 'takim';
 if(/\bsilindir\b/.test(ti))return 'silindir';
 if(/tekerlek|\bteker\b/.test(ti)&&!/\brulman\b|porya|\bmasa\b|teker masasi/.test(ti))return 'teker';
 if(/pnomatik rakor/.test(a)||/\bnipel\b/.test(ti))return 'rakor';
 if(/\bhortum\b/.test(ti)&&!/rulman/.test(ti))return 'hortum';
 if(/\bkutu\b|\bbox\b|serit kayis|\(\d+ adet\)/.test(ti)||(/takim/.test(ti)&&!/rulman/.test(ti)))return null;
 if(c0=='tekerlekler')return /aksesuar|yedek parca/.test(c1)?null:'teker';
 if(c0=='matkap ve freze')return /matkap uclari|frezeler/.test(c1)?'takim':null;
 if(c0=='pnomatik'){if(/rakor/.test(a))return 'rakor';return c1=='pnomatik silindirler'?'silindir':c1=='pnomatik hortumlar'?'hortum':null}
 if(c0=='makine elemanlari'&&!/rulman/.test(ti)){if(c1=='makine ayaklari'&&ayak(ctx))return 'ayak';return /makine kulp|kollar|tutamak|takoz|rotil ve ayak|makine ayak/.test(c1)?'elem':null}
 if(c0=='rulman'&&/(gergi|adaptor|cektirme|rulman) mansonu/.test(ti))return 'manson';
 if((c1=='kafes ve burclar'||/kaymali burclar/.test(c1))&&/flansli burc/.test(ti))return 'fburc';
 if(/^rhp /.test(ti)&&/yatakli rulman inserti/.test(ti))return 'insert';
 if(/^(ina|fag) /.test(ti)&&/yatak rulmani/.test(ti)&&(ctx.specs||[]).some(function(x){return /^Dış Bilezik Genişliği/.test(x.l)}))return 'insert';
 if(/yatak rulmani|yatakli rulman inserti|insert ball bearing|insert rulman/.test(ti)||/\buc\s?\d{3}\b/.test(ti)&&/yatakli rulman/.test(ti)&&!/unitesi|govde|flansli|ayakli|gergi/.test(ti)){var dd=ctx.data||{},hc=dd.C>0||(ctx.specs||[]).some(function(x){return /^Dış Bilezik Genişliği|^C\b/.test(x.l)});return hc?'insert':'zarf'}
 if(/\begf\d/.test(ti))return 'fburc';
 if(/saplamali kam makara|kam makarali?/.test(ti)&&/\b(cf|pwkre?|nukre?|kre?|krve?|nukr|kr|zl)\s?-?\d/.test(ti))return 'kam';
 if(/kam makarasi|kam makarali?|track roller/.test(ti)&&/\b(natr|natv|nutr|nntr|nast|sto|lr)\s?\d/.test(ti))return 'zarf';
 if(/kam (ve destek )?makarasi|track roller/.test(ti)&&/\b(cf|pwkre?|nukre?|kre?|krve?|nukr|nutr|zl)\s?-?\d/.test(ti))return 'kam';
 if(/kuresel kaymali rulman/.test(ti))return 'zarf';
 if(/forklift/.test(a)&&(ctx.data||{}).d>0)return 'zarf';
 if(/kaymali burc|kaymali yatak|sliding bush|plain bush/.test(a))return 'zarf';
 if(/mafsal rulmani/.test(ti)&&/\bge\d/.test(ti))return 'zarf';
 if(/gergi rulmani|forklift rulmani/.test(ti))return 'zarf';
 if(/banflex/.test(a)&&/v kayisi/.test(a))return 'vk';
 if(/kayis/.test(a)&&/zaman|triger/.test(a)&&!/kasnak|banflex|poliuretan v/.test(a))return 'zaman';
 if((/flans/.test(ti)&&!/rulman/.test(ti))||(/\bset\b/.test(ti)&&!/kompakt set/.test(ti)))return null;
 if(/kayis/.test(a)){if(/zaman|triger|varyator|poly|yuvarlak|kaplin/.test(a))return null;return /kanalli/.test(a)?'pk':'vk'}
 if(/kece/.test(a)&&!/takim|set/.test(ti))return 'zarf';
 if(/tane bilya|celik bilye|misket/.test(a))return 'ball';
 if(/\bmg1(?:2|3)?-\d{2,3}\b/.test(ti))return 'sal';
 if(/gas seal/.test(a))return 'gas';if(/nutring/.test(a))return 'zarf';
 if(/serit yataklama/.test(a))return 'serit';
 if(c1=='tapalar'||/\btapa\b/.test(ti))return 'tapa';
 if(/\bv-ring\b/.test(a))return 'vring';
 if(/serit o-ring/.test(a))return 'kord';
 if(/bonded seal|perflex|copper seal|bakir pul/.test(a))return 'nomseal';
 if(/x-ring/.test(ti))return 'xring';
 if(/o-ring|oring/.test(ti)&&!/back-?up|destek|destegi/.test(ti))return 'oring';
 if(/rod kece|toz kece|piston kece|u-cup|wear ring|yataklama|siyirici|l profilli halka|back-?up|rotary seal|buffer|\bpul\b|\bpulu\b|duz burc|igne kafesi|ic bilezigi/.test(a)&&!/manson/.test(ti))return 'halka';
 if(/kompakt set|l segman/.test(ti))return 'halka';
 var rroot=(ctx.crumbs||[]).some(function(x){return nz(x)=='rulman'||nz(x)=='oto rulmanlari'});
 if(rroot&&!/yatakli|yatak govde|rot basi|mafsal|saplamali|lineer|vidali|manson|somun|konik burc/.test(a))return 'zarf';
 return null}
var MAP={halka:{d:/^(ic cap|igne dizisi ic capi)( \(d\))?$/,D:/^(dis cap|igne dizisi dis capi|yuvarlanma yolu capi)( \([df]\))?$/,B:/^(genislik|yukseklik|kalinlik|uzunluk|kafes genisligi)( \(b\))?$/},
 zarf:{d:/^(ic cap|igne dizisi ic capi|igne alti capi|igne ic cember capi|delik capi|mil pulu ic capi|pul ic capi)$/,D:/^(dis cap|igne dizisi dis capi|yuvarlanma yolu capi|igne dis cember capi|pul dis capi|govde pulu dis capi)$/,B:/^(genislik|yukseklik|kalinlik|uzunluk|kafes genisligi|ic bilezik genisligi|dis bilezik genisligi|pul kalinligi|et kalinligi|genislik\/yukseklik)$/},
 teker:{D:/^teker(le?k)? capi$/,W:/^(teker(le?k)? genisligi|genislik)$/,H:/^((toplam|tum) yukseklik|yukseklik)$/},
 takim:{d:/^cap$/,L:/^(toplam )?boy$/,l:/^helis( kesme)? boyu$/},
 silindir:{d:/^piston capi$/,s:/^strok$/},
 hortum:{d:/^ic cap$/,D:/^dis cap$/},
 zaman:{p:/^(dis adimi|hatve)$/,Lr:/^(adim uzunlugu|hatve uzunlugu|uzunluk)$/,hs:/^toplam kalinlik$/,ht:/^dis yuksekligi$/},
 oring:{d:/^ic cap( \(d\))?$/,W:/^kesit( capi)?$/},
 manson:{d:/^(mil capi|delik capi)$/,B:/^(manson genisligi|manson boyu|genislik)$/,D:/^somun dis capi$/},
 vk:{a:/^(ust genislik|toplam ust genislik|genislik)$/,h:/^(yukseklik|kayis yuksekligi)$/,Lr:/^(referans boy|uzunluk( \((la|lw|lp|li)\))?|etkin uzunluk|dis uzunluk|dis cevre|ic cevre)$/},
 pk:{n:/^kanal sayisi$/,p:/^kanal (adimi|araligi)$/,Lr:/^(etkin uzunluk|uzunluk)$/},
 tapa:{D:/^dis cap$/,H:/^(yukseklik|kalinlik)$/},
 serit:{W:/^genislik$/,T:/^kalinlik$/}};
function beltFill(ctx,k,o){var t=nz(ctx.title),u=(String(ctx.title||'')+' '+(ctx.specs||[]).concat(ctx.onyazi||[]).map(function(z){return z.l+' '+z.v}).join(' ')).toUpperCase();function put(kk,n,lab){if(!o[kk])o[kk]={n:n,l:lab,v:f(n)+' mm'}}
 if(k=='vk'){var bm=String(ctx.title||'').replace(/,/g,'.').match(/\b(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)\b/);if(bm){put('a',+bm[1],'Üst Genişlik');if(+bm[2]>100)put('Lr',+bm[2],'Uzunluk')}var spx=u.match(/\b(SPZ|SPA|SPB|SPC)\s*X\s*(\d{3,5})\s*(LW|LA|LP|LI)?\b/);if(spx)put('Lr',+spx[2],'Uzunluk');var lv=u.match(/\b([358]V)\s*(\d{3,4})\b/);if(lv){var pv={'3V':[9.5,8],'5V':[16,13.5],'8V':[25.4,23]}[lv[1]];if(pv){put('a',pv[0],'Üst Genişlik');put('h',pv[1],'Yükseklik')}put('Lr',Math.round((+lv[2])/10*25.4*10)/10,'Uzunluk')}
 var prof=null;if(/\b(SPZ|XPZ)\b/.test(u))prof=[9.7,8];else if(/\b(SPA|XPA)\b/.test(u))prof=[12.7,10];else if(/\b(SPB|XPB)\b/.test(u))prof=[16.3,14];else if(/\b(SPC|XPC)\b/.test(u))prof=[22,18];
  if(prof){put('a',prof[0],'Üst Genişlik');put('h',prof[1],'Yükseklik')}else if(o.a){var aw=o.a.n,hh=0;if(/duz v|w\/p/.test(t)){var cl=[[10,6],[13,8],[17,11],[22,14],[32,19],[38,23]];for(var qi=0;qi<cl.length;qi++)if(Math.abs(aw-cl[qi][0])<.51)hh=cl[qi][1]}else if(/tirtilli|rpf/.test(t)&&Math.abs(aw-12.5)<.3)hh=8.5;else if(/tirtilli|rpf/.test(t)&&Math.abs(aw-10)<.3)hh=6;if(hh)put('h',hh,'Yükseklik')}
 }
 if(k=='zaman'){var xs=u.match(/\b(?:XS|HTS)?\s*(\d+(?:[.,]\d+)?)M\s*(\d{3,5})\b/i);if(xs){put('p',parseFloat(xs[1].replace(',','.')),'Diş Adımı');put('Lr',+xs[2],'Adım Uzunluğu')}var zw=String(ctx.title||'').match(/\b(\d{2,4})\s*MM\s*(?:CEPTOR|ZAMAN)/i);if(zw)put('W',+zw[1],'Kayış Genişliği');var bw=String(ctx.title||'').match(/\b(\d{2,3})\s*MM\s*GEN[İI]SL[İI]K/i);if(bw)put('W',+bw[1],'Kayış Genişliği');var au=String(ctx.title||'').match(/\b0?(\d{2,3})B?-(YU|RU|ZBS|ZA|ZB)(\d{2})\b/i);if(au){put('z',+au[1],'Diş Sayısı');o.z.v=String(+au[1]);put('W',+au[3],'Kayış Genişliği')}var yf=String(ctx.title||'').match(/\b0?(\d{2,3})\s+(ZBS|RU|YU|ZA|ZB)\s+(\d{2})\b/i);if(yf){put('z',+yf[1],'Diş Sayısı');o.z.v=String(+yf[1]);put('W',+yf[3],'Kayış Genişliği')}}
 if(k=='pk'){var bt=String(ctx.title||'').replace(/,/g,'.').match(/\b(\d{1,2})\s*(PH|PJ|PK|PL|PM)\s*(\d{3,4})\b/i);if(bt){put('n',bt[1],'Kanal Sayısı');if(o.n)o.n.v=bt[1];put('Lr',+bt[3],'Etkin Uzunluk')}
 if(!o.p){var pm=u.match(/\b(PH|PJ|PK|PL|PM|DPK)\b/),pv={PH:1.6,PJ:2.34,PK:3.56,DPK:3.56,PL:4.7,PM:9.4};if(pm&&pv[pm[1]])put('p',pv[pm[1]],'Kanal Adımı')}}
 return o}
function olcu(ctx,o){if(ctx.data&&ctx.data.force)return true;var bad=false;
 if(/forklift rulmani/.test(nz(ctx.title))){(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){if(!/^olcu( bilgisi|ler)?$/.test(nz(s.l)))return;
  var mm2=String(s.v).replace(/\s+/g,'').match(/(\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?)[xX×](\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?)[xX×](\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)?)/);if(!mm2)return;
  ['d','D','B'].forEach(function(kk,ii){var raw=mm2[ii+1],ps=raw.split('/'),ns=ps.map(function(z){return parseFloat(z.replace(',','.'))}),nn=kk=='d'?Math.min.apply(null,ns):Math.max.apply(null,ns);if(!o[kk])o[kk]={n:nn,t:ps.length>1?ps.map(function(z){return z.replace('.',',')}).join('/'):null,l:{d:'İç Çap (d)',D:'Dış Çap (D)',B:'Genişlik (B)'}[kk],v:(ps.length>1?ps.map(function(z){return z.replace('.',',')}).join('/'):String(nn).replace('.',','))+' mm'}})});
  if(o.d&&o.D&&o.B)return true}
 (ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){if(!/^olcu( bilgisi|ler|ler \(tedarikci notu\)| \((ic x dis x en|dxdxb|dxdxc\/b)\))?$/.test(nz(s.l)))return;
  var m=String(s.v).replace(/\s+/g,'').match(/^(\d+(?:[.,]\d+)?)[xX×*](\d+(?:[.,]\d+)?)[xX×*](\d+(?:[.,]\d+)?(?:\/(\d+(?:[.,]\d+)?))?)(mm)?$/);if(!m){if(!/[A-Z]/i.test(String(s.v)))bad=true;return}
  ['d','D','B'].forEach(function(k,i){var txt=m[i+1],n=parseFloat(txt.replace(',','.')),tx=null;if(k=='B'&&m[4]){var n2=parseFloat(m[4].replace(',','.'));n=Math.max(n,n2);tx=m[3].replace('.',',')}var generic=/^olcu( bilgisi|ler| \(tedarikci notu\))?$/.test(nz(s.l));if(o[k]&&Math.abs(o[k].n-n)>1e-6){if(!generic)bad=true}else if(!o[k])o[k]={n:n,t:tx,l:{d:'İç Çap (d)',D:'Dış Çap (D)',B:'Genişlik (B)'}[k],v:(tx||txt.replace('.',','))+' mm'}})});return !bad}
/* makine ayağı: D/d ve H/h etiketleri yalnızca büyük-küçük harfle ayrılır */
function ayak(ctx){var o={},bad=false,R={D:/^D Ölçüsü$/,H:/^H Ölçüsü$/,h:/^h Ölçüsü$/,M:/^d Ölçüsü$/};(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){var l=String(s.l).replace(/\s+/g,' ').replace(/^ | $/g,''),v=String(s.v).replace(/\s+/g,' ').replace(/^ | $/g,'');for(var k in R)if(R[k].test(l)){var n;if(k=='M'){var m=v.match(/^M ?(\d+(?:[.,]\d+)?)$/);n=m?parseFloat(m[1].replace(',','.')):NaN}else n=one(v,true);if(!(n>0)){bad=true;return}if(o[k]&&Math.abs(o[k].n-n)>1e-6)bad=true;else o[k]={n:n,l:l,v:v};return}});
 if(bad||!o.D||!o.H||!o.h||!o.M||!(o.H.n>o.h.n)||!(o.D.n>o.M.n))return null;return o}
function inch(v){var m=/^(?:(\d+)[- ])?(\d+)\/(\d+) ?(?:inc|inç|")$/i.exec(v);if(m)return Math.round(((+m[1]||0)+m[2]/m[3])*25.4*1000)/1000;m=/^(\d+(?:[.,]\d+)?) ?(?:inc|inç|")$/i.exec(v);return m?Math.round(parseFloat(m[1].replace(',','.'))*25.4*1000)/1000:NaN}
/* ham etiketle (büyük/küçük harf ayrımlı) ölçü okuma; çelişki ya da okunamayan değer -> null */
function rd(ctx,R,inc){var o={},bad=false;(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){var l=String(s.l).replace(/\s+/g,' ').replace(/^ | $/g,''),v=String(s.v).replace(/\s+/g,' ').replace(/^ | $/g,'');for(var k in R)if(R[k].test(l)){var n=one(v,true);if(!(n>0)&&inc&&inc[k])n=inch(v);if(!(n>0)){bad=true;return}if(o[k]&&Math.abs(o[k].n-n)>1e-3)bad=true;else if(!o[k])o[k]={n:n,l:l,v:v};return}});return bad?null:o}
var RD={fburc:{d:/^İç çap$/i,D:/^Dış çap$/i,Dfl:/^(Flanş dış çapı|Flanş çapı|Dfl)$/i,B:/^Uzunluk$/i},kam:{d:/^Saplama [çÇ]ap[ıi]( \((d1|d)\))?$/i,D:/^D[ıi][şs] [çÇ]ap( \(D\))?$/i,B:/^Geni[şs]lik( \(B\))?$/i},insert:{d:/^(Mil [çÇ]apı|İç Çap( \(d\))?)$/,D:/^(D|Dış Çap( \(D\))?)$/,C:/^(C|Dış Bilezik Genişliği( \(C\))?)$/,B:/^(B|İç Bilezik Genişliği( \(B\))?)$/,B1:/^(B1|Kilit bileziği dahil toplam genişlik( \(B\))?|Toplam genişlik( \(B1\))?)$/}};
function dfill(ctx,o,ks){var dd=ctx.data||{},LB={d:'İç Çap (d)',D:'Dış Çap (D)',B:'Genişlik (B)',B1:'Toplam Genişlik (B1)',C:'Dış Bilezik Genişliği (C)',Dfl:'Flanş Dış Çapı (Dfl)'};for(var i=0;i<ks.length;i++){var k=ks[i];if(dd[k]>0&&(!o[k]||dd.force))o[k]={n:+dd[k],l:LB[k]||k,v:f(+dd[k])+' mm'}}return o}
var MGT={10:[22.5,17,21,14.5],12:[25,19,23,15],14:[28.5,21,25,17],15:[28.5,0,0,17],16:[28.5,23,27,17],18:[32,27,33,19.5],19:[37,0,0,21.5],20:[37,29,35,21.5],22:[37,31,37,21.5],24:[42.5,33,39,22.5],25:[42.5,34,40,23],28:[49,37,43,26.5],30:[49,39,45,26.5],32:[53.5,42,48,27.5],33:[53.5,42,48,27.5],35:[57,44,50,28.5],38:[59,49,56,30],40:[62,51,58,30],42:[65.5,0,0,30],43:[65.5,54,61,30],45:[68,56,63,30],48:[70.5,59,66,30.5],50:[74,62,70,30.5],53:[78.5,65,73,33],55:[81,67,75,35],58:[85.5,70,78,37],60:[88.5,72,80,38],65:[93.5,77,85,40],68:[96.5,81,90,40],70:[99.5,83,92,40],75:[107,88,97,40],80:[112,95,105,40],85:[120,100,110,41],90:[127,105,115,45],95:[132,110,120,46],100:[137,115,125,47]};
function salDims(ctx){var m=String(ctx.title||'').match(/\bMG1(?:2|3)?-(\d{2,3})\b/i);if(!m)return null;var d=+m[1],z=MGT[d];if(!z)return null;function ob(n,l){return n>0?{n:n,l:l,v:f(n)+' mm'}:null}var o={d:{n:d,l:'Mil Çapı (d1)',v:f(d)+' mm'},D3:ob(z[0],'Salmastra Dış Çapı (d3)'),D6:ob(z[1],'Sabit Halka Dış Çapı (d6)'),D7:ob(z[2],'Yuva Çapı (d7)'),L3:ob(z[3],'Çalışma Boyu (l3)')};(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(x){if(x.l=='Malzeme Kombinasyonu')o.Mat={l:x.l,v:x.v}});return o}
function ballDims(ctx){var m=String(ctx.title||'').replace(',','.').match(/\b(\d+(?:\.\d+)?)\s*mm\b/i);if(!m)return null;var n=+m[1],o={d:{n:n,l:'Bilye Çapı',v:f(n)+' mm'}};var g=String(ctx.title||'').match(/\b(G\d+)\b/i),mt=String(ctx.title||'').match(/\b(52100|100Cr6|AISI\s*440|AISI\s*420)\b/i);if(g)o.G={l:'Tolerans Sınıfı',v:g[1].toUpperCase()};if(mt)o.Mat={l:'Malzeme',v:mt[1].toUpperCase()};return o}
function vringDims(ctx){var m=null;(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(z){if(nz(z.l)=='olcu')m=String(z.v).replace(/\s+/g,'').match(/^(\d+(?:[.,]\d+)?)[xX×](\d+(?:[.,]\d+)?)[xX×](\d+(?:[.,]\d+)?)(?:mm)?$/)});if(!m)m=String(ctx.title||'').replace(/,/g,'.').match(/\b(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)\b/);if(!m)return null;var o={d:{n:+m[1].replace(',','.'),l:'Serbest İç Çap (d)',v:m[1].replace('.',',')+' mm'},c:{n:+m[2].replace(',','.'),l:'Kesit Yüksekliği (c)',v:m[2].replace('.',',')+' mm'},B:{n:+m[3].replace(',','.'),l:'Nominal Genişlik (B)',v:m[3].replace('.',',')+' mm'}};(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(z){if(['Malzeme','Sertlik','Renk'].indexOf(z.l)>=0)o[z.l]={l:z.l,v:z.v}});return o}
function kordDims(ctx){var m=String(ctx.title||'').replace(',','.').match(/^\s*(\d+(?:\.\d+)?)\s*mm/i);if(!m)return null;var n=+m[1],o={W:{n:n,l:'Kesit Çapı',v:f(n)+' mm'}};(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(z){if(['Malzeme','Sertlik','Renk'].indexOf(z.l)>=0)o[z.l]={l:z.l,v:z.v}});return o}
function nomDims(ctx){var m=String(ctx.title||'').match(/(\d+\s+\d+\/\d+|\d+\/\d+|\d+)\s*(?:\"|'')/);if(!m)return null;var o={N:{l:'Nominal Ölçü',v:m[1].replace(/\s+/g,' ')+'"'}};(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(z){if(['Malzeme','Sertlik','Renk'].indexOf(z.l)>=0)o[z.l]={l:z.l,v:z.v}});return o}
function gasDims(ctx){var o={},arr=(ctx.specs||[]).concat(ctx.onyazi||[]),m=null;arr.forEach(function(z){if(nz(z.l)=='olcu')m=String(z.v).replace(/\s+/g,'').match(/^(\d+(?:[.,]\d+)?)[xX×](\d+(?:[.,]\d+)?)(?:[xX×](\d+(?:[.,]\d+)?))?(?:mm)?$/)});
 if(!m)m=String(ctx.title||'').replace(/,/g,'.').match(/\b(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)(?:\s*[xX×]\s*(\d+(?:\.\d+)?))?\b/);if(!m)return null;var d=parseFloat(m[1].replace(',','.')),w=parseFloat(m[2].replace(',','.')),D=d+2*w;
 o.d={n:d,l:'İç Çap (d)',v:f(d)+' mm'};o.W={n:w,l:'Radyal Kesit (W)',v:f(w)+' mm'};o.D={n:D,l:'Dış Çap (D)',v:f(D)+' mm'};if(m[3])o.H={n:parseFloat(m[3].replace(',','.')),l:'Yükseklik (H)',v:m[3].replace('.',',')+' mm'};return o}
function elemDims(ctx){var o={},arr=(ctx.specs||[]).concat(ctx.onyazi||[]);function num(v){var m=String(v).replace(',','.').match(/^\s*(\d+(?:\.\d+)?)\s*mm\s*$/i);return m?+m[1]:NaN}
 arr.forEach(function(z){var l=String(z.l).replace(/\s+/g,' ').replace(/^ | $/g,''),v=String(z.v).replace(/\s+/g,' ').replace(/^ | $/g,''),n=num(v);
  function put(k,lab,text){if(o[k])return;if(text)o[k]={l:lab,v:v};else if(n>0)o[k]={n:n,l:lab,v:f(n)+' mm'}}
  if(/^D( Ölçüsü)?$/.test(l)||l=='Taban çapı')put('D','D Ölçüsü');else if(/^H( Ölçüsü)?$/.test(l))put('H','H Ölçüsü');else if(/^h( Ölçüsü)?$/.test(l))put('h','h Ölçüsü');else if(/^(L Ölçüsü|Ölçü L)$/.test(l))put('L','L Ölçüsü');else if(/^(R Ölçüsü|Ölçü R)$/.test(l))put('R','R Ölçüsü');else if(/^(l1 Ölçüsü|Ölçü l1)$/.test(l))put('l1','l1 Ölçüsü');else if(/^(d Ölçüsü|Diş ölçüsü|Ölçü d)$/.test(l))put('M','Diş Ölçüsü',1)});
 return Object.keys(o).length>=2?o:null}
function rakorDims(ctx){var o={},arr=(ctx.specs||[]).concat(ctx.onyazi||[]);arr.forEach(function(z){var l=nz(z.l),v=String(z.v).replace(/\s+/g,' ').replace(/^ | $/g,'');if(l=='dis olcusu'||l=='baglanti olcusu')o.T={l:'Diş Ölçüsü',v:v};if(l=='hortum capi'||l=='hortum (ic x dis)'||l=='hortum (dis/ic)')o.H={l:'Hortum Ölçüsü',v:v};if(l=='tip'||l=='seri / tip')o.tip={l:'Tip',v:v};if(l=='malzeme')o.malzeme={l:'Malzeme',v:v}});
 if(!o.T||!o.H){var m=String(ctx.title||'').match(/(M\d+(?:[.,]\d+)?|\d+\/\d+(?:\"|'')?)\s*-\s*(\d+(?:[.,]\d+)?(?:x\d+(?:[.,]\d+)?)?)/i);if(m){if(!o.T)o.T={l:'Diş Ölçüsü',v:m[1]};if(!o.H)o.H={l:'Hortum Ölçüsü',v:/x/i.test(m[2])?m[2].replace('.',',')+' mm':m[2].replace('.',',')+' mm'}}}
 if(!o.T){var tm2=String(ctx.title||'').match(/^\s*(M\d+(?:[.,]\d+)?|\d+\/\d+(?:"|'')?)/i);if(tm2)o.T={l:'Diş Ölçüsü',v:tm2[1]}}
 if(!o.T&&!o.H){var hm=String(ctx.title||'').match(/\b(\d+(?:[.,]\d+)?(?:\s*[-x\/]\s*\d+(?:[.,]\d+)?)?)\s*mm\b/i);if(hm)o.H={l:'Hortum Ölçüsü',v:hm[1].replace(/\s+/g,'').replace('.',',')+' mm'};else{var nm=String(ctx.title||'').match(/^\s*(\d+(?:[.,]\d+)?)\s+(?:metal|plastik|hat)\b/i);if(nm)o.H={l:'Hortum Ölçüsü',v:nm[1].replace('.',',')+' mm'}}}return (o.T||o.H)?o:null}
function dims(ctx,k){if(k=='ball')return ballDims(ctx);if(k=='vring')return vringDims(ctx);if(k=='sal')return salDims(ctx);if(k=='kord')return kordDims(ctx);if(k=='nomseal')return nomDims(ctx);if(k=='gas')return gasDims(ctx);if(k=='elem')return elemDims(ctx);if(k=='rakor')return rakorDims(ctx);if(k=='ayak')return ayak(ctx);if(RD[k]){var q=rd(ctx,RD[k],k=='insert'?{d:1}:null);q=dfill(ctx,q||{},k=='insert'?['d','D','C','B','B1']:(k=='fburc'?['d','D','Dfl','B']:(k=='kam'?['d','D','B','C']:['d','D','B'])));if(k=='insert'){if(q.B)q.B.l='İç Bilezik Genişliği (B)';if(q.B1)q.B1.l='Kilit Bileziği Dahil Toplam Genişlik (B1)'}if(k=='kam'){if(q.d)q.d.l='Saplama Çapı (d1)';if(q.B)q.B.l='Toplam Saplama Boyu (B)';if(q.C)q.C.l='Dış Halka Genişliği (C)'}
  if(k=='fburc'&&!(q&&q.d&&q.D&&q.B)){var tm=String(ctx.title||'').match(/(\d+(?:[.,]\d+)?)\s*[x×*X]\s*(\d+(?:[.,]\d+)?)\s*[x×*X]\s*(\d+(?:[.,]\d+)?)(?!\s*[x×*\d\/])/);if(tm){var tv=[tm[1],tm[2],tm[3]].map(function(z){return parseFloat(z.replace(',','.'))}),kk=['d','D','B'];q=q||{};for(var ti2=0;ti2<3;ti2++)if(!q[kk[ti2]])q[kk[ti2]]={n:tv[ti2],l:{d:'İç Çap (d)',D:'Dış Çap (D)',B:'Boy (B)'}[kk[ti2]],v:f(tv[ti2])+' mm'}}}
  if(!q||!q.d||!q.D||!(q.D.n>q.d.n))return null;if(k=='insert'){if(!q.C||(!q.B&&!q.B1)||(q.B&&!(q.B.n>=q.C.n))||(q.B1&&!(q.B1.n>=q.C.n)))return null}else if(!q.B)return null;if(k=='kam'&&!(q.B.n>q.d.n))return null;return q}var o=grab(ctx,MAP[k=='xring'?'oring':k],{n:1},k=='zarf'||k=='manson')||{};o=dfill(ctx,o,['d','D','B']);if(k=='tapa'&&!o.D){(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(z){if(nz(z.l)!='olcu')return;var mm=String(z.v).replace(/\s+/g,'').match(/^(\d+(?:[.,]\d+)?)[xX×](\d+(?:[.,]\d+)?)(?:mm)?$/);if(mm){o.D={n:parseFloat(mm[1].replace(',','.')),l:'Dış Çap (D)',v:mm[1].replace('.',',')+' mm'};o.H={n:parseFloat(mm[2].replace(',','.')),l:'Yükseklik (H)',v:mm[2].replace('.',',')+' mm'}}})}if(k=='teker'&&!o.D){var wm=String(ctx.title||'').match(/\b(?:SBR|ZKZ|ZBP|ZKR|MKR|MKRG|MKT|DKP|ZBZ|HBZ|ZBH|HBH|ZBR|HBR|VBRG|ABR|VBP|VKP|VBPB|ABP|ZKP)\s*(\d{2,3})\b/i);if(wm){o.D={n:+wm[1],l:'Tekerlek Çapı',v:wm[1]+' mm'};var ww={'SBR250':50,'ZBZ125':40,'HBZ150':45,'VBRG150':50,'ABR150':45,'VBP160':50,'ABP80':30,'ABP100':35,'ABP125':40,'ABP150':45,'ZKP80':30,'ZKP125':40},wk=wm[0].toUpperCase().replace(/\s+/g,'');if(ww[wk])o.W={n:ww[wk],l:'Tekerlek Genişliği',v:ww[wk]+' mm'}}}if(k=='teker'&&!o.W){var tm2=String(ctx.title||'').replace(/,/g,'.').match(/\b(\d{2,3})x(\d{2,3})\s*mm/i);if(tm2){if(!o.D)o.D={n:+tm2[1],l:'Tekerlek Çapı',v:tm2[1]+' mm'};o.W={n:+tm2[2],l:'Tekerlek Genişliği',v:tm2[2]+' mm'}}}if(k=='vk'||k=='pk'||k=='zaman')o=beltFill(ctx,k,o);if(k=='zarf'||k=='halka'){var lk=window.YDRAW_STD_LOOKUP?window.YDRAW_STD_LOOKUP(ctx):null;if(lk)['d','D','B'].forEach(function(kk){if(!o[kk]&&lk[kk]>0)o[kk]={n:lk[kk],l:{d:'İç Çap (d)',D:'Dış Çap (D)',B:'Genişlik (B)'}[kk],v:f(lk[kk])+' mm'}});var cod=String(ctx.title||'').replace(/,/g,'.').match(/(?:^|\s)(K|JR)\s*(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)(?:[A-Z].*)?(?:\s|$)/i);if(cod){var cn=[+cod[2],+cod[3],+cod[4]];if(cn[1]>cn[0]&&cn[2]<cn[1]*1.35){['d','D','B'].forEach(function(q,qi){if(!o[q])o[q]={n:cn[qi],l:{d:'İç Çap (d)',D:'Dış Çap (D)',B:'Genişlik (B)'}[q],v:String(cn[qi]).replace('.',',')+' mm'}})}}if((k=='zarf'||k=='halka')&&!(o.d&&o.D&&o.B)){var tm=String(ctx.title||'').match(/(\d+(?:[.,]\d+)?)\s*[x×*X]\s*(\d+(?:[.,]\d+)?)\s*[x×*X]\s*(\d+(?:[.,]\d+)?)(?!\s*[\/x×*\d])/i);if(tm){var tv=[tm[1],tm[2],tm[3]].map(function(z){return parseFloat(z.replace(',','.'))}),kk=['d','D','B'];if(tv[1]>tv[0]&&tv[2]<tv[1])for(var ti3=0;ti3<3;ti3++)if(!o[kk[ti3]])o[kk[ti3]]={n:tv[ti3],l:{d:'İç Çap (d)',D:'Dış Çap (D)',B:'Genişlik (B)'}[kk[ti3]],v:f(tv[ti3])+' mm'}}}
 if(k=='zarf'&&!olcu(ctx,o))return null;if(k=='zarf')o.zarf=1;k='halka'}
 if(!Object.keys(o).length)return null;
 if(k=='teker'){if(!o.D)return null;if(o.H&&!(o.H.n>o.D.n))return null}
 else if(k=='takim'){if(!o.d||!o.L||!(o.L.n>o.d.n))return null;if(o.l&&!(o.l.n<o.L.n))return null}
 else if(k=='silindir'){if(!o.d||!o.s)return null}
 else if(k=='hortum'){if(!o.d||!o.D||!(o.D.n>o.d.n))return null}
 else if(k=='manson'){if(!o.d||!o.B)return null;if(o.D&&!(o.D.n>o.d.n))return null}
 else if(k=='zaman'){if(!o.p)return null;if(o.hs&&o.ht&&!(o.hs.n>o.ht.n))return null}
 else if(k=='tapa'){if(!o.D||!o.H)return null}
 else if(k=='serit'){if(!o.W||!o.T)return null}
 else if(k=='halka'){if(!o.d||!o.D||!o.B||!(o.D.n>o.d.n))return null;
  var m=String(ctx.title||'').match(/(\d+(?:[.,]\d+)?)\s*[x×*X]\s*(\d+(?:[.,]\d+)?)\s*[x×*X]\s*(\d+(?:[.,]\d+)?)(?!\s*[\/x×*\d])/i);
  if(m&&!o.B.t&&!(ctx.data&&ctx.data.force)){var t=[m[1],m[2],m[3]].map(function(s){return parseFloat(s.replace(',','.'))}).sort(function(a,b){return a-b}),v=[o.d.n,o.D.n,o.B.n].sort(function(a,b){return a-b});
   for(var i=0;i<3;i++)if(Math.abs(t[i]-v[i])>0.05&&!(Math.abs(t[i]-o.d.n)<0.05||Math.abs(v[i]-o.d.n)<0.05))return null}}
 else if(k=='oring'||k=='xring'){if(!o.d||!o.W)return null}
 else if(k=='vk'){if(!(o.a||o.h)||!o.Lr||(o.a&&o.h&&o.h.n>o.a.n*1.6))return null;var ang=NaN,ab=false;(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){if(!/^(profil|kanal) acisi$/.test(nz(s.l)))return;var m=String(s.v).replace(/\s+/g,'').match(/^(\d+(?:[.,]\d+)?)°$/);if(!m){ab=true;return}var n=parseFloat(m[1].replace(',','.'));if(ang==ang&&ang!=n)ab=true;ang=n});if(ab)return null;if(!(ang>=20&&ang<=80))ang=40;o.ang=ang}
 else if(k=='pk'){if(!o.n||!o.p||o.n.n!=Math.round(o.n.n)||o.n.n>40)return null}
 return o}
function S(id,dim,H){var g=[];
 var o={ln:function(x1,y1,x2,y2,a){a=a||{};g.push('<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+(a.c||L)+'" stroke-width="'+(a.w||1.4)+'"'+(a.d?' stroke-dasharray="'+a.d+'"':'')+(a.o?' opacity="'+a.o+'"':'')+'/>')},
  ax:function(x1,y1,x2,y2){o.ln(x1,y1,x2,y2,{w:.7,d:'12 3 2 3',o:.65})},
  raw:function(s){g.push(s)},
  T:function(x,y,s,rot){return '<text x="'+r1(x)+'" y="'+r1(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="middle" font-family="inherit" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"'+(rot?' transform="rotate(-90 '+r1(x)+' '+r1(y)+')"':'')+'>'+s+'</text>'},
  dl:function(x1,y1,x2,y2){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+dim+'" stroke-width="1.1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>'},
  ex:function(x1,y1,x2,y2){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+dim+'" stroke-width=".6" opacity=".6"/>'},
  G:function(k,s){g.push('<g class="hl" data-k="'+k+'">'+s+'</g>')},
  /* yatay ölçü: dar aralıkta oklar dışarıdan, yazı sağda */
  hd:function(k,xa,xb,y,lab,ya,yb){var w=lab.length*7.4+8,s=o.ex(xa,ya,xa,y-4)+o.ex(xb,yb==null?ya:yb,xb,y-4);
   if(xb-xa>=w+6)s+=o.dl(xa,y,xb,y)+o.T((xa+xb)/2,y-5,lab);else s+=o.dl(xa-14,y,xa,y).replace(/ marker-start="[^"]*"/,'')+o.dl(xb+14,y,xb,y).replace(/ marker-start="[^"]*"/,'')+o.T(xb+18+w/2,y+4,lab);g.push('<g class="hl" data-k="'+k+'">'+s+'</g>')},
  vd:function(k,x,ya,yb,lab,xe){var s=o.ex(xe,ya,x+5,ya)+o.ex(xe,yb,x+5,yb);
   if(yb-ya>=lab.length*7.4+10)s+=o.dl(x,ya,x,yb)+o.T(x-6,(ya+yb)/2,lab,1);else s+=o.dl(x,ya-14,x,ya).replace(/ marker-start="[^"]*"/,'')+o.dl(x,yb+14,x,yb).replace(/ marker-start="[^"]*"/,'')+o.T(x+lab.length*3.7+6,(ya+yb)/2+4,lab);g.push('<g class="hl" data-k="'+k+'">'+s+'</g>')},
  cap:function(x,t){g.push('<text x="'+x+'" y="'+(H-6)+'" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.4" text-anchor="middle" opacity=".7" font-family="inherit">'+t+'</text>')},
  out:function(){return '<svg viewBox="0 0 460 '+H+'" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg"><defs>'+
   '<pattern id="'+id+'h1" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern>'+
   '<marker id="'+id+'a" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>'+g.join('')+'</svg>'}};
 return o}
function keys(o,order){var a=[];order.forEach(function(k){if(o[k])a.push({k:k,l:o[k].l,v:o[k].v})});return a}
function front(s,fx,cy,R,ri){s.raw('<circle cx="'+fx+'" cy="'+cy+'" r="'+r1(R)+'" fill="#fff" stroke="'+L+'" stroke-width="1.6"/><circle cx="'+fx+'" cy="'+cy+'" r="'+r1(ri)+'" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>');
 s.ax(fx-R-10,cy,fx+R+10,cy);s.ax(fx,cy-R-10,fx,cy+R+10);
 s.ln(fx,cy-R-22,fx,cy-R-13,{w:2.2});s.ln(fx,cy+R+13,fx,cy+R+22,{w:2.2});
 s.raw('<text x="'+(fx+9)+'" y="'+(cy-R-14)+'" fill="'+L+'" font-size="11" font-weight="700" font-family="inherit">A</text><text x="'+(fx+9)+'" y="'+(cy+R+23)+'" fill="'+L+'" font-size="11" font-weight="700" font-family="inherit">A</text>')}
function halka(o,opt){var s=S(opt.id,opt.dim,250),fx=108,cy=120,R=74,d=o.d.n,D=o.D.n,B=o.B.n,sc=2*R/D,h=Math.max(6,(D-d)/2*sc),w=Math.max(8,Math.min(120,B*sc));if(h>R-6)h=R-6;
 front(s,fx,cy,R,R-h);
 var sx=r1(316-w/2),yt=cy-R,yb=cy+R;
 s.raw('<rect x="'+sx+'" y="'+yt+'" width="'+r1(w)+'" height="'+r1(h)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/><rect x="'+sx+'" y="'+r1(yb-h)+'" width="'+r1(w)+'" height="'+r1(h)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 s.ln(sx,yt+h,sx,yb-h,{w:1});s.ln(sx+w,yt+h,sx+w,yb-h,{w:1});s.ax(sx-12,cy,sx+w+12,cy);
 s.hd('B',sx,sx+w,yt-14,o.B.t||f(B),yt-3);
 s.vd('d',sx+w+24,yt+h,yb-h,'Ø'+f(d),sx+w+3);s.vd('D',sx+w+52,yt,yb,'Ø'+f(D),sx+w+3);
 s.cap(fx,'ÖN GÖRÜNÜŞ');s.cap(316,o.zarf?'KESİT A-A · ÖLÇÜ ZARFI':'KESİT A-A');return {svg:s.out(),keys:keys(o,['d','D','B'])}}
function oring(o,opt,x){var s=S(opt.id,opt.dim,250),fx=108,cy=120,R=74,d=o.d.n,W=o.W.n,sc=2*R/(d+2*W),rw=Math.max(5,Math.min(26,W/2*sc));
 front(s,fx,cy,R,R-2*rw);
 var sx=316,ct=cy-R+rw,cb=cy+R-rw;
 function sec(y){if(!x)return '<circle cx="'+sx+'" cy="'+r1(y)+'" r="'+r1(rw)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>';
  var a=rw,b=rw*.38,c=rw*.5,p=[[-a,-a+b],[-a+b,-a],[0,-c],[a-b,-a],[a,-a+b],[c,0],[a,a-b],[a-b,a],[0,c],[-a+b,a],[-a,a-b],[-c,0]],q='M'+r1(sx+p[0][0])+','+r1(y+p[0][1]);
  for(var i=1;i<=12;i++){var u=p[i%12],cx=i%3==1?(u[0]+p[i-1][0])/2+(u[0]>0==u[1]>0?(u[0]>0?b:-b)*.5:(u[0]>0?b:-b)*.5)*0:0;q+=(i%3==1?'Q'+r1(sx+(Math.abs(u[0])>Math.abs(p[i-1][0])?u[0]:p[i-1][0]))+','+r1(y+(Math.abs(u[1])>Math.abs(p[i-1][1])?u[1]:p[i-1][1]))+' ':'L')+r1(sx+u[0])+','+r1(y+u[1])}
  return '<path d="'+q+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>'}
 s.raw(sec(ct)+sec(cb));s.ax(sx-rw-14,cy,sx+rw+14,cy);
 s.hd('W',sx-rw,sx+rw,cy-R-14,(x?'':'Ø')+f(W),ct);
 s.vd('d',sx+rw+26,ct+rw,cb-rw,'Ø'+f(d),sx+3);
 s.cap(fx,'ÖN GÖRÜNÜŞ');s.cap(316,'KESİT A-A');return {svg:s.out(),keys:keys(o,['d','W'])}}
function loop(s,o,cx,cy,w,h){var r=h/2;s.raw('<rect x="'+r1(cx-w/2)+'" y="'+r1(cy-r)+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="none" stroke="'+L+'" stroke-width="5" opacity=".85"/><rect x="'+r1(cx-w/2)+'" y="'+r1(cy-r)+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="6 4"/>');
 if(o.Lr)s.G('Lr',s.T(cx,cy+4,'L = '+f(o.Lr.n)))}
function vk(o,opt){var s=S(opt.id,opt.dim,230),a=o.a?o.a.n:(o.h?o.h.n*2:20),h=o.h?o.h.n:a*.6,sc=Math.min(150/a,104/h),w=a*sc,hh=h*sc,bw=Math.max(w*.3,w-2*hh*Math.tan(o.ang/2*Math.PI/180)),cx=118,yt=62,yb=yt+hh;
 s.raw('<path d="M'+r1(cx-w/2)+','+yt+'L'+r1(cx+w/2)+','+yt+'L'+r1(cx+bw/2)+','+r1(yb)+'L'+r1(cx-bw/2)+','+r1(yb)+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6" stroke-linejoin="round"/>');
 if(o.a)s.hd('a',cx-w/2,cx+w/2,yt-16,f(a),yt-3);if(o.h)s.vd('h',cx+w/2+24,yt,yb,f(h),cx+bw/2+3);
 loop(s,o,342,yt+52,170,74);s.cap(cx,'KESİT');s.cap(342,'KAYIŞ');return {svg:s.out(),keys:keys(o,['a','h','Lr'])}}
function pk(o,opt){var s=S(opt.id,opt.dim,230),n=o.n.n,p=o.p.n,W=Math.min(200,Math.max(60,n*26)),ps=W/n,x0=22,yt=70,hb=Math.min(22,ps*.6),hr=Math.min(26,ps*.75),q='M'+x0+','+yt+'L'+r1(x0+W)+','+yt+'L'+r1(x0+W)+','+r1(yt+hb);
 for(var i=n-1;i>=0;i--){var xr=x0+(i+1)*ps,xl=x0+i*ps;q+='L'+r1(xr-ps*.2)+','+r1(yt+hb+hr)+'L'+r1(xl+ps*.2)+','+r1(yt+hb+hr)+'L'+r1(xl)+','+r1(yt+hb)}
 s.raw('<path d="'+q+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>');
 if(n>1)s.hd('p',x0+ps/2,x0+ps*1.5,yt+hb+hr+26,f(p),yt+hb+hr+3);
 s.G('n',s.T(x0+W/2,yt-10,f(n)+' kanal'));
 loop(s,o,x0+W+24+(460-x0-W-24)/2-6,yt+30,Math.min(180,460-x0-W-48),64);s.cap(x0+W/2,'KESİT');s.cap(x0+W+24+(460-x0-W-24)/2-6,'KAYIŞ');return {svg:s.out(),keys:keys(o,['n','p','Lr'])}}
function teker(o,opt,tab,ctx){var s=S(opt.id,opt.dim,250),D=o.D.n,W=o.W?o.W.n:D*.3,H=tab&&o.H?o.H.n:0,gy=H?196:222,sc=H?Math.min(150/D,172/H):150/D,R=D*sc/2,w=Math.max(10,Math.min(130,W*sc)),cx=112,cy=gy-R,fx=320,py=gy-H*sc;
 s.raw('<circle cx="'+cx+'" cy="'+r1(cy)+'" r="'+r1(R)+'" fill="#fff" stroke="'+L+'" stroke-width="1.6"/><circle cx="'+cx+'" cy="'+r1(cy)+'" r="'+r1(R*.78)+'" fill="none" stroke="'+L+'" stroke-width="1" opacity=".6"/><circle cx="'+cx+'" cy="'+r1(cy)+'" r="'+r1(Math.max(3,R*.14))+'" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>');
 s.raw('<rect x="'+r1(fx-w/2)+'" y="'+r1(cy-R)+'" width="'+r1(w)+'" height="'+r1(2*R)+'" rx="'+r1(Math.min(8,w/3))+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 s.ax(cx-R-8,cy,cx+R+8,cy);s.ax(fx-w/2-10,cy,fx+w/2+10,cy);s.ln(20,gy,440,gy,{w:.8,o:.5});
 if(H){s.ln(cx-R*.75,py,cx+R*.75,py,{w:2.4});s.ln(cx-R*.5,py,cx,cy,{w:1.2});s.ln(cx+R*.5,py,cx,cy,{w:1.2});
  s.ln(fx-w/2-10,py,fx+w/2+10,py,{w:2.4});s.ln(fx-w/2-6,py,fx-w/2-6,cy,{w:1.2});s.ln(fx+w/2+6,py,fx+w/2+6,cy,{w:1.2});
  s.vd('H',fx+w/2+58,py,gy,f(H),fx+w/2+12)}
 s.vd('D',fx+w/2+28,cy-R,gy,'Ø'+f(D),fx+w/2+3);if(o.W){if(H)s.hd('W',fx-w/2,fx+w/2,gy+24,f(W),gy+3);else s.hd('W',fx-w/2,fx+w/2,cy-R-14,f(W),cy-R-3)}
 s.cap(cx,'YAN GÖRÜNÜŞ · ŞEMATİK');s.cap(fx,'ÖN GÖRÜNÜŞ');var kk=keys(H?o:{D:o.D,W:o.W},['D','W','H']);if(ctx)(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(z){var ln=nz(z.l);if(kk.length>=6||!/urun kodu|marka|baglanti tipi|tekerlek malzemesi|yataklama/.test(ln)||!z.v)return;if(!kk.some(function(q){return nz(q.l)==ln}))kk.push({k:'x'+kk.length,l:String(z.l),v:String(z.v)})});return {svg:s.out(),keys:kk}}
function takim(o,opt){var s=S(opt.id,opt.dim,190),d=o.d.n,Lg=o.L.n,x0=40,W=380,h=Math.max(12,Math.min(64,d/Lg*W)),cy=92,fl=o.l?Math.max(20,o.l.n/Lg*W):0;
 s.raw('<rect x="'+x0+'" y="'+r1(cy-h/2)+'" width="'+W+'" height="'+r1(h)+'" fill="#fff" stroke="'+L+'" stroke-width="1.5"/>');
 if(fl){s.raw('<rect x="'+x0+'" y="'+r1(cy-h/2)+'" width="'+r1(fl)+'" height="'+r1(h)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');s.hd('l',x0,x0+fl,cy-h/2-14,f(o.l.n),cy-h/2-3)}
 s.ax(x0-10,cy,x0+W+10,cy);s.hd('L',x0,x0+W,cy+h/2+30,f(Lg),cy+h/2+3);s.vd('d',x0-16,cy-h/2,cy+h/2,'Ø'+f(d),x0-3);
 s.cap(230,'YAN GÖRÜNÜŞ · ŞEMATİK');return {svg:s.out(),keys:keys(o,['d','L','l'])}}
function silindir(o,opt){var s=S(opt.id,opt.dim,200),x0=70,y0=62,W=220,h=76,px=x0+34;
 s.raw('<rect x="'+x0+'" y="'+y0+'" width="'+W+'" height="'+h+'" fill="#fff" stroke="'+L+'" stroke-width="1.6"/><rect x="'+px+'" y="'+(y0+3)+'" width="16" height="'+(h-6)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.3"/><rect x="'+(px+16)+'" y="'+(y0+h/2-8)+'" width="'+(W+60)+'" height="16" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>');
 s.ln(x0+W,y0,x0+W,y0+h/2-8,{w:1.6});s.ln(x0+W,y0+h/2+8,x0+W,y0+h,{w:1.6});s.ax(x0-12,y0+h/2,x0+W+90,y0+h/2);
 s.vd('d',x0-18,y0+3,y0+h-3,'Ø'+f(o.d.n),x0+3);s.hd('s',px+16,x0+W-8,y0+h+28,f(o.s.n),y0+h+3);
 s.cap(230,'KESİT · ŞEMATİK');return {svg:s.out(),keys:keys(o,['d','s'])}}
function hortum(o,opt){var s=S(opt.id,opt.dim,250),cx=200,cy=120,R=74,ri=Math.max(8,Math.min(R-5,R*o.d.n/o.D.n));
 s.raw('<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r1(ri)+'" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>');
 s.ax(cx-R-10,cy,cx+R+10,cy);s.ax(cx,cy-R-10,cx,cy+R+10);
 s.vd('d',cx+R+26,cy-ri,cy+ri,'Ø'+f(o.d.n),cx+3);s.vd('D',cx+R+60,cy-R,cy+R,'Ø'+f(o.D.n),cx+3);
 s.cap(cx,'KESİT');return {svg:s.out(),keys:keys(o,['d','D'])}}
function ayakCiz(o,opt){var s=S(opt.id,opt.dim,260),D=o.D.n,H=o.H.n,h=o.h.n,M=o.M.n,sc=Math.min(200/D,170/H),w=D*sc,hh=H*sc,sh=h*sc,mw=Math.max(6,M*sc),cx=190,gy=214,yt=gy-hh,yb=yt+sh,tw=Math.max(mw+8,w*.45);
 s.raw('<rect x="'+r1(cx-mw/2)+'" y="'+r1(yt)+'" width="'+r1(mw)+'" height="'+r1(sh)+'" fill="#fff" stroke="'+L+'" stroke-width="1.5"/>');
 for(var y=yt+4;y<yb-2;y+=5)s.ln(cx-mw/2,y,cx+mw/2,y+2,{w:.7,o:.6});
 s.raw('<path d="M'+r1(cx-tw/2)+','+r1(yb)+'L'+r1(cx+tw/2)+','+r1(yb)+'L'+r1(cx+w/2)+','+gy+'L'+r1(cx-w/2)+','+gy+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6" stroke-linejoin="round"/>');
 s.ax(cx,yt-10,cx,gy+8);s.ln(20,gy,440,gy,{w:.8,o:.5});
 s.hd('D',cx-w/2,cx+w/2,gy+26,'Ø'+f(D),gy+3);s.G('M',s.T(cx,yt-14,o.M.v));
 s.vd('h',cx+w/2+26,yt,yb,f(h),cx+mw/2+3);s.vd('H',cx+w/2+58,yt,gy,f(H),cx+mw/2+3);
 s.cap(cx,'YAN GÖRÜNÜŞ · ŞEMATİK');return {svg:s.out(),keys:keys(o,['D','M','h','H'])}}
function manson(o,opt){var s=S(opt.id,opt.dim,250),d=o.d.n,B=o.B.n,D=o.D?o.D.n:0,sc=Math.min(240/B,150/(D||d*1.25)),w=Math.max(40,B*sc),r=d*sc/2,cy=118,x0=110,t1=Math.max(3,r*.07),t2=Math.max(7,r*.2),nw=D?Math.max(12,Math.min(w*.3,26)):0,R=D?Math.max(r+t2+4,D*sc/2):0,tl=D?t1:t2,tr=D?t2:t1;
 function strip(sg){return '<path d="M'+x0+','+r1(cy+sg*r)+'L'+r1(x0+w)+','+r1(cy+sg*r)+'L'+r1(x0+w)+','+r1(cy+sg*(r+tr))+'L'+x0+','+r1(cy+sg*(r+tl))+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>'}
 s.raw(strip(-1)+strip(1));
 if(D)s.raw('<rect x="'+r1(x0+2)+'" y="'+r1(cy-R)+'" width="'+r1(nw)+'" height="'+r1(R-r-tl)+'" fill="#fff" stroke="'+L+'" stroke-width="1.4"/><rect x="'+r1(x0+2)+'" y="'+r1(cy+r+tl)+'" width="'+r1(nw)+'" height="'+r1(R-r-tl)+'" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>');
 s.ax(x0-14,cy,x0+w+14,cy);
 s.hd('B',x0,x0+w,cy+(D?R:r+t2)+28,f(B),cy+r+tr+3);s.vd('d',x0+w+26,cy-r,cy+r,'Ø'+f(d),x0+w+3);
 if(D)s.vd('D',x0-22,cy-R,cy+R,'Ø'+f(D),x0+2);
 s.cap(230,'KESİT · ŞEMATİK');return {svg:s.out(),keys:keys(o,['d','D','B'])}}
function fburc(o,opt){var s=S(opt.id,opt.dim,250),d=o.d.n,D=o.D.n,B=o.B.n,Df=o.Dfl?o.Dfl.n:0,sc=Math.min(200/B,130/(Df||D)),w=Math.max(34,B*sc),R=D*sc/2,r=Math.min(R-4,d*sc/2),cy=116,x0=130,fw=Math.max(5,Math.min(12,w*.14)),fr=Df?Df*sc/2:R+Math.max(8,R*.28);
 function sec(g){return '<path d="M'+x0+','+r1(cy+g*r)+'L'+r1(x0+w)+','+r1(cy+g*r)+'L'+r1(x0+w)+','+r1(cy+g*R)+'L'+r1(x0+fw)+','+r1(cy+g*R)+'L'+r1(x0+fw)+','+r1(cy+g*fr)+'L'+x0+','+r1(cy+g*fr)+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>'}
 s.raw(sec(-1)+sec(1));s.ax(x0-14,cy,x0+w+14,cy);
 s.hd('B',x0,x0+w,cy+fr+26,f(B),cy+fr+3,cy+R+3);s.vd('d',x0-24,cy-r,cy+r,'Ø'+f(d),x0-2);s.vd('D',x0+w+28,cy-R,cy+R,'Ø'+f(D),x0+w+3);
 if(Df)s.vd('Dfl',x0+w+58,cy-fr,cy+fr,'Ø'+f(Df),x0+w+3);
 s.cap(230,'KESİT · ŞEMATİK');return {svg:s.out(),keys:keys(o,['d','D','Dfl','B'])}}
function kamCiz(o,opt){var s=S(opt.id,opt.dim,250),d=o.d.n,D=o.D.n,B=o.B.n,C=o.C?o.C.n:0,sc=Math.min(230/B,140/D),w=Math.max(60,B*sc),R=D*sc/2,r=Math.max(4,Math.min(R-5,d*sc/2)),cy=112,x0=110,rw=C?Math.min(w*.65,Math.max(12,C*sc)):w*.4;
 s.raw('<rect x="'+x0+'" y="'+r1(cy-R)+'" width="'+r1(rw)+'" height="'+r1(2*R)+'" rx="3" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6"/><rect x="'+r1(x0+rw)+'" y="'+r1(cy-r)+'" width="'+r1(w-rw)+'" height="'+r1(2*r)+'" fill="#fff" stroke="'+L+'" stroke-width="1.5"/>');
 for(var x=x0+rw+(w-rw)*.45;x<x0+w-2;x+=5)s.ln(x,cy-r,x+2,cy+r,{w:.7,o:.6});
 s.ax(x0-14,cy,x0+w+14,cy);
 s.hd('B',x0,x0+w,cy+R+28,f(B),cy+R+3,cy+r+3);if(C)s.hd('C',x0,x0+rw,cy-R-12,f(C),cy-R-3);s.vd('D',x0-24,cy-R,cy+R,'Ø'+f(D),x0-2);s.vd('d',x0+w+26,cy-r,cy+r,'Ø'+f(d),x0+w+3);
 s.cap(230,'YAN GÖRÜNÜŞ · ŞEMATİK');return {svg:s.out(),keys:keys(o,['d','D','C','B'])}}
function insert(o,opt){var s=S(opt.id,opt.dim,260),d=o.d.n,D=o.D.n,C=o.C.n,Bi=o.B?o.B.n:0,Bt=o.B1?o.B1.n:Bi,Bn=Math.max(Bi,Bt,C*1.35),sc=Math.min(150/D,200/Bn),R=D*sc/2,r=Math.min(R-8,d*sc/2),cw=Math.max(16,C*sc),bw=Math.max(cw+10,Bn*sc),biw=Bi?Math.max(10,Bi*sc):bw,cy=116,cx=230,t=(R-r)*.36;
 function ring(x,y,w,h){return '<rect x="'+r1(x)+'" y="'+r1(y)+'" width="'+r1(w)+'" height="'+r1(h)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>'}
 s.raw(ring(cx-cw/2,cy-R,cw,t)+ring(cx-cw/2,cy+R-t,cw,t)+ring(cx-biw/2,cy-r-t,biw,t)+ring(cx-biw/2,cy+r,biw,t));
 if(Bt>Bi+.01)s.raw(ring(cx-bw/2,cy-r-t,bw-biw,t*.82)+ring(cx-bw/2,cy+r+t*.18,bw-biw,t*.82));
 var br=Math.max(3,(R-r-2*t)/2);s.raw('<circle cx="'+cx+'" cy="'+r1(cy-(R+r)/2)+'" r="'+r1(br)+'" fill="#fff" stroke="'+L+'" stroke-width="1.3"/><circle cx="'+cx+'" cy="'+r1(cy+(R+r)/2)+'" r="'+r1(br)+'" fill="#fff" stroke="'+L+'" stroke-width="1.3"/>');
 s.ax(cx-bw/2-14,cy,cx+bw/2+14,cy);
 s.hd('C',cx-cw/2,cx+cw/2,cy-R-12,f(C),cy-R-3);
 if(Bt)s.hd('B1',cx-bw/2,cx+bw/2,cy+R+25,f(Bt),cy+r+t+3);if(Bi)s.hd('B',cx-biw/2,cx+biw/2,cy+R+(Bt?48:25),f(Bi),cy+r+t+3);
 s.vd('D',cx+bw/2+30,cy-R,cy+R,'Ø'+f(D),cx+cw/2+3);s.vd('d',cx-bw/2-24,cy-r,cy+r,'Ø'+f(d),cx-bw/2-2);
 s.cap(230,'KESİT · ŞEMATİK');return {svg:s.out(),keys:keys(o,['d','D','C','B','B1'])}}
function zaman(o,opt){var s=S(opt.id,opt.dim,230),x0=24,ps=42,n=4,yt=64,sc=ps/o.p.n,pr=o.hs&&o.ht,hb=pr?Math.max(6,Math.min(40,(o.hs.n-o.ht.n)*sc)):14,hr=pr?Math.max(6,Math.min(40,o.ht.n*sc)):14,W=ps*n,q='M'+x0+','+yt+'L'+(x0+W)+','+yt+'L'+(x0+W)+','+r1(yt+hb);
 for(var i=n-1;i>=0;i--){var xl=x0+i*ps;q+='L'+r1(xl+ps*.78)+','+r1(yt+hb)+'L'+r1(xl+ps*.68)+','+r1(yt+hb+hr)+'L'+r1(xl+ps*.32)+','+r1(yt+hb+hr)+'L'+r1(xl+ps*.22)+','+r1(yt+hb)+'L'+xl+','+r1(yt+hb)}
 s.raw('<path d="'+q+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>');
 s.hd('p',x0+ps*.5,x0+ps*1.5,yt-16,f(o.p.n),yt-3);
 if(pr){s.vd('hs',x0+W+22,yt,yt+hb+hr,f(o.hs.n),x0+W+3);s.vd('ht',x0+W+50,yt+hb,yt+hb+hr,f(o.ht.n),x0+W+3)}
 loop(s,o,360,yt+40,150,64);s.cap(x0+W/2,pr?'DİŞ PROFİLİ':'DİŞ PROFİLİ · ŞEMATİK');s.cap(360,'KAYIŞ');return {svg:s.out(),keys:keys(pr?o:{p:o.p,Lr:o.Lr,W:o.W},['p','hs','ht','Lr','W'])}}
function tapaCiz(o,opt){var s=S(opt.id,opt.dim,220),D=o.D.n,H=o.H.n,R=62,w=Math.max(14,Math.min(90,H/D*170)),cx=120,cy=112,fx=310;
 s.raw('<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6"/><rect x="'+r1(fx-w/2)+'" y="'+r1(cy-R)+'" width="'+r1(w)+'" height="'+r1(2*R)+'" rx="5" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 s.ax(cx-R-10,cy,cx+R+10,cy);s.ax(fx-w/2-10,cy,fx+w/2+10,cy);s.vd('D',fx+w/2+32,cy-R,cy+R,'Ø'+f(D),fx+w/2+3);s.hd('H',fx-w/2,fx+w/2,cy+R+24,f(H),cy+R+3);s.cap(cx,'ÖN GÖRÜNÜŞ');s.cap(fx,'YAN GÖRÜNÜŞ');return {svg:s.out(),keys:keys(o,['D','H'])}}
function seritCiz(o,opt){var s=S(opt.id,opt.dim,190),W=o.W.n,T=o.T.n,x0=70,y0=68,w=300,h=Math.max(12,Math.min(70,T/W*300));
 s.raw('<rect x="'+x0+'" y="'+y0+'" width="'+w+'" height="'+r1(h)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6"/>');s.hd('W',x0,x0+w,y0+h+34,f(W),y0+h+3);s.vd('T',x0-20,y0,y0+h,f(T),x0-3);s.cap(230,'KESİT · ŞEMATİK');return {svg:s.out(),keys:keys(o,['W','T'])}}
function rakorCiz(o,opt){var s=S(opt.id,opt.dim,210),cy=105,x0=82,tw=72,bw=90,hw=110,hh=o.H?parseFloat(String(o.H.v).replace(',','.').replace(/[^0-9.].*$/,''))||6:6,h=Math.max(18,Math.min(42,hh*4));
 s.raw('<rect x="'+x0+'" y="'+r1(cy-15)+'" width="'+tw+'" height="30" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 for(var x=x0+8;x<x0+tw-5;x+=9)s.ln(x,cy-15,x+4,cy+15,{w:.8,o:.7});
 s.raw('<path d="M'+r1(x0+tw)+','+r1(cy-24)+'L'+r1(x0+tw+bw)+','+r1(cy-24)+'L'+r1(x0+tw+bw)+','+r1(cy+24)+'L'+r1(x0+tw)+','+r1(cy+24)+'Z" fill="#fff" stroke="'+L+'" stroke-width="1.6"/><rect x="'+r1(x0+tw+bw)+'" y="'+r1(cy-h/2)+'" width="'+hw+'" height="'+r1(h)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 s.ax(x0-15,cy,x0+tw+bw+hw+15,cy);if(o.T)s.G('T',s.T(x0+tw/2,cy-38,o.T.v));if(o.H)s.G('H',s.T(x0+tw+bw+hw/2,cy-h/2-10,'Ø'+o.H.v));if(o.tip)s.cap(230,String(o.tip.v).toUpperCase()+' · ŞEMATİK');else s.cap(230,'RAKOR · ŞEMATİK');return {svg:s.out(),keys:keys(o,['T','H','tip','malzeme'])}}
function elemCiz(o,opt,ctx){var s=S(opt.id,opt.dim,230),cx=230,cy=116,D=o.D?o.D.n:(o.h?o.h.n*2:40),H=o.H?o.H.n:(o.h?o.h.n:45),W=Math.max(34,Math.min(120,D*2)),hh=Math.max(28,Math.min(96,H*1.8));
 if(o.R||o.L){var Lg=(o.R||o.L).n,w=Math.max(90,Math.min(260,Lg*2));s.raw('<rect x="'+r1(cx-w/2)+'" y="'+r1(cy-16)+'" width="'+r1(w)+'" height="32" rx="14" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6"/><circle cx="'+r1(cx-w/2)+'" cy="'+cy+'" r="18" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>');s.hd(o.R?'R':'L',cx-w/2,cx+w/2,cy+54,f(Lg),cy+31)}
 else{s.raw('<ellipse cx="'+cx+'" cy="'+r1(cy+hh/2)+'" rx="'+r1(W/2)+'" ry="12" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/><rect x="'+r1(cx-W/2)+'" y="'+r1(cy-hh/2)+'" width="'+r1(W)+'" height="'+r1(hh)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6"/><ellipse cx="'+cx+'" cy="'+r1(cy-hh/2)+'" rx="'+r1(W/2)+'" ry="12" fill="#fff" stroke="'+L+'" stroke-width="1.5"/>');if(o.D)s.hd('D',cx-W/2,cx+W/2,cy+hh/2+32,f(o.D.n),cy+hh/2+11);if(o.H)s.vd('H',cx+W/2+30,cy-hh/2,cy+hh/2,f(o.H.n),cx+W/2+3);if(o.h&&!o.H)s.vd('h',cx+W/2+30,cy-hh/2,cy+hh/2,f(o.h.n),cx+W/2+3)}
 if(o.M)s.G('M',s.T(cx,cy-hh/2-18,o.M.v));s.cap(cx,'MAKİNE ELEMANI · ŞEMATİK');return {svg:s.out(),keys:keys(o,['D','M','h','H','l1','R','L'])}}
function gasCiz(o,opt){var s=S(opt.id,opt.dim,250),fx=112,cy=120,R=72,ri=Math.max(22,R*o.d.n/o.D.n),sx=292,w=88,h=o.H?Math.max(12,Math.min(72,o.H.n*8)):42,wall=(R-ri)/2;
 front(s,fx,cy,R,ri);s.raw('<rect x="'+sx+'" y="'+r1(cy-R)+'" width="'+w+'" height="'+r1(wall)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/><rect x="'+sx+'" y="'+r1(cy+ri)+'" width="'+w+'" height="'+r1(wall)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 s.ax(sx-14,cy,sx+w+14,cy);s.hd('W',sx,sx+w,cy+R+24,f(o.W.n),cy+R+3);s.vd('d',sx-22,cy-ri,cy+ri,'Ø'+f(o.d.n),sx-2);s.vd('D',sx+w+28,cy-R,cy+R,'Ø'+f(o.D.n),sx+w+3);if(o.H)s.G('H',s.T(sx+w+58,cy,f(o.H.n)+' mm'));s.cap(fx,'ÖN GÖRÜNÜŞ');s.cap(sx+w/2,'KESİT · ŞEMATİK');return {svg:s.out(),keys:keys(o,['d','W','D','H'])}}
function kordCiz(o,opt){var s=S(opt.id,opt.dim,190),cx=145,cy=100,R=44,x0=225,y0=82,w=170,h=28;
 s.raw('<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6"/><rect x="'+x0+'" y="'+y0+'" width="'+w+'" height="'+h+'" rx="'+h/2+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 s.vd('W',cx+R+28,cy-R,cy+R,'Ø'+o.W.v,cx+3);s.cap(cx,'KESİT');s.cap(x0+w/2,'ŞERİT · ŞEMATİK');return {svg:s.out(),keys:keys(o,['W','Malzeme','Sertlik','Renk'])}}
function nomCiz(o,opt){var s=S(opt.id,opt.dim,220),fx=145,cy=110,R=62,ri=34,sx=298,w=64;
 front(s,fx,cy,R,ri);s.raw('<rect x="'+sx+'" y="'+r1(cy-R)+'" width="'+w+'" height="'+r1(R-ri)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/><rect x="'+sx+'" y="'+r1(cy+ri)+'" width="'+w+'" height="'+r1(R-ri)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 s.ax(sx-12,cy,sx+w+12,cy);s.G('N',s.T(230,28,'Nominal '+o.N.v));s.cap(fx,'ÖN GÖRÜNÜŞ');s.cap(sx+w/2,'KESİT · ŞEMATİK');return {svg:s.out(),keys:keys(o,['N','Malzeme','Sertlik','Renk'])}}
function salCiz(o,opt){var s=S(opt.id,opt.dim,250),x0=84,y0=55,w=250,h=130,cy=y0+h/2,r1x=x0+52,r2x=x0+156;
 s.raw('<rect x="'+x0+'" y="'+y0+'" width="'+w+'" height="'+h+'" fill="#fff" stroke="'+L+'" stroke-width="1.5"/><rect x="'+r1x+'" y="'+r1(y0+10)+'" width="54" height="'+r1(h-20)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/><rect x="'+r2x+'" y="'+r1(y0+18)+'" width="58" height="'+r1(h-36)+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5"/>');
 for(var x=r1x+58;x<r2x-4;x+=11)s.raw('<path d="M'+x+','+cy+'c7,-13 14,13 21,0" fill="none" stroke="'+L+'" stroke-width="1"/>');
 s.ax(x0-14,cy,x0+w+14,cy);if(o.L3)s.hd('L3',r1x,r2x+58,y0-14,o.L3.v,y0-3);if(o.D3)s.vd('D3',x0-24,y0,y0+h,'Ø'+o.D3.v,x0+3);if(o.d)s.vd('d',x0+w+26,cy-28,cy+28,'Ø'+o.d.v,x0+w+3);if(o.D7)s.G('D7',s.T(x0+w-12,y0+h+24,'d7 Ø'+o.D7.v));if(o.D6)s.G('D6',s.T(x0+w-12,y0+h+42,'d6 Ø'+o.D6.v));s.cap(230,'MEKANİK SALMASTRA · KESİT');return {svg:s.out(),keys:keys(o,['d','D3','D6','D7','L3','Mat'])}}
function vringCiz(o,opt){var s=S(opt.id,opt.dim,230),fx=118,cy=112,R=62,ri=42,x0=274,w=112;
 front(s,fx,cy,R,ri);s.raw('<path d="M'+x0+','+r1(cy-R)+'L'+r1(x0+54)+','+r1(cy-R)+'L'+r1(x0+70)+','+r1(cy-ri)+'L'+r1(x0+w)+','+r1(cy-ri+8)+'L'+r1(x0+w)+','+r1(cy-ri)+'L'+r1(x0+76)+','+r1(cy-ri-8)+'L'+x0+','+r1(cy-ri)+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/><path d="M'+x0+','+r1(cy+ri)+'L'+r1(x0+76)+','+r1(cy+ri+8)+'L'+r1(x0+w)+','+r1(cy+ri)+'L'+r1(x0+w)+','+r1(cy+ri-8)+'L'+r1(x0+70)+','+r1(cy+ri)+'L'+r1(x0+54)+','+r1(cy+R)+'L'+x0+','+r1(cy+R)+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>');
 s.ax(x0-12,cy,x0+w+12,cy);s.vd('d',x0-22,cy-ri,cy+ri,'Ø'+o.d.v,x0-2);s.vd('c',x0+w+26,cy-R,cy-ri,o.c.v,x0+w+3);s.hd('B',x0,x0+70,cy+R+24,o.B.v,cy+R+3);s.cap(fx,'ÖN GÖRÜNÜŞ');s.cap(x0+w/2,'V-RING KESİT');return {svg:s.out(),keys:keys(o,['d','c','B','Malzeme','Sertlik','Renk'])}}
function ballCiz(o,opt){var s=S(opt.id,opt.dim,210),cx=190,cy=104,R=68;s.raw('<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.7"/><circle cx="'+r1(cx-22)+'" cy="'+r1(cy-24)+'" r="18" fill="#fff" opacity=".55"/>');s.ax(cx-R-10,cy,cx+R+10,cy);s.vd('d',cx+R+30,cy-R,cy+R,'Ø'+o.d.v,cx+3);s.cap(cx,'BİLYE · ŞEMATİK');return {svg:s.out(),keys:keys(o,['d','G','Mat'])}}
Y['zz_genel']={
 match:function(ctx){var k=kind(ctx);return !!(k&&dims(ctx,k))},
 draw:function(ctx,opt){var k=kind(ctx);if(!k)return null;var o=dims(ctx,k);if(!o)return null;opt={dim:(opt&&opt.dim)||'#0a2350',id:String((opt&&opt.id)||'zg')+'z'};
  if((k=='halka'||k=='zarf')&&/kece|u-cup|seal|buffer|kompakt|segman/.test(txt(ctx)))o.zarf=1;if(k=='teker')return teker(o,opt,/tablali/.test(nz(ctx.title)),ctx);if(k=='takim')return takim(o,opt);if(k=='silindir')return silindir(o,opt);if(k=='hortum')return hortum(o,opt);if(k=='ayak')return ayakCiz(o,opt);if(k=='manson')return manson(o,opt);if(k=='fburc')return fburc(o,opt);if(k=='kam')return kamCiz(o,opt);if(k=='insert')return insert(o,opt);if(k=='zaman')return zaman(o,opt);if(k=='ball')return ballCiz(o,opt);if(k=='vring')return vringCiz(o,opt);if(k=='sal')return salCiz(o,opt);if(k=='kord')return kordCiz(o,opt);if(k=='nomseal')return nomCiz(o,opt);if(k=='gas')return gasCiz(o,opt);if(k=='rakor')return rakorCiz(o,opt);if(k=='elem')return elemCiz(o,opt,ctx);if(k=='tapa')return tapaCiz(o,opt);if(k=='serit')return seritCiz(o,opt);return k=='halka'||k=='zarf'?halka(o,opt):k=='oring'?oring(o,opt,false):k=='xring'?oring(o,opt,true):k=='vk'?vk(o,opt):pk(o,opt)}
};
})();
