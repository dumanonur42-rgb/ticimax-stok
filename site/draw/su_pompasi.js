/* Su pompası (devirdaim) bütünleşik mill rulmanları: boyuna kesitte mil, ortadaki rulman bileziği.
   Sayılar ürün ölçü alanından okunur; tahmin yok. */
(function(){
var Y=window.YDRAW=window.YDRAW||{};
function nz(s){return String(s||'').replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/\s+/g,' ').trim()}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function num(v){var m=String(v).replace(',','.').match(/\d+(?:\.\d+)?/);return m?parseFloat(m[0]):NaN}
function dims(ctx){
 var tx='';(ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){if(/^olcu/.test(nz(s.l)))tx=String(s.v)});
 tx=tx.replace(/\s+/g,'').replace(/,/g,'.');
 var m=tx.match(/^(\d+(?:\.\d+)?)[x×](\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)[x×](\d+(?:\.\d+)?)[x×](\d+(?:\.\d+)?)/);
 if(m){var dd=m[2].split('/').map(parseFloat);return {d:+m[1],D:dd[0],B:dd[1]||+m[3],d2:+m[3],L:+m[4]}}
 m=tx.match(/^(\d+(?:\.\d+)?)[x×](\d+(?:\.\d+)?)[x×](\d+(?:\.\d+)?)/);if(m)return {d:+m[1],D:+m[2],B:0,d2:+m[1],L:+m[3]};
 var z=ctx.data||{};if(z.d>0&&z.D>0&&z.L>0)return {d:z.d,D:z.D,B:z.B||0,d2:z.d2||z.d,L:z.L};
 return null}
function match(ctx){return /su pompasi.*rulman|devirdaim rulman/.test(nz(ctx.title)+' '+nz((ctx.crumbs||[]).join('|')))&&!!dims(ctx)}
function draw(ctx,opt){
 var o=dims(ctx);if(!o||!(o.d>0&&o.D>=o.d&&o.L>0))return null;
 opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'sp',L0=o.L,sc=Math.min(330/L0,110/Math.max(o.D,o.d)),x0=62,x1=x0+L0*sc,cy=112,rs=o.d*sc/2,R=o.D*sc/2,bw=(o.B>0?o.B:o.L*.28)*sc,bx=(x0+x1)/2-bw/2,hat='url(#'+id+'h)';
 function rr(n){return Math.round(n*10)/10}
 function line(x1,y1,x2,y2,st){return '<line x1="'+rr(x1)+'" y1="'+rr(y1)+'" x2="'+rr(x2)+'" y2="'+rr(y2)+'" '+(st||'')+'>'}
 function txt(x,y,t,anc,rot){return '<text x="'+rr(x)+'" y="'+rr(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="'+(anc||'middle')+'" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+rr(x)+' '+rr(y)+')"':'')+'>'+t+'</text>'}
 function diml(k,x1,y1,x2,y2,t,vert){return '<g class="hl" data-k="'+k+'">'+line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')+(vert?txt(x1+12,(y1+y2)/2,t,'middle',1):txt((x1+x2)/2,y1-5,t))+'</g>'}
 function ext(x1,y1,x2,y2){return line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width=".65" opacity=".65"/>')}
 var s='<svg viewBox="0 0 460 228" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#9aa6bd" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>';
 /* bütünleşik mil */
 s+='<rect x="'+rr(x0)+'" y="'+rr(cy-rs)+'" width="'+rr(x1-x0)+'" height="'+rr(2*rs)+'" fill="#fff" stroke="#16203a" stroke-width="1.5"/>';
 /* rulman dış bileziği */
 s+='<rect x="'+rr(bx)+'" y="'+rr(cy-R)+'" width="'+rr(bw)+'" height="'+rr(2*R)+'" fill="'+hat+'" stroke="#16203a" stroke-width="1.6"/>';
 /* iki sıra bilya/makara şeması */
 [-1,1].forEach(function(q){var yy=cy+q*(rs+R)/2;for(var i=0;i<3;i++){var xx=bx+(i+.5)*bw/3;s+='<circle cx="'+rr(xx)+'" cy="'+rr(yy)+'" r="'+rr(Math.max(3,(R-rs)*.28))+'" fill="#fff" stroke="#16203a" stroke-width="1"/>'}});
 s+=line(x0-10,cy,x1+12,cy,'stroke="#16203a" stroke-width=".6" stroke-dasharray="12 3 2 3" opacity=".7"/>');
 /* ölçüler */
 s+=ext(x0,cy-rs,x0,cy-rs-24)+ext(x1,cy-rs,x1,cy-rs-24)+diml('L',x0,cy-rs-18,x1,cy-rs-18,f(L0));
 if(o.B>0)s+=ext(bx,cy+R,bx,cy+R+24)+ext(bx+bw,cy+R,bx+bw,cy+R+24)+diml('B',bx,cy+R+18,bx+bw,cy+R+18,f(o.B));
 s+=ext(bx+bw,cy-R,x1+24,cy-R)+ext(bx+bw,cy+R,x1+24,cy+R)+diml('D',x1+18,cy-R,x1+18,cy+R,'ø'+f(o.D),1);
 s+=ext(x0,cy-rs,x0-24,cy-rs)+ext(x0,cy+rs,x0-24,cy+rs)+diml('d',x0-18,cy-rs,x0-18,cy+rs,'ø'+f(o.d),1);
 s+='<text x="230" y="216" fill="#16203a" font-size="10" letter-spacing="1.4" text-anchor="middle" opacity=".7" font-family="inherit">BOYUNA KESİT</text></svg>';
 if(/NaN|undefined/.test(s))return null;
 var keys=[{k:'d',l:'Mil Çapı (d)',v:f(o.d)+' mm'},{k:'D',l:'Rulman Dış Çapı (D)',v:f(o.D)+' mm'}];if(o.B>0)keys.push({k:'B',l:'Dış Bilezik Genişliği (C)',v:f(o.B)+' mm'});keys.push({k:'L',l:'Toplam Mil Boyu (L)',v:f(o.L)+' mm'});return {svg:s,keys:keys};
}
Y.su_pompasi={match:match,draw:draw};
})();
