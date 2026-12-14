/* EMES TM teker tamir takımları: boru, somun ve civata ölçüleri ürün verisinden gösterilir. */
(function(){
var Y=(window.YDRAW=window.YDRAW||{}),L='#16203a',HT='#9aa6bd';
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function txt(x,y,s,dim,anc,size){return '<text x="'+x+'" y="'+y+'" fill="'+dim+'" font-size="'+(size||11)+'" font-weight="700" text-anchor="'+(anc||'middle')+'" font-family="inherit" stroke="#fff" stroke-width="3" paint-order="stroke">'+esc(s)+'</text>'}
function dat(ctx){return ctx.data&&ctx.data.tm?ctx.data.tm:null}
function match(ctx){return !!(ctx&&ctx.title&&/\bTM\d{3}\b/i.test(ctx.title)&&dat(ctx))}
function draw(ctx,opt){if(!match(ctx))return null;opt=opt||{};var d=dat(ctx),dim=opt.dim||'#0a2350',id=String(opt.id||'ztm').replace(/[^a-zA-Z0-9_-]/g,'');
var g='<svg viewBox="0 0 460 230" width="100%" style="display:block" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="'+id+'h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="'+HT+'" stroke-width="1.1"/></pattern></defs>';
g+='<rect x="55" y="76" width="128" height="32" rx="15" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.7"/><ellipse cx="55" cy="92" rx="12" ry="16" fill="#fff" stroke="'+L+'" stroke-width="1.4"/><ellipse cx="183" cy="92" rx="12" ry="16" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/>';
g+='<rect x="230" y="86" width="130" height="11" fill="#e8edf4" stroke="'+L+'" stroke-width="1.3"/><rect x="222" y="78" width="17" height="28" rx="3" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.4"/>';
for(var x=248;x<352;x+=10)g+='<line x1="'+x+'" y1="86" x2="'+(x+4)+'" y2="97" stroke="'+L+'" stroke-width=".7" opacity=".65"/>';
g+='<path d="M389 76l16 9v18l-16 9-16-9V85z" fill="url(#'+id+'h)" stroke="'+L+'" stroke-width="1.5"/><circle cx="389" cy="94" r="7" fill="#fff" stroke="'+L+'" stroke-width="1.2"/>';
var y=145;if(d['Boru'])g+=txt(118,y,'Boru: '+d['Boru'],dim);if(d['Boru/Uyum'])g+=txt(118,y,'Boru/Uyum: '+d['Boru/Uyum'],dim,'middle',9);if(d['Civata'])g+=txt(300,y,'Civata: '+d['Civata'],dim);if(d['Somun'])g+=txt(389,y+28,'Somun: '+d['Somun'],dim);
g+=txt(230,211,'TEKER TAMİR TAKIMI · ŞEMATİK',dim,'middle',10)+'</svg>';
var keys=[];['Kod','Boru','Boru/Uyum','Boru Malzemesi','Civata','Somun','Malzeme'].forEach(function(k){if(d[k])keys.push({k:k,l:k=='Boru/Uyum'?'Boru / Uyum':k,v:d[k]})});return {svg:g,keys:keys}}
Y['zz_tmkit']={match:match,draw:draw};
})();
