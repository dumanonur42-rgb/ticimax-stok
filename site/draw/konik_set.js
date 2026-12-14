/* İki konik makaralı rulmandan oluşan teker takımları: her rulman ayrı ölçülendirilir.
   Ölçüler ctx.data.s1/s2 içinden gelir; tahmin yok. */
(function(){
var Y=window.YDRAW=window.YDRAW||{};
function nz(s){return String(s||'').replace(/[İIı]/g,'i').toLowerCase()}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function inf(ctx){var z=ctx.data||{},a=z.s1,b=z.s2;if(!(a&&b&&a.d>0&&a.D>a.d&&a.T>0&&b.d>0&&b.D>b.d&&b.T>0))return null;return [a,b]}
function match(ctx){return /konik makarali/.test(nz(ctx.title))&&/\+/.test(ctx.title||'')&&!!inf(ctx)}
function draw(ctx,opt){
 var ss=inf(ctx);if(!ss)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'ks',out='',keys=[];
 function one(o,x0,tag,idx){
  var cx=x0+64,cy=105,sc=Math.min(104/o.D,1.7),R=o.D*sc/2,r=o.d*sc/2,w=Math.max(13,o.T*sc),sx=x0+132;
  function rr(n){return Math.round(n*10)/10}
  function line(x1,y1,x2,y2,st){return '<line x1="'+rr(x1)+'" y1="'+rr(y1)+'" x2="'+rr(x2)+'" y2="'+rr(y2)+'" '+(st||'')+'>'}
  function txt(x,y,t,anc){return '<text x="'+rr(x)+'" y="'+rr(y)+'" fill="'+dim+'" font-size="10.5" font-weight="700" text-anchor="'+(anc||'middle')+'" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3">'+t+'</text>'}
  function diml(k,x1,y1,x2,y2,t){return '<g class="hl" data-k="'+k+idx+'">'+line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')+txt((x1+x2)/2,y1-4,t)+'</g>'}
  var s='<text x="'+rr(cx)+'" y="24" fill="#16203a" font-size="10" font-weight="700" text-anchor="middle" font-family="inherit">'+tag+'</text>';
  s+='<circle cx="'+rr(cx)+'" cy="'+cy+'" r="'+rr(R)+'" fill="url(#'+id+'h)" stroke="#16203a" stroke-width="1.5"/><circle cx="'+rr(cx)+'" cy="'+cy+'" r="'+rr(r)+'" fill="#fff" stroke="#16203a" stroke-width="1.4"/>';
  var pc=(R+r)/2,rad=Math.max(4,(R-r)*.22);for(var i=0;i<10;i++){var an=2*Math.PI*i/10;s+='<circle cx="'+rr(cx+pc*Math.cos(an))+'" cy="'+rr(cy+pc*Math.sin(an))+'" r="'+rr(rad)+'" fill="#fff" stroke="#16203a" stroke-width=".9"/>"'.replace('"','')}
  s+=diml('D',cx-R,cy+R+19,cx+R,cy+R+19,'ø'+f(o.D));
  s+='<g class="hl" data-k="d'+idx+'">'+line(cx-r,cy,cx+r,cy,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')+txt(cx,cy-4,'ø'+f(o.d))+'</g>';
  /* küçük kesit: dış bilezik konik, iç bilezik ve makara */
  var x1=sx,x2=sx+w,y0=cy-R,y1=cy+R,rr2=(R-r)*.7;
  s+='<path d="M'+rr(x1)+','+rr(y0)+'L'+rr(x2)+','+rr(y0+R*.13)+'L'+rr(x2)+','+rr(y1-R*.13)+'L'+rr(x1)+','+rr(y1)+'Z" fill="url(#'+id+'h)" stroke="#16203a" stroke-width="1.4"/>';
  s+='<path d="M'+rr(x1+3)+','+rr(cy-r)+'L'+rr(x2-2)+','+rr(cy-r+R*.12)+'L'+rr(x2-2)+','+rr(cy+r-R*.12)+'L'+rr(x1+3)+','+rr(cy+r)+'Z" fill="#fff" stroke="#16203a" stroke-width="1.1"/>';
  [-1,1].forEach(function(q){s+='<circle cx="'+rr((x1+x2)/2)+'" cy="'+rr(cy+q*(r+rr2/2))+'" r="'+rr(Math.max(3.5,rr2/2))+'" fill="#fff" stroke="#16203a" stroke-width=".9"/>'});
  s+='<g class="hl" data-k="T'+idx+'">'+line(x1,y1+18,x2,y1+18,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')+txt((x1+x2)/2,y1+32,f(o.T))+'</g>';
  keys.push({k:'d'+idx,l:tag+' İç Çap (d)',v:f(o.d)+' mm'},{k:'D'+idx,l:tag+' Dış Çap (D)',v:f(o.D)+' mm'},{k:'T'+idx,l:tag+' Toplam Genişlik (T)',v:f(o.T)+' mm'});
  return s}
 out+='<svg viewBox="0 0 460 245" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#9aa6bd" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>';
 out+=one(ss[0],0,'1. RULMAN','1')+one(ss[1],225,'2. RULMAN','2')+'</svg>';
 if(/NaN|undefined/.test(out))return null;return {svg:out,keys:keys};
}
Y.konik_set={match:match,draw:draw};
})();
