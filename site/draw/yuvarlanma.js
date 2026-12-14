/* Bilya/makara yuvarlanma elemanları: çap ve boy katalog kodundan/ürün detayından okunur. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s||'').replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c')}
function num(v){var m=String(v||'').replace(/\s+/g,' ').match(/^(\d+(?:[.,]\d+)?) ?mm$/i);return m?parseFloat(m[1].replace(',','.')):NaN}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function info(ctx){
 if(!/yuvarlanma elemani/.test(nz(ctx.title)))return null;var o={},vals=(ctx.specs||[]).concat(ctx.onyazi||[]);
 vals.forEach(function(s){var l=nz(s.l),n=num(s.v);if(!(n>0))return;if(/makara capi/.test(l)&&!o.d)o.d=n;if(/makara boyu/.test(l)&&!o.B)o.B=n});
 if(!(o.d>0&&o.B>0)){var m=String(ctx.title).match(/\b(?:NRO\.B|ZRO\.|NR\s*)(\d+(?:[.,]\d+)?)X(\d+(?:[.,]\d+)?)/i);if(m){o.d=parseFloat(m[1].replace(',','.'));o.B=parseFloat(m[2].replace(',','.'))}}
 return o.d>0&&o.B>0?o:null}
function match(ctx){return !!info(ctx)}
function draw(ctx,opt){
 var o=info(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'yr';
 function r(n){return Math.round(n*10)/10}
 function line(x1,y1,x2,y2,st){return '<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" '+(st||'')+'>'}
 function txt(x,y,t,rot){return '<text x="'+r(x)+'" y="'+r(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="middle" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+r(x)+' '+r(y)+')"':'')+'>'+t+'</text>'}
 function dl(x1,y1,x2,y2){return line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')}
 var cx=98,cy=116,rr=32,g='';
 g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+rr+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><path d="M'+r(cx-rr*.8)+','+r(cy-rr*.55)+' Q'+cx+','+r(cy+rr*.25)+' '+r(cx+rr*.8)+','+r(cy-rr*.55)+'" fill="none" stroke="'+L+'" stroke-width=".9" opacity=".55"/><path d="M'+r(cx-rr*.8)+','+r(cy+rr*.55)+' Q'+cx+','+r(cy-rr*.25)+' '+r(cx+rr*.8)+','+r(cy+rr*.55)+'" fill="none" stroke="'+L+'" stroke-width=".9" opacity=".55"/>';
 var sx=235,w=118,h=64,y0=cy-h/2;
 g+='<rect x="'+sx+'" y="'+r(y0)+'" width="'+w+'" height="'+h+'" rx="12" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><ellipse cx="'+sx+'" cy="'+cy+'" rx="12" ry="32" fill="none" stroke="'+L+'" stroke-width="1.1"/><ellipse cx="'+r(sx+w)+'" cy="'+cy+'" rx="12" ry="32" fill="none" stroke="'+L+'" stroke-width="1.1" opacity=".65"/>';
 g+='<g class="hl" data-k="d">'+dl(cx-rr,cy+rr+20,cx+rr,cy+rr+20)+line(cx-rr,cy+rr+3,cx-rr,cy+rr+17,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(cx+rr,cy+rr+3,cx+rr,cy+rr+17,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(cx,cy+rr+36,'Ø'+f(o.d))+'</g>';
 g+='<g class="hl" data-k="B">'+dl(sx,y0-16,sx+w,y0-16)+line(sx,y0-2,sx,y0-13,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(sx+w,y0-2,sx+w,y0-13,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(sx+w/2,y0-21,f(o.B))+'</g>';
 var keys=[{k:'d',l:'Makara Çapı (d)',v:f(o.d)+' mm'},{k:'B',l:'Makara Boyu (B)',v:f(o.B)+' mm'}];
 g+=txt(cx,220,'ÖN GÖRÜNÜŞ').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"')+txt(sx+w/2,220,'YAN GÖRÜNÜŞ').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"');
 var svg='<svg viewBox="0 0 460 238" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'+g+'</svg>';
 return {svg:svg,keys:keys}}
Y.yuvarlanma={match:match,draw:draw};
})();
