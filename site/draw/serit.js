/* Kaymalı şerit: katalogdaki boy, toplam genişlik ve et kalınlığı ölçülendirilir. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function f(n){return String(Math.round(n*1000)/1000).replace('.',',')}
function inf(ctx){var z=ctx.data||{};return /\bEGS\d+/i.test(ctx.title||'')&&z.L>0&&z.W>0&&z.T>0?z:null}
function match(ctx){return !!inf(ctx)}
function draw(ctx,opt){
 var o=inf(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'sr';
 function r(n){return Math.round(n*10)/10}
 function line(x1,y1,x2,y2,st){return '<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" '+(st||'')+'>'}
 function txt(x,y,t,rot){return '<text x="'+r(x)+'" y="'+r(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="middle" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+r(x)+' '+r(y)+')"':'')+'>'+t+'</text>'}
 function dl(x1,y1,x2,y2){return line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')}
 var x=70,y=70,w=300,h=106,g='';
 g+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/>';
 for(var i=1;i<5;i++)g+=line(x+i*w/5,y,x+i*w/5,y+h,'stroke="'+L+'" stroke-width=".5" opacity=".2"/>');
 g+='<g class="hl" data-k="L">'+dl(x,y-17,x+w,y-17)+line(x,y-3,x,y-14,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(x+w,y-3,x+w,y-14,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(x+w/2,y-22,'L '+f(o.L))+'</g>';
 g+='<g class="hl" data-k="W">'+dl(x+w+20,y,x+w+20,y+h)+line(x+w+3,y,x+w+17,y,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(x+w+3,y+h,x+w+17,y+h,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(x+w+33,y+h/2,'B '+f(o.W),1)+'</g>';
 /* yan kalınlık */
 var sx=95,sy=207,sw=230,sh=10;g+='<rect x="'+sx+'" y="'+r(sy-sh)+'" width="'+sw+'" height="'+sh+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.2"/>';
 g+='<g class="hl" data-k="T">'+dl(sx+sw+15,sy-sh,sx+sw+15,sy)+txt(sx+sw+30,sy-sh/2,'s3 '+f(o.T),1)+'</g>';
 g+=txt(x+w/2,y+h+24,'ÜST GÖRÜNÜŞ').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"');
 var svg='<svg viewBox="0 0 460 238" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'+g+'</svg>';
 return {svg:svg,keys:[{k:'L',l:'Boy (L)',v:f(o.L)+' mm'},{k:'W',l:'Genişlik (B)',v:f(o.W)+' mm'},{k:'T',l:'Et Kalınlığı (s3)',v:f(o.T)+' mm'}]}}
Y.serit={match:match,draw:draw};
})();
