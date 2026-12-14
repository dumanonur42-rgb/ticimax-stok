/* Tekerlek porya üniteleri: JTEKT ana ölçüleri ölçülendirilir.
   Flanş/porya formu şematiktir; yazılan her sayı katalog verisidir. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function simple(ctx){var z=(ctx.data||{}).simple;return z&&z.d>0&&z.D>z.d&&z.B>0?z:null}
function drawSimple(o,opt){
 opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'th',L='#16203a';
 function r(n){return Math.round(n*10)/10}
 function line(x1,y1,x2,y2,st){return '<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" '+(st||'')+'>'}
 function txt(x,y,t,rot){return '<text x="'+r(x)+'" y="'+r(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="middle" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+r(x)+' '+r(y)+')"':'')+'>'+t+'</text>'}
 function dl(x1,y1,x2,y2){return line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')}
 var cx=105,cy=116,Ro=58,ri=Math.max(10,58*o.d/o.D),g='';
 g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+Ro+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><circle cx="'+cx+'" cy="'+cy+'" r="'+r(ri)+'" fill="#fff" stroke="'+L+'" stroke-width="1.4"/>';
 for(var i=0;i<5;i++){var a=-Math.PI/2+i*Math.PI*2/5,br=(Ro+ri)/2,rr=Math.min(7,(Ro-ri)/4);g+='<circle cx="'+r(cx+br*Math.cos(a))+'" cy="'+r(cy+br*Math.sin(a))+'" r="'+r(rr)+'" fill="#fff" stroke="'+L+'" stroke-width="1" opacity=".8"/>'}
 var sx=245,w=Math.max(35,Math.min(108,o.B*1.45)),h=104,y0=cy-h/2,neck=Math.max(18,h*.32);
 g+='<path d="M'+sx+','+r(cy-neck/2)+'L'+r(sx+22)+','+r(cy-neck/2)+'L'+r(sx+22)+','+r(y0)+'L'+r(sx+w)+','+r(y0)+'L'+r(sx+w)+','+r(y0+h)+'L'+r(sx+22)+','+r(y0+h)+'L'+r(sx+22)+','+r(cy+neck/2)+'L'+sx+','+r(cy+neck/2)+'Z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/>';
 g+=line(sx+w+16,cy-y0+0,sx+w+16,y0+h,'stroke="'+dim+'" stroke-width=".7" opacity=".5"/>');
 g+='<g class="hl" data-k="D">'+dl(cx-Ro,cy+Ro+22,cx+Ro,cy+Ro+22)+txt(cx,cy+Ro+38,'Ø'+f(o.D))+'</g>';
 g+='<g class="hl" data-k="d">'+dl(cx-ri,cy-Ro-18,cx+ri,cy-Ro-18)+txt(cx,cy-Ro-23,'Ø'+f(o.d))+'</g>';
 g+='<g class="hl" data-k="B">'+dl(sx,y0-18,sx+w,y0-18)+line(sx,y0-2,sx,y0-15,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(sx+w,y0-2,sx+w,y0-15,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(sx+w/2,y0-23,f(o.B))+'</g>';
 g+=txt(cx,226,'ÖN GÖRÜNÜŞ').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"')+txt(sx+w/2,226,'YAN KESİT').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"');
 var svg='<svg viewBox="0 0 460 240" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#9aa6bd" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'+g+'</svg>';
 return {svg:svg,keys:[{k:'d',l:'İç Çap (d)',v:f(o.d)+' mm'},{k:'D',l:'Dış Çap (D)',v:f(o.D)+' mm'},{k:'B',l:'Genişlik (B)',v:f(o.B)+' mm'}]}
}
function inf(ctx){var z=(ctx.data||{}).hub;return z&&z.A>0&&z.E>0?z:null}
function match(ctx){return /teker/i.test(ctx.title||'')&&(!!inf(ctx)||!!simple(ctx))}
function draw(ctx,opt){
 var ss=simple(ctx);if(ss)return drawSimple(ss,opt);var o=inf(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'th';
 function r(n){return Math.round(n*10)/10}
 function line(x1,y1,x2,y2,st){return '<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" '+(st||'')+'>'}
 function txt(x,y,t,rot){return '<text x="'+r(x)+'" y="'+r(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="middle" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+r(x)+' '+r(y)+')"':'')+'>'+t+'</text>'}
 function dl(x1,y1,x2,y2){return line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')}
 var cx=112,cy=113,R=66,g='',keys=[];
 g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><circle cx="'+cx+'" cy="'+cy+'" r="43" fill="#fff" stroke="'+L+'" stroke-width="1.2"/><circle cx="'+cx+'" cy="'+cy+'" r="18" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.2"/>';
 var nb=o.G||o.C||4;for(var i=0;i<nb;i++){var a=Math.PI*2*i/nb-Math.PI/2,x=cx+43*Math.cos(a),y=cy+43*Math.sin(a);g+='<circle cx="'+r(x)+'" cy="'+r(y)+'" r="5.5" fill="#fff" stroke="'+L+'" stroke-width="1.1"/>'}
 g+='<circle cx="'+cx+'" cy="'+cy+'" r="43" fill="none" stroke="'+L+'" stroke-width=".8" stroke-dasharray="4 3"/>';
 var sx=286,w=Math.max(38,Math.min(76,o.A*1.05)),top=cy-R,bot=cy+R;
 g+='<path d="M'+sx+','+(top+14)+'h28v'+r(R-14)+'h18v'+r(R-4)+'h'+r(w-46)+'v-22h-18v'+r(R-14)+'h-28Z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/>';
 g+=line(sx,top+14,sx,bot-14,'stroke="'+L+'" stroke-width="1.4"/>')+line(sx+28,cy-17,sx+28,cy+34,'stroke="'+L+'" stroke-width=".8" opacity=".7"/>');
 /* ölçüler */
 g+='<g class="hl" data-k="A">'+dl(sx,top-13,sx+w,top-13)+line(sx,top+4,sx,top-10,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(sx+w,top+4,sx+w,top-10,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(sx+w/2,top-18,'A '+f(o.A))+'</g>';keys.push({k:'A',l:'Ünite Genişliği (A)',v:f(o.A)+' mm'});
 if(o.J){g+='<g class="hl" data-k="J">'+dl(cx-R,cy+R+22,cx+R,cy+R+22)+line(cx-R,cy+R+4,cx-R,cy+R+19,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(cx+R,cy+R+4,cx+R,cy+R+19,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(cx,cy+R+38,'J Ø'+f(o.J))+'</g>';keys.push({k:'J',l:'Flanş Dış Çapı (J)',v:f(o.J)+' mm'})}
 if(o.H){g+='<g class="hl" data-k="H">'+dl(cx-43,cy+63,cx+43,cy+63)+txt(cx,cy+56,'H PCD Ø'+f(o.H))+'</g>';keys.push({k:'H',l:'Porya Civata PCD (H)',v:f(o.H)+' mm'})}
 if(o.D){g+='<g class="hl" data-k="D">'+txt(cx,cy-R-8,'D PCD Ø'+f(o.D))+'</g>';keys.push({k:'D',l:'Montaj Delik PCD (D)',v:f(o.D)+' mm'})}
 if(o.E){g+='<g class="hl" data-k="E">'+txt(sx+w+19,cy,'E Ø'+f(o.E),1)+'</g>';keys.push({k:'E',l:'Geçme Dış Çapı (E)',v:f(o.E)+' mm'})}
 if(o.C)keys.push({k:'C',l:'Montaj Delik Adedi',v:String(o.C)});if(o.G)keys.push({k:'G',l:'Civata Adedi',v:String(o.G)});
 g+=txt(cx,225,'FLANŞ GÖRÜNÜŞÜ').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"')+txt(sx+w/2,225,'KESİT').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"');
 var svg='<svg viewBox="0 0 460 238" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'+g+'</svg>';
 return {svg:svg,keys:keys}}
Y.teker_hub={match:match,draw:draw};
})();
