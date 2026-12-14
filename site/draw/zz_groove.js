/* MGGN/MRMN kanal ve kesme uçları: kesme genişliği ürün kodundan okunur. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s==null?'':s).replace(/[İIı]/g,'i').toLowerCase()}
function txt(x,y,s,dim,anc,size){return '<text x="'+x+'" y="'+y+'" fill="'+dim+'" font-size="'+(size||11)+'" font-weight="700" text-anchor="'+(anc||'middle')+'" font-family="inherit" stroke="#fff" stroke-width="3" paint-order="stroke">'+String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</text>'}
function match(ctx){if(!ctx||!ctx.title)return false;var t=String(ctx.title),a=nz((ctx.crumbs||[]).join(' ')+' '+t);return /\b(MGGN|MRMN)\s*-?\s*(\d{3})\b/i.test(t)&&/uc|insert|kesme|kanal/.test(a)}
function draw(ctx,opt){if(!match(ctx))return null;opt=opt||{};var dim=opt.dim||'#0a2350',id=String(opt.id||'zg2').replace(/[^a-zA-Z0-9_-]/g,''),m=String(ctx.title).match(/\b(MGGN|MRMN)\s*-?\s*(\d{3})\b/i),cw=+m[2]/100,wtxt=String(cw).replace('.',',')+' mm';
var g='<svg viewBox="0 0 460 230" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern></defs>';
g+='<rect x="112" y="88" width="220" height="48" rx="4" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><path d="M112 88L80 100v24l32 12z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.6"/><line x1="80" y1="154" x2="332" y2="154" stroke="'+dim+'" stroke-width="1" opacity=".45"/>';
g+=txt(112,76,'W = '+wtxt,dim,'start')+txt(206,211,'KANAL/KESME UCU · ŞEMATİK',dim,'middle',10)+'</svg>';
return {svg:g,keys:[{k:'kod',l:'Uç Kodu',v:m[1].toUpperCase()+' '+m[2]},{k:'W',l:'Kesme Genişliği',v:wtxt}]}}
Y['zz_groove']={match:match,draw:draw};
})();
