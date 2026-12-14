/* Yatak koruma kapakları: yayımlanan dış çap ve kapak yüksekliği ölçülendirilir.
   Kapak iç formu şematiktir; bulunmayan ölçü yazılmaz. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s||'').replace(/[İIı]/g,'i').toLowerCase().replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c')}
function num(v){var m=String(v||'').replace(/\s+/g,' ').match(/^(\d+(?:[.,]\d+)?) ?mm$/i);return m?parseFloat(m[1].replace(',','.')):NaN}
function f(n){return String(Math.round(n*100)/100).replace('.',',')}
function info(ctx){
 var t=nz(ctx.title);if(!/yatak kapagi/.test(t))return null;var o={},vals=(ctx.specs||[]).concat(ctx.onyazi||[]);
 vals.forEach(function(s){var l=nz(s.l),n=num(s.v);if(!(n>0))return;if(/dis cap/.test(l)&&!o.D)o.D=n;if(/(yukseklik|genislik|kalinlik)/.test(l)&&!o.H)o.H=n});
 var z=ctx.data||{};if(z.D>0)o.D=+z.D;if(z.H>0)o.H=+z.H;if(!o.H&&z.B>0)o.H=+z.B;
 return o.D>0?o:null}
function match(ctx){return !!info(ctx)}
function draw(ctx,opt){
 var o=info(ctx);if(!o)return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=opt.id||'kp';
 function r(n){return Math.round(n*10)/10}
 function line(x1,y1,x2,y2,st){return '<line x1="'+r(x1)+'" y1="'+r(y1)+'" x2="'+r(x2)+'" y2="'+r(y2)+'" '+(st||'')+'>'}
 function txt(x,y,t,rot){return '<text x="'+r(x)+'" y="'+r(y)+'" fill="'+dim+'" font-size="12" font-weight="700" text-anchor="middle" font-family="inherit" paint-order="stroke" stroke="#fff" stroke-width="3"'+(rot?' transform="rotate(-90 '+r(x)+' '+r(y)+')"':'')+'>'+t+'</text>'}
 function dl(x1,y1,x2,y2){return line(x1,y1,x2,y2,'stroke="'+dim+'" stroke-width="1" marker-start="url(#'+id+'a)" marker-end="url(#'+id+'a)"/>')}
 var cx=110,cy=112,R=70,g='',keys=[];
 g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><circle cx="'+cx+'" cy="'+cy+'" r="53" fill="#fff" stroke="'+L+'" stroke-width="1.1"/><circle cx="'+cx+'" cy="'+cy+'" r="22" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1" opacity=".85"/>';
 g+=line(cx-R-8,cy,cx+R+8,cy,'stroke="'+L+'" stroke-width=".7" stroke-dasharray="12 3 2 3" opacity=".65"/>');
 var sx=286,w=o.H?Math.max(24,Math.min(68,o.H*1.15)):46,top=cy-R,bot=cy+R;
 g+='<path d="M'+sx+','+top+' L'+r(sx+w)+','+top+' L'+r(sx+w)+','+(top+18)+' L'+r(sx+w-11)+','+(top+18)+' L'+r(sx+w-11)+','+(bot-18)+' L'+r(sx+w)+','+(bot-18)+' L'+r(sx+w)+','+bot+' L'+sx+','+bot+'Z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/>';
 g+=line(sx+w-11,top+18,sx+16,cy,'stroke="'+L+'" stroke-width=".8" opacity=".6"/>')+line(sx+w-11,bot-18,sx+16,cy,'stroke="'+L+'" stroke-width=".8" opacity=".6"/>');
 g+='<g class="hl" data-k="D">'+dl(cx-R,cy+R+22,cx+R,cy+R+22)+line(cx-R,cy+R+4,cx-R,cy+R+19,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(cx+R,cy+R+4,cx+R,cy+R+19,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(cx,cy+R+38,'Ø'+f(o.D))+'</g>';
 keys.push({k:'D',l:'Dış Çap (D)',v:f(o.D)+' mm'});
 if(o.H){g+='<g class="hl" data-k="H">'+dl(sx,top-15,sx+w,top-15)+line(sx,top-2,sx,top-12,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+line(sx+w,top-2,sx+w,top-12,'stroke="'+dim+'" stroke-width=".6" opacity=".6"/>')+txt(sx+w/2,top-20,f(o.H))+'</g>';keys.push({k:'H',l:'Kapak Yüksekliği (H)',v:f(o.H)+' mm'})}
 g+=txt(cx,225,'ÖN GÖRÜNÜŞ').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"')+txt(sx+w/2,225,'KESİT').replace('fill="'+dim+'"','fill="'+L+'" font-size="10" opacity=".7"');
 var svg='<svg viewBox="0 0 460 238" width="100%" style="display:block;font-family:inherit" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1"/></pattern><marker id="'+id+'a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1.5L10,5L0,8.5z" fill="'+dim+'"/></marker></defs>'+g+'</svg>';
 return {svg:svg,keys:keys}}
Y.kapak={match:match,draw:draw};
})();
