/* Gergi/avare kasnak rulmanları: ürün ölçüsündeki delik, basamaklı dış çap ve genişliklerle şematik kesit.
   Ölçü yazıları yalnız ürün verisindeki değerlerdir. */
(function(){
var L='#16203a',HT='#9aa6bd';
function nz(s){return String(s||'').replace(/[ıİi]/g,'I').replace(/[şŞ]/g,'S').replace(/[ğĞ]/g,'G').replace(/[üÜ]/g,'U').replace(/[öÖ]/g,'O').replace(/[çÇ]/g,'C').toUpperCase()}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function num(x){return parseFloat(String(x).replace(',','.'))}
function vals(str){return String(str).split('/').map(num)}
function dims(ctx){
 var z=ctx.data||{},o={};['d','D','D1','B','B1'].forEach(function(k){if(z[k]>0)o[k]=z[k]});
 if(o.D)return o;
 var tx=String(ctx.title||'').replace(/,/g,'.');
 var m=tx.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)\s*[x×]\s*(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)(?!\s*[x×\d\/])/);
 if(m){o.d=num(m[1]);var dd=vals(m[2]),bb=vals(m[3]);o.D=Math.max.apply(null,dd);if(dd.length>1)o.D1=Math.min.apply(null,dd);o.B=Math.max.apply(null,bb);if(bb.length>1)o.B1=Math.min.apply(null,bb);return o}
 m=tx.match(/(?:rulman[ıi]?\s+)(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)(?!\s*[x×\d\/])/i);
 if(m){var bb2=vals(m[2]);o.D=num(m[1]);o.B=Math.max.apply(null,bb2);if(bb2.length>1)o.B1=Math.min.apply(null,bb2);return o}
 (ctx.specs||[]).concat(ctx.onyazi||[]).forEach(function(s){var l=nz(s.l),v=String(s.v).replace(' mm','').replace(' MM','');
  if(/OLCU/.test(l)&&!o.D){var om=v.replace(/,/g,'.').match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)\s*[x×]\s*(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?)/);if(om){o.d=num(om[1]);var q0=vals(om[2]),q00=vals(om[3]);o.D=Math.max.apply(null,q0);if(q0.length>1)o.D1=Math.min.apply(null,q0);o.B=Math.max.apply(null,q00);if(q00.length>1)o.B1=Math.min.apply(null,q00)}}
  if(/DIS CAP/.test(l)&&!o.D){var q=vals(v);o.D=Math.max.apply(null,q);if(q.length>1)o.D1=Math.min.apply(null,q)}
  if(/GENISLIK/.test(l)&&!o.B){var q2=vals(v);o.B=Math.max.apply(null,q2);if(q2.length>1)o.B1=Math.min.apply(null,q2)}
  if(/IC CAP/.test(l)&&!o.d)o.d=num(v)});
 return o}
