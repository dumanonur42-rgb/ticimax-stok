(function () {
  var C='#16203a', HC='#9aa6bd';
  function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }
  function r(n) { return Math.round(n*100)/100; }
  function f(n) { return String(Math.round(n*1000)/1000).replace('.',','); }
  function kind(ctx) { var t=String(ctx.title || '').toUpperCase(); return /\bSSPHS\s*\d/.test(t) ? 'ic' : /\bSSPOS\s*\d/.test(t) ? 'dis' : null; }
  function values(ctx) {
    var out={}, bad=false;
    (ctx.specs || []).concat(ctx.onyazi || []).forEach(function(s) {
      var m=String(s.l).match(/\(([A-Za-z][A-Za-z0-9]*)\)\s*$/), n;
      if(!m) return;
      if(m[1]==='G') { if(!/^M\d+(?:[.,]\d+)?(?:[×x*]\d+(?:[.,]\d+)?)?$/.test(s.v)) return; n=parseFloat(String(s.v).slice(1).replace(',','.')); }
      else { if(!/^\d+(?:[.,]\d+)?\s*mm$/.test(s.v)) return; n=parseFloat(String(s.v).replace(',','.')); }
      if(!(n>0)) return;
      if(out[m[1]] && out[m[1]].v!==s.v) bad=true;
      out[m[1]]={n:n,l:s.l,v:s.v};
    });
    return bad ? null : out;
  }
  function has(v,ks) { return ks.every(function(k) { return v[k] && v[k].n>0; }); }
  function Pen(opt) { this.id=esc(opt.id || 'mf'); this.dim=opt.dim || '#0a2350'; this.g=[]; this.keys=[]; }
  var P=Pen.prototype;
  P.line=function(x1,y1,x2,y2,extra) { return '<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" '+(extra || 'stroke="'+C+'" stroke-width="1.3"')+'/>'; };
  P.text=function(x,y,t) { return '<text x="'+r(x)+'" y="'+r(y)+'" font-size="12.5" font-weight="700" text-anchor="middle" fill="'+this.dim+'">'+esc(t)+'</text>'; };
  P.title=function(x,t) { this.g.push(this.text(x,17,t)); };
  P.path=function(d,fill) { this.g.push('<path d="'+d+'" fill="'+(fill ? 'url(#'+this.id+'-h)' : 'none')+'" stroke="'+C+'" stroke-width="1.4" stroke-linejoin="round"/>'); };
  P.hidden=function(d,fill) { this.g.push('<path d="'+d+'" fill="'+(fill || 'none')+'" stroke="'+C+'" stroke-width=".85" stroke-dasharray="4 2"/>'); };
  P.circle=function(x,y,rad) { this.g.push('<circle cx="'+r(x)+'" cy="'+r(y)+'" r="'+r(rad)+'" fill="none" stroke="'+C+'" stroke-width="1.2"/>'); };
  P.axis=function(x1,y1,x2,y2) { this.g.push(this.line(x1,y1,x2,y2,'stroke="'+C+'" stroke-width=".7" stroke-dasharray="10 3 2 3"')); };
  P.group=function(k,s,body) { this.keys.push({k:k,l:s.l,v:s.v}); this.g.push('<g class="hl" data-k="'+k+'">'+body+'</g>'); };
  P.dimline=function(k,s,a,b,tx,ty,label,refs) {
    var self=this, ext='';
    if(refs) refs.forEach(function(q,i) { var p=i ? b : a; ext+=self.line(q[0],q[1],p[0]+(p[0]===q[0] ? 0 : p[0]>q[0] ? 3 : -3),p[1]+(p[1]===q[1] ? 0 : p[1]>q[1] ? 3 : -3),'stroke="'+self.dim+'" stroke-width=".65"'); });
    this.group(k,s,ext+this.line(a[0],a[1],b[0],b[1],'stroke="'+this.dim+'" stroke-width="1" marker-start="url(#'+this.id+'-a)" marker-end="url(#'+this.id+'-a)"')+this.text(tx,ty,label));
  };
  P.lead=function(k,s,x,y,tx,ty,label) { this.group(k,s,this.line(x,y,tx,ty-12,'stroke="'+this.dim+'" stroke-width="1" marker-start="url(#'+this.id+'-a)"')+this.text(tx,ty,label)); };
  P.result=function() { return {keys:this.keys,svg:'<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 460 260" style="display:block;font-family:inherit"><defs><pattern id="'+this.id+'-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HC+'" stroke-width="1"/></pattern><marker id="'+this.id+'-a" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M10 5 L0 1 L0 9 Z" fill="'+this.dim+'"/></marker></defs>'+this.g.join('')+'</svg>'}; };
  function drawOrig(ctx,opt) {
    var type=kind(ctx), v=values(ctx), female=type==='ic', height=female ? 'L4' : 'L2', center=female ? 'h1' : 'h', thread=female ? 'L3' : 'L1';
    if(!type || !v || !has(v,['d','dk','d2','B','C1','G',height,center,thread]) || (female && !has(v,['d3','d4']))) return null;
    if(v.d.n>=v.dk.n || v.dk.n>=v.d2.n || v.B.n>=v.dk.n || v.C1.n>=v.B.n || Math.abs(v[height].n-v[center].n-v.d2.n/2)>.05 || v[thread].n>=v[center].n) return null;
    var p=new Pen(opt || {}), sc=148/v[height].n, cx=120, sx=342, top=57, bottom=205, head=v.d2.n*sc/2, ball=v.dk.n*sc/2, bore=v.d.n*sc/2, cy=top+head, halfB=v.B.n*sc/2, halfC=v.C1.n*sc/2;
    var neck=(female ? v.d3.n : v.G.n)*sc/2, foot=(female ? v.d4.n : v.G.n)*sc/2, join=cy+Math.sqrt(Math.max(0,head*head-neck*neck)), start=bottom-v[thread].n*sc, mouth=v.G.n*sc/2;
    if(neck>=head || foot>=head || mouth>=foot && female) return null;
    p.title(cx,'ÖN GÖRÜNÜŞ'); p.title(sx,'KESİT A-A');
    p.path('M'+r(cx+neck)+' '+r(join)+' A'+r(head)+' '+r(head)+' 0 1 0 '+r(cx-neck)+' '+r(join)+' L'+r(cx-foot)+' '+bottom+' H'+r(cx+foot)+' Z');
    p.circle(cx,cy,ball); p.circle(cx,cy,bore); p.axis(cx-head-10,cy,cx+head+10,cy); p.axis(cx,top-8,cx,214);
    var inter=Math.sqrt(ball*ball-halfC*halfC), edge=Math.sqrt(ball*ball-halfB*halfB);
    p.path('M'+r(sx-halfC)+' '+top+' H'+r(sx+halfC)+' V'+r(cy-inter)+' A'+r(ball)+' '+r(ball)+' 0 0 0 '+r(sx-halfC)+' '+r(cy-inter)+' Z',true);
    p.path('M'+r(sx-halfC)+' '+r(cy+inter)+' A'+r(ball)+' '+r(ball)+' 0 0 0 '+r(sx+halfC)+' '+r(cy+inter)+' V'+r(cy+head)+' L'+r(sx+foot)+' '+bottom+' H'+r(sx-foot)+' L'+r(sx-halfC)+' '+r(cy+head)+' Z',true);
    p.path('M'+r(sx-halfB)+' '+r(cy-edge)+' A'+r(ball)+' '+r(ball)+' 0 0 1 '+r(sx+halfB)+' '+r(cy-edge)+' V'+r(cy-bore)+' H'+r(sx-halfB)+' Z',true);
    p.path('M'+r(sx-halfB)+' '+r(cy+bore)+' H'+r(sx+halfB)+' V'+r(cy+edge)+' A'+r(ball)+' '+r(ball)+' 0 0 1 '+r(sx-halfB)+' '+r(cy+edge)+' Z',true);
    if(female) {
      [cx,sx].forEach(function(x) {
        p.hidden('M'+r(x-mouth)+' '+(bottom+1)+' V'+r(start)+' H'+r(x+mouth)+' V'+(bottom+1),x===sx ? 'white' : 'none');
        for(var y=start+4;y<bottom-2;y+=6) p.hidden('M'+r(x-mouth)+' '+r(y)+' l3 -2 M'+r(x+mouth)+' '+r(y)+' l-3 2');
      });
    } else {
      [cx,sx].forEach(function(x) { for(var y=start;y<bottom-4;y+=6) { p.path('M'+r(x-foot)+' '+r(y)+' l3 2 l-3 2 M'+r(x+foot)+' '+r(y)+' l-3 2 l3 2'); p.path('M'+r(x-foot+3)+' '+r(y+2)+' L'+r(x+foot-3)+' '+r(y+4)); } });
    }
    p.axis(sx-halfB-12,cy,sx+halfB+12,cy); p.axis(sx,top-8,sx,214);
    p.dimline('d2',v.d2,[cx-head,43],[cx+head,43],cx,33,'d2 Ø'+f(v.d2.n),[[cx-head,cy],[cx+head,cy]]);
    p.dimline('d',v.d,[cx-bore,cy],[cx+bore,cy],cx,cy-7,'Ø'+f(v.d.n));
    p.lead('dk',v.dk,cx+ball*.707,cy-ball*.707,217,59,'dk Ø'+f(v.dk.n));
    p.dimline(height,v[height],[30,top],[30,bottom],36,236,height+' '+f(v[height].n),[[cx,top],[cx-foot,bottom]]);
    p.dimline(center,v[center],[220,cy],[220,bottom],215,236,center+' '+f(v[center].n),[[cx+head,cy],[cx+foot,bottom]]);
    p.lead('G',v.G,cx+mouth,bottom-12,133,253,v.G.v);
    p.dimline('B',v.B,[sx-halfB,226],[sx+halfB,226],sx,249,'B '+f(v.B.n),[[sx-halfB,cy-bore-2],[sx+halfB,cy-bore-2]]);
    p.dimline('C1',v.C1,[sx-halfC,top+6],[sx+halfC,top+6],sx,top-6,'C1 '+f(v.C1.n));
    p.dimline(thread,v[thread],[420,start],[420,bottom],419,237,thread+' '+f(v[thread].n),[[sx+foot,start],[sx+foot,bottom]]);
    return p.result();
  }
var HT="#9aa6bd";
function r1(n){return Math.round(n*10)/10}
function N(s){return String(s||'').replace(/İ/g,'i').replace(/I/g,'i').toLowerCase().replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').trim()}
function num(v){var m=String(v||'').replace(',','.').match(/\d+(?:\.\d+)?/);return m?parseFloat(m[0]):NaN}
function gmatch(ctx){var t=N((ctx.crumbs||[]).join('|')+' '+(ctx.title||'')),ti=N(ctx.title);if(/\bge\d/.test(ti)&&!/rot basi|rod end/.test(ti))return false;return /mafsal rulman|rot basi|rot bashi|rod end|rotul/.test(t)&&!/kece|conta|koruyucu/.test(t)}
function gdims(ctx){var x=ctx.data||{},o={};
 function q(k){return typeof x[k]=='number'&&x[k]>0?x[k]:null}
 o.d=q('d');o.d2=q('d2');o.D=q('D');o.B=q('B');o.C1=q('C1');o.Md=q('Md');o.Mp=q('Mp');
 o.L=q('l2')||q('l4');o.TL=q('l1')||q('l3');o.male=!!q('l2');o.weld=false;
 if(!(o.L>0)&&q('l6')&&q('h2')){o.weld=true;o.L=q('l6');o.H2=q('h2');o.TL=q('h2');o.d6=q('d 6')}
 /* sayfa ölçüleri varsa yalnız eksik ana ölçüyü tamamlar */
 if(!(o.d>0)||!(o.d2>0)||!(o.L>0)||!(o.TL>0)){
  (ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){var l=N(s.l),n=num(s.v);if(!(n>0))return;
   if(!o.d&&/^ic cap/.test(l))o.d=n;
   if(!o.d2&&/^(dis cap|goz dis capi)/.test(l))o.d2=n;
   if(!o.B&&/^genislik/.test(l))o.B=n;
   if(!o.L&&/^(toplam boy|toplam uzunluk|boy|uzunluk)/.test(l))o.L=n;
   if(!o.TL&&/dis boyu|dis uzunlugu/.test(l))o.TL=n});
 }
 if(!(o.d>0&&o.d2>o.d&&o.L>o.d2/2&&o.TL>0&&(o.weld||o.TL<o.L)))return null;
 return o}
function gdraw(ctx,opt){var o=gdims(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'mf',g=[];
 function A(s){g.push(s)}
 function ln(x1,y1,x2,y2,w,ex){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+C+'" stroke-width="'+(w||1.3)+'"'+(ex||'')+'/>'}
 function ci(x,y,r,fill,w,ex){return '<circle cx="'+r1(x)+'" cy="'+r1(y)+'" r="'+r1(Math.max(.5,r))+'" fill="'+(fill||'none')+'" stroke="'+C+'" stroke-width="'+(w||1.3)+'"'+(ex||'')+'/>'}
 function tx(x,y,t,anc,rot){return '<text x="'+r1(x)+'" y="'+r1(y)+'" fill="'+dim+'" font-size="12" font-weight="700" font-family="inherit" text-anchor="'+(anc||'middle')+'" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"'+(rot?' transform="rotate(-90 '+r1(x)+' '+r1(y)+')"':'')+'>'+t+'</text>'}
 function exl(x1,y1,x2,y2){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+dim+'" stroke-width=".6" opacity=".65"/>'}
 function arr(x1,y1,x2,y2){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+dim+'" stroke-width="1.05" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>'}
 function G(k,s){return '<g class="hl" data-k="'+k+'">'+s+'</g>'}
 function hd(k,x1,x2,y,lab,e){var s=(e?exl(x1,e,x1,y-3)+exl(x2,e,x2,y-3):'')+arr(x1,y,x2,y)+tx((x1+x2)/2,y-5,lab);A(G(k,s))}
 function vd(k,x,y1,y2,lab,xe){var s=exl(xe,y1,x+4,y1)+exl(xe,y2,x+4,y2)+arr(x,y1,x,y2)+tx(x-6,(y1+y2)/2,lab,'middle',1);A(G(k,s))}
 var cx=114,cy=114,sc=Math.min(102/o.d2,295/o.L),R=o.d2/2*sc,ri=o.d/2*sc,rb=o.D?o.D/2*sc:ri+Math.max(3,(R-ri)*.35),end=cx+(o.weld?o.H2:o.L)*sc;
 var rodD=(o.Md||Math.max(o.d*.75,o.d2*.32))*sc,rw=Math.max(6,rodD/2),neck=Math.max(12,R*.35),xneck=cx+R*.55,xrod=Math.min(end-o.TL*sc,xneck+neck);
 /* gövde/şapka */
 A(ci(cx,cy,R,'#fff',1.7));
 if(rb>ri+1)A(ci(cx,cy,rb,'none',1.1,' opacity=".75"'));
 A(ci(cx,cy,ri,'#fff',1.7));
 A(ln(cx-R-10,cy,cx+R+10,cy,.7,' stroke-dasharray="12 3 2 3" opacity=".65"')+ln(cx,cy-R-10,cx,cy+R+10,.7,' stroke-dasharray="12 3 2 3" opacity=".65"'));
 /* saplama/gövde: dişli uç sağda */
 var ytop=cy-rw,ybot=cy+rw,p='M'+r1(cx+R*.35)+','+r1(cy-R*.45)+'L'+r1(xrod)+','+r1(ytop)+'L'+r1(end)+','+r1(ytop)+'L'+r1(end)+','+r1(ybot)+'L'+r1(xrod)+','+r1(ybot)+'L'+r1(cx+R*.35)+','+r1(cy+R*.45)+'Z';
 A('<path d="'+p+'" fill="#fff" stroke="'+C+'" stroke-width="1.5" stroke-linejoin="round"/>');
 if(o.male){for(var x=xrod+2;x<end-1;x+=4)A(ln(x,ytop+1,x+2.5,ybot-1,.7,' opacity=".55"'))}
 else if(!o.weld){A(ln(end-2,cy-rw*.45,end-o.TL*sc,cy-rw*.45,.9,' stroke-dasharray="4 2" opacity=".75"')+ln(end-2,cy+rw*.45,end-o.TL*sc,cy+rw*.45,.9,' stroke-dasharray="4 2" opacity=".75"'))}
 /* genişlik kesiti (şematik, yalnız B/C1 ölçüleri) */
 if(o.B&&o.C1){var scw=Math.min(92/o.B,78/o.C1),bx=292,by=48,bw=o.B*scw,cw=o.C1*scw,hsec=24;
  A('<rect x="'+r1(bx-bw/2)+'" y="'+r1(by-hsec/2)+'" width="'+r1(bw)+'" height="'+hsec+'" fill="url(#'+id+'h)" stroke="'+C+'" stroke-width="1.2"/><rect x="'+r1(bx-cw/2)+'" y="'+r1(by-hsec*.38)+'" width="'+r1(cw)+'" height="'+r1(hsec*.76)+'" fill="#fff" stroke="'+C+'" stroke-width="1.2"/>');
  hd('B',bx-bw/2,bx+bw/2,by-hsec/2-7,f(o.B),null);
  hd('C1',bx-cw/2,bx+cw/2,by+hsec/2+15,f(o.C1),null);
  A('<text x="'+bx+'" y="12" fill="'+C+'" font-size="10" font-weight="700" text-anchor="middle" opacity=".7" font-family="inherit" letter-spacing="1.2">GENİŞLİK KESİTİ</text>')}
 /* ölçüler */
 vd('d',cx-R-16,cy-ri,cy+ri,'Ø'+f(o.d),cx-ri);
 vd('d2',cx-R-42,cy-R,cy+R,'Ø'+f(o.d2),cx-R);
 if(o.weld){hd('L',cx-R,end,201,f(o.L),cy);hd('T',cx,end,224,'h2 '+f(o.H2)+' mm',201)}else{hd('L',cx,end,201,f(o.L),cy);
 var ts=xrod,tlab=f(o.TL)+' mm';if(o.Md){tlab='M'+f(o.Md)+(o.Mp?'×'+f(o.Mp):'')+' · '+tlab}
 hd('T',end-o.TL*sc,end,232,tlab,201)}
 A('<text x="230" y="250" fill="'+C+'" font-size="10" font-weight="700" text-anchor="middle" opacity=".7" font-family="inherit" letter-spacing="1.4">'+(o.weld?'KAYNAK UÇLU HİDROLİK MAFSAL · ŞEMATİK':(o.male?'DIŞ DİŞLİ ROT BAŞI · ŞEMATİK':'İÇ DİŞLİ ROT BAŞI · ŞEMATİK'))+'</text>');
 var svg='<svg viewBox="0 0 460 260" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>'+g.join('')+'</svg>';
 var keys=[{k:'d',l:'Delik Çapı (d)',v:f(o.d)+' mm'},{k:'d2',l:'Göz Dış Çapı (d2)',v:f(o.d2)+' mm'},{k:'L',l:o.weld?'Toplam Kaynak Boyu (l6)':'Toplam Boy',v:f(o.L)+' mm'},{k:'T',l:o.weld?'Göz Merkezi - Kaynak Ucu (h2)':'Diş / Diş Boyu',v:o.weld?f(o.H2)+' mm':tlab}];
 if(o.B)keys.push({k:'B',l:'İç Bilezik Genişliği (B)',v:f(o.B)+' mm'});if(o.C1)keys.push({k:'C1',l:'Gövde Genişliği (C1)',v:f(o.C1)+' mm'});
 return {svg:svg,keys:keys}}
function nmbdims(ctx){var o={},thr='';(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(x){var l=N(x.l),n=num(x.v);if(/^ic cap/.test(l)&&n>0)o.d=n;if(/^dis cap/.test(l)&&n>0)o.d2=n;if(/^genislik/.test(l)&&n>0)o.B=n;if(/^yukseklik/.test(l)&&n>0)o.H=n;if(/^dis /.test(l)&&/^M\d/.test(String(x.v)))thr=String(x.v)});
 if(!(o.d>0&&o.d2>o.d&&o.B>0&&o.H>0&&thr))return null;o.thr=thr;o.male=/erkek/.test(N(ctx.title));return o}
function nmbdraw(ctx,opt){var o=nmbdims(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'nm',g=[];
 function A(s){g.push(s)}
 function ln(x1,y1,x2,y2,w,ex){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+C+'" stroke-width="'+(w||1.3)+'"'+(ex||'')+'/>'}
 function ci(x,y,r,fill,w){return '<circle cx="'+r1(x)+'" cy="'+r1(y)+'" r="'+r1(Math.max(.5,r))+'" fill="'+(fill||'none')+'" stroke="'+C+'" stroke-width="'+(w||1.3)+'"/>'}
 function tx(x,y,t,anc,rot){return '<text x="'+r1(x)+'" y="'+r1(y)+'" fill="'+dim+'" font-size="12" font-weight="700" font-family="inherit" text-anchor="'+(anc||'middle')+'" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"'+(rot?' transform="rotate(-90 '+r1(x)+' '+r1(y)+')"':'')+'>'+t+'</text>'}
 function exl(x1,y1,x2,y2){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+dim+'" stroke-width=".6" opacity=".65"/>'}
 function arr(x1,y1,x2,y2){return '<line x1="'+r1(x1)+'" y1="'+r1(y1)+'" x2="'+r1(x2)+'" y2="'+r1(y2)+'" stroke="'+dim+'" stroke-width="1.05" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>'}
 function G(k,z){return '<g class="hl" data-k="'+k+'">'+z+'</g>'}
 function hd(k,x1,x2,y,lab){A(G(k,arr(x1,y,x2,y)+tx((x1+x2)/2,y-5,lab)))}
 function vd(k,x,y1,y2,lab){A(G(k,arr(x,y1,x,y2)+tx(x-6,(y1+y2)/2,lab,'middle',1)))}
 var cx=125,cy=126,sc=132/o.d2,R=o.d2/2*sc,ri=o.d/2*sc,rb=ri+(R-ri)*.42,xrod=cx+R*.42,end=o.d<14?334:390,rw=Math.max(7,ri*.42),neck=xrod+24;
 /* ön görünüş: küresel göz + dişli saplama; saplama boyu ölçüsüz/şematik */
 A(ci(cx,cy,R,'#fff',1.7)+ci(cx,cy,rb,'none',1,'')+ci(cx,cy,ri,'#fff',1.6));
 A(ln(cx-R-9,cy,cx+R+9,cy,.7,' stroke-dasharray="12 3 2 3" opacity=".65"')+ln(cx,cy-R-9,cx,cy+R+9,.7,' stroke-dasharray="12 3 2 3" opacity=".65"'));
 var yt=cy-rw,yb=cy+rw,p='M'+r1(cx+R*.2)+','+r1(cy-R*.42)+'L'+r1(neck)+','+r1(yt)+'L'+r1(end)+','+r1(yt)+'L'+r1(end)+','+r1(yb)+'L'+r1(neck)+','+r1(yb)+'L'+r1(cx+R*.2)+','+r1(cy+R*.42)+'Z';
 A('<path d="'+p+'" fill="#fff" stroke="'+C+'" stroke-width="1.5" stroke-linejoin="round"/>');
 if(o.male){for(var x=neck+4;x<end-2;x+=4)A(ln(x,yt+1,x+2.5,yb-1,.7,' opacity=".55"'))}else{A(ln(end-4,cy-rw*.45,neck+10,cy-rw*.45,.9,' stroke-dasharray="4 2" opacity=".75"')+ln(end-4,cy+rw*.45,neck+10,cy+rw*.45,.9,' stroke-dasharray="4 2" opacity=".75"'))}
 /* genişlik kesiti: B iç bilezik, H gövde */
 var bx=328,by=70,scw=Math.min(110/o.B,90/o.H),bw=o.B*scw,hw=o.H*scw;
 A('<rect x="'+r1(bx-bw/2)+'" y="'+r1(by-13)+'" width="'+r1(bw)+'" height="26" fill="url(#'+id+'h)" stroke="'+C+'" stroke-width="1.2"/><rect x="'+r1(bx-hw/2)+'" y="'+r1(by-20)+'" width="'+r1(hw)+'" height="40" fill="#fff" stroke="'+C+'" stroke-width="1.2"/>');
 hd('B',bx-bw/2,bx+bw/2,by-25,f(o.B)+' mm');hd('H',bx-hw/2,bx+hw/2,by+32,f(o.H)+' mm');
 vd('d',cx-R-17,cy-ri,cy+ri,'Ø'+f(o.d));vd('d2',cx-R-43,cy-R,cy+R,'Ø'+f(o.d2));
 A(G('G',tx((neck+end)/2,224,o.thr)));
 A('<text x="'+cx+'" y="18" fill="'+dim+'" font-size="10" font-weight="700" letter-spacing="1.4" text-anchor="middle" opacity=".72" font-family="inherit">ÖN GÖRÜNÜŞ · ŞEMATİK</text><text x="'+bx+'" y="18" fill="'+dim+'" font-size="10" font-weight="700" letter-spacing="1.4" text-anchor="middle" opacity=".72" font-family="inherit">GENİŞLİK KESİTİ</text>');
 var svg='<svg viewBox="0 0 460 250" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>'+g.join('')+'</svg>';
 return {svg:svg,keys:[{k:'d',l:'Delik Çapı (d)',v:f(o.d)+' mm'},{k:'d2',l:'Göz Dış Çapı (D)',v:f(o.d2)+' mm'},{k:'B',l:'İç Bilezik Genişliği (B)',v:f(o.B)+' mm'},{k:'H',l:'Gövde Genişliği (H)',v:f(o.H)+' mm'},{k:'G',l:'Diş',v:o.thr}]}
}
  (window.YDRAW=window.YDRAW || {}).mafsal={
    match:function(ctx) { return !!kind(ctx)||gmatch(ctx); },
    draw:function(ctx,opt) { if(kind(ctx))return drawOrig(ctx,opt);return gmatch(ctx)?(gdraw(ctx,opt)||nmbdraw(ctx,opt)):null }
  };
}());
