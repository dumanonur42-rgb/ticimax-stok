/* Özel Wanda 010 serisi döner tabla rulmanları: dış/iç çapı yayımlanmayan özel üretimlerde
   yalnızca tanım kodundan doğrulanabilen yuvarlanma merkez çapı (DL) ve bilya çapı (Dw) ölçülendirilir. */
(function(){
var Y=window.YDRAW=window.YDRAW||{};
function inf(ctx){var m=String(ctx.title||'').match(/\b010\.(\d{2})\.0*(\d{3,4})/);if(!m)return null;return {Dw:+m[1],DL:+m[2]}}
function match(ctx){return /WANDA\s+010\./.test(ctx.title||'')&&!!inf(ctx)}
function draw(ctx,opt){
 var o=inf(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'sl';
 function r(n){return Math.round(n*10)/10}
 function line(x1,y1,x2,y2,st){return '<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" '+(st||'')+'>'}
 function txt(x,y,t,anc){return '<text x="'+r(x)+'" y="'+r(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="'+(anc||'middle')+'" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3">'+t+'</text>'}
 var cx=126,cy=116,R=82,Ri=42,Rp=(R+Ri)/2,balls=12,s='';
 s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+id+'h)" stroke="#16203a" stroke-width="1.6"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Ri+'" fill="#fff" stroke="#16203a" stroke-width="1.5"/>';
 s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+Rp+'" fill="none" stroke="#16203a" stroke-width=".8" stroke-dasharray="10 3 2 3"/>';
 for(var i=0;i<balls;i++){var a=2*Math.PI*i/balls;s+='<circle cx="'+r(cx+Rp*Math.cos(a))+'" cy="'+r(cy+Rp*Math.sin(a))+'" r="5.2" fill="#fff" stroke="#16203a" stroke-width="1"/>'}
 for(i=0;i<8;i++){a=2*Math.PI*i/8;s+='<circle cx="'+r(cx+(R+10)*Math.cos(a))+'" cy="'+r(cy+(R+10)*Math.sin(a))+'" r="3.2" fill="#fff" stroke="#16203a" stroke-width=".9"/>'}
 /* DL ölçüsü: yuvarlanma merkez dairesi üzerinde */
 s+='<g class="hl" data-k="DL">'+line(cx-Rp,cy,cx+Rp,cy,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')+txt(cx,cy-8,'DL ø'+o.DL)+'</g>';
 /* kesit */
 var x0=270,x1=410,y0=82,y1=150,rr=13,pc=(x0+x1)/2;
 s+='<path d="M'+x0+','+y0+'L'+x1+','+y0+'L'+x1+','+(y0+20)+'L'+x0+','+(y0+20)+'Z M'+x0+','+(y1-20)+'L'+x1+','+(y1-20)+'L'+x1+','+y1+'L'+x0+','+y1+'Z" fill="url(#'+id+'h)" stroke="#16203a" stroke-width="1.5" fill-rule="evenodd"/>';
 s+='<circle cx="'+pc+'" cy="'+((y0+y1)/2)+'" r="'+rr+'" fill="#fff" stroke="#16203a" stroke-width="1.5"/>';
 s+=line(x0-12,(y0+y1)/2,x1+12,(y0+y1)/2,'stroke="#16203a" stroke-width=".65" stroke-dasharray="10 3 2 3" opacity=".7"/>');
 s+='<g class="hl" data-k="Dw">'+line(pc-rr,(y0+y1)/2,pc+rr,(y0+y1)/2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')+txt(pc,(y0+y1)/2-18,'Dw ø'+o.Dw)+'</g>';
 s+=txt(cx,220,'ÖN GÖRÜNÜŞ')+txt((x0+x1)/2,220,'KESİT');
 var svg='<svg viewBox="0 0 460 232" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#9aa6bd" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'+s+'</svg>';
 return {svg:svg,keys:[{k:'DL',l:'Yuvarlanma Merkez Çapı (DL)',v:o.DL+' mm'},{k:'Dw',l:'Bilya Çapı (Dw)',v:o.Dw+' mm'}]};
}
Y.slewing={match:match,draw:draw};
})();
