/* Rulman montaj/bakım ekipmanları: Schaeffler ürün veri sayfalarındaki ölçülerle şematik teknik görünüm. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function R(n){return Math.round(n*10)/10}
function info(ctx){var z=ctx.data||{};return z.type?z:null}
function match(ctx){return !!info(ctx)}
function txt(x,y,s,dim,rot){return '<text x="'+R(x)+'" y="'+R(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="middle" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+R(x)+' '+R(y)+')"':'')+'>'+s+'</text>'}
function ln(x1,y1,x2,y2,dim,m,id,w){return '<line x1="'+R(x1)+'" y1="'+R(y1)+'" x2="'+R(x2)+'" y2="'+R(y2)+'" stroke="'+dim+'" stroke-width="'+(w||1)+'"'+(m?' marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"':'')+'/>'}
function hd(id,dim,k,x1,x2,y,v){return '<g class="hl" data-k="'+k+'">'+ln(x1,y,x2,y,dim,1,id)+txt((x1+x2)/2,y-5,v,dim)+'</g>'}
function dg(id,dim,k,x1,y1,x2,y2,v){return '<g class="hl" data-k="'+k+'">'+ln(x1,y1,x2,y2,dim,1,id)+txt((x1+x2)/2+12,(y1+y2)/2-5,v,dim)+'</g>'}
function vd(id,dim,k,x,y1,y2,v){return '<g class="hl" data-k="'+k+'">'+ln(x,y1,x,y2,dim,1,id)+txt(x-6,(y1+y2)/2,v,dim,1)+'</g>'}
function box(x,y,w,h,fill){return '<rect x="'+R(x)+'" y="'+R(y)+'" width="'+R(w)+'" height="'+R(h)+'" fill="'+fill+'" stroke="'+L+'" stroke-width="1.6"/>'}
function dims(id,dim){return '<defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'}
function svgwrap(id,g){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 238" width="100%" style="display:block">'+dims(id,(g.dim||'#0a2350'))+g.s+'</svg>'}
function drawHook(o,id,dim){var g='',x0=70,y=116,len=270,th=18+o.T*1.2;
 g+='<path d="M'+x0+','+(y-th/2)+'h'+(len-42)+'c42,0 64,23 64,48c0,30-28,49-58,49h-18v-24h18c18,0 31-9,31-25c0-13-11-23-28-23h-'+(len-42)+'z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/>';
 g+='<path d="M'+(x0+len-5)+','+(y+54)+'h31v24h-31z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/>';
 g+=hd(id,dim,'L',x0,x0+len+30,205,f(o.L));
 g+=vd(id,dim,'T',55,y-th/2,y+th/2,f(o.T));
 g+='<g class="hl" data-k="D">'+txt(212,42,'Ø'+f(o.Dmin)+' – '+f(o.Dmax),dim)+'</g>';
 return {s:g,keys:[{k:'L',l:'Toplam Uzunluk (l)',v:f(o.L)+' mm'},{k:'T',l:'Kalınlık (T)',v:f(o.T)+' mm'},{k:'D',l:'Uygun Somun Dış Çapı',v:f(o.Dmin)+' – '+f(o.Dmax)+' mm'}]}}
function drawNut(o,id,dim){var g='',cx=118,cy=116,ro=72,r=45;g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+ro+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>';
 for(var i=0;i<6;i++){var a=i*Math.PI/3;g+='<circle cx="'+R(cx+61*Math.cos(a))+'" cy="'+R(cy+61*Math.sin(a))+'" r="3" fill="#fff" stroke="'+L+'"/>'}
 var x=286,y0=48,w=Math.max(22,o.B*1.1);g+=box(x,y0,w,136,'url(#'+id+'h)')+'<rect x="'+R(x)+'" y="'+R(y0+22)+'" width="'+R(w)+'" height="92" fill="#fff" stroke="'+L+'" stroke-width="1"/>';
 g+=vd(id,dim,'D',390,cy-ro,cy+ro,'Ø'+f(o.D));g+=hd(id,dim,'B',x,x+w,28,f(o.B));g+='<g class="hl" data-k="M">'+txt(cx,cy+4,o.M,dim)+'</g>';
 return {s:g,keys:[{k:'D',l:'Dış Çap (D)',v:f(o.D)+' mm'},{k:'B',l:'Genişlik (B)',v:f(o.B)+' mm'},{k:'M',l:'Diş',v:o.M}]}}
function drawCase(o,id,dim){var g='',x=68,y=70,w=250,h=100;g+=box(x,y,w,h,'url(#'+id+'h)')+'<path d="M'+R(x+18)+','+R(y)+'l28,-25h'+R(w-48)+'l28,25" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/>';
 for(var i=0;i<5;i++)g+='<circle cx="'+R(x+52+i*36)+'" cy="'+R(y+52)+'" r="15" fill="#fff" stroke="'+L+'" stroke-width="1.2"/>';
 g+=hd(id,dim,'L',x,x+w,205,f(o.L));g+=vd(id,dim,'H',x-18,y,y+h,f(o.H));g+=dg(id,dim,'W',x+w,y,x+w+28,y-25,f(o.W));
 return {s:g,keys:[{k:'L',l:'Kasa Uzunluğu',v:f(o.L)+' mm'},{k:'W',l:'Kasa Genişliği',v:f(o.W)+' mm'},{k:'H',l:'Kasa Yüksekliği',v:f(o.H)+' mm'}]}}
function drawHeater(o,id,dim){var g='',x=62,y=92,w=240,h=84;g+=box(x,y,w,h,'url(#'+id+'h)')+'<rect x="96" y="52" width="168" height="42" fill="#fff" stroke="'+L+'" stroke-width="1.5"/><rect x="142" y="52" width="76" height="26" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/>';
 g+='<circle cx="342" cy="128" r="31" fill="none" stroke="'+L+'" stroke-width="4" opacity=".55"/><path d="M302,111h40M302,145h40" stroke="'+L+'" stroke-width="5"/>';
 g+=hd(id,dim,'L',x,x+w,205,f(o.L));g+=vd(id,dim,'H',x-18,y,y+h,f(o.H));g+=dg(id,dim,'W',x+w,y,x+w+24,y-22,f(o.W));
 return {s:g,keys:[{k:'L',l:'Cihaz Uzunluğu',v:f(o.L)+' mm'},{k:'W',l:'Cihaz Genişliği',v:f(o.W)+' mm'},{k:'H',l:'Cihaz Yüksekliği',v:f(o.H)+' mm'}]}}
function drawSet(o,id,dim){var g='',x=116,y=34;g+='<path d="M'+x+','+y+'h48v112h-48z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><circle cx="'+(x+24)+'" cy="'+(y+30)+'" r="17" fill="#fff" stroke="'+L+'" stroke-width="1.3"/><path d="M'+(x+8)+','+(y+50)+'h32M'+(x+8)+','+(y+62)+'h32" stroke="'+L+'" stroke-width="4"/>';
 g+='<path d="M224,104h154" stroke="'+L+'" stroke-width="11" stroke-linecap="round"/><path d="M232,104h132" stroke="url(#'+id+'h)" stroke-width="7" stroke-linecap="round"/><rect x="344" y="88" width="34" height="32" fill="url(#'+id+'h)" stroke="'+L+'"/>';
 g+='<g class="hl" data-k="X">'+txt(246,42,o.X+' × '+o.Yy+' × '+o.Z+' mm',dim)+'</g>';
 return {s:g,keys:[{k:'X',l:'Çift Kancalı Anahtar Ölçüleri',v:o.X+' × '+o.Yy+' × '+o.Z+' mm'},{k:'T',l:'Tork Anahtarı',v:'20 – 100 Nm'}]}}
function drawPuller(o,id,dim){var g='',cx=230,cy=126;g+='<rect x="204" y="55" width="52" height="86" rx="8" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><rect x="217" y="34" width="26" height="25" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>';
 [-1,0,1].forEach(function(s){var x=cx+s*86;g+='<path d="M'+R(cx)+','+R(cy-12)+'L'+R(x)+','+R(cy+35)+'l'+(s>=0?-18:18)+',28l'+R(s*12)+',-10" fill="none" stroke="'+L+'" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'});
 g+='<line x1="116" y1="183" x2="344" y2="183" stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>'+txt(230,199,f(o.span),dim);
 g+=vd(id,dim,'depth',382,92,176,f(o.depth));g+='<g class="hl" data-k="stroke">'+txt(294,69,'Hub '+f(o.stroke),dim)+'</g>';
 return {s:g,keys:[{k:'span',l:'Maksimum Kavrama Genişliği',v:f(o.span)+' mm'},{k:'depth',l:'Maksimum Kavrama Derinliği',v:f(o.depth)+' mm'},{k:'stroke',l:'Piston Stroku',v:f(o.stroke)+' mm'},{k:'force',l:'Çekme Kuvveti',v:f(o.force)+' kN'}]}}
function draw(ctx,opt){var o=info(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'ek',q;
 if(o.type=='hook')q=drawHook(o,id,dim);else if(o.type=='hydnut')q=drawNut(o,id,dim);else if(o.type=='case')q=drawCase(o,id,dim);else if(o.type=='heater')q=drawHeater(o,id,dim);else if(o.type=='set')q=drawSet(o,id,dim);else if(o.type=='puller')q=drawPuller(o,id,dim);else return null;
 return {svg:svgwrap(id,{s:q.s,dim:dim}),keys:q.keys}}
Y.ekipman={match:match,draw:draw};
})();
