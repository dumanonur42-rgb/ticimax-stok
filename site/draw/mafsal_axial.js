/* Eksenel küresel mafsal rulmanı (GX/GE-AX): ön görünüş + kesit. Yazılan ölçüler doğrulanmış ürün verisidir. */
(function(){
function N(s){return String(s||'').replace(/İ/g,'i').replace(/I/g,'i').toLowerCase().replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').trim()}
function match(ctx){var t=N((ctx.crumbs||[]).join('|')+' '+(ctx.title||'')),ti=N(ctx.title||'');return /mafsal rulman/.test(t)&&(/\bgx\s?\d/.test(ti)||/\bge\s?\d/.test(ti)&&/\bax\b/.test(ti))&&!/rot basi|rot başı|rod end/.test(t)}
function f(n){return String(Math.round(n*1000)/1000).replace('.',',')}
function rr(n){return Math.round(n*10)/10}
function vals(ctx){var x=ctx.data||{};if(!(x.d>0&&x.D>x.d&&(x.T>0||x.B>0)))return null;if(!(x.B>0))x=Object.assign({},x,{B:x.T});return x}
function draw(ctx,opt){var v=vals(ctx);if(!v)return null;opt=opt||{};var dim=opt.dim||'#0a2350',C='#16203a',HT='#9aa6bd',id=opt.id||'gm';
 var d=v.d,D=v.D,B=v.B,TW=v.T>0?v.T:B,ow=v.C>0?v.C:B*.72,sc=Math.min(122/D,124/TW),R=D/2*sc,rd=d/2*sc,fx=112,cy=126,sx=312,w=TW*sc,iw=B*sc,owx=ow*sc,x0=sx-w/2,x1=sx+w/2,ix0=sx-iw/2,ix1=sx+iw/2,ox0=sx-owx/2,ox1=sx+owx/2,y0=cy-R,y1=cy+R;
 function T(x,y,t,a){return '<text x="'+rr(x)+'" y="'+rr(y)+'" fill="'+dim+'" font-size="12" font-weight="700" font-family="inherit" text-anchor="'+(a||'middle')+'" paint-order="stroke" stroke="#fff" stroke-width="3" stroke-linejoin="round">'+t+'</text>'}
 function L(xa,ya,xb,yb,w2,col,da){return '<line x1="'+rr(xa)+'" y1="'+rr(ya)+'" x2="'+rr(xb)+'" y2="'+rr(yb)+'" stroke="'+(col||C)+'" stroke-width="'+(w2||1.4)+'"'+(da?' stroke-dasharray="'+da+'"':'')+'/>'}
 function ex(xa,ya,xb,yb){return L(xa,ya,xb,yb,.6,dim)}
 function ar(xa,ya,xb,yb){return '<line x1="'+rr(xa)+'" y1="'+rr(ya)+'" x2="'+rr(xb)+'" y2="'+rr(yb)+'" stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>'}
 function G(k,z){return '<g class="hl" data-k="'+k+'">'+z+'</g>'}
 function dx(k,xa,xb,y,lab,ya){return G(k,ex(xa,ya,xa,y+(y>ya?3:-3))+ex(xb,ya,xb,y+(y>ya?3:-3))+ar(xa,y,xb,y)+T((xa+xb)/2,y-5,lab))}
 function dy(k,x,ya,yb,lab,xe){return G(k,ex(xe,ya,x+(x<xe?-3:3),ya)+ex(xe,yb,x+(x<xe?-3:3),yb)+ar(x,ya,x,yb)+T(x+6,(ya+yb)/2,lab,'start'))}
 var o=[];o.push('<circle cx="'+fx+'" cy="'+cy+'" r="'+rr(R)+'" fill="none" stroke="'+C+'" stroke-width="1.6"/><circle cx="'+fx+'" cy="'+cy+'" r="'+rr(rd)+'" fill="#fff" stroke="'+C+'" stroke-width="1.5"/>');
 var rm=(R+rd)/2;o.push('<circle cx="'+fx+'" cy="'+cy+'" r="'+rr(rm)+'" fill="none" stroke="'+C+'" stroke-width="5" opacity=".22"/><circle cx="'+fx+'" cy="'+cy+'" r="'+rr(rm)+'" fill="none" stroke="'+C+'" stroke-width=".8" stroke-dasharray="9 3 2 3"/>');
 o.push(L(fx-R-9,cy,fx+R+9,cy,.7,C,'12 3 2 3')+L(fx,cy-R-9,fx,cy+R+9,.7,C,'12 3 2 3'));
 o.push(dx('d',fx-rd,fx+rd,cy,'Ø'+f(d),cy));o.push(dx('D',fx-R,fx+R,cy+R+24,'Ø'+f(D),cy+R));
 /* kesit: iç bilezik tam genişlik, dış bilezik ortada; küresel temas yüzeyi yaylı */
 var inner='<path d="M'+rr(ix0)+' '+rr(cy-rd)+' H'+rr(ix1)+' V'+rr(cy+rd)+' H'+rr(ix0)+' Z" fill="url(#'+id+'h2)" stroke="'+C+'" stroke-width="1.4"/>';
 var outer='<path d="M'+rr(ox0)+' '+rr(y0)+' H'+rr(ox1)+' V'+rr(cy-rd)+' Q'+rr(sx)+' '+rr(cy-rd-9)+' '+rr(ox0)+' '+rr(cy-rd)+' Z M'+rr(ox0)+' '+rr(cy+rd)+' Q'+rr(sx)+' '+rr(cy+rd+9)+' '+rr(ox1)+' '+rr(cy+rd)+' V'+rr(y1)+' H'+rr(ox0)+' Z" fill="url(#'+id+'h)" stroke="'+C+'" stroke-width="1.4" fill-rule="evenodd"/>';
 o.push(outer+inner);
 o.push(L(x0-10,cy,x1+10,cy,.7,C,'12 3 2 3'));
 if(v.T>0){o.push(dx('B',ix0,ix1,y1+24,f(B),y1));o.push(dx('T',x0,x1,y1+42,f(v.T),y1))}else o.push(dx('B',x0,x1,y1+24,f(B),y1));
 if(v.C>0)o.push(dx('C',ox0,ox1,y0-18,f(v.C),y0));
 o.push('<text x="'+fx+'" y="16" fill="'+dim+'" font-size="10" font-weight="700" letter-spacing="1.5" text-anchor="middle" opacity=".75" font-family="inherit">ÖN GÖRÜNÜŞ</text><text x="'+sx+'" y="16" fill="'+dim+'" font-size="10" font-weight="700" letter-spacing="1.5" text-anchor="middle" opacity=".75" font-family="inherit">KESİT A-A · ŞEMATİK</text>');
 var defs='<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><pattern id="'+id+'h2" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1.5 L10,5 L0,8.5z" fill="'+dim+'"/></marker></defs>';
 var keys=[{k:'d',l:'İç Çap (d)',v:f(d)+' mm'},{k:'D',l:'Dış Çap (D)',v:f(D)+' mm'},{k:'B',l:'İç Bilezik Genişliği (B)',v:f(B)+' mm'}];
 if(v.T>0)keys.push({k:'T',l:'Toplam Yükseklik (T)',v:f(v.T)+' mm'});
 if(v.C>0)keys.push({k:'C',l:'Dış Bilezik Genişliği (C)',v:f(v.C)+' mm'});
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 230" width="100%" style="display:block;font-family:inherit">'+defs+o.join('')+'</svg>',keys:keys}
}
(window.YDRAW=window.YDRAW||{}).mafsal_axial={match:match,draw:draw};
})();
