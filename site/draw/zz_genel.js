/* Genel aileler (başka modül eşleşmezse): halka kesitli parçalar (hidrolik/pnömatik keçe, yataklama halkası, pul, burç, iğne kafesi, iç bilezik),
   O-ring / X-ring ve V kayışları. Ekrana yazılan her sayı ürün sayfasındaki ölçülerden gelir; ölçü eksik ya da çelişkiliyse çizim yok. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s==null?'':s).replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/â/g,'a').replace(/\s+/g,' ').replace(/^ | $/g,'')}
function one(v,unit){var m=String(v).replace(/\s+/g,' ').replace(/^ | $/g,'').match(unit?/^(\d+(?:[.,]\d+)?) ?mm$/i:/^(\d+(?:[.,]\d+)?)$/);return m?parseFloat(m[1].replace(',','.')):NaN}
function f(n){return String(Math.round(n*1000)/1000).replace('.',',')}
function r1(n){return Math.round(n*10)/10}
/* etiket -> ölçü; aynı anahtar iki kaynakta farklıysa null */
function grab(ctx,map,nounit){var o={},bad=false;(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){var l=nz(s.l);for(var k in map){if(map[k].test(l)){var n=one(s.v,!(nounit&&nounit[k])),du=null;if(!(n>0)&&k=='B'){du=String(s.v).replace(/\s+/g,'').match(/^(\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?)mm$/i);if(du){n=Math.max(parseFloat(du[1].replace(',','.')),parseFloat(du[2].replace(',','.')))}}if(!(n>0)){if(o[k]==null)o[k]={bad:1};return}
  if(o[k]&&o[k].n!=null&&Math.abs(o[k].n-n)>1e-6)bad=true;else if(!o[k]||o[k].bad)o[k]={n:n,t:du?du[1]+'/'+du[2]:null,l:String(s.l).replace(/\s+/g,' ').replace(/^ | $/g,''),v:String(s.v).replace(/\s+/g,' ').replace(/^ | $/g,'')};return}}});
 if(bad)return null;for(var k2 in o)if(o[k2].bad){if(k2=='Lr')delete o[k2];else return null}return o}
function txt(ctx){return nz((ctx.crumbs||[]).join(' | ')+' | '+(ctx.title||''))}
function kind(ctx){ctx=ctx||{};var a=txt(ctx),ti=nz(ctx.title);
 if(/takim|\bset\b|kutu|box|serit|flans|\(\d+ adet\)/.test(ti))return null;
 if(/kayis/.test(a)){if(/zaman|triger|varyator|poly|yuvarlak|kaplin/.test(a))return null;return /kanalli/.test(a)?'pk':'vk'}
 if(/x-ring/.test(ti))return 'xring';
 if(/o-ring|oring/.test(ti)&&!/back-?up|destek|destegi/.test(ti))return 'oring';
 if(/rod kece|toz kece|piston kece|u-cup|wear ring|yataklama halka|back-?up|rotary seal|buffer|\bpul\b|\bpulu\b|duz burc|igne kafesi|ic bilezigi/.test(a)&&!/rulman pulu|govde pulu|mil pulu|manson/.test(ti))return 'halka';
 return null}
var MAP={halka:{d:/^(ic cap|igne dizisi ic capi)( \(d\))?$/,D:/^(dis cap|igne dizisi dis capi|yuvarlanma yolu capi)( \([df]\))?$/,B:/^(genislik|yukseklik|kalinlik|uzunluk|kafes genisligi)( \(b\))?$/},
 oring:{d:/^ic cap( \(d\))?$/,W:/^kesit( capi)?$/},
 vk:{a:/^ust genislik$/,h:/^yukseklik$/,Lr:/^(referans boy|uzunluk|etkin uzunluk|dis cevre|ic cevre)$/},
 pk:{n:/^kanal sayisi$/,p:/^kanal (adimi|araligi)$/,Lr:/^(etkin uzunluk|uzunluk)$/}};
