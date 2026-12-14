/* Kilit somunu, emniyet pulu ve FRM tespit bileziği: sayfada doğrulanan ölçüler ölçülendirilir;
   iç form şematiktir, iç çap sayısı yazılmaz. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s||'').replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c')}
function num(v){var m=String(v||'').replace(/\s+/g,' ').match(/^(\d+(?:[.,]\d+)?) ?mm$/i);return m?parseFloat(m[1].replace(',','.')):NaN}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function info(ctx){
 var t=nz(ctx.title),cr=nz((ctx.crumbs||[]).join('|')),kind=null;
 if(/rulman kilit somunu/.test(t)||/rulman somunu/.test(t))kind='somun';else if(/emniyet pulu/.test(t))kind='pul';else if(/tespit bilezigi/.test(t)||/\bfrm\d/.test(t)||/\bfe\d+\//.test(t))kind='frm';else if(/segman/.test(t))kind='seg';
 if(!kind)return null;var o={kind:kind},vals=(ctx.specs||[]).concat(ctx.onyazi||[]);
 vals.forEach(function(s){var l=nz(s.l),n=num(s.v);if(!(n>0))return;if(/dis cap/.test(l)&&!o.D)o.D=n;if(/^(genislik|kalinlik|yukseklik)/.test(l)&&!o.B)o.B=n;if(/^dis$/.test(l)&&!o.M)o.M=String(s.v).replace(/\s/g,'');if(/^d1$/.test(l)&&!o.d1)o.d1=n;if(/^d3$/.test(l)&&!o.d3)o.d3=n;if(/^b$/.test(l)&&!o.b)o.b=n});
 if(kind=='somun'){o.kmt=/\bkmt\d/.test(t);var m=String(ctx.title).match(/(?:M|Tr)(\d+(?:[.,]\d+)?x\d+(?:[.,]\d+)?)/i);if(m)o.M=(/tr/i.test(m[0])?'Tr':'M')+m[1];else{var km=String(ctx.title).match(/\bKM(\d{1,2})\b/i);if(km){var n=+km[1],dia=n?5*n+10:10,pit=n<=4?(n<=1?0.75:1):n<=10?1.5:2;if(n==2||n==3||n==4)pit=1;o.M='M'+dia+'x'+String(pit).replace('.',',')}}}
 var dd=ctx.data||{};if(dd.D>0)o.D=+dd.D;if(dd.B>0)o.B=+dd.B;if(dd.M)o.M=String(dd.M);
 if(kind=='frm'&&!(o.B>0)){var fm=String(ctx.title).match(/(?:FRM|FE)\d+(?:[.,]\d+)?\/(\d+(?:[.,]\d+)?)/i);if(fm)o.B=parseFloat(fm[1].replace(',','.'))}
 if(kind=='seg')return (o.d1>0&&o.d3>0&&o.B>0&&o.b>0)?o:null;
 if(kind=='frm'&&!(o.D>0)){var fd=String(ctx.title).match(/\bFE(\d+(?:[.,]\d+)?)\//i);if(fd)o.D=parseFloat(fd[1].replace(',','.'))}
 if(!(o.D>0&&o.B>0))return null;return o}
function match(ctx){return !!info(ctx)}
function draw(ctx,opt){
 var o=info(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'ak',H=238;
 function r(n){return Math.round(n*10)/10}
 function line(x1,y1,x2,y2,st){return '<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" '+(st||'')+'>'}
 function txt(x,y,t,rot){return '<text x="'+r(x)+'" y="'+r(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="middle" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+r(x)+' '+r(y)+')"':'')+'>'+t+'</text>'}
 function dl(x1,y1,x2,y2){return line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')}
 if(o.kind=='seg'){
  var cx=112,cy=116,R=68,ri=44,g='',keys=[],gap=Math.PI/5;
  g+='<path d="M'+r(cx+R*Math.cos(gap))+','+r(cy-R*Math.sin(gap))+' A'+R+','+R+' 0 1 0 '+r(cx+R*Math.cos(-gap))+','+r(cy-R*Math.sin(-gap))+' L'+r(cx+ri*Math.cos(-gap))+','+r(cy-ri*Math.sin(-gap))+' A'+ri+','+ri+' 0 0 1 '+r(cx+ri*Math.cos(gap))+','+r(cy-ri*Math.sin(gap))+'Z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/>';
  var sx=292,w=Math.max(12,Math.min(38,o.B*18)),top=cy-54,bt=cy+54;
  g+='<rect x="'+sx+'" y="'+top+'" width="'+r(w)+'" height="108" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/>';
  g+='<g class="hl" data-k="S">'+dl(sx-12,top,sx-12,bt)+txt(sx-27,cy,'s '+f(o.B),1)+'</g>';
  g+='<g class="hl" data-k="d3">'+dl(cx-ri,cy+ri+24,cx+ri,cy+ri+24)+txt(cx,cy+ri+40,'Ø'+f(o.d3))+'</g>';
  g+='<g class="hl" data-k="d1">'+txt(cx,cy+4,'Ø'+f(o.d1))+'</g>';
  g+='<g class="hl" data-k="b">'+txt(cx,cy-R-9,'b '+f(o.b))+'</g>';
  keys.push({k:'d1',l:'Mil Çapı (d1)',v:f(o.d1)+' mm'},{k:'d3',l:'Kanal Çapı (d3)',v:f(o.d3)+' mm'},{k:'S',l:'Kalınlık (s)',v:f(o.B)+' mm'},{k:'b',l:'Segman Genişliği (b)',v:f(o.b)+' mm'});
  g+=txt(cx,228,'ÖN GÖRÜNÜŞ').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"')+txt(sx+w/2,228,'KESİT').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"');
  var ssvg='<svg viewBox="0 0 460 238" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'+g+'</svg>';
  return {svg:ssvg,keys:keys};
 }
 var cx=112,cy=116,R=70,ri=o.kind=='frm'?50:39,g='',keys=[];
 if(o.kind=='somun'){var tm=String(o.M||'').match(/(?:M|Tr)(\d+(?:[.,]\d+)?)/i);if(tm)ri=Math.max(14,Math.min(R-8,R*parseFloat(tm[1].replace(',','.'))/o.D*.96))}
 g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><circle cx="'+cx+'" cy="'+cy+'" r="'+ri+'" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>';
 if(o.kind=='somun'){if(o.kmt){for(var si=0;si<3;si++){var aa=Math.PI/2+si*2*Math.PI/3,qx=cx+(R-13)*Math.cos(aa),qy=cy+(R-13)*Math.sin(aa);g+='<circle cx="'+r(qx)+'" cy="'+r(qy)+'" r="7" fill="#fff" stroke="'+L+'" stroke-width="1.2"/><circle cx="'+r(qx)+'" cy="'+r(qy)+'" r="3.2" fill="#c79b32" stroke="'+L+'" stroke-width=".7"/>'}
   for(si=0;si<3;si++){aa=Math.PI/6+si*2*Math.PI/3;var q1=cx+(R+1)*Math.cos(aa),q2=cy+(R+1)*Math.sin(aa),q3=cx+(R-9)*Math.cos(aa),q4=cy+(R-9)*Math.sin(aa);g+=line(q1,q2,q3,q4,'stroke="#fff" stroke-width="7"/>')+line(q1,q2,q3,q4,'stroke="'+L+'" stroke-width="1"/>')}}else{for(var i=0;i<4;i++){var a=Math.PI/2*i+Math.PI/4,x1=cx+(R-5)*Math.cos(a),y1=cy+(R-5)*Math.sin(a),x2=cx+(ri+5)*Math.cos(a),y2=cy+(ri+5)*Math.sin(a);g+=line(x1,y1,x2,y2,'stroke="#fff" stroke-width="6"/>')+line(x1,y1,x2,y2,'stroke="'+L+'" stroke-width="1.1"/>')}}
  for(i=1;i<=2;i++){g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r(Math.max(4,ri-i*4.5))+'" fill="none" stroke="'+L+'" stroke-width=".45" opacity=".45"/>'}}
 else if(o.kind=='pul'){g+='<path d="M'+r(cx+R-2)+','+r(cy-12)+'L'+r(cx+R+16)+','+r(cy-4)+'L'+r(cx+R+16)+','+r(cy+13)+'L'+r(cx+R-2)+','+r(cy+7)+'Z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.3"/>'}
 else if(o.kind=='frm'){g+='<path d="M'+r(cx+R-2)+','+r(cy-7)+'L'+r(cx+R+14)+','+r(cy-9)+'L'+r(cx+R+14)+','+r(cy+9)+'L'+r(cx+R-2)+','+r(cy+7)+'Z" fill="#fff" stroke="'+L+'" stroke-width="1.2"/>'}
 g+=line(cx-R-9,cy,cx+R+22,cy,'stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>');
 /* yan kesit */
 var w=Math.max(15,Math.min(54,o.B/(o.D||1)*150)),sx=292,y0=cy-R,y1=cy+R,hh=(R-ri);
 g+='<rect x="'+sx+'" y="'+r(y0)+'" width="'+r(w)+'" height="'+r(hh)+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/><rect x="'+sx+'" y="'+r(y1-hh)+'" width="'+r(w)+'" height="'+r(hh)+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/>';
 g+=line(sx,y0+hh,sx,y1-hh,'stroke="'+L+'" stroke-width="1"/>')+line(sx+w,y0+hh,sx+w,y1-hh,'stroke="'+L+'" stroke-width="1"/>');
 /* ölçüler */
 g+='<g class="hl" data-k="B">'+dl(sx,sx? y0-16:y0-16,sx+w,y0-16)+line(sx,y0-3,sx,y0-13,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(sx+w,y0-3,sx+w,y0-13,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(sx+w/2,y0-21,f(o.B))+'</g>';
 g+='<g class="hl" data-k="D">'+line(sx+w+34,y0,sx+w+34,y1,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')+line(sx+w+3,y0,sx+w+30,y0,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(sx+w+3,y1,sx+w+30,y1,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(sx+w+45,cy,'Ø'+f(o.D),1)+'</g>';
 if(o.M)g+='<g class="hl" data-k="M">'+txt(cx,cy+4,o.M)+'</g>';
 keys.push({k:'D',l:'Dış Çap (D)',v:f(o.D)+' mm'},{k:'B',l:o.kind=='pul'?'Kalınlık':'Genişlik',v:f(o.B)+' mm'});if(o.M)keys.push({k:'M',l:'Diş',v:o.M});
 g+=txt(cx,228,'ÖN GÖRÜNÜŞ').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"')+txt(sx+w/2,228,'KESİT').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"');
 var svg='<svg viewBox="0 0 460 '+H+'" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'+g+'</svg>';
 return {svg:svg,keys:keys};
}
Y.aksesuar={match:match,draw:draw};
})();
