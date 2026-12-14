/* Forklift mast/zincir makarası rulmanları: Wanda katalog ölçüleri (d,D,D1,C,C1,B) ile şematik kesit.
   Ekrana yazılan her ölçü ctx.data içindeki doğrulanmış katalog değerinden gelir. */
(function(){
function nz(s){return String(s==null?'':s).replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').trim()}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function R(n){return Math.round(n*10)/10}
function dimText(ctx){var v='';((ctx.specs||[]).concat(ctx.onyazi||[])).forEach(function(q){if(v)return;var l=nz(q.l);if(/^olcu( bilgisi|ler|ler \(tedarikci notu\))?( \(.*\))?$/.test(l)&&/\d/.test(q.v))v=String(q.v)});return v}
function parseDimText(v,ctx){
 var t=String(v||'').replace(/,/g,'.').replace(/[×*X]/g,'x').replace(/mm/ig,' '),m=t.match(/^\s*(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*(?:x\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*)+)/);
 if(!m)return null;
 var rawg=m[1].split('x').map(function(g){return g.split('/')}),gs=rawg.map(function(g){return g.map(function(x){return parseFloat(x)}).filter(function(x){return x>0})}).filter(function(g){return g.length});
 if(gs.length<3)return null;
 // Tedarikçi notlarında C/B sonrası OEM kodu çoğu kez boşluksuz bitişik yazılmış (45/3380613K gibi).
 // Genişlik 250 mm üstüne çıkıyorsa ilk iki hane genişlik kabul edilir; ölçü zaten ham olarak da ayrıca korunur.
 for(var gi=2;gi<gs.length;gi++)for(var gj=0;gj<gs[gi].length;gj++){
  var rs=(rawg[gi]&&rawg[gi][gj])||'';if(gs[gi][gj]>250)gs[gi][gj]=parseFloat(rs.slice(0,2));
 }
 var z={raw:String(v||'')},g0=gs[0]||[],g1=gs[1]||[],g2=gs[2]||[],g3=gs[3]||[],g4=gs[4]||[];
 var tx=nz((ctx&&ctx.title||'')+' '+((ctx&&ctx.crumbs)||[]).join(' ')+' '+((ctx&&ctx.specs)||[]).map(function(q){return q.l+' '+q.v}).join(' '));
 var side=/\bsr\d|yan kilavuz|saplamali makara|side roller|\bc\d+(?:\.\d+)?x/.test(tx),chain=/\bcg\d|zincir makara|chain pulley/.test(tx),cra=/\b(?:cr[abc]|cba)\d/.test(tx);
 z.d=Math.min.apply(null,g0);
 function one(a){return a&&a.length?a[0]:0}
 function valid(){return z.d>0&&z.D>z.d&&(z.B>0||z.C>0)&&z.D<650&&(z.B||0)<250&&(z.C||0)<250}
 function validCra(){return z.D>0&&(z.d>0||z.T>0)&&(z.B>0||z.H>0)}
 // Kombine makara (CRA/CRB/CRC) tedarikçi notları ayrı bir sıra kullanır; zincir makarası gibi yorumlanmamalı.
 if(cra){
  z.shape='craStd';
  if(gs.length==5&&g0.length==1&&g1.length==1&&g2.length==1&&g3.length==1&&g4.length==1){
   z.d=g0[0];z.H=g1[0];z.T=g2[0];z.D=g3[0];z.B=g4[0];return validCra()?z:null;
  }
  if(gs.length==3&&g1.length==2&&g2.length==2){
   z.D=g0[0];z.T=g1[0];z.d=g1[1];z.H=g2[0];z.B=g2[1];return validCra()?z:null;
  }
  if(gs.length==4&&g0.length==1&&g1.length==1&&g2.length==1&&g3.length==1&&g0[0]>g2[0]&&g1[0]>g0[0]){
   z.T=g0[0];z.D=g1[0];z.d=g2[0];z.B=g3[0];return validCra()?z:null;
  }
  if(gs.length>=3&&g0.length==1&&g1.length==1){
   z.d=g0[0];z.D=g1[0];
   if(g2.length>1)z.B=g2[0];else if(gs.length>=4&&g3[0]>0)z.B=g3[0];else z.B=g2[0];
   if(gs.length>=4&&g2.length==1&&g2[0]<z.D&&Math.abs(g2[0]-z.d)<.01)z.C=z.B;
   return validCra()?z:null;
  }
  return null;
 }
 // Yan makaralarda tedarikçi sırası: d x D x C x L/B, d x D x C x L veya d x B x L x D x C.
 if(side){
  if(gs.length==5&&g0.length==1&&g1.length==1&&g2.length==1&&g3.length==1&&g4.length==1){
   z.d=g0[0];z.B=Math.min(g1[0],g2[0]);z.L=Math.max(g1[0],g2[0]);z.D=g3[0];z.C=g4[0];z.shape='srasm';return valid()?z:null;
  }
  if(gs.length==4&&g0.length==1&&g1.length==1&&g2.length==1&&g3.length==2){
   z.d=g0[0];z.D=g1[0];z.C=g2[0];z.B=Math.min(g3[0],g3[1]);z.L=Math.max(g3[0],g3[1]);z.shape='srasm';return valid()?z:null;
  }
  if(gs.length==4&&g0.length==1&&g1.length==1&&g2.length==1&&g3.length==1){
   z.d=g0[0];z.D=g1[0];z.C=g2[0];z.L=g3[0];z.shape='srstud';return valid()?z:null;
  }
 }
 // Basamaklı/zincir makaralarında tedarikçi sırası çoğu zaman d x D1 x D x C/B veya d x D1 x D x C x B.
 // İkinci çapın ardından daha büyük üçüncü çap gelmesi bunu tip/model yazmasa bile gösterir.
 if(gs.length>=4&&g1.length==1&&g2.length==1&&g2[0]>g1[0]*1.04){
  z.d=g0[0];z.D1=g1[0];z.D=g2[0];
  if(g3.length>1){z.C=g3[0];z.B=g3[1]}
  else{z.C=g3[0]||0;z.B=(g4[0]||z.C)}
  z.shape='step';return valid()?z:null;
 }
 // Basit mast/zincir makarası: d x D x C/B veya d x D x C x B.
 z.D=Math.max.apply(null,g1);if(g1.length>1)z.D1=Math.min.apply(null,g1);
 if(g2.length>1){
  if(gs.length==3){z.C=g2[0];z.B=g2[1]}
  else{z.C=g2[0];z.C1=g2[1];if(g3[0]>0)z.B=g3[0]}
 }else{
  if(gs.length==3){z.B=g2[0];z.C=g2[0]}
  else{z.C=g2[0];z.B=(g3[0]||g2[0])}
 }
 // Dört ayrı sayı zincir makarasının d x D1 x D x C biçimine benziyorsa genişliği yanlış eksene koyma.
 if(chain&&gs.length==4&&g1.length==1&&g2.length==1&&g2[0]>g1[0]*1.04&&g2[0]<z.D){
  z.D1=g1[0];z.D=g2[0];z.C=g3[0]||g2[0];z.B=z.C;z.shape='step';
 }
 if(!(z.d>0&&z.D>z.d&&(z.B>0||z.C>0)&&z.D<650&&(z.B||0)<250&&(z.C||0)<250))return null;
 return z;
}
function td(ctx){var d=ctx.data||{},iscra=/\b(?:cr[abc]|cba)\d/.test(nz((ctx.title||'')+' '+((ctx.crumbs)||[]).join(' ')));if(d.d>0&&d.D>0&&(d.B>0||d.C>0)&&(!iscra||d.exact))return d;if(iscra){var cpd=parseDimText(dimText(ctx),ctx);if(cpd)return Object.assign({},d,cpd);if(d.d>0&&d.D>0&&(d.B>0||d.C>0))return d}var z={};((ctx.specs||[]).concat(ctx.onyazi||[])).forEach(function(q){var l=nz(q.l),v=parseFloat(String(q.v).replace(',','.'));if(!(v>0))return;if(l=='ic cap (d)')z.d=z.d||v;if(l=='dis cap (d)')z.D=z.D||v;if(l=='genislik (b)')z.B=z.B||v;if(l=='genislik (c)')z.C=z.C||v;if(l=='genislik (c/b)'){var cbm=String(q.v).replace(/,/g,'.').match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);if(cbm){z.C=+cbm[1];z.B=+cbm[2]}}});if(z.d>0&&z.D>0&&(z.B>0||z.C>0))return z;var pd=parseDimText(dimText(ctx),ctx);if(pd)return pd;var tt=String(ctx.title||'').replace(/,/g,'.');var sm=tt.match(/(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)\s*[xX×*]\s*(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)\s*[xX×*]\s*(\d+(?:\.\d+)?)/);if(sm)return {C1:+sm[1],B:+sm[2],d:+sm[3],D:+sm[4],C:+sm[5]};var cb=tt.match(/(\d+(?:\.\d+)?)\s*[xX×*]\s*(\d+(?:\.\d+)?)\s*[xX×*]\s*(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)(?!\d)/);if(cb)return {d:+cb[1],D:+cb[2],C:+cb[3],B:+cb[4]};var m=tt.match(/(\d+(?:\.\d+)?)\s*[xX×*]\s*(\d+(?:\.\d+)?)\s*[xX×*]\s*(\d+(?:\.\d+)?)/);if(m)return {d:+m[1],D:+m[2],B:+m[3],C:+m[3]};return null}
function match(ctx){var a=nz((ctx.crumbs||[]).join(' | ')+' '+(ctx.title||''));return /forklift|mast makara|zincir makara/.test(a)}
function T(x,y,s,dim,anc,rot){return '<text x="'+R(x)+'" y="'+R(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="'+(anc||'middle')+'"'+(rot?' transform="rotate(-90 '+R(x)+' '+R(y)+')"':'')+' stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke" font-family="inherit">'+s+'</text>'}
function line(x1,y1,x2,y2,dim,w,m,id){return '<line x1="'+R(x1)+'" y1="'+R(y1)+'" x2="'+R(x2)+'" y2="'+R(y2)+'" stroke="'+dim+'" stroke-width="'+(w||1)+'"'+(m?' marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"':'')+'/>'}
function hd(id,dim,k,x1,x2,y,lab,ly){return '<g class="hl" data-k="'+k+'">'+line(x1,y,x2,y,dim,1.1,1,id)+T((x1+x2)/2,ly==null?y-5:ly,lab,dim)+'</g>'}
function vd(id,dim,k,x,y1,y2,lab,ex){return '<g class="hl" data-k="'+k+'">'+(ex||'')+line(x,y1,x,y2,dim,1.1,1,id)+T(x-5,(y1+y2)/2,lab,dim,'middle',1)+'</g>'}
function schematic(ctx,opt){var dim=(opt&&opt.dim)||'#0a2350',L='#16203a',HT='#9aa6bd',id=(opt&&opt.id)||'fls';
 function rr(x,y,r,fill,sw){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+L+'" stroke-width="'+(sw||1.5)+'"/>'}
 var tt=String(ctx.title||''),pd=0,pD=0,pB=0,mm=tt.match(/\bMG(\d+(?:\.\d+)?)/i);if(mm)pd=+mm[1];mm=tt.match(/\bCRA(\d+(?:\.\d+)?)/i);if(mm)pD=+mm[1];mm=tt.match(/\bSR(\d+(?:\.\d+)?)B(\d+(?:\.\d+)?)-/i);if(mm){pB=+mm[1];pD=+mm[2]}else{mm=tt.match(/\bSR\d+[A-Z](\d+(?:\.\d+)?)-/i);if(mm)pD=+mm[1]}
 var g='',cx=112,cy=118;g+=rr(cx,cy,70,'url(#'+id+'h)',1.7)+rr(cx,cy,48,'#fff',1.3)+rr(cx,cy,30,'url(#'+id+'h)',1.3)+rr(cx,cy,17,'#fff',1.2);
 g+='<line x1="30" y1="118" x2="194" y2="118" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>';
 var x=268,y=68,w=116,h=100,ttu=tt.toUpperCase();
 if(/\bCRA/.test(ttu)){
  g+='<rect x="272" y="91" width="112" height="66" rx="5" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><rect x="292" y="72" width="72" height="20" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/><path d="M310,72v-27h36v27z" fill="#fff" stroke="'+L+'" stroke-width="1.4"/><circle cx="328" cy="55" r="8" fill="url(#'+id+'h)" stroke="'+L+'"/>';
 }else if(/\bSR/.test(ttu)){
  g+='<path d="M270,86h88l24,18v50l-24,18h-88z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><rect x="313" y="165" width="24" height="43" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/><path d="M313,175h24M313,185h24M313,195h24" stroke="'+L+'" stroke-width=".8"/>';
 }else if(/\b\d+TA/.test(ttu)){
  g+='<rect x="274" y="72" width="104" height="94" rx="5" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><rect x="218" y="109" width="216" height="20" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/><rect x="206" y="99" width="34" height="40" fill="#fff" stroke="'+L+'" stroke-width="1.4"/><rect x="412" y="99" width="34" height="40" fill="#fff" stroke="'+L+'" stroke-width="1.4"/><circle cx="223" cy="119" r="8" fill="#fff" stroke="'+L+'"/><circle cx="429" cy="119" r="8" fill="#fff" stroke="'+L+'"/>';
 }else{
  g+='<path d="M'+x+','+y+'h'+(w-22)+'l22,18v64l-22,18h-'+(w-22)+'z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6" stroke-linejoin="round"/>';
  g+='<path d="M'+(x+22)+','+(y+22)+'h66l16,13v38l-16,13h-66z" fill="#fff" stroke="'+L+'" stroke-width="1.2"/>';
 }
 g+='<line x1="'+(x-16)+'" y1="118" x2="'+(x+w+18)+'" y2="118" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>';
 var keys=[],raw=dimText(ctx);function xe(q){return String(q).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};if(raw){var rt=raw.length>72?raw.slice(0,69)+'…':raw;g+='<g class="hl" data-k="OLCU"><text x="230" y="18" fill="'+dim+'" font-size="10" font-weight="700" text-anchor="middle" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke" font-family="inherit">ÖLÇÜ: '+xe(rt)+'</text></g>';keys.push({k:'OLCU',l:'Ölçü bilgisi',v:raw})};if(!keys.length)(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(q){if(keys.length>=3)return;var ln=String(q.l||'').toLowerCase();if(/ürün kodu|urun kodu|tip|marka|seri/.test(ln)&&q.v)keys.push({k:'p'+keys.length,l:String(q.l),v:String(q.v)})});if(pd){g+='<g class="hl" data-k="d">'+T(cx,cy+4,'Ø'+f(pd),dim)+'</g>';keys.push({k:'d',l:'İç Çap (d)',v:f(pd)+' mm'})}var br=String(ctx.brand||'').trim()||((String(ctx.title||'').match(/^([A-Za-z0-9]+)/)||[])[1]||'');if(br&&!keys.some(function(q){return q.l=='Marka'}))keys.push({k:'BR',l:'Marka',v:br});if(!keys.some(function(q){return q.l=='Ürün Tipi'}))keys.push({k:'TIP',l:'Ürün Tipi',v:'Forklift rulmanı'})
 if(pD){g+=vd(id,dim,'D',204,cy-70,cy+70,'Ø'+f(pD),line(cx+70,cy-70,210,cy-70,dim,.6)+line(cx+70,cy+70,210,cy+70,dim,.6));keys.push({k:'D',l:'Dış Çap (D)',v:f(pD)+' mm'})}if(pB){g+=hd(id,dim,'B',270,382,48,f(pB));keys.push({k:'B',l:'Gövde Genişliği (B)',v:f(pB)+' mm'})}
 g+='<text x="112" y="218" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.2" text-anchor="middle" opacity=".7" font-family="inherit">ÖN GÖRÜNÜŞ</text><text x="326" y="218" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.2" text-anchor="middle" opacity=".7" font-family="inherit">KESİT · ŞEMATİK</text>';
 var defs='<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>';
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 238" width="100%" style="display:block">'+defs+g+'</svg>',keys:keys}}
function plate(ctx,opt){var dim=(opt&&opt.dim)||'#0a2350',L='#16203a',HT='#9aa6bd',id=(opt&&opt.id)||'flp';
 var tt=String(ctx.title||'').replace(/,/g,'.'),m=tt.match(/\b(\d+(?:\.\d+)?)\s*[xX×*]\s*(\d+(?:\.\d+)?)\b/),A=m?+m[1]:0,WW=m?+m[2]:0,z=td(ctx),qtip=/-Q\b/i.test(tt);
 var rat=A&&WW?A/WW:1,w=rat>1.35?200:(!A&&!qtip?110:150),h=rat>1.35?86:(!A&&!qtip?160:150),x=105-w/2,y=118-h/2,g='';
 function rr(cx,cy,r,fill){return '<circle cx="'+R(cx)+'" cy="'+R(cy)+'" r="'+R(r)+'" fill="'+fill+'" stroke="'+L+'" stroke-width="1.3"/>'}
 g+='<rect x="'+R(x)+'" y="'+R(y)+'" width="'+R(w)+'" height="'+R(h)+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/>';
 var rO=Math.min(w,h)*.3,rI=z&&z.d>0&&z.D>z.d?rO*z.d/z.D:Math.min(w,h)*.24;
 if(z&&z.D>0)g+=rr(105,118,rO,'url(#'+id+'h)');
 g+=rr(105,118,rI,'#fff');
 var hs=qtip?[[x+w*.17,y+h*.18],[x+w*.83,y+h*.18],[x+w*.17,y+h*.82],[x+w*.83,y+h*.82]]:[[x+w*.18,y+h*.09],[x+w*.82,y+h*.09],[x+w*.18,y+h*.29],[x+w*.82,y+h*.29],[x+w*.18,y+h*.71],[x+w*.82,y+h*.71],[x+w*.18,y+h*.91],[x+w*.82,y+h*.91]];
 hs.forEach(function(q){g+=rr(q[0],q[1],7,'#fff')});
 if(!qtip&&!A){g+=rr(105,y+h*.09,4,'#fff')+rr(105,y+h*.91,4,'#fff')}
 var sx=318,sy=76,sw=22,sh=86;g+='<rect x="'+sx+'" y="'+sy+'" width="'+sw+'" height="'+sh+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/>';
 g+='<line x1="'+R(x-18)+'" y1="118" x2="'+R(x+w+18)+'" y2="118" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>';
 var keys=[];if(A){g+=hd(id,dim,'L',x,x+w,210,f(A));keys.push({k:'L',l:'Plaka Uzunluğu',v:f(A)+' mm'})}
 if(WW){g+=vd(id,dim,'W',x+w+30,y,y+h,f(WW));keys.push({k:'W',l:'Plaka Genişliği',v:f(WW)+' mm'})}
 if(z&&z.d>0){g+='<g class="hl" data-k="d">'+T(105,122,'Ø'+f(z.d),dim)+'</g>';keys.push({k:'d',l:'Delik Çapı (d)',v:f(z.d)+' mm'})}
 if(z&&z.D>0){g+=vd(id,dim,'D',x+w+26,118-rO,118+rO,'Ø'+f(z.D),line(105+rO,118-rO,x+w+32,118-rO,dim,.6)+line(105+rO,118+rO,x+w+32,118+rO,dim,.6));keys.push({k:'D',l:'Yuva Çapı (D)',v:f(z.D)+' mm'})}
 if(z&&z.B>0){g+=hd(id,dim,'B',sx,sx+sw,196,f(z.B));keys.push({k:'B',l:'Plaka Kalınlığı (B)',v:f(z.B)+' mm'})}
 if(!keys.length)(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(q){if(keys.length>=3)return;var ln=String(q.l||'').toLowerCase();if(/ürün kodu|urun kodu|tip|marka|seri/.test(ln)&&q.v)keys.push({k:'p'+keys.length,l:String(q.l),v:String(q.v)})});
 g+='<text x="105" y="228" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.2" text-anchor="middle" opacity=".7" font-family="inherit">ÖN GÖRÜNÜŞ · ŞEMATİK</text><text x="330" y="228" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.2" text-anchor="middle" opacity=".7" font-family="inherit">KESİT</text>';
 var defs='<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>';
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 238" width="100%" style="display:block">'+defs+g+'</svg>',keys:keys}}
function craCiz(z,opt){
 var dim=(opt&&opt.dim)||'#0a2350',L='#16203a',HT='#9aa6bd',id=(opt&&opt.id)||'cra';
 var adj=z.shape=='craAdj',D=adj?(z.D1||z.D):(z.D||z.D1),d=z.d||z.D,B=z.B||z.C||20,H=z.H||z.T||B*1.5,Tv=z.T||(adj?z.d1:0)||D*.55;
 if(!(D>0&&B>0))return null;
 var sc=Math.min(145/D,175/Math.max(H,B)),R0=D*sc/2,rd=Math.max(4,Math.min(R0-5,d*sc/2)),cx=116,cy=120,bw=Math.max(13,B*sc),hw=Math.max(bw+12,H*sc),tw=Math.max(15,hw-bw),th=Math.max(16,Math.min(Tv*sc,D*sc*.78)),x1=348,x0=x1-bw,ax0=x1-hw,g='';
 function rr(x,y,r,fill,sw){return '<circle cx="'+R(x)+'" cy="'+R(y)+'" r="'+R(r)+'" fill="'+fill+'" stroke="'+L+'" stroke-width="'+(sw||1.4)+'"/>'}
 function rect(x,y,w,h,fill,sw){return '<rect x="'+R(x)+'" y="'+R(y)+'" width="'+R(w)+'" height="'+R(h)+'" fill="'+fill+'" stroke="'+L+'" stroke-width="'+(sw||1.4)+'"/>'}
 // önde ana radyal makara ve yanda eksenel makara çıkıntısı
 g+=rr(cx,cy,R0,'url(#'+id+'h)',1.7)+rr(cx,cy,rd,'#fff',1.3);
 g+=rect(cx+R0*.45,cy-th*.36,R0*.78,th*.72,'url(#'+id+'h)',1.2)+rr(cx+R0*.98,cy,th*.22,'#fff',1.1);
 g+='<line x1="'+(cx-R0-12)+'" y1="'+cy+'" x2="'+(cx+R0+38)+'" y2="'+cy+'" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>';
 // kesitte eksenel makara solda, ana radyal makara sağda
 g+=rect(ax0,cy-th/2,tw,th,'url(#'+id+'h)',1.5)+rect(x0,cy-R0,bw,2*R0,'url(#'+id+'h)',1.7);
 g+=rect(ax0+tw*.28,cy-rd,tw*.44,2*rd,'#fff',1.1)+rect(x0,cy-rd,bw,2*rd,'#fff',1.2);
 g+='<line x1="'+(ax0-12)+'" y1="'+cy+'" x2="'+(x1+14)+'" y2="'+cy+'" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>';
 g+=vd(id,dim,'D',cx-R0-24,cy-R0,cy+R0,'Ø'+f(D),line(cx-R0,cy-R0,cx-R0-30,cy-R0,dim,.6)+line(cx-R0,cy+R0,cx-R0-30,cy+R0,dim,.6));
 g+='<g class="hl" data-k="d">'+T(cx,cy+4,'Ø'+f(d),dim)+'</g>';
 g+=hd(id,dim,'B',x0,x1,cy-R0-15,f(B),cy-R0-20);
 if(H&&Math.abs(H-B)>.05)g+=hd(id,dim,'H',ax0,x1,cy+R0+25,f(H),cy+R0+20);
 if(Tv)g+=vd(id,dim,'T',ax0-18,cy-th/2,cy+th/2,f(Tv),line(ax0,cy-th/2,ax0-24,cy-th/2,dim,.6)+line(ax0,cy+th/2,ax0-24,cy+th/2,dim,.6));
 g+='<text x="116" y="238" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.2" text-anchor="middle" opacity=".7" font-family="inherit">ÖN GÖRÜNÜŞ · ŞEMATİK</text><text x="292" y="238" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.2" text-anchor="middle" opacity=".7" font-family="inherit">KESİT</text>';
 var keys=[];
 if(adj){
  keys.push({k:'d',l:'Eksenel Makara İç/Mil Çapı (d)',v:f(z.d)+' mm'});
  if(z.d1)keys.push({k:'T',l:'Eksenel Makara Dış Çapı (d1)',v:f(z.d1)+' mm'});
  if(z.D)keys.push({k:'D0',l:'Ana Makara İç Çapı (D)',v:f(z.D)+' mm'});
  keys.push({k:'D',l:'Ana Makara Dış Çapı (D1)',v:f(D)+' mm'});
  keys.push({k:'B',l:'Ana Makara Genişliği (B)',v:f(B)+' mm'});
  if(z.H)keys.push({k:'H',l:'Toplam Boy (H)',v:(z.Htxt||f(z.H)).replace('.',',')+' mm'});
 }else{
  keys.push({k:'d',l:'Mil/Bağlantı Çapı (d)',v:f(d)+' mm'},{k:'D',l:'Ana Makara Dış Çapı (D)',v:f(D)+' mm'},{k:'B',l:'Ana Makara Genişliği (B)',v:f(B)+' mm'});
  if(z.H)keys.push({k:'H',l:'Toplam Boy (H)',v:(z.Htxt||f(z.H)).replace('.',',')+' mm'});
  if(z.T)keys.push({k:'T',l:'Eksenel Makara Çapı (T)',v:f(z.T)+' mm'});
  if(z.h)keys.push({k:'h',l:'Gövde Boyu (h)',v:(z.htxt||f(z.h)).replace('.',',')+' mm'});
 }
 var defs='<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>';
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 250" width="100%" style="display:block">'+defs+g+'</svg>',keys:keys};
}
function sideRoller(z,opt){var dim=(opt&&opt.dim)||'#0a2350',L='#16203a',HT='#9aa6bd',id=(opt&&opt.id)||'flr',d=z.d,D=z.D,C=z.C||z.B,BL=z.B,SL=z.L,SH=z.H,SBL=z.BL;
 var cx=105,cy=118,ro=68,ri=ro*d/D,g='',x0=258,y0=68,h=100,w=h*C/D,x1=x0+w,y1=y0+h,cxx=(x0+x1)/2;
 function rr(x,y,r,fill,sw){return '<circle cx="'+R(x)+'" cy="'+R(y)+'" r="'+R(r)+'" fill="'+fill+'" stroke="'+L+'" stroke-width="'+(sw||1.4)+'"/>'}
 g+=rr(cx,cy,ro,'url(#'+id+'h)',1.7)+rr(cx,cy,ri,'#fff',1.4);
 g+='<rect x="'+R(cx-11)+'" y="28" width="22" height="180" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/>'+rr(cx,45,8,'#fff',1.2)+rr(cx,190,8,'#fff',1.2);
 g+='<line x1="25" y1="118" x2="185" y2="118" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>';
 g+='<rect x="'+R(x0)+'" y="'+R(y0)+'" width="'+R(w)+'" height="'+R(h)+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/>';
 g+='<rect x="'+R(cxx-14)+'" y="28" width="28" height="'+R(y0-28)+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/><rect x="'+R(cxx-14)+'" y="'+R(y1)+'" width="28" height="'+R(208-y1)+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/>';
 g+=rr(cxx,45,8,'#fff',1.2)+rr(cxx,190,8,'#fff',1.2)+'<path d="M'+R(cxx+13)+',187l18,11l9,-6" fill="none" stroke="'+L+'" stroke-width="4" stroke-linecap="round"/>';
 g+='<line x1="'+R(x0-15)+'" y1="118" x2="'+R(x1+15)+'" y2="118" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>';
 g+=vd(id,dim,'D',196,cy-ro,cy+ro,'Ø'+f(D),line(cx+ro,cy-ro,202,cy-ro,dim,.6)+line(cx+ro,cy+ro,202,cy+ro,dim,.6));
 g+='<g class="hl" data-k="d">'+T(cx,cy+4,'Ø'+f(d),dim)+'</g>';
 g+=hd(id,dim,'C',x0,x1,222,f(C));
 if(SL)g+=vd(id,dim,'L',cxx+58,28,208,f(SL));
 g+='<text x="105" y="238" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.2" text-anchor="middle" opacity=".7" font-family="inherit">ÖN GÖRÜNÜŞ · ŞEMATİK</text><text x="'+R(cxx)+'" y="238" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.2" text-anchor="middle" opacity=".7" font-family="inherit">YAN GÖRÜNÜŞ</text>';
 var keys=[{k:'d',l:'Mil/Pim Çapı (d)',v:f(d)+' mm'},{k:'D',l:'Makara Dış Çapı (D)',v:f(D)+' mm'},{k:'C',l:'Makara Genişliği (C)',v:f(C)+' mm'}];
 if(BL)keys.push({k:'B',l:'Gövde Genişliği (B)',v:f(BL)+' mm'});
 if(SL)keys.push({k:'L',l:'Toplam Mil/Boy (L)',v:f(SL)+' mm'});
 if(SH)keys.push({k:'H',l:'Dış Yükseklik (H)',v:f(SH)+' mm'});
 if(SBL)keys.push({k:'BL',l:'Toplam Genişlik/Boy (B/L)',v:f(SBL)+' mm'});
 var defs='<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>';
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 250" width="100%" style="display:block">'+defs+g+'</svg>',keys:keys}}
function draw(ctx,opt){var z=td(ctx),fl=/mast[- ]flansi/.test(nz((ctx.title||'')+' '+(ctx.path||'')));if(fl)return plate(ctx,opt);if(!z)return schematic(ctx,opt);if(String(z.shape||'').indexOf('cra')==0||/\b(?:CR[ABC]|CBA)\d/i.test(String(ctx.title||'')))return craCiz(z,opt);var d=z.d,D=z.D,B=z.B||z.C,C=z.C||z.B,C1=z.C1,D1=z.D1;if(!(D>d&&B>0))return fl?plate(ctx,opt):schematic(ctx,opt);if(z.shape=='srasm'||z.shape=='srstud'||/\bC\d+(?:\.\d+)?X/i.test(String(ctx.title||''))||/\bSR\d/i.test(String(ctx.title||'')))return sideRoller(z,opt);
 var id=(opt&&opt.id)||'fl',dim=(opt&&opt.dim)||'#0a2350',L='#16203a',HT='#9aa6bd';C=C||B;
 var sc=Math.min(165/D,170/Math.max(B,C)),R0=D*sc/2,r=d*sc/2,w=B*sc,cw=C*sc,cy=118,cx=245,x0=cx-w/2,x1=cx+w/2,xc0=cx-cw/2,xc1=cx+cw/2;
 var R1=D1?D1*sc/2:R0*.82,cw1=C1?C1*sc/2:cw*.75,o=[];
 function rect(x,y,w,h,fill,sw){return '<rect x="'+R(x)+'" y="'+R(y)+'" width="'+R(w)+'" height="'+R(h)+'" fill="'+fill+'" stroke="'+L+'" stroke-width="'+(sw||1.5)+'"/>'}
 function half(sg){
  var q='',yy=function(rr){return cy+sg*rr};
  if(D1){q+='M'+R(xc0)+','+R(yy(R0))+'L'+R(xc1)+','+R(yy(R0))+'L'+R(xc1)+','+R(yy(R1))+'L'+R(x0)+','+R(yy(R1))+'L'+R(x0)+','+R(yy(r))+'L'+R(x1)+','+R(yy(r))+'L'+R(x1)+','+R(yy(R1))+'L'+R(xc1)+','+R(yy(R1))}
  else q+='M'+R(xc0)+','+R(yy(R0))+'L'+R(xc1)+','+R(yy(R0))+'L'+R(xc1)+','+R(yy(r))+'L'+R(x1)+','+R(yy(r))+'L'+R(x1)+','+R(yy(R0));
  q+='L'+R(xc0)+','+R(yy(D1?R1:R0))+'Z';return '<path d="'+q+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>'}
 o.push(half(-1)+half(1));
 // merkez deliği beyaz bant
 o.push(rect(x0,cy-r,w,2*r,'#fff',1.4));
 // zincir makarasında dış kanal/omuz çizgileri
 if(D1){[-1,1].forEach(function(sg){o.push(line(xc0,cy+sg*R0,xc1,cy+sg*R0,L,1));o.push(line(xc1,cy+sg*R0,xc1,cy+sg*R1,L,1.2))})}
 o.push('<line x1="'+R(x0-14)+'" y1="'+R(cy)+'" x2="'+R(x1+14)+'" y2="'+R(cy)+'" stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>');
 // ölçüler
 var dims='';
 dims+=hd(id,dim,'B',x0,x1,cy+R0+30,f(B),cy+R0+25);
 if(Math.abs(C-B)>.01)dims+=hd(id,dim,'C',xc0,xc1,cy-R0-18,f(C),cy-R0-23);
 dims+=vd(id,dim,'D',x1+46,cy-R0,cy+R0,'Ø'+f(D),line(x1+2,cy-R0,x1+52,cy-R0,dim,.6)+line(x1+2,cy+R0,x1+52,cy+R0,dim,.6));
 dims+=vd(id,dim,'d',x0-30,cy-r,cy+r,'Ø'+f(d),line(x0-2,cy-r,x0-36,cy-r,dim,.6)+line(x0-2,cy+r,x0-36,cy+r,dim,.6));
 if(D1)dims+=vd(id,dim,'D1',x0-62,cy-R1,cy+R1,'Ø'+f(D1),line(x0-2,cy-R1,x0-68,cy-R1,dim,.6)+line(x0-2,cy+R1,x0-68,cy+R1,dim,.6));
 if(C1&&Math.abs(C1-C)>.01)dims+=hd(id,dim,'C1',cx-C1*sc/2,cx+C1*sc/2,cy+R0+48,f(C1),cy+R0+39);
 var keys=[];[['d','İç Çap (d)',d],['D','Dış Çap (D)',D],['D1','Kanal/Omuz Çapı (D1)',D1],['B','İç Bilezik / Toplam Genişlik (B)',B],['C','Dış Bilezik / Kanal Genişliği (C)',C],['C1','Alt Kanal Genişliği (C1)',C1]].forEach(function(q){if(q[2]>0)keys.push({k:q[0],l:q[1],v:f(q[2])+' mm'})});
 var defs='<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>';
 var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 260" width="100%" style="display:block">'+defs+o.join('')+dims+'<text x="230" y="252" fill="'+L+'" font-size="10" font-weight="700" letter-spacing="1.4" text-anchor="middle" opacity=".7" font-family="inherit">KESİT · ŞEMATİK</text></svg>';
 return {svg:svg,keys:keys}
}
(window.YDRAW=window.YDRAW||{}).forklift={match:match,draw:draw};
})();