function dims(ctx,k){var o=grab(ctx,MAP[k=='xring'?'oring':k],{n:1});if(!o)return null;
 if(k=='halka'){if(!o.d||!o.D||!o.B||!(o.D.n>o.d.n))return null;
  var m=String(ctx.title||'').match(/(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)(?!\s*[\/x×*\d])/i);
  if(m&&!o.B.t){var t=[m[1],m[2],m[3]].map(function(s){return parseFloat(s.replace(',','.'))}).sort(function(a,b){return a-b}),v=[o.d.n,o.D.n,o.B.n].sort(function(a,b){return a-b});
   for(var i=0;i<3;i++)if(Math.abs(t[i]-v[i])>0.05&&!(Math.abs(t[i]-o.d.n)<0.05||Math.abs(v[i]-o.d.n)<0.05))return null}}
 else if(k=='oring'||k=='xring'){if(!o.d||!o.W)return null}
 else if(k=='vk'){if(!o.a||!o.h||o.h.n>o.a.n*1.6)return null;var ang=NaN,ab=false;(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){if(nz(s.l)!='profil acisi')return;var m=String(s.v).replace(/\s+/g,'').match(/^(\d+(?:[.,]\d+)?)°$/);if(!m){ab=true;return}var n=parseFloat(m[1].replace(',','.'));if(ang==ang&&ang!=n)ab=true;ang=n});if(ab||!(ang>=20&&ang<=60))return null;o.ang=ang}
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
function vk(o,opt){var s=S(opt.id,opt.dim,230),a=o.a.n,h=o.h.n,sc=Math.min(150/a,104/h),w=a*sc,hh=h*sc,bw=Math.max(w*.3,w-2*hh*Math.tan(o.ang/2*Math.PI/180)),cx=118,yt=62,yb=yt+hh;
 s.raw('<path d="M'+r1(cx-w/2)+','+yt+'L'+r1(cx+w/2)+','+yt+'L'+r1(cx+bw/2)+','+r1(yb)+'L'+r1(cx-bw/2)+','+r1(yb)+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.6" stroke-linejoin="round"/>');
 s.hd('a',cx-w/2,cx+w/2,yt-16,f(a),yt-3);s.vd('h',cx+w/2+24,yt,yb,f(h),cx+bw/2+3);
 loop(s,o,342,yt+52,170,74);s.cap(cx,'KESİT');s.cap(342,'KAYIŞ');return {svg:s.out(),keys:keys(o,['a','h','Lr'])}}
function pk(o,opt){var s=S(opt.id,opt.dim,230),n=o.n.n,p=o.p.n,W=Math.min(200,Math.max(60,n*26)),ps=W/n,x0=22,yt=70,hb=Math.min(22,ps*.6),hr=Math.min(26,ps*.75),q='M'+x0+','+yt+'L'+r1(x0+W)+','+yt+'L'+r1(x0+W)+','+r1(yt+hb);
 for(var i=n-1;i>=0;i--){var xr=x0+(i+1)*ps,xl=x0+i*ps;q+='L'+r1(xr-ps*.2)+','+r1(yt+hb+hr)+'L'+r1(xl+ps*.2)+','+r1(yt+hb+hr)+'L'+r1(xl)+','+r1(yt+hb)}
 s.raw('<path d="'+q+'Z" fill="url(#'+opt.id+'h1)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>');
 if(n>1)s.hd('p',x0+ps/2,x0+ps*1.5,yt+hb+hr+26,f(p),yt+hb+hr+3);
 s.G('n',s.T(x0+W/2,yt-10,f(n)+' kanal'));
 loop(s,o,x0+W+24+(460-x0-W-24)/2-6,yt+30,Math.min(180,460-x0-W-48),64);s.cap(x0+W/2,'KESİT');s.cap(x0+W+24+(460-x0-W-24)/2-6,'KAYIŞ');return {svg:s.out(),keys:keys(o,['n','p','Lr'])}}
Y['zz_genel']={
 match:function(ctx){var k=kind(ctx);return !!(k&&dims(ctx,k))},
 draw:function(ctx,opt){var k=kind(ctx);if(!k)return null;var o=dims(ctx,k);if(!o)return null;opt={dim:(opt&&opt.dim)||'#0a2350',id:String((opt&&opt.id)||'zg')+'z'};
  if(k=='halka'&&/kece|u-cup|seal|buffer/.test(txt(ctx)))o.zarf=1;return k=='halka'?halka(o,opt):k=='oring'?oring(o,opt,false):k=='xring'?oring(o,opt,true):k=='vk'?vk(o,opt):pk(o,opt)}
};
})();