function match(ctx){var o=dims(ctx);return /GERGI RULMANI|ZINCIR GERGI DISLISI|KAYIS GERGI MAKARASI|GERGI YATAKLI RULMAN/.test(nz(ctx.title))&&o.D>0}
function draw(ctx,opt){var o=dims(ctx),D=o.D,B=o.B||D*.32;if(!(D>0))return null;
 var dim=(opt&&opt.dim)||'#0a2350',id=(opt&&opt.id)||'gr',sc=Math.min(155/D,150/B),R=D*sc/2,R1=(o.D1||D*.82)*sc/2,w=B*sc,w1=(o.B1||B)*sc,cx=125,cy=122,x0=275,x1=x0+w,xc=x0+w/2,xs=x0+(w-w1)/2,xe=xs+w1,body='',keys=[];
 function txt(x,y,t,anc,rot){return '<text x="'+x+'" y="'+y+'" fill="'+dim+'" font-size="12" font-weight="700" font-family="inherit" text-anchor="'+(anc||'middle')+'" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+x+' '+y+')"':'')+'>'+t+'</text>'}
 function diml(k,x1,y1,x2,y2,t,vert){var s='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>';
  if(vert)s+=txt(x1+13,(y1+y2)/2,t,'middle',1);else s+=txt((x1+x2)/2,y1-4,t);return '<g class="hl" data-k="'+k+'">'+s+'</g>'}
 /* ön görünüş */
 body+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><circle cx="'+cx+'" cy="'+cy+'" r="'+R1+'" fill="#fff" stroke="'+L+'" stroke-width="1.2"/>';
 if(o.d)body+='<circle cx="'+cx+'" cy="'+cy+'" r="'+(o.d*sc/2)+'" fill="#fff" stroke="'+L+'" stroke-width="1.5"/>';
 body+='<line x1="'+(cx-R-8)+'" y1="'+cy+'" x2="'+(cx+R+8)+'" y2="'+cy+'" stroke="'+L+'" stroke-width=".6" stroke-dasharray="10 3 2 3" opacity=".7"/><line x1="'+cx+'" y1="'+(cy-R-8)+'" x2="'+cx+'" y2="'+(cy+R+8)+'" stroke="'+L+'" stroke-width=".6" stroke-dasharray="10 3 2 3" opacity=".7"/>';
 /* kesit: basamaklı kasnak */
 body+='<path d="M'+xs+','+(cy-R)+'L'+xe+','+(cy-R)+'L'+xe+','+(cy-R1)+'L'+x0+','+(cy-R1)+'L'+x0+','+(cy+R1)+'L'+xe+','+(cy+R1)+'L'+xe+','+(cy+R)+'L'+xs+','+(cy+R)+'L'+xs+','+(cy+R1)+'L'+x1+','+(cy+R1)+'L'+x1+','+(cy-R1)+'L'+xs+','+(cy-R1)+'Z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5" stroke-linejoin="round"/>';
 body+='<line x1="'+(x0-10)+'" y1="'+cy+'" x2="'+(x1+12)+'" y2="'+cy+'" stroke="'+L+'" stroke-width=".6" stroke-dasharray="10 3 2 3" opacity=".7"/>';
 body+='<text x="'+cx+'" y="16" fill="'+dim+'" font-size="10" letter-spacing="1.4" text-anchor="middle" opacity=".75">ÖN GÖRÜNÜŞ</text><text x="'+xc+'" y="16" fill="'+dim+'" font-size="10" letter-spacing="1.4" text-anchor="middle" opacity=".75">KESİT</text>';
 body+=diml('D',cx-R,cy-R*.55,cx+R,cy-R*.55,'ø'+f(D));
 if(o.D1)body+=diml('D1',cx-R1,cy+R*.55,cx+R1,cy+R*.55,'ø'+f(o.D1));
 if(o.B)body+=diml('B',x0,cy+R+24,x1,cy+R+24,f(B));
 if(o.B1)body+=diml('B1',xs,cy-R-15,xe,cy-R-15,f(o.B1));
 if(o.d)body+=diml('d',x1+16,cy-o.d*sc/2,x1+16,cy+o.d*sc/2,'ø'+f(o.d),1);
 var defs='<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,1.2 L10,5 L0,8.8z" fill="'+dim+'"/></marker></defs>';
 [['d','İç Çap (d)','d'],['D','Dış Çap (D)','D'],['D1','Küçük Dış Çap (D1)','D1'],['B','Genişlik (B)','B'],['B1','İkinci Genişlik (B1)','B1']].forEach(function(q){if(o[q[2]]>0)keys.push({k:q[0],l:q[1],v:f(o[q[2]])+' mm'})});
 var svg='<svg viewBox="0 0 460 235" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg" font-family="inherit">'+defs+body+'</svg>';
 if(/NaN|undefined|Infinity/.test(svg))return null;return {svg:svg,keys:keys};
}
(window.YDRAW=window.YDRAW||{}).gergi={match:match,draw:draw};
})();
