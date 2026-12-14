/* EMES takoz/volan/çark kodlarında ürün koduna gömülü çap, diş ve yükseklik ölçülerini okur. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function nz(s){return String(s==null?'':s).replace(/[İIı]/g,'i').toLowerCase()}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function txt(x,y,s,dim,anc,size){return '<text x="'+x+'" y="'+y+'" fill="'+dim+'" font-size="'+(size||11)+'" font-weight="700" text-anchor="'+(anc||'middle')+'" font-family="inherit" stroke="#fff" stroke-width="3" paint-order="stroke">'+esc(s)+'</text>'}
function hatch(id){return '<pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern>'}
function dec(ctx){var t=String(ctx.title||'').toUpperCase().replace(/\s+/g,' '),m;
 if(m=t.match(/\b(TBP|TCBP|TBBP|TCCP)\s*(\d{4,6})\b/)){var n=m[2],d=+n.slice(0,n.length-2),h=+n.slice(-2);return {tip:'takoz',code:m[1]+' '+n,D:d,H:h}}
 if(m=t.match(/\b(BKC|BKB)\s*(\d{6})\b/)){var q0=m[2];return {tip:'kelebek',code:m[1]+' '+q0,D:+q0.slice(0,2),b:+q0.slice(2,4),H:+q0.slice(4)}}
 if(m=t.match(/\b(BTVB|BTVC|BTV|BTVBK)\s*(\d{6,7})[A-Z]?\b/)){var q=m[2],D,b,h2;if(q.length==7){D=+q.slice(0,3);b=+q.slice(3,5);h2=+q.slice(5)}else{D=+q.slice(0,2);if(D<=12)D*=10;b=+q.slice(2,4);h2=+q.slice(4)}return {tip:'volant',code:m[1]+' '+q,D:D,b:b,H:h2}}
 if(m=t.match(/\b(AÇKK|ACKK|AÇK|ACK|AÇ\d|AC\d)\s*(\d{2,5})\b/)){var r=m[2],D2,b2;if(r.length<=3){D2=+r}else{D2=+r.slice(0,r.length-2);b2=+r.slice(-2)}return {tip:'çark',code:m[1]+' '+r,D:D2,b:b2}}
 return null}
function match(ctx){if(!ctx||!ctx.title)return false;var a=nz((ctx.crumbs||[]).join(' ')+' '+ctx.title);return !!(dec(ctx)&&/takoz|volant|kelebek|çark|cark|makine eleman|handwheel/.test(a))}
function draw(ctx,opt){if(!match(ctx))return null;var x=dec(ctx);opt=opt||{};var dim=opt.dim||'#0a2350',id=String(opt.id||'zmc').replace(/[^a-zA-Z0-9_-]/g,''),g='<svg viewBox="0 0 460 230" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg"><defs>'+hatch(id)+'</defs>',keys=[{k:'kod',l:'Ürün Kodu',v:x.code}];
 if(x.D)keys.push({k:'D',l:'Dış Çap',v:x.D+' mm'});if(x.b)keys.push({k:'b',l:'Delik/Diş Ölçüsü',v:'M'+x.b});if(x.H)keys.push({k:'H',l:x.tip=='kelebek'?'Civata Boyu':'Yükseklik',v:x.H+' mm'});
 if(x.tip=='kelebek'){g+='<ellipse cx="230" cy="82" rx="72" ry="18" fill="#fff" stroke="'+L+'" stroke-width="1.6"/><rect x="158" y="82" width="144" height="56" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><ellipse cx="230" cy="138" rx="72" ry="18" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><rect x="218" y="138" width="24" height="34" fill="#e8edf4" stroke="'+L+'" stroke-width="1.3"/>';g+=txt(230,70,'Ø'+x.D,dim)+txt(230,205,'M'+x.b+' × '+x.H+' mm',dim)+txt(230,30,'KELEBEK TUTAMAK · ŞEMATİK',dim,'middle',10)}
 else if(x.tip=='takoz'){g+='<rect x="150" y="76" width="160" height="82" rx="18" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.8"/><rect x="205" y="45" width="50" height="31" fill="#e8edf4" stroke="'+L+'" stroke-width="1.4"/><line x1="150" y1="176" x2="310" y2="176" stroke="'+dim+'" opacity=".35"/>';g+=txt(230,70,'Ø'+x.D,dim)+txt(230,205,'H = '+x.H+' mm',dim)+txt(230,30,'TAKOZ · ŞEMATİK',dim,'middle',10)}
 else if(x.tip=='volant'){g+='<circle cx="180" cy="112" r="66" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="2"/><circle cx="180" cy="112" r="20" fill="#fff" stroke="'+L+'" stroke-width="1.7"/><path d="M180 92v40M160 112h40M180 46v26M180 152v26M114 112h26M220 112h26" stroke="'+L+'" stroke-width="8" opacity=".55"/><path d="M300 82h98M300 142h98M398 82v60" stroke="'+L+'" stroke-width="1.4"/><path d="M300 82l-16 8v48l16 8z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/>';g+=txt(180,205,'Ø'+x.D+' · '+(x.b?'M'+x.b+' · ':'')+'H'+x.H,dim)+txt(349,72,'KESİT · ŞEMATİK',dim,'middle',10)}
 else{g+='<circle cx="180" cy="112" r="64" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="2"/><circle cx="180" cy="112" r="14" fill="#fff" stroke="'+L+'" stroke-width="1.6"/><circle cx="180" cy="112" r="39" fill="none" stroke="'+L+'" stroke-width="8" opacity=".45"/>';g+=txt(180,205,'Ø'+x.D+(x.b?' · M'+x.b:''),dim)+txt(180,28,'ÇARK · ŞEMATİK',dim,'middle',10)}
 g+='</svg>';return {svg:g,keys:keys}}
Y['zz_machcode']={match:match,draw:draw};
})();
